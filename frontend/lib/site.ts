// The site's name, address and contact are set here, once.
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Transcriber';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3008').replace(/\/$/, '');
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
