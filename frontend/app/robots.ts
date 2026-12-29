import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/site';

// Shared transcripts (/t/…) are not blocked here: Google has to open them to see that it must not list them.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${SITE_URL}/sitemap.xml` };
}
