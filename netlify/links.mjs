/** A show's own page: https, at one of the services, or ''. The page opens it, so nothing else is kept. */
const HOSTS = ['netflix.com', 'primevideo.com', 'amazon.com', 'tv.apple.com', 'hbomax.com', 'hulu.com', 'pbs.org', 'disneyplus.com', 'peacocktv.com', 'paramountplus.com',
  'britbox.com', 'acorn.tv', 'amcplus.com', 'mgmplus.com', 'starz.com', 'tubitv.com', 'youtube.com', 'nbc.com', 'cbs.com', 'abc.com', 'fox.com', 'therokuchannel.roku.com'];
const OF = { Netflix: ['netflix.com'], Prime: ['primevideo.com', 'amazon.com'], Apple: ['tv.apple.com'], HBO: ['hbomax.com'], Hulu: ['hulu.com'], PBS: ['pbs.org'], 'Disney+': ['disneyplus.com'], Peacock: ['peacocktv.com'], 'Paramount+': ['paramountplus.com'] };

export function link(v, service) {
  let u;
  try { u = new URL(String(v || '')); } catch (e) { return ''; }
  const at = h => u.hostname === h || u.hostname.endsWith('.' + h);
  if (u.protocol !== 'https:' || u.port || u.username || u.href.length > 400 || u.pathname.length < 2) return '';
  return (service === undefined ? HOSTS : OF[service] || []).some(at) ? u.href : '';
}
