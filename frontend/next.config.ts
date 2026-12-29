import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone', // a small Docker image with only the files that are used
  experimental: { globalNotFound: true },
  // Addresses from older versions of the site
  redirects: async () =>
    Object.entries({
      'instagram-reel': 'instagram-reel-to-text',
      'whatsapp-voice': 'whatsapp-voice-to-text',
      'transcribe-youtube-video': 'youtube-transcript',
    }).map(([from, to]) => ({ source: `/tools/${from}`, destination: `/tools/${to}`, permanent: true })),
  headers: async () => [
    // Lets the hidden speech page (lib/device) use several processor cores
    ...['/on-device', '/_next/static/:path*'].map((source) => ({
      source,
      headers: [{ key: 'Document-Isolation-Policy', value: 'isolate-and-credentialless' }],
    })),
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
};

export default nextConfig;
