// Regression checks of the engine in a real browser, without the network: every outside host is
// blocked and the satellites are synthetic, so the result does not depend on the hour, the load
// at CDS or a rate limit. It needs a GPU: drawn in software the camera is not where it should be
// when the checks look, so this stays out of CI. `npm run build && npm run test:engine [name,name]`
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const SITE = resolve(process.env.SITE || join(import.meta.dirname, '..', 'site'));   // SITE=… compares another build
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
const server = createServer((req, res) => {
  const p = join(SITE, decodeURIComponent((req.url || '/').split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(SITE) || !existsSync(p) || !statSync(p).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', TYPES[extname(p)] || 'application/octet-stream'); createReadStream(p).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl-egl'] });

// 200 satellites on ISS-like orbits, elements of today
const now = new Date(), doy = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5 + now.getUTCHours() / 24;
const TLE = Array.from({ length: 200 }, (_, i) => { const id = 40000 + i, deg = x => (x % 360).toFixed(4).padStart(8);
  return `SAT ${i}\n1 ${id}U 98067A   ${String(now.getUTCFullYear() % 100).padStart(2, '0')}${doy.toFixed(8).padStart(12, '0')}  .00001000  00000-0  10000-4 0  9990\n2 ${id}  51.6400 ${deg(i * 1.7)} 0001000 ${deg(i * 7)} ${deg(i * 31)} 15.50000000 10000`; }).join('\n');

const wait = ms => new Promise(r => setTimeout(r, ms));
const fails = [], notes = [];
const ok = (c, what) => (c ? notes : fails).push((c ? 'ok   ' : 'FAIL ') + what);
async function open({ hash = '', tle, ctx, route } = {}) {
  const c = await browser.newContext({ viewport: { width: 1000, height: 700 }, ...ctx }), p = await c.newPage();
  p.on('pageerror', e => ok(false, 'page error: ' + e.message.slice(0, 160)));
  await p.route(u => !u.href.startsWith(BASE), r => tle && r.request().url().includes('celestrak')
    ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: TLE }) : r.abort());
  if (route) await route(p);
  await p.goto(`${BASE}/index.html${hash ? '#' + hash : ''}`);
  await p.waitForFunction(() => window.__kuapi && location.hash.includes('v1_') && window.__ku.gaiaRaw, null, { timeout: 60000 });
  return p;
}
const api = (p, f, ...a) => p.evaluate(([f, a]) => { window.__kuapi[f](...a); }, [f, a]);
const cam = p => p.evaluate(() => window.__kuapi.getCam());
// the camera eases: wait until it stands
async function settled(p) { let last = ''; for (let i = 0; i < 80; i++) { await wait(250); const c = await cam(p), k = JSON.stringify([c.camZ.toPrecision(4), c.ctr.map(x => x.toPrecision(5))]); if (k === last) return c; last = k; } return cam(p); }
const len = v => Math.hypot(...v), KM = 3.0857e13;

const T = {
  async idle() {
    const p = await open({ tle: true }); await api(p, 'doSearch', 'ISS'); await settled(p); await wait(1500);
    const n = await p.evaluate(() => window.__ku.live.sats.length);
    await api(p, 'prof', true); await wait(3000); const f = await p.evaluate(() => window.__kuapi.prof(false).frames);
    ok(n === 200 && f >= 2 && f <= 60, `satellites keep moving without rendering at full rate (${f} frames in 3 s with ${n} satellites; it stood still or ran at 60 fps)`);
  },
  async clock() {
    const p = await open(); const jd = () => p.evaluate(() => { window.__kuapi.renderNow(); return window.__ku.bodyWorld('Earth'); });
    await api(p, 'enterSolar'); await wait(500); const a = await jd(); await wait(5000); const b = await jd(), km = len(a.map((x, i) => x - b[i])) * KM;
    ok(km > 60 && km < 600, `the map's clock runs: the Earth moved ${km.toFixed(0)} km in 5 s (30 km/s; it stood at the time of loading)`);
  },
  async reset() {
    const p = await open(); await api(p, 'setToggle', 't-real', false); await api(p, 'doSearch', 'Sirius'); await settled(p);
    await api(p, 'reset'); const c = await settled(p);
    ok(c.real && len(c.ctr) < c.camZ * 1e-3 && Math.abs(c.camZ / 3e-4 - 1) < 0.01, `Reset from the compact view at Sirius ends at the Sun (${len(c.ctr).toExponential(1)} pc off, framing ${c.camZ.toExponential(2)} pc)`);
  },
  async unlock() {
    const p = await open(); await api(p, 'doSearch', 'Jupiter'); await wait(500); await api(p, 'lock'); const a = await settled(p); await api(p, 'enterSolar'); const c = await settled(p);
    ok(len(a.ctr) > 2e-5 && len(c.ctr) < 1e-7, `"solar system" releases a lock on Jupiter (centre ${(len(a.ctr) / 4.848e-6).toFixed(1)} AU → ${(len(c.ctr) / 4.848e-6).toFixed(3)} AU)`);
  },
  async telescope() {
    const p = await open(); await api(p, 'setToggle', 't-real', false); await api(p, 'doSearch', 'Earth'); await wait(400); await api(p, 'lock'); const a = await settled(p);
    await api(p, 'skyView', true); await wait(500); await api(p, 'skyView', false); const b = await settled(p);
    ok(!b.real && Math.abs(b.camZ / a.camZ - 1) < 0.01 && len(a.ctr.map((x, i) => x - b.ctr[i])) < 0.01, `the telescope hands back the compact view it was opened from (framing ${a.camZ.toFixed(3)} → ${b.camZ.toFixed(3)})`);
    // searching in the telescope turns it, whatever is searched
    for (const [q, ra, dec] of [['Orion Nebula', 83.82, -5.39], ['Vega', 279.23, 38.78], ['Mars', null, null]]) {
      await api(p, 'skyView', true); await api(p, 'doSearch', q); await settled(p); let f, last = ''; for (let i = 0; i < 60; i++) { await wait(200); f = await p.evaluate(() => window.__ku.fieldCentre()); const k = f[0].toFixed(3) + f[1].toFixed(3); if (k === last) break; last = k; }
      const c = await cam(p);
      let want = [ra, dec]; if (ra === null) { const m = await p.evaluate(() => window.__ku.bodyWorld('Mars')), l = len(m); want = [(Math.atan2(m[1], m[0]) * 57.29578 + 360) % 360, Math.asin(m[2] / l) * 57.29578]; }
      ok(len(c.ctr) < 1e-9 && c.camZ < 1e-6 && Math.abs(f[0] - want[0]) < 0.6 && Math.abs(f[1] - want[1]) < 0.6, `telescope search "${q}" turns to ${f[0].toFixed(1)}, ${f[1].toFixed(1)} and stays at the Sun`);
    }
  },
  async keyboard() {
    const p = await open(); await api(p, 'enterSolar'); const a = await settled(p);
    const r = await p.evaluate(() => ['r', 'f', 's', 'd'].map(k => { const e = new KeyboardEvent('keydown', { key: k, ctrlKey: true, bubbles: true, cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; }));
    await p.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' })); window.dispatchEvent(new Event('blur')); });
    await wait(1000); const b = await cam(p);
    ok(r.every(x => !x) && len(a.tgtCtr.map((x, i) => x - b.tgtCtr[i])) < 1e-6, 'Ctrl+R/F/S/D stay with the browser, and a key held while the window loses focus does not fly on');
  },
  async pinch() {
    const p = await open({ ctx: { hasTouch: true, isMobile: true, viewport: { width: 412, height: 860 } } }); await api(p, 'doSearch', 'Earth'); await settled(p);
    const st = () => p.evaluate(() => [window.__kuapi.getS().pinned?.n, window.__kuapi.getCam().tgt]); const a = await st();
    const c = await p.context().newCDPSession(p), t = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), y = 250;
    await t('touchStart', [{ x: 120, y, id: 0 }]); await t('touchStart', [{ x: 120, y, id: 0 }, { x: 290, y, id: 1 }]);
    for (let i = 1; i <= 6; i++) await t('touchMove', [{ x: 120 - i * 8, y, id: 0 }, { x: 290 + i * 8, y, id: 1 }]);
    await t('touchEnd', []); await wait(400); const b = await st();
    ok(a[0] === 'Earth' && b[0] === 'Earth' && b[1] < a[1] * 0.9, `a pinch zooms and keeps the selection (${a[0]} → ${b[0]}, framing ×${(b[1] / a[1]).toFixed(2)})`);
  },
  async stars() {
    const p = await open({ hash: 'v1_0.5_-0.5_3e1_0_0_0_1_0_zzzzzz' }); await wait(1500);
    // every star the 2D pass places can be picked; in real scale it used to be 2 of 11,604
    const n = await p.evaluate(async () => { for (const s of window.__ku.hyg) s._sx = undefined; window.__ku.redraw(); await new Promise(r => setTimeout(r, 500)); return window.__ku.hyg.filter(s => s._sx !== undefined).length; });
    ok(n > 300, `naked-eye stars can be picked in real scale (${n} on screen at 30 pc)`);
    const r = await p.evaluate(async () => { const cv = document.getElementById('sky'), S = window.__kuapi.getS(); cv.setPointerCapture = () => {}; const ms = []; let hits = 0;
      for (const t of ['t-hyg', 't-gal', 't-dso', 't-psr', 't-oclu', 't-mw']) window.__kuapi.setToggle(t, false); for (const f of window.__kuapi.facList()) window.__kuapi.toggleFac(f.k);   // nothing but the clouds under the cursor
      await new Promise(r => setTimeout(r, 300));
      for (let i = 0; i < 6; i++) { const m = { clientX: 420 + i * 31, clientY: 300 + i * 17, pointerId: 1, bubbles: true }; cv.dispatchEvent(new PointerEvent('pointerdown', m)); const t = performance.now(); cv.dispatchEvent(new PointerEvent('pointerup', m)); const d = performance.now() - t; if (S.pinned?.gpick) { hits++; ms.push(d); } }
      return { ms: Math.min(...ms) /* the least disturbed by whatever else the computer does */, hits, n: window.__ku.gaiaRaw.length / 8 }; });
    ok(r.hits >= 3 && r.ms > 1 && r.ms < 120, `a click searches ${r.n.toLocaleString('en-US')} Gaia stars in ${r.ms.toFixed(0)} ms (${r.hits} of 6 clicks hit one)`);
    const q = await p.waitForFunction(() => window.__kuapi.getS().pinned?.ruwe !== undefined, null, { timeout: 30000 }).then(() => true, () => false);
    ok(q, 'the quality file is fetched for the first Gaia card and fills it in');
  },
  async ghosts() {
    // the deep-sky layers are not drawn in the solar system or the telescope: clicking where they were must not find them
    const p = await open(); await p.evaluate(() => { for (const t of ['t-gaia', 't-hyg', 't-gal', 't-mw', 't-belt']) window.__kuapi.setToggle(t, false); window.__kuapi.flyToScale(300); }); await settled(p);
    const click = pts => p.evaluate(pts => { const cv = document.getElementById('sky'), S = window.__kuapi.getS(), hit = []; cv.setPointerCapture = () => {};
      for (const [x, y] of pts) { S.pinned = null; const m = { clientX: x, clientY: y, pointerId: 1, bubbles: true }; cv.dispatchEvent(new PointerEvent('pointerdown', m)); cv.dispatchEvent(new PointerEvent('pointerup', m)); const o = S.pinned; if (o && o._dir && !o.h) hit.push([x, y, o.n]); } return hit; }, pts);
    const grid = []; for (let x = 300; x < 880; x += 30) for (let y = 90; y < 660; y += 30) if (Math.hypot(x - 500, y - 350) > 90) grid.push([x, y]);
    const seen = await click(grid); await api(p, 'enterSolar'); await settled(p); const r = await click(seen);
    ok(seen.length >= 10 && r.length === 0, `deep-sky objects that are not drawn cannot be picked (${seen.length} found among the stars, ${r.length} of them still in the solar system${r.length ? ': ' + r[0][2] : ''})`);
  },
  async lightcurve() {
    // a TESS sector as MAST would send it, 3.3-day transits of 1 %: search, FITS parser, worker, fold
    const n = 18000, rec = 20, card = (k, v) => `${k.padEnd(8)}= ${(typeof v === 'string' ? `'${v}'` : v === true ? 'T' : String(v)).padStart(20)}`.padEnd(80), pad = (b, c) => Buffer.concat([b, Buffer.alloc((2880 - b.length % 2880) % 2880, c)]);
    const head = cards => pad(Buffer.from(cards.map(([k, v]) => card(k, v)).join('') + 'END'.padEnd(80)), ' ');
    const body = Buffer.alloc(n * rec); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const t = 1000 + i * 27 / n, inT = ((t - 1000.8 + 3.3) % 3.3) < 0.12; body.writeDoubleBE(t, i * rec); body.writeFloatBE(1e4 * (1 - (inT ? 0.01 : 0) + (rnd() + rnd() + rnd() - 1.5) * 0.002), i * rec + 8); body.writeFloatBE(10, i * rec + 12); body.writeInt32BE(0, i * rec + 16); }
    const fits = Buffer.concat([head([['SIMPLE', true], ['BITPIX', 8], ['NAXIS', 0], ['EXTEND', true]]), head([['XTENSION', 'BINTABLE'], ['BITPIX', 8], ['NAXIS', 2], ['NAXIS1', rec], ['NAXIS2', n], ['PCOUNT', 0], ['GCOUNT', 1], ['TFIELDS', 4],
      ['TTYPE1', 'TIME'], ['TFORM1', 'D'], ['TTYPE2', 'PDCSAP_FLUX'], ['TFORM2', 'E'], ['TTYPE3', 'PDCSAP_FLUX_ERR'], ['TFORM3', 'E'], ['TTYPE4', 'QUALITY'], ['TFORM4', 'J'], ['EXTNAME', 'LIGHTCURVE'], ['OBJECT', 'TEST'], ['BJDREFI', 2457000]]), pad(body, 0)]);
    const id = 'tess2019006130736-s0007-0000000012345678-0131-s', cors = { 'access-control-allow-origin': '*' };
    const p = await open({ route: async p => {
      await p.route(/mast\.stsci\.edu/, r => r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ status: 'COMPLETE', data: decodeURIComponent(r.request().url()).includes('Caom.Products') ? [{ dataURI: `mast:TESS/product/${id}_lc.fits`, size: fits.length }] : [{ obsid: 1, obs_id: id, target_name: '12345678', t_min: 58490, t_max: 58517, obs_collection: 'TESS', sequence_number: 7, t_exptime: 120 }] }) }));
      await p.route(/stpubdata/, r => r.fulfill({ status: 200, headers: cors, body: fits })); } });
    await api(p, 'doSearch', 'Sirius'); await wait(500);
    const r = await p.evaluate(async () => { const A = window.__kuapi, n = await A.lcSearch(), d = await A.lcLoad(0); let block = 0, last = performance.now(), run = true; const tick = () => { const t = performance.now(); block = Math.max(block, t - last); last = t; if (run) setTimeout(tick, 5); }; tick();
      const t0 = performance.now(), a = await A.lcAnalyse(); run = false; return { n, pts: d && d.n, period: a?.bls?.period, depth: a?.bls?.depth, ms: performance.now() - t0, block }; });
    ok(r.n === 1 && r.pts === n && Math.abs(r.period - 3.3) < 0.01 && Math.abs(r.depth - 0.01) < 0.002 && r.block < r.ms / 2, `the light curve finds the transit (${r.period?.toFixed(4)} d, depth ${(r.depth * 100).toFixed(2)} %) in ${(r.ms / 1000).toFixed(1)} s while the page stays responsive (longest pause ${r.block.toFixed(0)} ms)`);
  },
  async files() {
    const urls = [], log = p => { p.on('request', r => { const m = r.url().match(/data\/(\w+)\.bin/); if (m) urls.push(m[1]); }); };
    const p = await open({ route: log }); await p.waitForFunction(() => window.__ku.gaiaPm, null, { timeout: 60000 }); await wait(500);
    ok(urls.includes('gaiabig') && !urls.includes('gaia') && !urls.includes('gaiabig_q') && !urls.includes('quasars'), `the start fetches each cloud once, and the quality file not at all (${urls.join(', ')})`);
    urls.length = 0;
    const m = await open({ route: async p => { log(p); await p.route(/gaiabig\.bin/, r => r.fulfill({ status: 404 })); } }); await m.waitForFunction(() => window.__ku.gaiaPm, null, { timeout: 60000 });
    const r = await m.evaluate(() => [window.__ku.gaiaRange, window.__ku.gaiaRaw.length / 8, window.__ku.gaiaPm.length / 4]);
    ok(r[0] === 100 && r[1] === r[2] && urls.includes('gaia_pm') && !urls.includes('gaiabig_pm'), `without the big file the small set stands in, with its own proper motions (${r.join(', ')})`);
  },
  async context() {
    const p = await open(); await wait(1500);
    const lit = () => p.evaluate(() => { window.__kuapi.renderNow(); const g = document.getElementById('gl').getContext('webgl2'), w = g.drawingBufferWidth, h = g.drawingBufferHeight, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] > 20) n++; return n; });
    await p.evaluate(() => window.__kuapi.flyToScale(100)); await settled(p); const a = await lit();
    await p.evaluate(async () => { const x = document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise(r => setTimeout(r, 500)); x.restoreContext(); await new Promise(r => setTimeout(r, 1500)); });
    const b = await lit(); ok(a > 1000 && Math.abs(b / a - 1) < 0.1, `after a GPU reset the clouds are back (${a} → ${b} lit pixels)`);
  },
  async share() {
    const p = await open(); await api(p, 'doSearch', 'Mars'); await wait(400); await api(p, 'lock'); await p.evaluate(() => window.__kuapi.flyToScale(2e-7)); await wait(300); await api(p, 'doSearch', 'Mars'); await api(p, 'lock');
    await p.evaluate(() => { window.__kuapi.setToggle('t-sat', false); window.__kuapi.timeline.set(20); }); await settled(p);
    const url = await p.evaluate(() => window.__kuapi.share()), st = q => q.evaluate(() => ({ sat: window.__kuapi.readToggles()['t-sat'], met: window.__kuapi.readToggles()['t-met'], d: window.__kuapi.getS().tOffsetDays, c: window.__kuapi.getCam(), m: window.__ku.bodyWorld('Mars') }));
    const a = await st(p), q = await open({ hash: url.split('#')[1] }); await settled(q); const b = await st(q), off = len(b.c.ctr.map((x, i) => x - b.m[i])) * KM;
    ok(b.sat === false && b.met === a.met && Math.abs(a.d - b.d) < 0.01 && off < 5000, `a shared link keeps the lock on Mars (${off.toFixed(0)} km off), the date (${b.d.toFixed(2)} d) and the later layers`);
    const o = await open({ hash: 'v1_0.5000_-0.5000_3.0000e-4_0.0000e+0_0.0000e+0_0.0000e+0_1_0_0' }), os = await st(o);
    ok(os.sat && os.met, 'an old link leaves the layers it does not know as they are');
    const x = await open({ hash: 'v1_a_b_NaN_0_0_0_1_0_0' }), c = await cam(x);
    ok(c.camZ > 0 && isFinite(len(c.ctr)), 'a damaged link opens the start view');
  },
  async moons() {
    const p = await open(), got = [];
    for (const q of ['Moon', 'Europa', 'Titan', 'Charon']) { await api(p, 'doSearch', q); await settled(p); await wait(300);
      got.push(await p.evaluate(q => { const S = window.__kuapi.getS(), it = (window.__solarProj || []).find(x => x.o === S.pinned); return S.pinned?.n === q && S.pinned.kind === 'Moon' && it && it.x > 50 && it.x < 950 && it.y > 30 && it.y < 670 ? q : `!${q}`; }, q)); }
    ok(got.every(x => x[0] !== '!'), `the search finds the moons it suggests and frames them (${got.join(', ')})`);
  },
  async card() {
    const p = await open(); await api(p, 'doSearch', 'Gliese 710'); await wait(800);
    const text = () => p.evaluate(() => document.getElementById('info').textContent); const a = await text();
    await p.evaluate(() => window.__kuapi.timeline.set(866)); await wait(800); const b = await text(); await p.evaluate(() => window.__kuapi.timeline.now()); await wait(800); const c = await text();
    ok(/Apparent place/.test(a) && b !== a && !/Apparent place/.test(b) && c.replace(/\d\d:\d\d UT/, '') === a.replace(/\d\d:\d\d UT/, ''), "the card follows the map's date: rewritten at +1.3 Myr (no apparent place there), and as before when back today");
  },
  async place() {
    // the apparent place is the view from the Earth: compare with the direction Earth → body
    const p = await open(), row = async q => { await api(p, 'doSearch', q); await p.waitForFunction(q => document.getElementById('info')?.textContent.trim().startsWith(q), q, { timeout: 8000 }); return p.evaluate(() => (document.getElementById('info').textContent.match(/Apparent place\s*(\d+)h(\d+)m([\d.]+)s ([+−])(\d+)°(\d+)/) || [/Apparent place/.test(document.getElementById('info').textContent) ? 'broken' : null])); };
    const bad = []; for (const q of ['Earth', 'ISS']) { const r = await row(q); if (r[0]) bad.push(q); }
    ok(!bad.length, `no apparent place for what has none from the Earth's centre (Earth, ISS${bad.length ? '; shown for ' + bad : ''})`);
    const m = await row('Moon'), j = await row('Jupiter'), e = await p.evaluate(() => ['Jupiter', 'Earth'].map(n => window.__ku.bodyWorld(n))), d = e[0].map((x, i) => x - e[1][i]), ra = (Math.atan2(d[1], d[0]) * 57.29578 + 360) % 360, got = (+j[1] + j[2] / 60 + j[3] / 3600) * 15;
    ok(m[1] !== undefined && Math.abs(((got - ra + 540) % 360) - 180) < 0.7, `the Moon has a place, and Jupiter's is seen from the Earth (α ${got.toFixed(2)}° of date, ${ra.toFixed(2)}° J2000)`);
  },
  async imports() {
    const p = await open(); const r = await p.evaluate(() => { window.__kuapi.importUser('RAJ2000,DEJ2000,rgeo,b_rgeo,B_rgeo\n10,20,210,200,222\n89.99999,-0.00001,210,200,222\n', 'x.csv'); const [a] = window.__ku.user.rows; return [a.dlo, a.dhi]; });
    ok(r[0] === 200 && r[1] === 222, `VizieR's b_rgeo and B_rgeo are the lower and the upper bound (${r.join(' – ')} pc)`);
    await api(p, 'doSearch', 'Sirius'); await wait(600);
    ok(await p.evaluate(() => !/60\.0s|60″/.test(document.getElementById('info').textContent)), 'no 60 seconds in a coordinate');
  },
};

const only = (process.argv[2] || '').split(',').filter(Boolean), queue = Object.entries(T).filter(([k]) => !only.length || only.includes(k));
const run = async ([k, f]) => { const t = performance.now(); try { await f(); } catch (e) { ok(false, `${k}: ${e.message.slice(0, 200)}`); } console.log(`${k}: ${((performance.now() - t) / 1000).toFixed(1)} s`); };
for (const k of ['stars', 'lightcurve']) { const i = queue.findIndex(q => q[0] === k); if (i >= 0) await run(queue.splice(i, 1)[0]); }   // these measure time: alone
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await run(queue.shift()); }));
await browser.close(); server.close();
console.log(notes.concat(fails).join('\n'));
if (fails.length) { console.log(`\n${fails.length} engine checks failed`); process.exit(1); }
console.log(`\nall ${notes.length} engine checks passed`);
