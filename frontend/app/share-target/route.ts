import { SITE_URL } from '../../lib/site';

// The service worker (public/sw.js) answers this. If it isn't ready yet, open the home page.
export const POST = () => Response.redirect(`${SITE_URL}/`, 303);
