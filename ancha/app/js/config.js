// Public settings only. No keys are needed in the browser any more: the Worker talks to the database.
export const MERCHANT_SLUG = 'ancha';
export const TIME_ZONE = 'Asia/Phnom_Penh';
// Cloudflare Turnstile site key (public). The secret lives in the Worker.
export const TURNSTILE_SITEKEY = '0x4AAAAAAGZPRuvnhmMYmbX7';
// Map tiles. OpenStreetMap's own servers are for light use; when orders grow, switch to a provider
// with a key (for example MapTiler) by changing these two lines only.
export const MAP_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const MAP_ATTRIBUTION = '&copy; OpenStreetMap contributors';
