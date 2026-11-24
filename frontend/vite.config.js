import { defineConfig } from 'vite'
<<<<<<< HEAD
=======
import react from '@vitejs/plugin-react'
>>>>>>> 61edf4c27f4ac137dded476cf169236d73535c9c
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
<<<<<<< HEAD
    // Installable app + offline app shell; API calls (Render) are not cached
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['Logo.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'QFix - QSVN',
        short_name: 'QFix',
        description: 'Facility incident reporting for dormitories',
        theme_color: '#0a5c36',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
=======
    VitePWA({
      registerType: 'autoUpdate', // Tự động cập nhật app khi có phiên bản mới
      includeAssets: ['Logo.png'], 
      manifest: {
        name: 'QFix-QSVN',
        short_name: 'QFix',
        description: 'Hệ thống Báo cáo Sự cố QFix',
        theme_color: '#0a5c36',
        background_color: '#ffffff',
        display: 'standalone', // Ẩn thanh địa chỉ trình duyệt, trông như app thật
        icons: [
          {
            src: 'Logo.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'Logo.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'Logo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable' // Hỗ trợ Android tự động bo góc icon cho đẹp
          }
        ]
      }
    })
  ]
})
>>>>>>> 61edf4c27f4ac137dded476cf169236d73535c9c
