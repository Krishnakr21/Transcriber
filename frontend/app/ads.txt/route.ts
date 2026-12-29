import { ADSENSE_CLIENT } from '../../lib/site';

export const dynamic = 'force-static';

/** Tells ad buyers that Google may sell ads on this site. */
export function GET() {
  if (!ADSENSE_CLIENT) return new Response('', { status: 404 });
  return new Response(`google.com, ${ADSENSE_CLIENT.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`, { headers: { 'Content-Type': 'text/plain' } });
}
