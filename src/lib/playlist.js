export const PLAYLIST_URL = 'https://iptv-org.github.io/iptv/index.m3u';

export function parseM3U(source) {
  const lines = source.split(/\r?\n/);
  const channels = [];
  let meta = {};
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('#EXTINF:')) {
      const title = line.split(',').slice(1).join(',').trim();
      const attr = (name) => line.match(new RegExp(name + '="([^"]*)"'))?.[1] || '';
      meta = {
        name: title || attr('tvg-name') || 'Untitled channel',
        logo: attr('tvg-logo'),
        group: attr('group-title') || 'Other',
        country: attr('tvg-country') || '',
        language: attr('tvg-language') || '',
        id: attr('tvg-id') || ''
      };
    } else if (line && !line.startsWith('#') && meta.name) {
      channels.push({ ...meta, url: line, key: meta.id || line });
      meta = {};
    }
  }
  return channels;
}

export function categoryOf(channel) {
  const group = (channel.group || '').toLowerCase();
  if (/sport/.test(group)) return 'Sports';
  if (/news/.test(group)) return 'News';
  if (/movie|film|cinema/.test(group)) return 'Movies';
  if (/music/.test(group)) return 'Music';
  if (/kids|child/.test(group)) return 'Kids';
  if (/entertain|series|show/.test(group)) return 'Entertainment';
  return 'General';
}