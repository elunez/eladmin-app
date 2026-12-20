import { defineConfig, loadEnv } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://127.0.0.1:8000'

  return {
    base: env.VITE_APP_PUBLIC_PATH || '/',
    plugins: [uni()],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src')
      }
    },
    css: {
      preprocessorOptions: {
        scss: {
          // Vite 5.2 仍通过旧版 Sass JS API 调用 Dart Sass，静默该弃用告警
          silenceDeprecations: ['legacy-js-api']
        }
      }
    },
    server: {
      host: '0.0.0.0',
      port: 8015,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true
        },
        '/auth': {
          target: proxyTarget,
          changeOrigin: true
        },
        '/avatar': {
          target: proxyTarget,
          changeOrigin: true
        },
        '/file': {
          target: proxyTarget,
          changeOrigin: true
        },
        '/webSocket': {
          target: proxyTarget,
          changeOrigin: true,
          ws: true
        }
      }
    }
  }
})
