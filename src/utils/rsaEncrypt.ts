import { RSA_PUBLIC_KEY } from '@/config/settings'

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[\r\n\s=]/g, '')
  const out: number[] = []
  let buffer = 0
  let bits = 0
  for (let i = 0; i < clean.length; i++) {
    const val = BASE64_CHARS.indexOf(clean[i])
    if (val < 0) continue
    buffer = (buffer << 6) | val
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out.push((buffer >> bits) & 0xff)
    }
  }
  return new Uint8Array(out)
}

function bytesToBase64(bytes: Uint8Array): string {
  let result = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const hasB1 = i + 1 < bytes.length
    const hasB2 = i + 2 < bytes.length
    const b1 = hasB1 ? bytes[i + 1] : 0
    const b2 = hasB2 ? bytes[i + 2] : 0
    const triplet = (b0 << 16) | (b1 << 8) | b2
    result += BASE64_CHARS[(triplet >> 18) & 0x3f]
    result += BASE64_CHARS[(triplet >> 12) & 0x3f]
    result += hasB1 ? BASE64_CHARS[(triplet >> 6) & 0x3f] : '='
    result += hasB2 ? BASE64_CHARS[triplet & 0x3f] : '='
  }
  return result
}

function utf8ToBytes(text: string): Uint8Array {
  const bytes: number[] = []
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(++i)
      code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00)
    }
    if (code < 0x80) {
      bytes.push(code)
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      )
    }
  }
  return new Uint8Array(bytes)
}

interface DerNode {
  tag: number
  valueStart: number
  valueEnd: number
  nextOffset: number
}

function readDerNode(der: Uint8Array, offset: number): DerNode {
  const tag = der[offset++]
  let len = der[offset++]
  if (len & 0x80) {
    const count = len & 0x7f
    len = 0
    for (let i = 0; i < count; i++) {
      len = (len << 8) | der[offset++]
    }
  }
  return {
    tag,
    valueStart: offset,
    valueEnd: offset + len,
    nextOffset: offset + len
  }
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let n = 0n
  for (let i = 0; i < bytes.length; i++) {
    n = (n << 8n) | BigInt(bytes[i])
  }
  return n
}

function bigIntToFixedBytes(value: bigint, length: number): Uint8Array {
  const out = new Uint8Array(length)
  let v = value
  for (let i = length - 1; i >= 0; i--) {
    out[i] = Number(v & 0xffn)
    v >>= 8n
  }
  return out
}

function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n
  let b = base % mod
  let e = exp
  while (e > 0n) {
    if (e & 1n) {
      result = (result * b) % mod
    }
    e >>= 1n
    b = (b * b) % mod
  }
  return result
}

interface ParsedPublicKey {
  n: bigint
  e: bigint
  keyByteLength: number
}

function parseSpkiPublicKey(pemOrBase64: string): ParsedPublicKey {
  const clean = pemOrBase64
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s+/g, '')
  const der = base64ToBytes(clean)

  // SubjectPublicKeyInfo SEQUENCE
  const outer = readDerNode(der, 0)
  // AlgorithmIdentifier SEQUENCE
  const algId = readDerNode(der, outer.valueStart)
  // subjectPublicKey BIT STRING
  const bitStr = readDerNode(der, algId.nextOffset)
  // Skip unused-bits leading byte (0x00)
  const rsaSeq = readDerNode(der, bitStr.valueStart + 1)
  const modNode = readDerNode(der, rsaSeq.valueStart)
  const expNode = readDerNode(der, modNode.nextOffset)

  let modBytes = der.slice(modNode.valueStart, modNode.valueEnd)
  while (modBytes.length > 0 && modBytes[0] === 0) {
    modBytes = modBytes.slice(1)
  }
  const expBytes = der.slice(expNode.valueStart, expNode.valueEnd)

  return {
    n: bytesToBigInt(modBytes),
    e: bytesToBigInt(expBytes),
    keyByteLength: modBytes.length
  }
}

function randomNonZeroByte(): number {
  let b = 0
  while (b === 0) {
    b = Math.floor(Math.random() * 255) + 1
  }
  return b
}

/**
 * 纯 TypeScript 实现的 RSA-PKCS1-v1_5 公钥加密（无 DOM 依赖，兼容 H5 / App / 微信小程序）
 * 与后端 Java `RsaUtils.decryptByPrivateKey` 完全互通
 */
export function encrypt(plainText: string, publicKey = RSA_PUBLIC_KEY): string {
  const { n, e, keyByteLength } = parseSpkiPublicKey(publicKey)
  const msgBytes = utf8ToBytes(plainText)
  if (msgBytes.length > keyByteLength - 11) {
    throw new Error('待加密内容长度超出 RSA 密钥上限')
  }

  // PKCS#1 v1.5 Type 2 填充: 0x00 || 0x02 || PS(非零随机字节) || 0x00 || M
  const psLen = keyByteLength - msgBytes.length - 3
  const block = new Uint8Array(keyByteLength)
  block[0] = 0x00
  block[1] = 0x02
  for (let i = 0; i < psLen; i++) {
    block[2 + i] = randomNonZeroByte()
  }
  block[2 + psLen] = 0x00
  block.set(msgBytes, 3 + psLen)

  const m = bytesToBigInt(block)
  const c = modPow(m, e, n)
  return bytesToBase64(bigIntToFixedBytes(c, keyByteLength))
}
