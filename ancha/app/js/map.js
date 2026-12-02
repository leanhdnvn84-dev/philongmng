// Small wrapper around Leaflet (served from /vendor, no third-party script host). Loaded only on screens with a map.
import { MAP_TILES, MAP_ATTRIBUTION } from './config.js';

let loading = null;
export function leaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!loading) {
    loading = new Promise((ok, no) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/vendor/leaflet.css'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = '/vendor/leaflet.js';
      s.onload = () => ok(window.L); s.onerror = () => { loading = null; no(new Error('map')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

export async function makeMap(el, center, zoom = 15, opts = {}) {
  const L = await leaflet();
  const map = L.map(el, { zoomControl: false, attributionControl: true, ...opts }).setView([center.lat, center.lng], zoom);
  L.tileLayer(MAP_TILES, { maxZoom: 19, attribution: MAP_ATTRIBUTION }).addTo(map);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  return { L, map };
}

export function icons(L) {
  const d = (cls, html, size, anchor) => L.divIcon({ className: 'mk ' + cls, html, iconSize: size, iconAnchor: anchor });
  return {
    shop: d('mk-shop', '<span>安</span>', [30, 30], [15, 15]),
    home: d('mk-home', '<span></span>', [30, 40], [15, 38]),
    rider: d('mk-rider', '<span></span>', [34, 34], [17, 17]),
    riderEst: d('mk-rider est', '<span></span>', [34, 34], [17, 17])
  };
}

// fit the view to the given points, with padding
export function fit(map, pts, maxZoom = 16) {
  const ok = pts.filter((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng));
  if (ok.length === 1) map.setView([ok[0].lat, ok[0].lng], maxZoom);
  else if (ok.length > 1) map.fitBounds(ok.map((p) => [p.lat, p.lng]), { padding: [36, 36], maxZoom });
}
