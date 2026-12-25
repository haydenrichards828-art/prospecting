// The map in the block view (HAY-149): the NSW aerial photo you can zoom and drag, every lot line drawn over it with
// its land size once you are close, and their own lot outlined. Loaded only when a photo is opened big.
import maplibregl, { type GeoJSONSource, type Map as GLMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAP } from '../theme';
import { lotsAround, middle, type Lot } from '../calls/block';

const FONTS = new URL('../fonts/', location.href).href, TILES = 'https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/tile/{z}/{y}/{x}';
const fc = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: 'FeatureCollection', features });
const poly = (l: Lot): GeoJSON.Feature => ({ type: 'Feature', id: l.id, properties: {}, geometry: { type: 'Polygon', coordinates: l.rings } });

export function blockMap(host: HTMLElement, lng: number, lat: number) {
  const m: GLMap = new maplibregl.Map({ container: host, center: [lng, lat], zoom: 19, maxZoom: 21, minZoom: 14, dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false,
    pixelRatio: Math.min(devicePixelRatio || 1, 2), fadeDuration: 0,
    style: { version: 8, glyphs: FONTS + '{fontstack}/{range}.pbf',
      sources: { img: { type: 'raster', tiles: [TILES], tileSize: 256, maxzoom: 20 }, lots: { type: 'geojson', data: fc([]) }, sizes: { type: 'geojson', data: fc([]) }, mine: { type: 'geojson', data: fc([]) } },
      layers: [{ id: 'bg', type: 'background', paint: { 'background-color': MAP.imagery } }, { id: 'img', type: 'raster', source: 'img', paint: { 'raster-fade-duration': 0 } },
        { id: 'mineFill', type: 'fill', source: 'mine', paint: { 'fill-color': MAP.mineFill } },
        { id: 'lots', type: 'line', source: 'lots', minzoom: 15, paint: { 'line-color': MAP.lot, 'line-opacity': 0.75, 'line-width': 1 } },
        { id: 'mine', type: 'line', source: 'mine', layout: { 'line-join': 'round' }, paint: { 'line-color': MAP.mine, 'line-width': 3 } },
        { id: 'sizes', type: 'symbol', source: 'sizes', minzoom: 17.5, layout: { 'text-field': ['get', 't'], 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'text-allow-overlap': false },
          paint: { 'text-color': MAP.label, 'text-halo-color': MAP.halo, 'text-halo-width': 1.5 } }] } });
  m.touchZoomRotate.disableRotation();
  let mineId = -1;
  // after each move: the lots around the middle of the view (kept per area, so moving back is instant)
  const fill = () => { if (m.getZoom() < 15) return; const c = m.getCenter(); lotsAround(c.lng, c.lat).then(ls => {
    const src = m.getSource('lots') as GeoJSONSource | undefined, sz = m.getSource('sizes') as GeoJSONSource | undefined; if (!src || !sz) return;
    src.setData(fc(ls.map(poly)));
    sz.setData(fc(ls.filter(l => l.m2 >= 60 && l.id !== mineId).map(l => ({ type: 'Feature', properties: { t: l.m2.toLocaleString('en-AU') + ' m²' }, geometry: { type: 'Point', coordinates: middle(l.rings[0]) } })))); }).catch(() => {}); };
  m.on('load', fill); m.on('moveend', fill);
  return {
    // their lot: outlined, and the view fitted to it with room around
    mine(l: Lot) { mineId = l.id; const go = () => { (m.getSource('mine') as GeoJSONSource).setData(fc([poly(l)])); const pts = l.rings.flat();
      const b: [[number, number], [number, number]] = [[Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1]))], [Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))]];
      const r = host.getBoundingClientRect(), pad = Math.round(Math.min(r.width, r.height) * 0.28);
      m.fitBounds(b, { padding: pad, maxZoom: 20.5, duration: 0 }); fill(); }; if (m.loaded()) go(); else m.once('load', go); },
    resize() { m.resize(); },
    zoom(by: number) { m.easeTo({ zoom: m.getZoom() + by, duration: 150 }); },
    remove() { m.remove(); },
  };
}
export type BlockMap = ReturnType<typeof blockMap>;
