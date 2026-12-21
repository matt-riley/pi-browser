import { openURL, sitePermission } from './open-sites.js';

const $ = (id) => document.getElementById(id);
let sites = [];
let busy = false;
let loaded = false;
function render() {
  $('approved-sites').textContent = sites.length ? sites.join(', ') : 'No approved sites.';
  $('allow-open').disabled = busy || !loaded;
  $('clear-open').disabled = busy || !sites.length;
}
async function send(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (!response) throw new Error('Browser companion did not respond; reload the extension.');
  if (response.error) throw new Error(response.error);
  return response.result;
}
async function perform(work) {
  busy = true;
  $('open-error').textContent = '';
  render();
  try {
    sites = (await work()).openSites;
    loaded = true;
  } catch (error) {
    $('open-error').textContent = error.message;
  } finally {
    busy = false;
    render();
  }
}
$('open-sites').addEventListener('submit', (event) => {
  event.preventDefault();
  if (busy) return;
  void perform(async () => {
    const url = openURL($('open-url').value.trim());
    // Request directly from the click. The persistent settings tab survives the native dialog.
    const permission = chrome.permissions.request(sitePermission(url));
    // Keep MV3 alive if the user takes time to answer, so startup cleanup cannot race this grant.
    const keepAlive = setInterval(() => { void send({ type: 'status' }).catch(() => {}); }, 5000);
    try {
      if (!(await permission)) throw new Error('Chrome site access was not approved.');
      const state = await send({ type: 'allow_open_site', origin: url.origin });
      $('open-url').value = '';
      return state;
    } finally { clearInterval(keepAlive); }
  });
});
$('clear-open').addEventListener('click', () => {
  if (!busy) void perform(() => send({ type: 'clear_open_sites' }));
});
await perform(() => send({ type: 'status' }));
