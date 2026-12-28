// Joins src/ into one file you can open or upload anywhere: node build.mjs
import fs from 'fs';
const r = f => fs.readFileSync(new URL('src/' + f, import.meta.url), 'utf8');
const kit = JSON.parse(fs.readFileSync(new URL('photos/machines.json', import.meta.url), 'utf8'));
const js = `const KIT = ${JSON.stringify(Object.keys(kit))};\n` + ['purify.js', 'match.js', 'map.js', 'routes.js', 'data.js', 'core.js', 'app.js', 'gate.js', 'manage.js', 'tiles.js', 'live.js', 'pump.js', 'check.js', 'protect.js'].map(r).join('\n;\n').replace(/<\/script/gi, '<\\/script');
// Photographs go in as CSS, so each one is stored once however often it is shown.
const b64 = f => 'data:image/webp;base64,' + fs.readFileSync(new URL('photos/' + f, import.meta.url)).toString('base64');
const meta = JSON.parse(fs.readFileSync(new URL('photos/photos.json', import.meta.url), 'utf8'));
const photos = `:root{--yard:url(${b64('yard.webp')});--pumpyard:url(${b64('pumpyard.webp')})}` + Object.entries(kit).map(([n, m]) => `.ph-${n}{aspect-ratio:${m.ar};background-image:url(${b64(n + '.webp')})}`).join('') + Object.entries(meta).map(([n, m]) => `.ph-${n}{aspect-ratio:${m.ar};background-image:url(${b64(n + '.webp')})}.ph-${n} .tint{-webkit-mask-image:url(${b64(n + '-paint.webp')});mask-image:url(${b64(n + '-paint.webp')})}.ph-${n} .np{left:${m.plate[0]}%;top:${m.plate[1]}%;width:${m.plate[2]}%;height:${m.plate[3]}%;transform:skewY(${m.plate[4]}deg);font-size:${(m.plate[2] * 0.165).toFixed(2)}cqw}.ph-${n} .a{left:${m.lamps[0][0]}%;top:${m.lamps[0][1]}%}.ph-${n} .b{left:${m.lamps[1][0]}%;top:${m.lamps[1][1]}%}`).join('');
// Portraits of the made-up sample staff.
const faces = fs.readdirSync(new URL('photos/faces/', import.meta.url)).map(f => `.fc-${f.slice(0, 3)}{background-image:url(${b64('faces/' + f)})}`).join('');
// The map library waits in the page as text and only runs when a map is first shown.
const ml = f => fs.readFileSync(new URL('vendor/maplibre/' + f, import.meta.url), 'utf8');
const html = r('shell.html').replace('/*MAPLIB*/', () => ml('maplibre-gl.js').replace(/<\/script/gi, '<\\/script')).replace('/*CSS*/', () => r('fonts.css') + r('base.css') + r('app.css') + r('look.css') + ml('maplibre-gl.css') + r('live.css') + r('pump.css') + r('check.css') + photos + faces).replace('/*JS*/', () => js);
fs.writeFileSync(new URL('index.html', import.meta.url), html);
console.log('index.html', Math.round(html.length / 1024) + ' KB');

// Files that let phones install it as an app once it is hosted over https.
const put = (f, s) => fs.writeFileSync(new URL(f, import.meta.url), s);
put('manifest.webmanifest', JSON.stringify({ name: 'Fuel Invoice Check', short_name: 'Fuel Check', description: 'Concept for Tekfen Construction. Sample data.', start_url: './#/overview', scope: './', display: 'standalone', background_color: '#0F2A30', theme_color: '#0F2A30', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 2));
put('sw.js', `// Uses the network when there is one, and the saved copy when there is not.
const C = 'fuel-check-${Date.now()}', F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fuel-check-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))); });
`);
