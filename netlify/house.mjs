import { getStore } from '@netlify/blobs';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * One household, one passcode. The passcode itself is never kept, only its scrypt hash. Whoever gives it gets a cookie with
 * the house's own long random key, so each device is asked once.
 */
export const store = () => getStore({ name: 'our-shows', consistency: 'strong' });
const YEAR_AND_A_BIT = 400 * 24 * 3600;
const same = (a, b) => a.length === b.length && timingSafeEqual(a, b);
const hash = (code, salt) => scryptSync(code.normalize('NFKC'), Buffer.from(salt, 'hex'), 32);

export const house = () => store().get('house', { type: 'json' });

export async function found(code) {
  const salt = randomBytes(16).toString('hex');
  const h = { salt, hash: hash(code, salt).toString('hex'), key: randomBytes(32).toString('hex') };
  return (await store().setJSON('house', h, { onlyIfNew: true })).modified ? h : null;   // the first alone
}

export const right = (h, code) => same(hash(code, h.salt), Buffer.from(h.hash, 'hex'));
export const known = (h, context) => !!h && same(Buffer.from(context.cookies.get('house') || ''), Buffer.from(h.key));
export const remember = (context, h) => context.cookies.set({ name: 'house', value: h.key, path: '/', httpOnly: true, secure: true, sameSite: 'Lax', maxAge: YEAR_AND_A_BIT });
export const answer = (o, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });
