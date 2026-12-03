import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'RakAshi 名刺帳',
    short_name: '名刺帳',
    lang: 'ja',
    description: 'RakAshiの共有名刺帳',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f4f8f7',
    theme_color: '#102d32',
    icons: [
      { src: '/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
