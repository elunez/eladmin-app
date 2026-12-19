/**
 * 跨端统一矢量图标库（Data-URI SVG，无外部字体依赖，H5 / App / 微信小程序通用）
 */
export type IconName =
  | 'server'
  | 'cache'
  | 'users'
  | 'online'
  | 'clock'
  | 'alert'
  | 'bell'
  | 'history'
  | 'search'
  | 'phone'
  | 'camera'
  | 'user'
  | 'shield'
  | 'mail'
  | 'file-text'
  | 'log-in'
  | 'moon'
  | 'info'
  | 'refresh'
  | 'play'
  | 'copy'
  | 'chevron-right'
  | 'eye'
  | 'eye-off'
  | 'close'
  | 'grid'
  | 'plus'
  | 'minus'
  | 'check'

const ICON_PATHS: Record<IconName, string> = {
  server:
    '<rect x="3" y="4" width="18" height="6.5" rx="2"/><rect x="3" y="13.5" width="18" height="6.5" rx="2"/><circle cx="7" cy="7.25" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="16.75" r="1" fill="currentColor" stroke="none"/>',
  cache:
    '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v6.2c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8V5.5"/><path d="M4.5 11.7v6.3c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-6.3"/>',
  users:
    '<circle cx="9" cy="8" r="3.4"/><path d="M3 19.2a6 6 0 0 1 12 0"/><circle cx="16.8" cy="9.2" r="2.4"/><path d="M16.2 14.4c2.1.45 3.8 2 4.3 4.8"/>',
  online:
    '<circle cx="12" cy="12" r="8.5"/><path d="M3.8 9.2h16.4M3.8 14.8h16.4"/><path d="M12 3.5a12.5 12.5 0 0 1 0 17M12 3.5a12.5 12.5 0 0 0 0 17"/>',
  clock:
    '<circle cx="12" cy="12.5" r="7.8"/><path d="M12 8.8v3.8l2.5 1.8M9 2.8h6"/>',
  alert:
    '<path d="M10.4 4.2L2.8 17.5a1.8 1.8 0 0 0 1.55 2.7h15.3a1.8 1.8 0 0 0 1.55-2.7L13.6 4.2a1.8 1.8 0 0 0-3.2 0z"/><path d="M12 9.2v4.3M12 16.7h.01"/>',
  bell:
    '<path d="M18 8.5a6 6 0 1 0-12 0c0 6.5-2.6 7.8-2.6 7.8h17.2S18 15 18 8.5z"/><path d="M13.8 20a2 2 0 0 1-3.6 0"/>',
  history:
    '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6.05L3.5 8.5"/><path d="M3.5 4v4.5H8"/><path d="M12 7.8V12l2.8 1.8"/>',
  search:
    '<circle cx="11" cy="11" r="6.8"/><path d="m19.5 19.5-3.8-3.8"/>',
  phone:
    '<path d="M6.6 3.8h2.6l1.3 3.7-1.9 1.4a11.4 11.4 0 0 0 6.5 6.5l1.4-1.9 3.7 1.3v2.6a1.8 1.8 0 0 1-1.9 1.8C10.2 19.6 4.4 13.8 4.8 5.7A1.8 1.8 0 0 1 6.6 3.8z"/>',
  camera:
    '<path d="M4 8.5a2 2 0 0 1 2-2h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5z"/><circle cx="12" cy="12.8" r="3.2"/>',
  user:
    '<circle cx="12" cy="8.2" r="3.8"/><path d="M5 19.8a7 7 0 0 1 14 0"/>',
  shield:
    '<path d="M12 3.2l7.2 3v5.2c0 4.6-3.1 7.9-7.2 9.4-4.1-1.5-7.2-4.8-7.2-9.4V6.2l7.2-3z"/><path d="m9.4 12.1 1.9 1.9 3.6-3.8"/>',
  mail:
    '<rect x="3.5" y="5.5" width="17" height="13" rx="2.2"/><path d="m4.5 7 7.5 5.4L19.5 7"/>',
  'file-text':
    '<path d="M6.5 3.5h7.6L18.5 8v12.5a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 20.5V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M14 3.5V8h4.5M8.5 12h7M8.5 15.8h5"/>',
  'log-in':
    '<path d="M14 4.5h4.2a1.8 1.8 0 0 1 1.8 1.8v11.4a1.8 1.8 0 0 1-1.8 1.8H14"/><path d="m10 8 4 4-4 4M4 12h10"/>',
  moon:
    '<path d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1z"/>',
  info:
    '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.2v4.6M12 8.2h.01"/>',
  refresh:
    '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4.2v4.8h-4.8"/>',
  play:
    '<polygon points="7,5.2 19,12 7,18.8" fill="currentColor" stroke="none"/>',
  copy:
    '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5.8 15H5a1.8 1.8 0 0 1-1.8-1.8V5A1.8 1.8 0 0 1 5 3.2h8.2A1.8 1.8 0 0 1 15 5v.8"/>',
  'chevron-right':
    '<path d="m9.5 6.5 5.5 5.5-5.5 5.5"/>',
  eye:
    '<path d="M2.2 12s3.7-6.2 9.8-6.2 9.8 6.2 9.8 6.2-3.7 6.2-9.8 6.2S2.2 12 2.2 12z"/><circle cx="12" cy="12" r="2.7"/>',
  'eye-off':
    '<path d="M10.6 5.9A10 10 0 0 1 12 5.8c6.1 0 9.8 6.2 9.8 6.2a17 17 0 0 1-3.2 3.9"/><path d="M6.8 6.8C4 8.6 2.2 12 2.2 12s3.7 6.2 9.8 6.2c1.6 0 3.2-.4 4.4-1"/><path d="M3.5 3.5l17 17"/>',
  close:
    '<path d="m7 7 10 10M17 7 7 17"/>',
  grid:
    '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  plus:
    '<path d="M12 5.5v13M5.5 12h13"/>',
  minus:
    '<path d="M5.5 12h13"/>',
  check:
    '<path d="m5.5 12.5 4.2 4.2 8.8-9.2"/>'
}

const iconCache = new Map<string, string>()

export function getIconDataUri(name: IconName, color = '#64748b', strokeWidth = 1.9): string {
  const key = `${name}|${color}|${strokeWidth}`
  const hit = iconCache.get(key)
  if (hit) return hit

  const rawBody = (ICON_PATHS[name] || ICON_PATHS.info).replace(/currentColor/g, color)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${rawBody}</svg>`
  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
  iconCache.set(key, uri)
  return uri
}
