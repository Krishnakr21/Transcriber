// Receives files and links that people share to the installed app, for example a
// WhatsApp voice message. The file stays in this browser until the page opens it.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { method, url } = event.request;
  if (method !== 'POST' || new URL(url).pathname !== '/share-target') return;
  event.respondWith(receive(event.request));
});

async function receive(request) {
  const form = await request.formData();
  const file = form.get('file');
  if (file && file.size) {
    const cache = await caches.open('shared');
    await cache.put('/shared-file', new Response(file, { headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) } }));
    return Response.redirect('/?shared=1', 303);
  }
  const text = ['url', 'text', 'title'].map((name) => form.get(name)).filter(Boolean).join(' ');
  return Response.redirect(`/?link=${encodeURIComponent(text)}`, 303);
}
