/* Street map for browsers without 3D graphics. Draws OpenStreetMap tiles, and answers to the same calls the live map makes to MapLibre. */
const TILE_URL = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const LINE_LOOK = { sites: { fill: '#0B5C9E', 'fill-opacity': 0.12, stroke: '#0B5C9E', 'stroke-width': 2, 'stroke-dasharray': '6 4' }, ahead: { fill: 'none', stroke: '#12183A', 'stroke-width': 3, 'stroke-opacity': 0.55, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }, trails: { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } };
const wx = lon => (lon + 180) / 360, wy = lat => 0.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI);
class TileMap {
  constructor({ container, center, zoom }) {
    this.el = container; this.H = {}; this.src = {}; this.marks = new Set(); this.img = new Map(); this.off = [0, 0]; this.z = zoom; this.x = wx(center[0]); this.y = wy(center[1]); this.got = 0; this.lost = 0;
    const add = (tag, cls) => { const e = document.createElement(tag); e.className = cls; container.append(e); return e; };
    container.classList.add('tm'); container.tabIndex = 0; container.setAttribute('aria-label', 'Street map');
    this.tiles = add('div', 'tm-t'); this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.svg.setAttribute('class', 'tm-l'); container.append(this.svg); this.pins = add('div', 'tm-p');
    const z = add('div', 'tm-z'); for (const [t, l, d] of [['+', 'Zoom in', 1], ['−', 'Zoom out', -1]]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', l); b.onclick = () => this.to(this.x, this.y, this.z + d, 260); z.append(b); }
    this.scale = add('div', 'tm-s'); const a = add('div', 'tm-a'), k = document.createElement('a'); k.href = 'https://www.openstreetmap.org/copyright'; k.target = '_blank'; k.rel = 'noopener'; k.textContent = '© OpenStreetMap'; a.append(k);
    this.hands(); this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(container); this.draw();
  }
  on(e, f) { (this.H[e] ||= []).push(f); } fire(e) { (this.H[e] || []).forEach(f => f({})); }
  get S() { return 512 * 2 ** this.z; } get mid() { return [this.el.clientWidth / 2 + this.off[0], this.el.clientHeight / 2 + this.off[1]]; }
  getZoom() { return this.z; } getBearing() { return 0; } getCenter() { return { lng: this.x * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * this.y))) * 180 / Math.PI }; } isEasing() { return !!this.anim; }
  setCenter(c) { this.x = wx(c[0]); this.y = wy(c[1]); this.draw(); } setPadding() { this.shift({}); }
  shift(p) { const [a, b] = this.mid; this.off = [((p.left || 0) - (p.right || 0)) / 2, ((p.top || 0) - (p.bottom || 0)) / 2]; const [c, d] = this.mid; this.x += (c - a) / this.S; this.y += (d - b) / this.S; }
  jumpTo(o) { this.flyTo({ ...o, duration: 0 }); }
  flyTo(o) { if (o.padding) this.shift(o.padding); this.to(wx(o.center[0]), wy(o.center[1]), o.zoom ?? this.z, o.duration ?? 0); }
  fitBounds([[w, s], [e, n]], o) {
    const p = typeof o.padding === 'number' ? { left: o.padding, right: o.padding, top: o.padding, bottom: o.padding } : o.padding, W = Math.max(60, this.el.clientWidth - p.left - p.right), T = Math.max(60, this.el.clientHeight - p.top - p.bottom);
    const z = Math.min(o.maxZoom, Math.log2(Math.min(W / (wx(e) - wx(w)), T / (wy(s) - wy(n))) / 512)), S = 512 * 2 ** z;
    this.to((wx(w) + wx(e)) / 2 - (p.left - p.right) / 2 / S, (wy(s) + wy(n)) / 2 - (p.top - p.bottom) / 2 / S, z, o.duration || 0);
  }
  to(x, y, z, ms) {
    cancelAnimationFrame(this.anim); this.anim = 0; z = Math.min(18.4, Math.max(2, z)); const x0 = this.x, y0 = this.y, z0 = this.z, zoomed = Math.abs(z - z0) > 0.001, a = 2 ** -z0, b = 2 ** -z;
    const put = k => { this.z = z0 + (z - z0) * k; const f = zoomed ? (2 ** -this.z - a) / (b - a) : k; this.x = x0 + (x - x0) * f; this.y = y0 + (y - y0) * f; this.draw(); if (zoomed) this.fire('zoom'); };
    if (!ms || calm()) return put(1);
    const t0 = performance.now(), step = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); this.anim = k < 1 ? requestAnimationFrame(step) : 0; put(1 - (1 - k) ** 3); }; this.anim = requestAnimationFrame(step);
  }
  zoomAt(z, px, py) { cancelAnimationFrame(this.anim); this.anim = 0; z = Math.min(18.4, Math.max(2, z)); const [mx, my] = this.mid, a = this.S; this.z = z; const b = this.S; this.x += (px - mx) * (1 / a - 1 / b); this.y += (py - my) * (1 / a - 1 / b); this.draw(); this.fire('zoom'); }
  hands() {
    const P = new Map(), el = this.el, at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let moved = false, start;
    el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.tm-z,.tm-a')) return; P.set(e.pointerId, at(e)); if (P.size === 1) { moved = false; start = at(e); } cancelAnimationFrame(this.anim); this.anim = 0; });
    el.addEventListener('pointermove', e => {
      const o = P.get(e.pointerId); if (!o) return; const n = at(e);
      if (!moved) { if (Math.hypot(n[0] - start[0], n[1] - start[1]) < 5 && P.size < 2) return; moved = true; el.setPointerCapture(e.pointerId); this.fire('dragstart'); }
      if (P.size === 2) { const q = [...P].find(x => x[0] !== e.pointerId)[1], d0 = Math.hypot(o[0] - q[0], o[1] - q[1]), d1 = Math.hypot(n[0] - q[0], n[1] - q[1]); this.x -= (n[0] - o[0]) / 2 / this.S; this.y -= (n[1] - o[1]) / 2 / this.S; if (d0 > 8) this.zoomAt(this.z + Math.log2(d1 / d0), (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); }
      else if (P.size === 1) { this.x -= (n[0] - o[0]) / this.S; this.y -= (n[1] - o[1]) / this.S; this.draw(); }
      P.set(e.pointerId, n);
    });
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => P.delete(e.pointerId));
    el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(this.z - e.deltaY * (e.deltaMode ? 0.05 : 0.0022), ...at(e)); }, { passive: false });
    el.addEventListener('dblclick', e => { if (!e.target.closest('button,a')) { const [px, py] = at(e), [mx, my] = this.mid; this.to(this.x + (px - mx) / this.S / 2, this.y + (py - my) / this.S / 2, this.z + 1, 260); } });
    el.addEventListener('keydown', e => { if (e.target !== el) return; const k = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -90], ArrowDown: [0, 90] }[e.key]; if (k) { e.preventDefault(); this.fire('dragstart'); this.x += k[0] / this.S; this.y += k[1] / this.S; this.draw(); } else if (e.key === '+' || e.key === '=') this.to(this.x, this.y, this.z + 1, 0); else if (e.key === '-') this.to(this.x, this.y, this.z - 1, 0); });
  }
  addSource(k, s) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); for (const [a, v] of Object.entries(LINE_LOOK[k])) g.setAttribute(a, v); this.svg.append(g); this.src[k] = { g, L: s.data.features, setData: d => { this.src[k].L = d.features; this.lines(k); } }; }
  addLayer() { /* looks are fixed above */ } getSource(k) { return this.src[k]; }
  lines(k) {
    const s = this.src[k], S = this.S, [mx, my] = this.mid;
    while (s.g.childNodes.length > s.L.length) s.g.lastChild.remove(); while (s.g.childNodes.length < s.L.length) s.g.append(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
    s.L.forEach((f, i) => { const poly = f.geometry.type === 'Polygon', C = poly ? f.geometry.coordinates[0] : f.geometry.coordinates, e = s.g.childNodes[i]; let d = '', a, b; C.forEach((c, j) => { const x = Math.round(((c.wx ??= wx(c[0])) - this.x) * S + mx), y = Math.round(((c.wy ??= wy(c[1])) - this.y) * S + my); if (x === a && y === b && j < C.length - 1) return; d += (d ? 'L' : 'M') + x + ' ' + y; a = x; b = y; }); e.setAttribute('d', d + (poly ? 'Z' : '')); if (f.properties.c) { e.setAttribute('stroke', f.properties.c); e.setAttribute('stroke-width', f.properties.on ? 6 : 4); e.setAttribute('stroke-opacity', f.properties.on ? 0.95 : 0.55); } });
  }
  mark(el, pos) { const m = { el, x: wx(pos[0]), y: wy(pos[1]) }; this.pins.append(el); this.marks.add(m); this.place(m); return { setLngLat: p => { m.x = wx(p[0]); m.y = wy(p[1]); this.place(m); }, remove: () => { el.remove(); this.marks.delete(m); } }; }
  place(m) { const [mx, my] = this.mid; m.el.style.transform = `translate(${((m.x - this.x) * this.S + mx).toFixed(1)}px,${((m.y - this.y) * this.S + my).toFixed(1)}px)${m.el.classList.contains('ms') ? ' translate(-50%,-50%)' : ''}`; }
  draw() {
    const W = this.el.clientWidth, T = this.el.clientHeight; if (!W || !T || this.dead) return; const S = this.S, [mx, my] = this.mid, tz = Math.min(19, Math.max(1, Math.round(this.z + 1))), n = 2 ** tz, ts = S / n, want = new Set();
    const x0 = Math.floor((this.x - mx / S) * n), x1 = Math.floor((this.x + (W - mx) / S) * n), y0 = Math.max(0, Math.floor((this.y - my / S) * n)), y1 = Math.min(n - 1, Math.floor((this.y + (T - my) / S) * n));
    if (!this.anim || Math.abs(ts - 256) < 90) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const k = tz + '/' + x + '/' + y; want.add(k); if (this.img.has(k)) continue;
      const i = new Image(), t = { i, z: tz, x, y, ok: false }; i.alt = ''; i.draggable = false; i.referrerPolicy = 'strict-origin-when-cross-origin';
      i.onload = () => { t.ok = true; i.classList.add('ok'); if (!this.got++) this.fire('load'); this.sweep(); }; i.onerror = () => { t.ok = true; if (++this.lost > 3 && !this.got) this.fire('error'); };
      i.src = TILE_URL(tz, ((x % n) + n) % n, y); this.img.set(k, t); this.tiles.append(i);
    }
    this.want = want; this.sweep();
    for (const t of this.img.values()) { const q = S / 2 ** t.z, a = Math.round((t.x / 2 ** t.z - this.x) * S + mx), b = Math.round((t.y / 2 ** t.z - this.y) * S + my); t.i.style.cssText = `transform:translate(${a}px,${b}px);width:${Math.ceil(q) + 1}px;height:${Math.ceil(q) + 1}px;z-index:${t.z === tz ? 2 : 1}`; }
    for (const k in this.src) this.lines(k); for (const m of this.marks) this.place(m);
    const per = 40075000 * Math.cos(this.getCenter().lat * Math.PI / 180) / S; let m = 10 ** Math.floor(Math.log10(per * 110)); m *= per * 110 / m >= 5 ? 5 : per * 110 / m >= 2 ? 2 : 1; this.scale.style.width = m / per + 'px'; this.scale.textContent = m >= 1000 ? m / 1000 + ' km' : m + ' m';
  }
  /* Old tiles stay underneath until every new one has arrived. */
  sweep() { const all = [...this.want || []].every(k => this.img.get(k)?.ok); for (const [k, t] of this.img) if (!this.want.has(k) && (all || this.img.size > 220)) { t.i.remove(); this.img.delete(k); } }
  resize() { this.draw(); } remove() { this.dead = true; cancelAnimationFrame(this.anim); this.ro.disconnect(); this.el.replaceChildren(); this.el.classList.remove('tm'); }
}
