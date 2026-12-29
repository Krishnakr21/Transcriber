import type { MetadataRoute } from 'next';
import { SITE_NAME } from '../lib/site';

/** Lets people install the site as an app, and share voice messages and videos to it on Android. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME.slice(0, 12),
    id: '/',
    start_url: '/',
    display: 'standalone',
    background_color: '#070d19',
    theme_color: '#070d19',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    share_target: {
      action: '/share-target',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: {
        title: 'title',
        text: 'text',
        url: 'url',
        files: [{ name: 'file', accept: ['audio/*', 'video/*', '.opus', '.ogg', '.oga', '.m4a'] }],
      },
    },
  };
}
