import type { MetadataRoute } from 'next';
import { TOOLS } from '../components/tools-config';
import { SITE_URL } from '../lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/tools', ...TOOLS.map((t) => `/tools/${t.slug}`), '/privacy', '/terms'].map((path) => ({ url: `${SITE_URL}${path}` }));
}
