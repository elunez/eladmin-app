import { defineConfig, loadEnv } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://127.0.0.1:8000'

  return {
    plugins: [uni()],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src')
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
