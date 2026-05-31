import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import federation from '@originjs/vite-plugin-federation'

export default defineConfig({
  plugins: [
    vue(),
    federation({
      name: 'costMfe',
      filename: 'remoteEntry.js',
      exposes: {
        './CostApp': './src/App.vue',
        './CostOverviewView': './src/views/CostOverviewView.vue',
      },
      shared: ['vue', 'vue-router']
    })
  ],
  server: {
    port: 3008,
    strictPort: true,
    cors: true,
    hmr: { port: 3008 }
  },
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
    modulePreload: false
  }
})
