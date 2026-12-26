// وسيط لا يحفظ شيئاً: يمرّر /v1/sync و/v1/presence إلى خادم الترخيص على Cloudflare.
// التطبيق يتحقق من توقيع الخادم على الرد، فلا يستطيع هذا الوسيط تزوير اشتراك.
export const config = { runtime: 'edge' };

const TARGET = process.env.TARGET_URL;        // مثل https://accounting-licensing.ali2altayeb.workers.dev
const SECRET = process.env.RELAY_SECRET;      // نفس قيمة RELAY_SECRET في الـWorker

export default async function handler(req) {
  const path = new URL(req.url).searchParams.get('path') || '';
  if (req.method !== 'POST' || !/^(sync|presence|crash)$/.test(path) || !TARGET || !SECRET) {
    return new Response('not found', { status: 404 });
  }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const r = await fetch(`${TARGET}/v1/${path}`, {
    method: 'POST',
    headers: {
      'content-type': req.headers.get('content-type') || 'application/x-www-form-urlencoded',
      'x-relay-secret': SECRET,
      'x-client-ip': ip,
    },
    body: await req.text(),
  });
  const h = new Headers({ 'content-type': r.headers.get('content-type') || 'text/plain; charset=utf-8' });
  const rev = r.headers.get('x-rev');
  if (rev) h.set('x-rev', rev);
  return new Response(await r.text(), { status: r.status, headers: h });
}
