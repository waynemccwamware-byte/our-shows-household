import { answer, house, known, remember, store } from '../house.mjs';
import { link } from '../links.mjs';

/** The list. Each show is kept by itself, so two people adding at once don't undo each other. */
const MOST = 500;
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

export default async (req, context) => {
  const h = await house();
  if (!known(h, context)) return answer({ why: h ? 'code' : 'new' }, 401);
  const id = context.params.id, s = store();
  if (id && !/^[0-9a-f-]{36}$/.test(id)) return answer({ why: 'id' }, 400);

  if (req.method === 'GET' && !id) {
    const { blobs } = await s.list({ prefix: 'show/' });
    const shows = (await Promise.all(blobs.map(b => s.get(b.key, { type: 'json' })))).filter(Boolean);
    remember(context, h);   // a device in use is never asked again
    return answer({ shows });
  }
  if (req.method === 'PUT' && id) {
    if (!(req.headers.get('content-type') || '').startsWith('application/json')) return answer({ why: 'type' }, 415);
    const w = await req.json().catch(() => null);
    const show = w && { id, title: text(w.title, 120), service: text(w.service, 24), when: /^20\d\d-\d\d-\d\d$/.test(w.when) ? w.when : '', note: text(w.note, 30), out: w.out === true };
    if (show && link(w.link)) show.link = link(w.link);
    if (show) show.sure = show.when && w.sure === show.when ? show.when : '';   // the date that was confirmed: another date is not
    if (show && show.title && w.named === show.title) show.named = show.title;   // they were asked about the name, and keep it
    if (show && ['en', 'dub', 'sub'].includes(w.voice)) show.voice = w.voice;   // how they say it is heard: before what is looked up
    if (!show || !show.title) return answer({ why: 'title' }, 400);
    if (!(await s.getMetadata('show/' + id)) && (await s.list({ prefix: 'show/' })).blobs.length >= MOST) return answer({ why: 'full' }, 409);
    await s.setJSON('show/' + id, show);
    return answer({ show });
  }
  if (req.method === 'DELETE' && id) {
    await s.delete('show/' + id);
    return answer({ ok: true });
  }
  return answer({ why: 'method' }, 405);
};

export const config = { path: ['/api/shows', '/api/shows/:id'], method: ['GET', 'PUT', 'DELETE'] };
