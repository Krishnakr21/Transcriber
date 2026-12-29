// The site's name, address, contact, ads and statistics are set here, once.
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Transcriber';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3008').replace(/\/$/, '');
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
/** Your AdSense number, such as "ca-pub-1234567890123456". Without it, no ads and no Google ad code. */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '';
/** The ad unit (a "Display ad") made in AdSense. */
export const ADSENSE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT || '';
export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';
