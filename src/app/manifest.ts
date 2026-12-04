import type { MetadataRoute } from 'next';
import icon192 from '../../public/app-icon-192.png';
import icon512 from '../../public/app-icon-512.png';
import maskable from '@/assets/rakashi-maskable.png';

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
      { src: icon192.src, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: icon512.src, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: maskable.src, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
