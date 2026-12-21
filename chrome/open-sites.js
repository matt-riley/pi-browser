export function openURL(value) {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('Enter an HTTP(S) URL (up to 2048 characters)');
  let url;
  try { url = new URL(value); } catch { throw new Error('Enter a full HTTP(S) URL'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hostname.includes('*')) {
    throw new Error('Only HTTP(S) URLs without credentials or wildcards can be opened');
  }
  return url;
}

// Chrome match patterns do not scope to a port. The worker also checks the exact URL.origin.
export const sitePermission = (url) => ({ origins: [url.protocol + '//' + url.hostname + '/*'] });
