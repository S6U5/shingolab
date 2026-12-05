/* ShingoLab background — 点と線 / 星座 / 文字の雨 ほか
 * 使い方:
 *   <canvas id="bg" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:.72" aria-hidden="true"></canvas>
 *   <script src="shingolab-bg.js"></script>
 *   <script>
 *     const bg = ShingolabBg(document.getElementById('bg'), {
 *       theme: () => document.documentElement.dataset.theme === 'dark' ? 'night' : 'paper', // 'paper' | 'night'
 *       day: 'letters',      // 昼: letters | letters3d | graph | figures | agents | neural | attention | flow | rain | flock | branch | circuit | network | orbits | chart | type | halftone | contour | columns
 *       season: 'auto',      // 夜の星座: auto(今の季節・日本) | random | winter | spring | summer | autumn
 *       view: 'home',        // 'home' | 'article'（article では文字の雨が止まり words が余白に静止）
 *       words: [],           // 記事のタイトル・見出し（article 時）
 *       slug: '',            // 記事ごとに配置を固定するキー
 *       keepOut: () => {     // 文字を避ける領域（ヒーロー文言）。不要なら省略
 *         const r = document.querySelector('.hero-copy').getBoundingClientRect();
 *         return { x: r.left + r.width / 2, y: r.top + r.height / 2, rx: r.width / 2 + 40, ry: r.height / 2 + 30 };
 *       },
 *       pointerReact: true, nodeCount: 48,
 *     });
 *     bg.update({ view: 'article', words: ['タイトル', '見出し'], slug: 'post-1' }); // SPA 遷移時
 *     bg.restart();  // theme / day / season を変えたあと
 *     bg.destroy();
 *   </script>
 * 色は <html> の CSS 変数 --color-text / --color-accent / --color-accent-2 / --color-bg を読みます（無ければ既定値）。
 * prefers-reduced-motion では動きを止めます。
 */
(function (global) {
// Real constellation figures. Stars as [RA hours, Dec degrees] (J2000, rounded); lines index into each star list.
// Grouped by the season they stand in Japan's evening sky (about 21:00, mid-latitude north). `at` is the layout seat on the canvas.
const CONSTELLATIONS = {
  Orion: { stars: [[5.919, 7.41], [5.242, -8.20], [5.419, 6.35], [5.796, -9.67], [5.679, -1.94], [5.604, -1.20], [5.533, -0.30], [5.585, 9.93]], mag: [0.4, 0.1, 1.6, 2.1, 1.7, 1.7, 2.2, 3.4], lines: [[0, 4], [4, 5], [5, 6], [6, 2], [2, 7], [7, 0], [4, 3], [6, 1], [1, 3]] },
  Gemini: { stars: [[7.755, 28.03], [7.577, 31.89], [6.629, 16.40], [7.335, 21.98], [6.732, 25.13], [6.383, 22.51]], mag: [1.1, 1.6, 1.9, 3.5, 3.0, 2.9], lines: [[1, 4], [4, 5], [0, 3], [3, 2], [3, 4]] },
  'Canis Major': { stars: [[6.752, -16.72], [6.378, -17.96], [6.977, -28.97], [7.140, -26.39], [7.402, -29.30]], mag: [-1.5, 2.0, 1.5, 1.8, 2.5], lines: [[0, 1], [0, 3], [3, 2], [3, 4]] },
  Auriga: { stars: [[5.278, 46.00], [5.992, 44.95], [5.995, 37.21], [4.950, 33.17], [5.438, 28.61], [5.032, 43.82]], mag: [0.1, 1.9, 2.6, 2.7, 1.7, 3.0], lines: [[0, 1], [1, 2], [2, 4], [4, 3], [3, 5], [5, 0]] },
  Leo: { stars: [[10.140, 11.97], [11.818, 14.57], [10.333, 19.84], [11.235, 20.52], [11.237, 15.43], [10.278, 23.42], [9.764, 23.77], [10.122, 16.76]], mag: [1.4, 2.1, 2.0, 2.6, 3.3, 3.4, 3.0, 3.5], lines: [[0, 7], [7, 2], [2, 5], [5, 6], [2, 3], [3, 1], [1, 4], [4, 0]] },
  'Ursa Major': { stars: [[11.062, 61.75], [11.031, 56.38], [11.897, 53.69], [12.257, 57.03], [12.900, 55.96], [13.399, 54.93], [13.792, 49.31]], mag: [1.8, 2.4, 2.4, 3.3, 1.8, 2.2, 1.9], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]] },
  Boötes: { stars: [[14.261, 19.18], [14.750, 27.07], [13.912, 18.40], [14.535, 38.31], [15.032, 40.39], [15.258, 33.31], [14.530, 30.37]], mag: [0.0, 2.4, 2.7, 2.7, 3.5, 3.5, 3.6], lines: [[0, 1], [1, 5], [5, 4], [4, 3], [3, 6], [6, 0], [0, 2]] },
  Cygnus: { stars: [[20.690, 45.28], [20.371, 40.26], [20.770, 33.97], [19.750, 45.13], [19.512, 27.96]], mag: [1.3, 2.2, 2.5, 2.9, 3.1], lines: [[0, 1], [1, 4], [3, 1], [1, 2]] },
  Lyra: { stars: [[18.616, 38.78], [18.835, 33.36], [18.982, 32.69], [18.908, 36.90], [18.746, 37.61]], mag: [0.0, 3.5, 3.2, 4.3, 4.4], lines: [[0, 4], [4, 1], [1, 2], [2, 3], [3, 4]] },
  Aquila: { stars: [[19.846, 8.87], [19.771, 10.61], [19.921, 6.41]], mag: [0.8, 2.7, 3.7], lines: [[1, 0], [0, 2]] },
  Scorpius: { stars: [[16.490, -26.43], [16.091, -19.81], [16.006, -22.62], [15.981, -26.11], [16.599, -28.22], [16.836, -34.29], [16.864, -38.05], [16.910, -42.36], [17.203, -43.24], [17.622, -43.00], [17.793, -40.13], [17.708, -39.03], [17.560, -37.10], [17.513, -37.30]], mag: [1.0, 2.6, 2.3, 2.9, 2.8, 2.3, 3.0, 3.6, 3.3, 1.9, 3.0, 2.4, 1.6, 2.7], lines: [[1, 2], [2, 3], [2, 0], [0, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]] },
  Cassiopeia: { stars: [[0.153, 59.15], [0.675, 56.54], [0.945, 60.72], [1.430, 60.24], [1.907, 63.67]], mag: [2.3, 2.2, 2.2, 2.7, 3.4], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  Pegasus: { stars: [[23.079, 15.21], [23.063, 28.08], [0.220, 15.18], [0.140, 29.09], [21.736, 9.88], [22.691, 10.83], [22.717, 30.22]], mag: [2.5, 2.4, 2.8, 2.1, 2.4, 3.4, 2.9], lines: [[0, 1], [1, 3], [3, 2], [2, 0], [0, 5], [5, 4], [1, 6]] },
  Andromeda: { stars: [[0.140, 29.09], [1.162, 35.62], [2.065, 42.33], [0.655, 30.86]], mag: [2.1, 2.1, 2.1, 3.3], lines: [[0, 3], [3, 1], [1, 2]] },
  Cepheus: { stars: [[21.310, 62.59], [21.478, 70.56], [23.656, 77.63], [22.181, 58.20], [22.828, 66.20]], mag: [2.5, 3.2, 3.2, 3.4, 3.5], lines: [[0, 1], [1, 2], [2, 4], [4, 3], [3, 0]] },
  // [shingolab] 実際の空では天球をひととおり覆う必要があるので、主要な星座を足した
  Taurus: { stars: [[4.599, 16.51], [5.438, 28.61], [5.628, 21.14], [4.478, 15.87], [4.330, 15.63], [4.477, 19.18]], mag: [0.9, 1.7, 3.0, 3.4, 3.7, 3.5], lines: [[4, 5], [5, 0], [4, 3], [3, 0], [0, 2], [5, 1]] },
  'Canis Minor': { stars: [[7.655, 5.23], [7.453, 8.29]], mag: [0.3, 2.9], lines: [[0, 1]] },
  Perseus: { stars: [[3.405, 49.86], [3.136, 40.96], [3.902, 31.88], [3.964, 40.01], [3.080, 53.51], [3.715, 47.79]], mag: [1.8, 2.1, 2.9, 2.9, 2.9, 3.0], lines: [[4, 0], [0, 5], [5, 3], [3, 2], [0, 1]] },
  Virgo: { stars: [[13.420, -11.16], [12.694, -1.45], [13.036, 10.96], [13.578, -0.60], [12.927, 3.40]], mag: [1.0, 2.7, 2.9, 3.4, 3.4], lines: [[0, 3], [3, 4], [4, 1], [4, 2]] },
  Corvus: { stars: [[12.263, -17.54], [12.573, -23.40], [12.498, -16.52], [12.169, -22.62]], mag: [2.6, 2.7, 3.0, 3.0], lines: [[0, 2], [2, 1], [1, 3], [3, 0]] },
  'Corona Borealis': { stars: [[15.578, 26.72], [15.464, 29.11], [15.712, 26.30], [15.549, 31.36], [15.960, 26.88], [16.024, 29.85]], mag: [2.2, 3.7, 3.8, 4.1, 4.2, 5.0], lines: [[3, 1], [1, 0], [0, 2], [2, 4], [4, 5]] },
  Sagittarius: { stars: [[18.403, -34.39], [18.921, -26.30], [19.044, -29.88], [18.350, -29.83], [18.466, -25.42], [18.761, -26.99], [19.116, -27.67]], mag: [1.9, 2.1, 2.6, 2.7, 2.8, 3.2, 3.3], lines: [[3, 0], [0, 2], [2, 6], [6, 1], [1, 5], [5, 3], [5, 4], [4, 3]] },
  Delphinus: { stars: [[20.661, 15.91], [20.626, 14.60], [20.778, 16.12], [20.725, 15.08], [20.554, 11.30]], mag: [3.8, 3.6, 4.3, 4.4, 4.0], lines: [[0, 1], [1, 3], [3, 2], [2, 0], [1, 4]] },
};
const SEASONS = {
  winter: [['Orion', .24, .60, 1.0], ['Gemini', .50, .30, 1.0], ['Canis Major', .58, .82, .9], ['Auriga', .82, .24, .8]],
  spring: [['Leo', .30, .62, .8], ['Ursa Major', .22, .18, .7], ['Boötes', .72, .40, .8]],
  summer: [['Cygnus', .66, .34, .8], ['Lyra', .40, .28, 1.3], ['Aquila', .56, .74, 1.0], ['Scorpius', .18, .72, .7]],
  autumn: [['Cassiopeia', .26, .18, .9], ['Pegasus', .70, .58, .75], ['Andromeda', .38, .46, .9], ['Cepheus', .84, .16, .7]],
};
const seasonNow = () => { const m = new Date().getMonth() + 1; return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn'; };
// [shingolab] --- 実際の空 -------------------------------------------------
// 観測地と時刻から、その瞬間に星が空のどこにあるかを出す。既定の観測地は東京。
const OBSERVER = { lat: 35.681, lon: 139.767 };
/** 星空は夜のもの。夜のうちは今この瞬間の空、昼はその日の 21 時の空を描く */
const skyTime = () => {
  const d = new Date();
  if (d.getHours() >= 18 || d.getHours() < 5) return d.getTime();
  d.setHours(21, 0, 0, 0);
  return d.getTime();
};
const DEG = Math.PI / 180;
const clamp1 = v => Math.max(-1, Math.min(1, v));
/** ユリウス日 */
const julian = ms => ms / 86400000 + 2440587.5;
/** グリニッジ平均恒星時（度） */
const gmstDeg = ms => {
  const d = julian(ms) - 2451545, T = d / 36525;
  return ((280.46061837 + 360.98564736629 * d + T * T * (0.000387933 - T / 38710000)) % 360 + 360) % 360;
};
/** 赤経(時)・赤緯(度) → 高度・方位（方位は北 0 度から東回り） */
const altAz = (raH, decDeg, lstDeg, latDeg) => {
  const H = (lstDeg - raH * 15) * DEG, dec = decDeg * DEG, lat = latDeg * DEG;
  const alt = Math.asin(clamp1(Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(H)));
  const cosA = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (Math.cos(alt) * Math.cos(lat) || 1e-9);
  const sinA = -Math.sin(H) * Math.cos(dec) / (Math.cos(alt) || 1e-9);
  return { alt: alt / DEG, az: ((Math.atan2(sinA, clamp1(cosA)) / DEG) % 360 + 360) % 360 };
};
/**
 * 南の空を見上げた視界。立体投影なので星座の形が保たれる。
 * 返り値の proj は地平座標を、star は赤道座標を画面座標に写す（視界の外なら null）。
 */
// [shingolab] 見上げる向き (方位・高度) を指定できるようにした。指定がなければ真南・高度 78 度。
// ページごとに空の別の方角を見せるため (ブログは東、About は西。docs/features/project-corridor.md)
const SKY_VIEW = { az: 180, alt: 78, yaw: 0 };
const makeSky = (W, H, ms, lat, lon, view = SKY_VIEW) => {
  const lst = gmstDeg(ms) + lon;
  const A0 = view.az * DEG, h0 = view.alt * DEG;              // 既定は真南・高度 78 度を画面の中心に置く（仰ぎ見る角度。地平線は画面の外）
  let fwd = [Math.cos(h0) * Math.cos(A0), Math.cos(h0) * Math.sin(A0), Math.sin(h0)];
  let rgt = [-Math.sin(A0), Math.cos(A0), 0];                 // 南を向くと右手は西
  const up = [-Math.sin(h0) * Math.cos(A0), -Math.sin(h0) * Math.sin(A0), Math.cos(h0)];
  // [shingolab] 首を横へ向ける (view.yaw 度。正は左)。画面の上向きを軸に回すので、空は傾かず横へ流れる。
  // 横を向くと画面の端は地平線の下まで届く。そこを空けたままにすると欠けて見えるので、
  // 横を向いた視界では地平線の下の星も描く (low がいつも false)
  const yaw = (view.yaw || 0) * DEG;
  if (yaw) {
    const c = Math.cos(yaw), n = Math.sin(yaw), f = fwd, r = rgt;
    fwd = [f[0] * c - r[0] * n, f[1] * c - r[1] * n, f[2] * c - r[2] * n];
    rgt = [r[0] * c + f[0] * n, r[1] * c + f[1] * n, r[2] * c + f[2] * n];
  }
  const low = yaw ? () => false : (alt, floor = 0) => alt < floor;
  // [shingolab] 1 ピクセルあたりの角度を固定する。画面の大きさに合わせて視野を変えると、
  // 狭い画面ほど広い空が入って星が詰まって見える（立体角は W×H/k² なので、密度を保つには k を固定する）。
  // 画面が小さいときは、窓が小さくなって見える範囲が狭まるのと同じ振る舞いになる
  const k = 520;
  const proj = (alt, az) => {
    const ca = Math.cos(alt * DEG), e = [ca * Math.cos(az * DEG), ca * Math.sin(az * DEG), Math.sin(alt * DEG)];
    const z = e[0] * fwd[0] + e[1] * fwd[1] + e[2] * fwd[2];
    if (z <= .05) return null;                                // 視線の裏側
    const s = 2 / (1 + z);
    return {
      x: W / 2 + (e[0] * rgt[0] + e[1] * rgt[1] + e[2] * rgt[2]) * s * k,
      y: H / 2 - (e[0] * up[0] + e[1] * up[1] + e[2] * up[2]) * s * k,
      alt,
    };
  };
  return { proj, low, star: (raH, decDeg) => { const { alt, az } = altAz(raH, decDeg, lst, lat); return proj(alt, az); } };
};
const SEASON_JA = { winter: '冬', spring: '春', summer: '夏', autumn: '秋' };
// Star tint by rough spectral class (blue-white .. warm), kept close to white so the field reads as one sky.
const TINTS = ['#cfd9ff', '#e4ecff', '#f4f3ee', '#fff1d6', '#ffd9b0'];
// [shingolab] 肉眼で色が分かる明るい星は、実際のスペクトル型に沿った色にする（星座内の番号 → TINTS の番号）
const BRIGHT_TINT = {
  Orion: { 0: 4 },            // ベテルギウス M型・赤
  Taurus: { 0: 4 },           // アルデバラン K型・橙赤
  Scorpius: { 0: 4 },         // アンタレス M型・赤
  'Boötes': { 0: 3 },         // アークトゥルス K型・橙
  Gemini: { 0: 3, 1: 2 },     // ポルックス K型・橙 / カストル A型・白
  Auriga: { 0: 3 },           // カペラ G型・黄
  'Canis Minor': { 0: 3 },    // プロキオン F型・黄白
  'Canis Major': { 0: 1 },    // シリウス A型・青白
  Lyra: { 0: 1 },             // ベガ A型
  Aquila: { 0: 2 },           // アルタイル A型・白
  Cygnus: { 0: 2 },           // デネブ A型・白
  Leo: { 0: 0 },              // レグルス B型・青白
  Virgo: { 0: 0 },            // スピカ B型・青
  Pegasus: { 3: 0 },          // アルフェラッツ B型・青白
};
const starTint = (name, i) => TINTS[BRIGHT_TINT[name]?.[i] ?? ((i * 7 + name.length) % TINTS.length)];
// Cheap 1D value noise: smooth, non-repeating wander (the fBm idea at one octave).
const hash = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
const noise = t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
const hash2 = (i, j) => hash(i * 57.3 + j * 131.7);
const noise2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return (hash2(i, j) * (1 - ux) + hash2(i + 1, j) * ux) * (1 - uy) + (hash2(i, j + 1) * (1 - ux) + hash2(i + 1, j + 1) * ux) * uy; };
// Inner solar system: mean longitude at J2000 (deg), daily motion (deg/day), semi-major axis (AU). Good to a few degrees — a chart, not an ephemeris.
const PLANETS = [
  { name: 'Mercury', ja: '水星', L0: 252.25, n: 4.09234, a: .387, r: 1.6 },
  { name: 'Venus', ja: '金星', L0: 181.98, n: 1.60213, a: .723, r: 2.4 },
  { name: 'Earth', ja: '地球', L0: 100.46, n: .98561, a: 1, r: 2.5 },
  { name: 'Mars', ja: '火星', L0: 355.45, n: .52403, a: 1.524, r: 1.9 },
  { name: 'Jupiter', ja: '木星', L0: 34.40, n: .08309, a: 5.203, r: 4.2 },
  { name: 'Saturn', ja: '土星', L0: 49.94, n: .03346, a: 9.537, r: 3.6 },
];
const daysSinceJ2000 = () => (Date.now() - Date.UTC(2000, 0, 1, 12)) / 86400000;



function ShingolabBg(canvas, options) {
  const opts = Object.assign({ theme: 'paper', day: 'letters', season: 'auto', view: 'home', words: [], slug: '', pointerReact: true, nodeCount: 48 }, options || {});
  const self = { ptr: { x: -1e4, y: -1e4 } };
  self.mode = () => typeof opts.theme === 'function' ? opts.theme() : opts.theme;
  self.season = () => { const s = opts.season || 'auto'; if (s === 'random') { if (!self.randomSeason) { const k = Object.keys(SEASONS); self.randomSeason = k[Math.floor(Math.random() * k.length)]; } return self.randomSeason; } return s === 'auto' ? seasonNow() : s; };
  const stop = () => { cancelAnimationFrame(self.raf); if (self.ro) self.ro.disconnect(); window.removeEventListener('pointermove', self.onMove); window.removeEventListener('resize', self.onResize); document.removeEventListener('pointerleave', self.onLeave); };
  const start = () => {
    const c = canvas, host = canvas.parentElement;
    const ctx = c.getContext('2d');
    const cs = getComputedStyle(document.documentElement);
    const col = (n, f) => cs.getPropertyValue(n).trim() || f;
    const ink = col('--color-text', '#201e1d'), cyan = col('--color-accent', '#0088b0'), mag = col('--color-accent-2', '#d6006c');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const night = self.mode() === 'night';
    // [shingolab] season 未指定 (auto) なら実際の空。季節を明示したときは従来の配置図
    const realSky = night && (opts.season || 'auto') === 'auto';
    // [shingolab] 記事は読む場所なので夜空を静止画にする（1 フレーム描いてループを止める）
    const frozen = night && opts.view === 'article';
    const obs = Object.assign({}, OBSERVER, opts.observer);
    let W = 0, H = 0; const nodes = [], pulses = [], edges = [], letters = [], letters3 = []; const LINK = 150;
    const count = () => (opts.nodeCount ?? 48);
    const seedPaper = () => {
      nodes.length = 0;
      for (let i = 0; i < count(); i++) nodes.push({
        x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0,
        z: Math.random(), vz: (Math.random() - .5) * .0004,
        r: 1.2 + Math.pow(Math.random(), 2) * 3, ring: Math.random() < .14,
        speed: .12 + Math.pow(Math.random(), 1.6) * .5, seed: Math.random() * 1000,
        c: Math.random() < .1 ? cyan : Math.random() < .06 ? mag : ink,
      });
    };
    const labels = [];
    // [shingolab] その瞬間に地平線の上にあり、南の空の視界に収まる星座だけを実際の位置に置く
    const seedRealSky = sky => {
      for (const name of Object.keys(CONSTELLATIONS)) {
        const k = CONSTELLATIONS[name];
        const pts = k.stars.map(([ra, dec]) => sky.star(ra, dec));
        if (pts.some(q => !q || sky.low(q.alt))) continue;                  // 地平線の下に沈んでいる
        const cx = pts.reduce((t, q) => t + q.x, 0) / pts.length, cy = pts.reduce((t, q) => t + q.y, 0) / pts.length;
        if (sky.low(pts.reduce((t, q) => t + q.alt, 0) / pts.length, 8)) continue;  // 低すぎて霞む高さ
        if (cx < -W * .2 || cx > W * 1.2 || cy < -H * .2 || cy > H * 1.2) continue;  // 視界の外（端は見切れて写る）
        const base = nodes.length;
        pts.forEach((q, i) => nodes.push({
          x: q.x, y: q.y, r: 1.1 + Math.max(0, 3.6 - k.mag[i]) * .55, a: .85,
          c: starTint(name, i), seed: hash(i * 13 + name.length * 29) * 1000,
        }));
        k.lines.forEach(([a, b]) => edges.push([base + a, base + b]));
        const xs = nodes.slice(base).map(q => q.x), ys = nodes.slice(base).map(q => q.y);
        labels.push({ name, x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.max(...ys) + 22 });
      }
    };
    // [shingolab] 名前のない星も天球の上に固定して持つ。画面座標で撒き直すと、
    // 画面の大きさが変わるたびに空そのものが別物になってしまう。
    // 天球に置いておけば、画面が広がったときは「同じ空をより広く見る」ことになる
    if (!self.field) {
      // 乱数ではなく hash から決める。Math.random() だとページを移るたびに空が別物になる
      self.field = Array.from({ length: 2400 }, (_, i) => ({
        ra: hash(i * 2 + 1) * 24,
        dec: Math.asin(hash(i * 2 + 2) * 2 - 1) / DEG,  // 球面に一様
        r: .3 + Math.pow(hash(i * 3 + 3), 3) * 1.3,
        a: .25 + hash(i * 3 + 5) * .5,
        c: TINTS[Math.floor(hash(i * 5 + 7) * TINTS.length)],
        seed: hash(i * 5 + 11) * 1000,
        rank: hash(i * 7 + 13),                         // 間引くときの残る順。画面を変えても入れ替わらないよう固定
      }));
    }
    const seedNight = () => {
      nodes.length = 0; edges.length = 0; labels.length = 0;
      const sky = realSky ? makeSky(W, H, opts.at ?? skyTime(), obs.lat, obs.lon, opts.skyView || SKY_VIEW) : null;
      if (sky) {
        // 地平線の上にあって、視界に入っている星を集める
        const inView = [];
        for (const st of self.field) {
          const q = sky.star(st.ra, st.dec);
          if (!q || sky.low(q.alt)) continue;
          if (q.x < -40 || q.x > W + 40 || q.y < -40 || q.y > H + 40) continue;
          inView.push([st, q]);
        }
        // [shingolab] 画面が狭いほど視野に広い空が入るので、そのまま描くと星が詰まって見える。
        // 画面の広さに見合う数まで間引く。順位は星ごとに固定なので、画面を変えても残る星は入れ替わらない
        const want = Math.round((W * H) / 3600);
        const keep = inView.length > want ? want / inView.length : 1;
        for (const [st, q] of inView) {
          if (st.rank > keep) continue;
          nodes.push({ x: q.x, y: q.y, r: st.r, a: st.a, c: st.c, field: true, seed: st.seed });
        }
        seedRealSky(sky);
        return;
      }
      // faint field: magnitude-like distribution — many faint, few bright
      const n = Math.round((W * H) / 3600);
      for (let i = 0; i < n; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, r: .3 + Math.pow(Math.random(), 3) * 1.3, a: .25 + Math.random() * .5, c: TINTS[Math.floor(Math.random() * TINTS.length)], field: true, seed: Math.random() * 1000 });
      const unit = Math.min(W, H) / 5.2;
      for (const [name, ax, ay, scale] of SEASONS[self.season()]) {
        const k = CONSTELLATIONS[name];
        // RA relative to the first star, wrapped to ±12h so figures straddling 0h stay whole
        const ra = k.stars.map(p => { let d = p[0] - k.stars[0][0]; if (d > 12) d -= 24; if (d < -12) d += 24; return d; });
        const ra0 = ra.reduce((s, v) => s + v, 0) / ra.length, de0 = k.stars.reduce((s, p) => s + p[1], 0) / k.stars.length;
        const cosd = Math.cos(de0 * Math.PI / 180), base = nodes.length;
        k.stars.forEach((p, i) => nodes.push({
          x: ax * W - (ra[i] - ra0) * 15 * cosd * unit / 12 * scale,
          y: ay * H - (p[1] - de0) * unit / 12 * scale,
          r: 1.1 + Math.max(0, 3.6 - k.mag[i]) * .55, a: .85, c: starTint(name, i), seed: Math.random() * 1000,
        }));
        k.lines.forEach(([a, b]) => edges.push([base + a, base + b]));
        const ys = nodes.slice(base).map(n => n.y), xs = nodes.slice(base).map(n => n.x);
        labels.push({ name, x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.max(...ys) + 22 });
      }
    };
    const day = (opts.day ?? 'letters'), chart = !night && day === 'chart', orbits = !night && day === 'orbits', flow = !night && day === 'flow';
    const seedFlow = () => {
      nodes.length = 0;
      const n = Math.round((W * H) / 9000);
      for (let i = 0; i < n; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, trail: [], speed: .25 + Math.pow(Math.random(), 2) * .9, r: .8 + Math.pow(Math.random(), 2) * 2.2, c: Math.random() < .08 ? cyan : ink, life: Math.random() * 6000 });
    };
    const rain = !night && day === 'rain', flock = !night && day === 'flock', letterRain = !night && day === 'letters', letterRain3 = !night && day === 'letters3d';
    const seedFlock = () => {
      nodes.length = 0;
      const n = (opts.nodeCount ?? 48);
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: Math.cos(a) * .6, vy: Math.sin(a) * .6, r: 1.4 + Math.pow(Math.random(), 2) * 2, c: Math.random() < .08 ? cyan : ink, seed: Math.random() * 1000 }); }
    };
    const branch = !night && day === 'branch', circuit = !night && day === 'circuit', neural = !night && day === 'neural', attention = !night && day === 'attention';
    const layers = [], synapses = [];
    const seedNeural = () => {
      nodes.length = 0; layers.length = 0; synapses.length = 0;
      // 5–7 layers across the sheet, uneven widths like a real net; positions jittered off the grid so it breathes
      const L = 5 + Math.floor(W / 700), sizes = Array.from({ length: L }, (_, i) => (i === 0 || i === L - 1) ? 4 + Math.floor(Math.random() * 3) : 6 + Math.floor(Math.random() * 6));
      sizes.forEach((n, li) => {
        const col = []; const x0 = W * (.08 + .84 * li / (L - 1));
        for (let i = 0; i < n; i++) { const nd = { x: x0 + (Math.random() - .5) * 40, y: H * (.12 + .76 * (i + .5) / n) + (Math.random() - .5) * 30, r: 2 + Math.random() * 1.6, act: 0, li, seed: Math.random() * 1000 }; nodes.push(nd); col.push(nd); }
        layers.push(col);
      });
      for (let li = 0; li < L - 1; li++) for (const a of layers[li]) for (const b of layers[li + 1]) if (Math.random() < .55) synapses.push({ a, b, w: .15 + Math.random() * .85, sig: [] });
    };
    const seedAttention = () => {
      nodes.length = 0;
      const n = 10 + Math.floor(W / 120);
      for (let i = 0; i < n; i++) nodes.push({ x: W * (.06 + .88 * i / (n - 1)), y: H * .5, r: 2.4, seed: Math.random() * 1000, act: 0 });
    };
    // Topics lifted from the posts, with the relations a knowledge graph would extract from them.
    const TOPICS = ['Astro', 'Mermaid', 'Markdown', 'rehype', 'SVG', 'ダークモード', 'CSS変数', 'Cloudflare Pages', '静的サイト', 'ShingoLab', 'ブログ', 'Projects', 'Web開発', 'Playwright', 'ビルド時', 'テーマ切替'];
    // Communities the way GraphRAG partitions a graph (Leiden): densely linked groups, each with a short summary name.
    const COMMUNITIES = [
      { name: 'ビルド', members: ['Astro', 'Markdown', 'rehype', 'Playwright', 'ビルド時', '静的サイト'], tint: col('--color-accent-200', '#cbeeff') },
      { name: '表示', members: ['Mermaid', 'SVG', 'CSS変数', 'ダークモード', 'テーマ切替'], tint: col('--color-accent-2-200', '#ffdee6') },
      { name: 'サイト', members: ['ShingoLab', 'ブログ', 'Projects', 'Web開発', 'Cloudflare Pages'], tint: col('--color-neutral-300', '#d7d3d3') },
    ];
    const communityOf = name => COMMUNITIES.find(c => c.members.includes(name));
    const RELATIONS = [['Astro', 'Markdown', 'renders'], ['Markdown', 'Mermaid', 'contains'], ['Mermaid', 'rehype', 'via'], ['rehype', 'SVG', 'emits'], ['rehype', 'Playwright', 'uses'], ['SVG', 'CSS変数', 'styled by'], ['CSS変数', 'ダークモード', 'enables'], ['ダークモード', 'テーマ切替', 'is'], ['Astro', '静的サイト', 'builds'], ['静的サイト', 'Cloudflare Pages', 'deploys to'], ['Astro', 'ビルド時', 'at'], ['ビルド時', 'SVG', 'produces'], ['ShingoLab', 'ブログ', 'has'], ['ShingoLab', 'Projects', 'has'], ['ShingoLab', 'Astro', 'built with'], ['ブログ', 'Web開発', 'about'], ['ブログ', 'Markdown', 'written in'], ['SVG', 'ダークモード', 'fits']];
    // [shingolab] opts.topics があれば letters の語彙に使う（ブログ記事から採れた語）。
    // TOPICS 自体は graph / figures が CLUSTERS・RELATIONS と対で参照するのでそのまま残す。
    const RAIN_WORDS = (opts.topics && opts.topics.length) ? opts.topics : TOPICS;
    const WORDS = ['学んだこと', '作ったもの', 'Web 開発', 'ShingoLab', '記録', 'Astro', 'Mermaid', 'ポートフォリオ', 'ブログ', '設計', '実装', '公開', 'Hello World', '思考', '接続', 'AI'];
    const graph = !night && day === 'graph', figures = !night && day === 'figures';
    // 'figures': the topic graph as still constellations — each community is one figure, seated once and left alone
    const figNodes = [], figEdges = [], figLabels = [];
    const seedFigures = () => {
      nodes.length = 0; figNodes.length = 0; figEdges.length = 0; figLabels.length = 0;
      const seats = [[.16, .22], [.82, .28], [.2, .84]], unit = Math.min(W, H) * .14;
      COMMUNITIES.forEach((c, ci) => {
        const [sx, sy] = seats[ci], base = figNodes.length, n = c.members.length;
        // members on a loose ring with jitter, like the way stars happen to fall
        c.members.forEach((name, i) => { const a = (i / n) * Math.PI * 2 + ci, r = unit * (.55 + hash(i * 7 + ci * 3) * .7); figNodes.push({ name, x: sx * W + Math.cos(a) * r, y: sy * H + Math.sin(a) * r * .8, r: 1.6 + hash(i + ci * 11) * 2.2, seed: Math.random() * 1000 }); });
        for (const rel of RELATIONS) { const a = c.members.indexOf(rel[0]), b = c.members.indexOf(rel[1]); if (a >= 0 && b >= 0) figEdges.push([base + a, base + b]); }
        figLabels.push({ name: c.name, x: sx * W, y: sy * H + unit * .95 + 14 });
      });
      // the few cross-community relations become the long, faint lines between figures
      for (const rel of RELATIONS) { const a = figNodes.findIndex(n => n.name === rel[0]), b = figNodes.findIndex(n => n.name === rel[1]); if (a >= 0 && b >= 0 && communityOf(rel[0]) !== communityOf(rel[1])) figEdges.push([a, b, true]); }
    };
    const tickFigures = (ts, dt) => {
      ctx.clearRect(0, 0, W, H);
      const drift = reduced ? 0 : Math.sin(ts * .00005) * 6; // a breath of drift, nothing more
      const k = keep();
      ctx.lineWidth = .8;
      for (const [i, j, far] of figEdges) {
        const a = figNodes[i], b = figNodes[j]; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (Math.hypot((mx - k.x) / k.rx, (my - k.y) / k.ry) < 1 || [a, b].some(n => Math.hypot((n.x - k.x) / (k.rx + 30), (n.y - k.y) / (k.ry + 16)) < 1)) continue;
        ctx.globalAlpha = far ? .12 : .4; ctx.strokeStyle = ink; if (far) ctx.setLineDash([2, 6]);
        ctx.beginPath(); ctx.moveTo(a.x + drift, a.y); ctx.lineTo(b.x + drift, b.y); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.font = '12px "Source Serif 4", "Noto Serif JP", serif'; ctx.textBaseline = 'middle';
      const placed = [];
      for (const n of [...figNodes].sort((a, b) => a.y - b.y)) {
        // stars and labels that would fall on the hero copy are held back (only while the hero is on screen)
        const inHero = Math.hypot((n.x - k.x) / (k.rx + 30), (n.y - k.y) / (k.ry + 16)) < 1; if (inHero) continue;
        const br = .85 + noise(ts * .0002 + n.seed) * .3;
        ctx.globalAlpha = br; ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(n.x + drift, n.y, n.r, 0, Math.PI * 2); ctx.fill();
        if (n.r > 3) { ctx.globalAlpha = .45; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(n.x + drift, n.y, n.r * 2, 0, Math.PI * 2); ctx.stroke(); }
        const left = n.x < k.x; let ly = n.y; for (const q of placed) { if (Math.abs(q.x - n.x) < 130 && Math.abs(q.y - ly) < 15) ly = q.y + 15; } placed.push({ x: n.x, y: ly });
        ctx.textAlign = left ? 'right' : 'left'; ctx.globalAlpha = .6; ctx.fillText(n.name, n.x + drift + (left ? -n.r - 7 : n.r + 7), ly);
      }
      ctx.font = 'italic 13px "Source Serif 4", "Noto Serif JP", serif'; ctx.textAlign = 'center'; ctx.globalAlpha = .5;
      for (const l of figLabels) if (Math.hypot((l.x - k.x) / (k.rx + 40), (l.y - k.y) / (k.ry + 16)) > 1) ctx.fillText(l.name, l.x + drift, l.y);
      ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
    };
    const agents = !night && day === 'agents', typeset = !night && day === 'type', halftone = !night && day === 'halftone', contour = !night && day === 'contour', columns = !night && day === 'columns';
    const seed = () => (night || chart) ? seedNight() : flow ? seedFlow() : flock ? seedFlock() : neural ? seedNeural() : attention ? seedAttention() : figures ? seedFigures() : (letterRain || letterRain3 || orbits || rain || branch || circuit || agents || typeset || halftone || contour || columns || graph) ? (nodes.length = 0) : seedPaper();
    const resize = () => {
      // [shingolab] 親 (body) ではなくビューポートを測る。canvas は fixed で全面に敷くため、
      // 親の高さ（＝ページ全体の高さ）を使うと縦が実寸の何倍にもなり、字が画面外にばら撒かれ、
      // 落ちる字も下端に届かないので在庫が抜けず湧きが止まる。
      // DPR は 2 で頭打ちにする（3 では描くピクセルが 9 倍になり、背景の演出には重すぎる）
      const b = { width: innerWidth, height: innerHeight }, dpr = Math.min(2, devicePixelRatio || 1);
      const changed = Math.abs(b.width - W) > 2 || Math.abs(b.height - H) > 2;
      // [shingolab] canvas の width/height は同じ値を代入するだけでも中身が消える。
      // ResizeObserver は監視を始めた時点で必ず一度発火するので、毎回代入していると
      // 静止画（記事の夜空）が描いた直後に消えてしまう。サイズが変わったときだけ触る
      if (!changed && nodes.length) return;
      // [shingolab] 幅が変わると既存の文字が l.x > W - 10 のクランプで右端に固まってしまう。
      // 位置を新しい幅の比率へ移して、降っている途中の並びを保つ
      if (W && b.width !== W) {
        const ratio = b.width / W;
        for (const l of letters) l.x *= ratio;
      }
      W = b.width; H = b.height;
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (frozen) self.raf = requestAnimationFrame(t => tick(t));
    };
    self.ro = new ResizeObserver(resize); self.ro.observe(host); resize();
    self.onResize = resize; window.addEventListener('resize', self.onResize);
    // [shingolab] body の矩形はスクロールで上にずれるので canvas 自身を基準にする
    self.onMove = e => { const b = c.getBoundingClientRect(); self.ptr = { x: e.clientX - b.left, y: e.clientY - b.top }; };
    self.onLeave = () => { self.ptr = { x: -1e4, y: -1e4 }; };
    window.addEventListener('pointermove', self.onMove); document.addEventListener('pointerleave', self.onLeave);
    let last = 0, spawnAt = 0, t0 = 0;
    const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    // keep-out follows the hero copy (only on the home view, and only while it is on screen)
    const keep = () => { const k = opts.keepOut && opts.keepOut(); return k || { x: -1e4, y: -1e4, rx: 1, ry: 1 }; };

    const tickPaper = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr, k = keep(), T = ts * .00004;
      for (const n of nodes) {
        // noise-driven heading: smooth wander, no jitter; each node its own field sample
        const ang = noise(T * 4 + n.seed) * Math.PI * 4, drive = .02 * n.speed;
        n.vx += Math.cos(ang) * drive * dt / 16; n.vy += Math.sin(ang) * drive * dt / 16;
        if (react) { const dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy); if (d < 200 && d > 1) { n.vx += dx / d * .004 * dt / 16; n.vy += dy / d * .004 * dt / 16; } }
        const ex = (n.x - k.x) / k.rx, ey = (n.y - k.y) / k.ry, e = Math.hypot(ex, ey);
        if (e < 1.05 && e > 0) { n.vx += ex / e * .012 * dt / 16; n.vy += ey / e * .012 * dt / 16; }
        n.z += n.vz * dt; if (n.z < 0 || n.z > 1) { n.vz *= -1; n.z = Math.max(0, Math.min(1, n.z)); }
        n.vx *= .985; n.vy *= .985;
        const sp = Math.hypot(n.vx, n.vy); if (sp > n.speed) { n.vx *= n.speed / sp; n.vy *= n.speed / sp; }
        if (!reduced) { n.x += n.vx * dt / 16; n.y += n.vy * dt / 16; }
        if (n.x < -10) n.x = W + 10; if (n.x > W + 10) n.x = -10;
        if (n.y < -10) n.y = H + 10; if (n.y > H + 10) n.y = -10;
      }
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK && Math.abs(a.z - b.z) < .45) {
          const depth = (a.z + b.z) / 2;
          ctx.globalAlpha = ease(Math.min(1, (1 - d / LINK) * 1.6)) * (.14 + depth * .34) * (1 - Math.abs(a.z - b.z) / .45);
          ctx.lineWidth = .6 + depth * .9; ctx.strokeStyle = ink;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      ctx.lineWidth = 1;
      if (react && p.x > -1e3) {
        for (const n of nodes) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < 200) { ctx.globalAlpha = (1 - d / 200) * .7; ctx.strokeStyle = cyan; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(n.x, n.y); ctx.stroke(); } }
        ctx.globalAlpha = 1; ctx.strokeStyle = cyan; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.stroke();
      }
      if (!reduced && ts > spawnAt && pulses.length < 12) {
        const a = nodes[Math.floor(Math.random() * nodes.length)];
        const ns = nodes.filter(m => m !== a && Math.hypot(m.x - a.x, m.y - a.y) < LINK);
        if (ns.length) pulses.push({ a, b: ns[Math.floor(Math.random() * ns.length)], t: 0 });
        spawnAt = ts + 900 + Math.random() * 900;
      }
      drawPulses(dt, cyan);
      for (const n of nodes) {
        const glow = .35 + n.z * .65, rr = n.r * (.5 + n.z * .9);
        ctx.globalAlpha = glow;
        if (n.flash > 0) { ctx.strokeStyle = cyan; ctx.globalAlpha = n.flash; ctx.beginPath(); ctx.arc(n.x, n.y, rr + 6 * (1 - n.flash), 0, Math.PI * 2); ctx.stroke(); n.flash -= dt / 600; ctx.globalAlpha = glow; }
        if (n.ring) { ctx.strokeStyle = n.c; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(n.x, n.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; }
        else { ctx.fillStyle = n.c; ctx.beginPath(); ctx.arc(n.x, n.y, rr, 0, Math.PI * 2); ctx.fill(); }
      }
    };

    // Day: the solar system as of today, heliocentric, orbit radii on a log scale so Mercury and Saturn share one sheet.
    // Time runs at one day per second so the inner planets visibly turn; sight-lines from Earth are the "connections".
    let simDays = daysSinceJ2000();
    const tickOrbits = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr;
      if (!reduced) simDays += dt / 1000;
      ctx.clearRect(0, 0, W, H);
      const cx = W * .5, cy = 64 + 280 - scrollY + Math.min(H, 560) * .0; // seated on the hero's centre
      const R = Math.min(W, H) * .46, rad = a => R * (.16 + .84 * Math.log(a / .3) / Math.log(9.537 / .3));
      ctx.lineWidth = .8;
      for (const pl of PLANETS) { ctx.globalAlpha = .18; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(cx, cy, rad(pl.a), 0, Math.PI * 2); ctx.stroke(); }
      const at = PLANETS.map(pl => { const L = ((pl.L0 + pl.n * simDays) % 360) * Math.PI / 180, r = rad(pl.a); return { ...pl, x: cx + Math.cos(L) * r, y: cy - Math.sin(L) * r }; });
      const earth = at[2];
      for (const q of at) { if (q === earth) continue; ctx.globalAlpha = .22; ctx.strokeStyle = ink; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(earth.x, earth.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      ctx.setLineDash([]);
      if (react && p.x > -1e3) for (const q of at) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 220) { ctx.globalAlpha = (1 - d / 220) * .6; ctx.strokeStyle = cyan; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } }
      if (!reduced && ts > spawnAt && pulses.length < 4) { const q = at[Math.floor(Math.random() * at.length)]; if (q !== earth) pulses.push({ a: { ...earth }, b: q, t: 0, key: q.name }); spawnAt = ts + 1600 + Math.random() * 1600; }
      // pulses follow the live planet position
      for (const q of pulses) { const live = at.find(z => z.name === q.key); if (live) { q.b.x = live.x; q.b.y = live.y; } q.a.x = earth.x; q.a.y = earth.y; }
      drawPulses(dt, cyan);
      // the sun: a ring with a dot, the old chart glyph
      ctx.globalAlpha = 1; ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(cx, cy, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'italic 12px "Source Serif 4", "Noto Serif JP", serif'; ctx.textAlign = 'left';
      for (const q of at) {
        ctx.globalAlpha = 1; ctx.fillStyle = q === earth ? cyan : ink; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
        if (q.name === 'Saturn') { ctx.globalAlpha = .7; ctx.strokeStyle = ink; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r * 2.1, q.r * .7, -.4, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = .6; ctx.fillStyle = ink; ctx.fillText(q.name, q.x + q.r + 5, q.y + 4);
      }
      ctx.globalAlpha = 1;
    };

    // Day: the wind — particles ride a slowly changing noise field, trailing ink; streams gather and part like the night's links.
    const tickFlow = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr, T = ts * .00005;
      ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
      for (const n of nodes) {
        const ang = noise2(n.x * .0022 + T, n.y * .0022 - T * .7) * Math.PI * 4;
        let vx = Math.cos(ang) * n.speed, vy = Math.sin(ang) * n.speed;
        if (react) { const dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy); if (d < 180 && d > 1) { vx += dx / d * .5 * (1 - d / 180); vy += dy / d * .5 * (1 - d / 180); } }
        if (!reduced) { n.x += vx * dt / 16; n.y += vy * dt / 16; }
        n.trail.push([n.x, n.y]); if (n.trail.length > 22) n.trail.shift();
        n.life -= dt;
        if (n.x < -20 || n.x > W + 20 || n.y < -20 || n.y > H + 20 || n.life < 0) { n.x = Math.random() * W; n.y = Math.random() * H; n.trail = []; n.life = 4000 + Math.random() * 8000; }
        ctx.strokeStyle = n.c; ctx.lineWidth = n.r * .8;
        for (let i = 1; i < n.trail.length; i++) { ctx.globalAlpha = (i / n.trail.length) * .35; ctx.beginPath(); ctx.moveTo(n.trail[i - 1][0], n.trail[i - 1][1]); ctx.lineTo(n.trail[i][0], n.trail[i][1]); ctx.stroke(); }
        ctx.globalAlpha = .9; ctx.fillStyle = n.c; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
      // neighbours briefly join when their paths cross
      ctx.lineWidth = .7;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 70) { ctx.globalAlpha = (1 - d / 70) * .3; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    };

    // Day: letter rain — glyphs drawn from the posts' topics fall slowly in their own columns (like type shaken loose from the forme),
    // fading as they land at the foot of the sheet; a few drift as whole words. Speed and size vary per glyph; no glow, no blink.
    const GLYPHS = RAIN_WORDS.join('').replace(/\s/g, '').split('');
    // Article view: the rain stops. The current post's own words are set still, in vertical runs down the margins either side of the text column.
    let stillFor = null, still = [];
    const tickStill = (ts, dt) => {
      const slug = opts.slug || 'none';
      if (stillFor !== slug || still.W !== W) {
        stillFor = slug; still = []; still.W = W;
        const words = Array.from(new Set([...(opts.words || []), ...RAIN_WORDS].filter(w => w && w.length <= 12)));
        const colW = 720 + 2 * Math.min(72, Math.max(20, W * .05)), edge = Math.max(0, (W - colW) / 2);
        if (edge > 70) {
          const lanes = Math.max(1, Math.floor((edge - 40) / 34)), rng = i => hash(i * 13 + slug.length);
          // [shingolab] 縦位置を乱数だけで決めると同じ列で字が重なる。列ごとに使った区間を覚えておき、
          // 空いているところにだけ置く。どの列にも入らない語は置かずに捨てる（重ねるより間引く）
          const used = new Map(), GAP = 18;
          words.forEach((w, i) => {
            const size = 12 + Math.floor(rng(i + 100) * 3) * 2, run = w.length * size * 1.15;
            if (run + 80 > H) return;
            const span = Math.max(1, H - run - 80), side = i % 2 ? 1 : -1, from = Math.floor(rng(i) * lanes);
            for (let t = 0; t < lanes * 4; t++) {
              const lane = (from + t) % lanes, key = side + ':' + lane, taken = used.get(key) || [];
              const y = 40 + rng(i + 200 + t * 31) * span;
              if (taken.some(seg => y - GAP < seg[1] && y + run + GAP > seg[0])) continue;
              taken.push([y, y + run]); used.set(key, taken);
              const x = side < 0 ? 24 + lane * 34 : W - 24 - lane * 34;
              still.push({ text: w, x, y, size, a: .18 + rng(i + 300) * .22, c: rng(i + 400) < .08 ? cyan : ink });
              return;
            }
          });
        }
      }
      ctx.clearRect(0, 0, W, H);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (const l of still) {
        ctx.font = l.size + 'px "Source Serif 4", "Noto Serif JP", serif'; ctx.globalAlpha = l.a; ctx.fillStyle = l.c;
        let gy = l.y; for (const ch of l.text) { if (/[A-Za-z0-9 ]/.test(ch)) { ctx.save(); ctx.translate(l.x, gy); ctx.rotate(Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore(); } else ctx.fillText(ch === 'ー' ? '｜' : ch, l.x, gy); gy += l.size * 1.15; }
      }
      ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
    };
    const tickLetterRain = (ts, dt) => {
      if ((opts.view === 'article')) { tickStill(ts, dt); return; }
      const react = opts.pointerReact !== false, p = self.ptr, k = keep();
      ctx.clearRect(0, 0, W, H);
      const want = Math.round(W / 11);
      if (!reduced && letters.length < want && ts > spawnAt) {
        const word = Math.random() < .3, text = word ? RAIN_WORDS[Math.floor(Math.random() * RAIN_WORDS.length)] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        const depth = Math.random(); // near = larger, darker, faster
        letters.push({ text, x: 20 + Math.random() * (W - 40), y: -30, v: (.12 + depth * .3) * (word ? .7 : 1), size: 11 + depth * 9, a: .2 + depth * .5, depth, seed: Math.random() * 1000, c: Math.random() < .07 ? cyan : ink, word });
        // [shingolab] 湧きが速すぎると在庫が want に張り付き、先に落ちた分が下端を抜けるまで
        // 上端に何も出ない時間ができる。落ち切るまでの時間を want で割った間隔で湧かせる。
        const gap = Math.max(90, (H / 15) * 1000 / want);
        spawnAt = ts + gap * (.6 + Math.random() * .8);
      }
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (let i = letters.length - 1; i >= 0; i--) {
        const l = letters[i];
        // a hair of sideways sway from noise, and glyphs part gently around the pointer
        const sway = (noise(ts * .0002 + l.seed) - .5) * .25;
        let vx = sway;
        if (react && p.x > -1e3) { const dx = l.x - p.x, dy = l.y - p.y, d = Math.hypot(dx, dy); if (d < 120 && d > 1) vx += dx / d * (1 - d / 120) * .5; }
        l.x += vx * dt / 16; l.y += l.v * dt / 16;
        if (l.x < 10) l.x = 10; if (l.x > W - 10) l.x = W - 10;
        // fade in at the top, fade out at the foot
        // fade in over the first 60px of travel (by age, not position — so long vertical words don't pop), fade out only at the foot
        l.age = (l.age || 0) + dt;
        const fade = Math.min(1, l.age / 1400) * Math.min(1, Math.max(0, (H - l.y) / 140));
        if (l.y > H + 20 + (l.word ? l.text.length * l.size * 1.12 : 0)) { letters.splice(i, 1); continue; }
        // over the hero copy the glyph thins smoothly (the copy's own paper gradient does the rest) — never a hard cut
        const he = Math.hypot((l.x - k.x) / (k.rx + 40), (l.y - k.y) / (k.ry + 40));
        const heroFade = he < 1 ? .25 + .75 * Math.max(0, (he - .7) / .3) : 1;
        ctx.font = l.size + 'px "Source Serif 4", "Noto Serif JP", serif';
        ctx.globalAlpha = l.a * fade * heroFade; ctx.fillStyle = l.c;
        if (l.word) {
          // tategaki: one glyph under the next; Latin glyphs turn on their side as in vertical setting
          const step = l.size * 1.12; let gy = l.y;
          for (const ch of l.text) {
            if (/[A-Za-z0-9]/.test(ch)) { ctx.save(); ctx.translate(l.x, gy); ctx.rotate(Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore(); }
            else ctx.fillText(ch === 'ー' ? '｜' : ch, l.x, gy);
            gy += step;
          }
        } else ctx.fillText(l.text, l.x, l.y);
      }
      ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
    };

    // Day: letter rain in depth — glyphs live in a shallow 3D volume; a one-point perspective projection sizes and places them,
    // so near glyphs are large, dark, fast and fan outward, far ones small, faint, slow and gathered toward the vanishing point.
    // Slight parallax follows the pointer, and near glyphs are printed with a faint offset cyan/magenta plate for a lift off the paper.
    const tickLetterRain3D = (ts, dt) => {
      if ((opts.view === 'article')) { tickStill(ts, dt); return; }
      const react = opts.pointerReact !== false, p = self.ptr, k = keep();
      ctx.clearRect(0, 0, W, H);
      const want = Math.round(W / 8), F = 600; // focal length
      // camera sway toward the pointer (a few degrees), eased
      const tx = react && p.x > -1e3 ? (p.x / W - .5) * 60 : 0, ty = react && p.x > -1e3 ? (p.y / H - .5) * 40 : 0;
      self.cam = self.cam || { x: 0, y: 0 }; self.cam.x += (tx - self.cam.x) * .02; self.cam.y += (ty - self.cam.y) * .02;
      if (!reduced && letters3.length < want && ts > spawnAt) {
        const word = Math.random() < .3, text = word ? RAIN_WORDS[Math.floor(Math.random() * RAIN_WORDS.length)] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        const z = 200 + Math.pow(Math.random(), 1.6) * 1400; // world depth
        const spread = (z + F) / F; // world extent grows with depth so the frustum fills evenly
        letters3.push({ text, wx: (Math.random() - .5) * W * spread, wy: -H * .6 * spread, z, v: .35 + Math.random() * .25, seed: Math.random() * 1000, c: Math.random() < .07 ? cyan : ink, word, age: 0 });
        spawnAt = ts + 60 + Math.random() * 120;
      }
      // painter's order: far first
      letters3.sort((a, b) => b.z - a.z);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (let i = letters3.length - 1; i >= 0; i--) {
        const l = letters3[i]; l.age += dt;
        // constant screen-space fall speed regardless of depth (world speed scaled by 1/s), matching the flat version's pace
        const s0 = F / (l.z + F);
        l.wy += (.25 / s0) * dt / 16; l.wx += (noise(ts * .0002 + l.seed) - .5) * .3 * dt / 16;
        const s = s0, sx = W / 2 + (l.wx - self.cam.x * (1 - s) * 3) * s, sy = H / 2 + (l.wy - self.cam.y * (1 - s) * 3) * s;
        const size = 34 * s * (l.word ? .9 : 1), near = Math.max(0, Math.min(1, (1400 - l.z) / 1200));
        const runH = l.word ? l.text.length * size * 1.12 : size;
        if (sy - size > H + 20) { letters3.splice(i, 1); continue; }
        const fade = Math.min(1, l.age / 1400) * Math.min(1, Math.max(0, (H + runH * .3 - sy) / 140));
        const he = Math.hypot((sx - k.x) / (k.rx + 40), (sy - k.y) / (k.ry + 40)), heroFade = he < 1 ? .25 + .75 * Math.max(0, (he - .7) / .3) : 1;
        const alpha = (.15 + near * .6) * fade * heroFade; if (alpha < .01 || size < 5) continue;
        ctx.font = size + 'px "Source Serif 4", "Noto Serif JP", serif';
        const draw = (dx, dy, color, a) => {
          ctx.globalAlpha = a; ctx.fillStyle = color;
          if (l.word) { let gy = sy + dy; for (const ch of l.text) { if (/[A-Za-z0-9]/.test(ch)) { ctx.save(); ctx.translate(sx + dx, gy); ctx.rotate(Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore(); } else ctx.fillText(ch === 'ー' ? '｜' : ch, sx + dx, gy); gy += size * 1.12; } }
          else ctx.fillText(l.text, sx + dx, sy + dy);
        };
        // near glyphs: misregistered process plates under the black — the system's print treatment, small and only where depth warrants it
        if (near > .55 && l.c === ink) { const off = (near - .55) * 4; draw(-off, off * .4, cyan, alpha * .35); draw(off, -off * .4, mag, alpha * .3); }
        draw(0, 0, l.c, alpha);
      }
      ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
    };

    // Day: rain on still water — each drop is a point, its ripple a growing ring; where two rings meet, a line joins their centres for a moment.
    const drops = [];
    const tickRain = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr;
      ctx.clearRect(0, 0, W, H);
      if (!reduced && ts > spawnAt) { drops.push({ x: Math.random() * W, y: Math.random() * H, t: 0, max: 60 + Math.random() * 90, c: Math.random() < .1 ? cyan : ink }); spawnAt = ts + 260 + Math.random() * 520; }
      if (react && p.x > -1e3 && Math.random() < .03) drops.push({ x: p.x, y: p.y, t: 0, max: 50, c: cyan });
      ctx.lineWidth = .8;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.t += dt / 5200; if (d.t >= 1) { drops.splice(i, 1); continue; }
        const r = ease(d.t) * d.max, fade = 1 - d.t;
        ctx.globalAlpha = fade * .45; ctx.strokeStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2); ctx.stroke();
        if (d.t > .18) { ctx.globalAlpha = fade * .18; ctx.beginPath(); ctx.arc(d.x, d.y, r * .55, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = Math.min(1, fade * 1.6); ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, 1.6, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < drops.length; i++) for (let j = i + 1; j < drops.length; j++) {
        const a = drops[i], b = drops[j], ra = ease(a.t) * a.max, rb = ease(b.t) * b.max, dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < ra + rb && dist > Math.abs(ra - rb)) { ctx.globalAlpha = Math.min(1 - a.t, 1 - b.t) * .5; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    };

    // Day: a flock — three rules (align, cohere, separate) on slow birds; neighbours within sight are drawn joined.
    const tickFlock = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr, SEE = 90, MAX = .7;
      for (const n of nodes) {
        let ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0, k = 0;
        for (const m of nodes) { if (m === n) continue; const dx = m.x - n.x, dy = m.y - n.y, d = Math.hypot(dx, dy); if (d < SEE) { k++; ax += m.vx; ay += m.vy; cx += m.x; cy += m.y; if (d < 26 && d > 0) { sx -= dx / d * (26 - d) / 26; sy -= dy / d * (26 - d) / 26; } } }
        if (k) { n.vx += ((ax / k - n.vx) * .04 + (cx / k - n.x) * .0006 + sx * .06) * dt / 16; n.vy += ((ay / k - n.vy) * .04 + (cy / k - n.y) * .0006 + sy * .06) * dt / 16; }
        const w = noise(ts * .0002 + n.seed) - .5; n.vx += -n.vy * w * .05; n.vy += n.vx * w * .05; // a little individual wander
        if (react && p.x > -1e3) { const dx = n.x - p.x, dy = n.y - p.y, d = Math.hypot(dx, dy); if (d < 140 && d > 0) { n.vx += dx / d * .06 * (1 - d / 140); n.vy += dy / d * .06 * (1 - d / 140); } }
        const sp = Math.hypot(n.vx, n.vy) || 1; if (sp > MAX) { n.vx *= MAX / sp; n.vy *= MAX / sp; } if (sp < .3) { n.vx *= .3 / sp; n.vy *= .3 / sp; }
        if (!reduced) { n.x += n.vx * dt / 16; n.y += n.vy * dt / 16; }
        if (n.x < -10) n.x = W + 10; if (n.x > W + 10) n.x = -10; if (n.y < -10) n.y = H + 10; if (n.y > H + 10) n.y = -10;
      }
      ctx.clearRect(0, 0, W, H); ctx.lineWidth = .7;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < SEE) { ctx.globalAlpha = (1 - d / SEE) * .35; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (const n of nodes) {
        // a bird is a dot with a short tail along its heading
        const sp = Math.hypot(n.vx, n.vy) || 1;
        ctx.globalAlpha = .5; ctx.strokeStyle = n.c; ctx.lineWidth = n.r * .6; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.x - n.vx / sp * n.r * 4, n.y - n.vy / sp * n.r * 4); ctx.stroke();
        ctx.globalAlpha = .95; ctx.fillStyle = n.c; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    };

    // Day: branching — a seed puts out a shoot; shoots grow, fork, and end in a point. A whole tree fades once grown, and another seeds elsewhere.
    const trees = [];
    const tickBranch = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr;
      ctx.clearRect(0, 0, W, H);
      if (!reduced && ts > spawnAt && trees.length < 5) { const a = Math.random() * Math.PI * 2, x = Math.random() * W, y = Math.random() * H; trees.push({ tips: [{ x, y, a, len: 0, max: 40 + Math.random() * 60, gen: 0 }], segs: [], dots: [{ x, y, r: 2.2 }], born: ts, alpha: 1, c: Math.random() < .12 ? cyan : ink }); spawnAt = ts + 1800 + Math.random() * 2200; }
      for (let ti = trees.length - 1; ti >= 0; ti--) {
        const t = trees[ti];
        if (!reduced) for (let i = t.tips.length - 1; i >= 0; i--) {
          const tip = t.tips[i], step = .55 * dt / 16;
          const bend = (noise(ts * .0004 + i * 13.7 + ti * 31) - .5) * .12;
          let a = tip.a + bend;
          if (react && p.x > -1e3) { const dx = p.x - tip.x, dy = p.y - tip.y, d = Math.hypot(dx, dy); if (d < 220) a += (Math.atan2(dy, dx) - a) * .02 * (1 - d / 220); }
          const nx = tip.x + Math.cos(a) * step, ny = tip.y + Math.sin(a) * step;
          t.segs.push([tip.x, tip.y, nx, ny]); tip.x = nx; tip.y = ny; tip.a = a; tip.len += step;
          if (tip.len >= tip.max) {
            t.tips.splice(i, 1); t.dots.push({ x: nx, y: ny, r: 1.2 + Math.random() * 1.2 });
            if (tip.gen < 4 && t.segs.length < 900) { const k = Math.random() < .7 ? 2 : 1; for (let j = 0; j < k; j++) t.tips.push({ x: nx, y: ny, a: a + (j ? 1 : -1) * (.35 + Math.random() * .5) * (k === 1 ? (Math.random() < .5 ? 1 : -1) : 1), len: 0, max: (30 + Math.random() * 60) * (1 - tip.gen * .12), gen: tip.gen + 1 }); }
          }
        }
        if (!t.tips.length) { t.alpha -= dt / 3500; if (t.alpha <= 0) { trees.splice(ti, 1); continue; } }
        ctx.globalAlpha = t.alpha * .55; ctx.strokeStyle = t.c; ctx.lineWidth = .9; ctx.beginPath();
        for (const s of t.segs) { ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); } ctx.stroke();
        ctx.globalAlpha = t.alpha; ctx.fillStyle = t.c; for (const d of t.dots) { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
        for (const tip of t.tips) { ctx.globalAlpha = t.alpha; ctx.beginPath(); ctx.arc(tip.x, tip.y, 1.6, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    };

    // Day: traces — walkers move on a hidden grid, turning only in right angles, leaving a path; a dot marks each turn, a ring each terminus.
    const walkers = [];
    const tickCircuit = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr, G = 28;
      ctx.clearRect(0, 0, W, H);
      if (!reduced && ts > spawnAt && walkers.length < 14) { const d = Math.floor(Math.random() * 4); walkers.push({ x: Math.round(Math.random() * W / G) * G, y: Math.round(Math.random() * H / G) * G, d, pts: [], left: 6 + Math.floor(Math.random() * 14), prog: 0, alpha: 1, c: Math.random() < .12 ? cyan : ink, done: false }); walkers[walkers.length - 1].pts.push([walkers[walkers.length - 1].x, walkers[walkers.length - 1].y]); spawnAt = ts + 500 + Math.random() * 700; }
      const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      for (let i = walkers.length - 1; i >= 0; i--) {
        const w = walkers[i];
        if (!w.done && !reduced) {
          w.prog += dt / 420;
          if (w.prog >= 1) {
            w.prog = 0; w.x += DIR[w.d][0] * G; w.y += DIR[w.d][1] * G; w.pts.push([w.x, w.y]); w.left--;
            if (Math.random() < .45) w.d = (w.d + (Math.random() < .5 ? 1 : 3)) % 4;
            if (react && p.x > -1e3 && Math.random() < .5) { const dx = p.x - w.x, dy = p.y - w.y; if (Math.abs(dx) > Math.abs(dy)) w.d = dx > 0 ? 0 : 2; else w.d = dy > 0 ? 1 : 3; }
            if (w.left <= 0 || w.x < 0 || w.x > W || w.y < 0 || w.y > H) w.done = true;
          }
        }
        if (w.done) { w.alpha -= dt / 3000; if (w.alpha <= 0) { walkers.splice(i, 1); continue; } }
        ctx.globalAlpha = w.alpha * .5; ctx.strokeStyle = w.c; ctx.lineWidth = 1; ctx.beginPath();
        w.pts.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
        if (!w.done) ctx.lineTo(w.x + DIR[w.d][0] * G * w.prog, w.y + DIR[w.d][1] * G * w.prog);
        ctx.stroke();
        ctx.globalAlpha = w.alpha; ctx.fillStyle = w.c;
        for (let k = 1; k < w.pts.length - 1; k++) { const a = w.pts[k - 1], b = w.pts[k], c2 = w.pts[k + 1]; if ((b[0] - a[0]) !== (c2[0] - b[0]) || (b[1] - a[1]) !== (c2[1] - b[1])) { ctx.beginPath(); ctx.arc(b[0], b[1], 1.6, 0, Math.PI * 2); ctx.fill(); } }
        const s = w.pts[0]; ctx.beginPath(); ctx.arc(s[0], s[1], 2.2, 0, Math.PI * 2); ctx.fill();
        if (w.done) { const e = w.pts[w.pts.length - 1]; ctx.strokeStyle = w.c; ctx.beginPath(); ctx.arc(e[0], e[1], 3.5, 0, Math.PI * 2); ctx.stroke(); }
        else { const hx = w.x + DIR[w.d][0] * G * w.prog, hy = w.y + DIR[w.d][1] * G * w.prog; ctx.beginPath(); ctx.arc(hx, hy, 2, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    };

    // Day: a neural net — layers of units joined by weighted synapses; a signal enters at the left, crosses layer by layer, and units light where it lands.
    const tickNeural = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr;
      ctx.clearRect(0, 0, W, H);
      // input
      if (!reduced && ts > spawnAt) { const col = layers[0]; const u = col[Math.floor(Math.random() * col.length)]; u.act = 1; spawnAt = ts + 1200 + Math.random() * 1400; }
      if (react && p.x > -1e3 && Math.random() < .02) { let best = null, bd = 1e9; for (const u of layers[0]) { const d = Math.hypot(u.x - p.x, u.y - p.y); if (d < bd) { bd = d; best = u; } } if (best && bd < 260) best.act = 1; }
      // propagate: a unit that just fired sends signals down its strongest synapses
      for (const s of synapses) {
        if (s.a.act > .98 && !s.a.sent && Math.random() < s.w) s.sig.push(0);
      }
      for (const u of nodes) { if (u.act > .98) u.sent = true; if (u.act < .5) u.sent = false; }
      for (const s of synapses) {
        const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
        ctx.globalAlpha = .06 + s.w * .16; ctx.strokeStyle = ink; ctx.lineWidth = .5 + s.w * .9;
        ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
        for (let i = s.sig.length - 1; i >= 0; i--) {
          s.sig[i] += dt / (900 + (1 - s.w) * 600); const t = ease(Math.min(1, s.sig[i]));
          ctx.globalAlpha = .9; ctx.fillStyle = cyan; ctx.beginPath(); ctx.arc(s.a.x + dx * t, s.a.y + dy * t, 1.6 + s.w, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = .35; ctx.strokeStyle = cyan; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(s.a.x + dx * Math.max(0, t - .18), s.a.y + dy * Math.max(0, t - .18)); ctx.lineTo(s.a.x + dx * t, s.a.y + dy * t); ctx.stroke();
          if (s.sig[i] >= 1) { s.sig.splice(i, 1); s.b.act = Math.min(1, s.b.act + .6 * s.w + .4); }
        }
      }
      for (const u of nodes) {
        const wob = 1 + (noise(ts * .0002 + u.seed) - .5) * .1;
        ctx.globalAlpha = .55 + u.act * .45; ctx.fillStyle = u.act > .3 ? cyan : ink;
        ctx.beginPath(); ctx.arc(u.x, u.y, u.r * wob * (1 + u.act * .6), 0, Math.PI * 2); ctx.fill();
        if (u.act > .02) { ctx.globalAlpha = u.act * .4; ctx.strokeStyle = cyan; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(u.x, u.y, u.r + 5 + (1 - u.act) * 10, 0, Math.PI * 2); ctx.stroke(); }
        u.act = Math.max(0, u.act - dt / 1400);
      }
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    };

    // Day: attention — a row of tokens; every so often one token reads the others, drawing arcs whose weight is how much it attends to each.
    const tickAttention = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr;
      ctx.clearRect(0, 0, W, H);
      const baseY = 64 + 280 - scrollY + 250; // seated under the hero copy when on the home view
      for (const n of nodes) n.y += (baseY - n.y) * .1;
      if (!reduced && ts > spawnAt) { const q = nodes[Math.floor(Math.random() * nodes.length)]; q.act = 1; q.w = nodes.map(m => m === q ? 0 : Math.pow(Math.random(), 3)); spawnAt = ts + 1800 + Math.random() * 1800; }
      if (react && p.x > -1e3) { let best = null, bd = 1e9; for (const n of nodes) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd) { bd = d; best = n; } } if (best && bd < 120 && best.act < .2) { best.act = 1; best.w = nodes.map(m => m === best ? 0 : Math.pow(Math.random(), 3)); } }
      // baseline thread through the tokens
      ctx.globalAlpha = .18; ctx.strokeStyle = ink; ctx.lineWidth = .8; ctx.beginPath(); nodes.forEach((n, i) => i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y)); ctx.stroke();
      for (const q of nodes) {
        if (q.act <= 0) continue;
        q.w.forEach((w, j) => {
          if (w < .04) return; const m = nodes[j], mid = (q.x + m.x) / 2, span = Math.abs(q.x - m.x), up = j % 2 ? 1 : -1;
          ctx.globalAlpha = q.act * w * .9; ctx.strokeStyle = w > .5 ? cyan : ink; ctx.lineWidth = .6 + w * 1.6;
          ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(mid, q.y - up * Math.min(H * .38, span * .55 + 20), m.x, m.y); ctx.stroke();
          ctx.globalAlpha = q.act * w; ctx.fillStyle = w > .5 ? cyan : ink; ctx.beginPath(); ctx.arc(m.x, m.y, 2.4 + w * 3, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = q.act; ctx.strokeStyle = cyan; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, 8, 0, Math.PI * 2); ctx.stroke();
        q.act = Math.max(0, q.act - dt / 3200);
      }
      for (const n of nodes) { ctx.globalAlpha = .9; ctx.fillStyle = n.act > 0 ? cyan : ink; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    };

    // Day: agent teams as constellations — a lead gathers a few agents into a figure, lines join them one by one, messages run
    // along the figure while it works, then the team disperses and another gathers elsewhere. Now and then two teams exchange a message.
    const teams = [];
    const tickAgents = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr, k = keep();
      ctx.clearRect(0, 0, W, H);
      if (!reduced && ts > spawnAt && teams.length < 5) {
        let cx, cy, tries = 0;
        do { cx = W * (.1 + Math.random() * .8); cy = H * (.12 + Math.random() * .76); tries++; } while (tries < 12 && (Math.hypot((cx - k.x) / (k.rx * 1.2), (cy - k.y) / (k.ry * 1.2)) < 1 || teams.some(t => Math.hypot(t.cx - cx, t.cy - cy) < 220)));
        const n = 4 + Math.floor(Math.random() * 5), members = [];
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = i ? 40 + Math.random() * 90 : 0; members.push({ tx: cx + Math.cos(a) * d, ty: cy + Math.sin(a) * d, x: cx + Math.cos(a) * d * 2.2 + (Math.random() - .5) * 200, y: cy + Math.sin(a) * d * 2.2 + (Math.random() - .5) * 200, r: i ? 1.8 + Math.random() * 1.4 : 3.2, lead: !i, seed: Math.random() * 1000 }); }
        // the figure: a spanning tree from the lead, plus one or two cross-links, like a constellation's connect-the-dots
        const links = []; for (let i = 1; i < n; i++) links.push([Math.floor(Math.random() * i), i, 0]);
        if (n > 4) links.push([1 + Math.floor(Math.random() * (n - 1)), 1 + Math.floor(Math.random() * (n - 1)), 0]);
        teams.push({ cx, cy, members, links: links.filter(l => l[0] !== l[1]), phase: 'gather', age: 0, life: 9000 + Math.random() * 7000, alpha: 0, msgs: [], drift: Math.random() * Math.PI * 2 });
        spawnAt = ts + 1500 + Math.random() * 2500;
      }
      for (let ti = teams.length - 1; ti >= 0; ti--) {
        const t = teams[ti]; t.age += dt;
        if (t.phase === 'gather') { t.alpha = Math.min(1, t.alpha + dt / 900); if (t.age > 2200) t.phase = 'work'; }
        else if (t.phase === 'work' && t.age > t.life) t.phase = 'disperse';
        else if (t.phase === 'disperse') { t.alpha -= dt / 1600; if (t.alpha <= 0) { teams.splice(ti, 1); continue; } }
        // members ease toward their seats, breathe slowly around them; on disperse they slide outward
        const wobT = ts * .00025;
        for (const m of t.members) {
          const bx = m.tx + (noise(wobT + m.seed) - .5) * 14, by = m.ty + (noise(wobT + m.seed + 50) - .5) * 14;
          if (t.phase === 'disperse') { m.x += (m.x - t.cx) * .004 * dt / 16; m.y += (m.y - t.cy) * .004 * dt / 16; }
          else { m.x += (bx - m.x) * (1 - Math.pow(.94, dt / 16)); m.y += (by - m.y) * (1 - Math.pow(.94, dt / 16)); }
          if (react && p.x > -1e3) { const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d < 120 && d > 1) { m.x += dx / d * .3 * (1 - d / 120); m.y += dy / d * .3 * (1 - d / 120); } }
        }
        // links draw in one at a time during gather, and carry messages while working
        for (const l of t.links) { if (t.phase !== 'disperse') l[2] = Math.min(1, l[2] + dt / 700 * (t.age > 600 ? 1 : 0)); }
        if (!reduced && t.phase === 'work' && Math.random() < dt / 1400 && t.msgs.length < 3) { const l = t.links[Math.floor(Math.random() * t.links.length)]; t.msgs.push({ l, t: 0, dir: Math.random() < .5 ? 1 : -1 }); }
        ctx.lineWidth = .9;
        let idx = 0;
        for (const l of t.links) {
          const a = t.members[l[0]], b = t.members[l[1]], stagger = Math.max(0, Math.min(1, (t.age - 600 - idx * 260) / 700)); idx++;
          const f = t.phase === 'disperse' ? 1 : stagger;
          if (f <= 0) continue;
          ctx.globalAlpha = t.alpha * .5; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); ctx.stroke();
        }
        for (let i = t.msgs.length - 1; i >= 0; i--) {
          const m = t.msgs[i]; m.t += dt / 1300; const a = t.members[m.dir > 0 ? m.l[0] : m.l[1]], b = t.members[m.dir > 0 ? m.l[1] : m.l[0]], u = ease(Math.min(1, m.t));
          ctx.globalAlpha = t.alpha; ctx.fillStyle = cyan; ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 2.2, 0, Math.PI * 2); ctx.fill();
          if (m.t >= 1) { t.msgs.splice(i, 1); b.flash = 1; }
        }
        for (const m of t.members) {
          ctx.globalAlpha = t.alpha; ctx.fillStyle = m.flash > 0 ? cyan : ink; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
          if (m.lead) { ctx.globalAlpha = t.alpha * .7; ctx.strokeStyle = ink; ctx.lineWidth = .9; ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 4, 0, Math.PI * 2); ctx.stroke(); }
          if (m.flash > 0) { ctx.globalAlpha = t.alpha * m.flash * .6; ctx.strokeStyle = cyan; ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 3 + (1 - m.flash) * 8, 0, Math.PI * 2); ctx.stroke(); m.flash -= dt / 700; }
        }
      }
      // inter-team messages: a faint dashed line between two leads, a dot crossing it
      if (!reduced && teams.length > 1 && Math.random() < dt / 6000 && !self.xmsg) { const a = teams[Math.floor(Math.random() * teams.length)]; let b = teams[Math.floor(Math.random() * teams.length)]; if (a !== b && a.phase === 'work' && b.phase === 'work') self.xmsg = { a, b, t: 0 }; }
      if (self.xmsg) {
        const x = self.xmsg, A = x.a.members[0], B = x.b.members[0]; x.t += dt / 2600; const u = ease(Math.min(1, x.t));
        ctx.globalAlpha = Math.min(x.a.alpha, x.b.alpha) * .25; ctx.strokeStyle = cyan; ctx.setLineDash([2, 6]); ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 1; ctx.fillStyle = cyan; ctx.beginPath(); ctx.arc(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u, 2.4, 0, Math.PI * 2); ctx.fill();
        if (x.t >= 1) { B.flash = 1; self.xmsg = null; }
      }
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    };

    // Day: type — lines of the site's own words are set one glyph at a time across the sheet, like text being generated, then unset.
    const lines = [];
    const tickType = (ts, dt) => {
      ctx.clearRect(0, 0, W, H);
      const k = keep();
      if (!reduced && ts > spawnAt && lines.length < 9) {
        const words = Array.from({ length: 3 + Math.floor(Math.random() * 5) }, () => WORDS[Math.floor(Math.random() * WORDS.length)]).join('　');
        let y, tries = 0; do { y = 40 + Math.random() * (H - 80); tries++; } while (tries < 10 && (Math.abs(y - k.y) < k.ry && k.rx > 10 || lines.some(l => Math.abs(l.y - y) < 36)));
        lines.push({ text: words, x: Math.random() * W * .5, y, n: 0, age: 0, alpha: 1, size: 13 + Math.floor(Math.random() * 3) * 3, c: Math.random() < .12 ? cyan : ink, phase: 'set' });
        spawnAt = ts + 700 + Math.random() * 900;
      }
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      for (let i = lines.length - 1; i >= 0; i--) {
        const l = lines[i]; l.age += dt;
        if (l.phase === 'set') { l.n = Math.min(l.text.length, l.n + dt / 70); if (l.n >= l.text.length && l.age > l.text.length * 70 + 4000) l.phase = 'unset'; }
        else { l.alpha -= dt / 1800; if (l.alpha <= 0) { lines.splice(i, 1); continue; } }
        ctx.font = l.size + 'px "Source Serif 4", "Noto Serif JP", serif'; ctx.fillStyle = l.c;
        const shown = l.text.slice(0, Math.floor(l.n));
        ctx.globalAlpha = l.alpha * .55; ctx.fillText(shown, l.x, l.y);
        if (l.phase === 'set' && l.n < l.text.length) { const w = ctx.measureText(shown).width; ctx.globalAlpha = .9; ctx.fillStyle = cyan; ctx.fillRect(l.x + w + 2, l.y - l.size * .8, 1.5, l.size); }
      }
      ctx.globalAlpha = 1;
    };

    // Day: halftone — a newsprint dot screen whose dot sizes follow a slow noise field, so tone drifts across the sheet like weather.
    const tickHalftone = (ts, dt) => {
      ctx.clearRect(0, 0, W, H);
      const G = 14, T = ts * .00004, react = opts.pointerReact !== false, p = self.ptr, k = keep();
      ctx.fillStyle = ink;
      for (let y = G / 2; y < H; y += G) for (let x = G / 2 + ((Math.floor(y / G) % 2) * G / 2); x < W; x += G) {
        let v = noise2(x * .0035 + T, y * .0035 - T * .6); v = Math.pow(v, 2.2);
        if (react && p.x > -1e3) { const d = Math.hypot(x - p.x, y - p.y); if (d < 160) v = Math.min(1, v + (1 - d / 160) * .5); }
        const e = Math.hypot((x - k.x) / k.rx, (y - k.y) / k.ry); if (e < 1.15) v *= Math.max(0, (e - .75) / .4);
        const r = v * G * .42; if (r < .3) continue;
        ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // Day: contour — a noise landscape drawn as level lines (marching squares), slowly deforming: a loss surface, a map of somewhere that keeps changing.
    const tickContour = (ts, dt) => {
      ctx.clearRect(0, 0, W, H);
      const G = 12, T = ts * .00003, cols = Math.ceil(W / G) + 1, rows = Math.ceil(H / G) + 1, react = opts.pointerReact !== false, p = self.ptr, k = keep();
      const f = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = i * G, y = j * G; let v = noise2(x * .0028 + T, y * .0028 + T * .5) * .7 + noise2(x * .009 - T, y * .009) * .3;
        if (react && p.x > -1e3) { const d = Math.hypot(x - p.x, y - p.y); v += Math.max(0, 1 - d / 200) * .25; }
        f[j * cols + i] = v;
      }
      const LV = 9; ctx.lineWidth = .8; ctx.strokeStyle = ink;
      for (let l = 1; l < LV; l++) {
        const iso = l / LV; ctx.globalAlpha = l % 3 === 0 ? .42 : .2; ctx.beginPath();
        for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
          const x = i * G, y = j * G;
          if (Math.hypot((x - k.x) / k.rx, (y - k.y) / k.ry) < 1) continue;
          const a = f[j * cols + i], b = f[j * cols + i + 1], c2 = f[(j + 1) * cols + i + 1], d = f[(j + 1) * cols + i];
          const idx = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c2 > iso ? 2 : 0) | (d > iso ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          const lerp = (p1, p2, v1, v2) => p1 + (p2 - p1) * ((iso - v1) / (v2 - v1 || 1e-6));
          const top = [lerp(x, x + G, a, b), y], right = [x + G, lerp(y, y + G, b, c2)], bottom = [lerp(x, x + G, d, c2), y + G], left = [x, lerp(y, y + G, a, d)];
          const seg = (P, Q) => { ctx.moveTo(P[0], P[1]); ctx.lineTo(Q[0], Q[1]); };
          switch (idx) {
            case 1: case 14: seg(left, bottom); break; case 2: case 13: seg(bottom, right); break; case 3: case 12: seg(left, right); break;
            case 4: case 11: seg(top, right); break; case 5: seg(left, top); seg(bottom, right); break; case 6: case 9: seg(top, bottom); break;
            case 7: case 8: seg(left, top); break; case 10: seg(top, right); seg(left, bottom); break;
          }
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    // Day: columns — a broadsheet's column furniture: light rectangles the width of a column appear, hold, and clear, as if pages were being made up.
    const blocks = [];
    const tickColumns = (ts, dt) => {
      ctx.clearRect(0, 0, W, H);
      const colW = Math.max(120, Math.min(220, W / 8)), gutter = 24, k = keep();
      const ncol = Math.floor((W - gutter) / (colW + gutter)), x0 = (W - (ncol * colW + (ncol - 1) * gutter)) / 2;
      if (!reduced && ts > spawnAt && blocks.length < 12) {
        const ci = Math.floor(Math.random() * ncol), span = Math.random() < .2 ? 2 : 1, h = 40 + Math.random() * 180, y = 30 + Math.random() * (H - h - 60), x = x0 + ci * (colW + gutter), w = colW * span + gutter * (span - 1);
        const cx = x + w / 2, cy = y + h / 2;
        if (Math.hypot((cx - k.x) / (k.rx + w / 2), (cy - k.y) / (k.ry + h / 2)) > 1 && !blocks.some(b => b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y)) blocks.push({ x, y, w, h, age: 0, life: 5000 + Math.random() * 6000, kind: Math.random() < .3 ? 'rule' : 'tone', c: Math.random() < .1 ? cyan : ink });
        spawnAt = ts + 500 + Math.random() * 700;
      }
      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i]; b.age += dt;
        const a = b.age < 600 ? ease(b.age / 600) : b.age > b.life ? Math.max(0, 1 - (b.age - b.life) / 900) : 1;
        if (b.age > b.life + 900) { blocks.splice(i, 1); continue; }
        if (b.kind === 'tone') { ctx.globalAlpha = a * .07; ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.w, b.h * a); }
        else { ctx.globalAlpha = a * .5; ctx.strokeStyle = b.c; ctx.lineWidth = 1; const n = Math.floor(b.h / 12); for (let r = 0; r < n * a; r++) { const w = b.w * (r === n - 1 ? .6 : 1); ctx.beginPath(); ctx.moveTo(b.x, b.y + 6 + r * 12); ctx.lineTo(b.x + w, b.y + 6 + r * 12); ctx.stroke(); } }
      }
      ctx.globalAlpha = 1;
    };

    // Day: a knowledge graph growing out of the posts — topics surface one at a time; when both ends of a relation are present
    // an edge draws in with its label; the graph settles by a light force layout, and old topics fade so it never fills the sheet.
    const gnodes = new Map(), gedges = [];
    let gNext = 0;
    const tickGraph = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr, k = keep();
      ctx.clearRect(0, 0, W, H);
      if (!reduced && ts > spawnAt) {
        // pick a topic adjacent to something already shown (so the graph grows outward), else any
        const shown = [...gnodes.keys()], cands = RELATIONS.filter(r => (shown.includes(r[0]) && !gnodes.has(r[1])) || (shown.includes(r[1]) && !gnodes.has(r[0]))).map(r => gnodes.has(r[0]) ? r[1] : r[0]);
        const name = cands.length && Math.random() < .85 ? cands[Math.floor(Math.random() * cands.length)] : TOPICS.filter(t => !gnodes.has(t))[Math.floor(Math.random() * Math.max(1, TOPICS.length - gnodes.size))];
        if (name && !gnodes.has(name)) {
          const anchor = RELATIONS.find(r => (r[0] === name && gnodes.has(r[1])) || (r[1] === name && gnodes.has(r[0])));
          const near = anchor ? gnodes.get(anchor[0] === name ? anchor[1] : anchor[0]) : null;
          // new topics surface anywhere on the sheet (biased to the emptiest region), so the graph spans the whole background
          const cells = [[.12, .15], [.5, .12], [.88, .15], [.1, .5], [.9, .5], [.12, .85], [.5, .88], [.88, .85]];
          const emptiest = cells.map(c => [c, [...gnodes.values()].reduce((s, n) => s + 1 / (1 + Math.hypot(n.x - c[0] * W, n.y - c[1] * H) / 120), 0)]).sort((a, b) => a[1] - b[1])[Math.floor(Math.random() * 3)][0];
          const x = emptiest[0] * W + (Math.random() - .5) * W * .16, y = emptiest[1] * H + (Math.random() - .5) * H * .16;
          gnodes.set(name, { name, x, y, vx: 0, vy: 0, age: 0, alpha: 0, born: gNext++, act: 0, com: communityOf(name) });
          for (const r of RELATIONS) if ((r[0] === name && gnodes.has(r[1])) || (r[1] === name && gnodes.has(r[0]))) gedges.push({ a: r[0], b: r[1], label: r[2], t: 0, act: 0 });
        }
        spawnAt = ts + 2600 + Math.random() * 2600;
        if (gnodes.size > Math.min(TOPICS.length - 1, 10 + Math.floor(W * H / 250000))) { const oldest = [...gnodes.values()].filter(n => !n.fading).sort((a, b) => a.born - b.born)[0]; if (oldest) oldest.fading = true; }
      }
      // degree (node size follows it, as GraphRAG draws entities) and a retrieval every so often: a query lands on one entity
      // and activation spreads along its edges, decaying by hop — the local-search step of GraphRAG made visible
      const degree = new Map(); for (const e of gedges) { degree.set(e.a, (degree.get(e.a) || 0) + 1); degree.set(e.b, (degree.get(e.b) || 0) + 1); }
      // agents: a retrieval agent enters from the sheet's edge, lands on an entry node, then walks the graph edge by edge
      // (preferring unvisited neighbours), lighting each entity it reads; after a few hops it leaves the way it came
      if (!self.agentsG) self.agentsG = [];
      if (!reduced && ts > (self.queryAt || 0) && gnodes.size > 3 && self.agentsG.length < 2) {
        const arr0 = [...gnodes.values()].filter(n => !n.fading && n.alpha > .8);
        if (arr0.length) {
          const entry = arr0[Math.floor(Math.random() * arr0.length)], fromLeft = entry.x < W / 2;
          self.agentsG.push({ x: fromLeft ? -30 : W + 30, y: entry.y + (Math.random() - .5) * 120, from: null, to: entry, t: 0, hops: 0, max: 4 + Math.floor(Math.random() * 4), visited: new Set(), phase: 'enter', alpha: 0, fromLeft });
        }
        self.queryAt = ts + 9000 + Math.random() * 8000;
      }
      for (let i = self.agentsG.length - 1; i >= 0; i--) {
        const g = self.agentsG[i];
        if (g.phase === 'leave') { g.alpha -= dt / 900; g.x += (g.fromLeft ? -1 : 1) * .6 * dt / 16; if (g.alpha <= 0) { self.agentsG.splice(i, 1); continue; } continue; }
        g.alpha = Math.min(1, g.alpha + dt / 600);
        if (!gnodes.has(g.to.name)) { g.phase = 'leave'; continue; }
        const sx = g.from ? g.from.x : g.x0 ?? (g.x0 = g.x), sy = g.from ? g.from.y : g.y0 ?? (g.y0 = g.y);
        g.t += dt / (g.phase === 'enter' ? 3200 : 2400);
        const u = ease(Math.min(1, g.t)); g.x = sx + (g.to.x - sx) * u; g.y = sy + (g.to.y - sy) * u;
        if (g.t >= 1) {
          g.to.act = 1; g.visited.add(g.to.name); g.hops++; g.phase = 'walk';
          const nbrs = gedges.filter(e => e.t >= 1 && (e.a === g.to.name || e.b === g.to.name)).map(e => gnodes.get(e.a === g.to.name ? e.b : e.a)).filter(Boolean);
          const fresh = nbrs.filter(n => !g.visited.has(n.name));
          const next = (fresh.length ? fresh : nbrs)[Math.floor(Math.random() * Math.max(1, (fresh.length ? fresh : nbrs).length))];
          if (!next || g.hops >= g.max) { g.phase = 'leave'; g.fromLeft = g.x < W / 2; }
          else { for (const e of gedges) if ((e.a === g.to.name && e.b === next.name) || (e.b === g.to.name && e.a === next.name)) e.act = 1; g.from = g.to; g.to = next; g.t = 0; }
        }
      }
      for (const e of gedges) {
        const a = gnodes.get(e.a), b = gnodes.get(e.b); if (!a || !b || e.t < 1) continue;
        for (const [s, d] of [[a, b], [b, a]]) if (s.act > .6 && d.act < s.act * .55 && !e.carry) { e.carry = { from: s, to: d, t: 0, v: s.act * .65 }; }
        if (e.carry) { e.carry.t += dt / 700; e.act = Math.max(e.act, .9); if (e.carry.t >= 1) { e.carry.to.act = Math.max(e.carry.to.act, e.carry.v); e.carry = null; } }
        e.act = Math.max(0, e.act - dt / 3600);
      }
      for (const n of gnodes.values()) n.act = Math.max(0, n.act - dt / 4500);
      // forces: repel, spring along edges, drift to centre-right, keep out of the hero copy
      const arr = [...gnodes.values()];
      for (const n of arr) {
        let fx = 0, fy = 0;
        for (const m of arr) { if (m === n) continue; const dx = n.x - m.x, dy = n.y - m.y, d2 = dx * dx + dy * dy + 40; const f = 9000 / d2; fx += dx / Math.sqrt(d2) * f; fy += dy / Math.sqrt(d2) * f; }
        const ex = (n.x - k.x) / k.rx, ey = (n.y - k.y) / k.ry, e = Math.hypot(ex, ey); if (e < 1.2 && e > 0) { fx += ex / e * 1.2 * (1.2 - e) * 4; fy += ey / e * 1.2 * (1.2 - e) * 4; }
        if (react && p.x > -1e3) { const dx = n.x - p.x, dy = n.y - p.y, d = Math.hypot(dx, dy); if (d < 140 && d > 1) { fx += dx / d * (1 - d / 140) * 1.5; fy += dy / d * (1 - d / 140) * 1.5; } }
        // gentle pull toward whichever side of the sheet the node already leans to, never toward the hero copy
        // weak pull toward the nearest of a few anchor points spread over the sheet, so the graph fills the background evenly
        const anchors = [[.14, .2], [.86, .2], [.1, .55], [.9, .55], [.2, .88], [.5, .9], [.8, .88]];
        const an = anchors.reduce((b, a) => { const d = Math.hypot(a[0] * W - n.x, a[1] * H - n.y); return d < b[0] ? [d, a] : b; }, [1e9, anchors[0]])[1];
        fx += (an[0] * W - n.x) * .0005; fy += (an[1] * H - n.y) * .0005;
        n.vx = (n.vx + fx * .008 * dt / 16) * .92; n.vy = (n.vy + fy * .008 * dt / 16) * .92;
      }
      // springs: shorter inside a community, longer across, so communities gather on their own; unlinked same-community pairs get a weak pull
      for (const e of gedges) { const a = gnodes.get(e.a), b = gnodes.get(e.b); if (!a || !b) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, rest = a.com === b.com ? Math.min(W, H) * .22 : Math.min(W, H) * .42, f = (d - rest) * .0018; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; }
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) { const a = arr[i], b = arr[j]; if (a.com !== b.com) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, far = Math.min(W, H) * .3; if (d > far) { const f = (d - far) * .0004; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; } }
      for (const n of arr) {
        if (!reduced) { n.x += n.vx * dt / 16; n.y += n.vy * dt / 16; }
        n.x = Math.max(60, Math.min(W - 60, n.x)); n.y = Math.max(30, Math.min(H - 30, n.y));
        // hard clamp outside the hero ellipse (labels sit on the outward side, so the node itself is the extent)
        const ex2 = (n.x - k.x) / (k.rx + 24), ey2 = (n.y - k.y) / (k.ry + 16), e2 = Math.hypot(ex2, ey2);
        if (e2 < 1 && e2 > 0) { n.x = k.x + ex2 / e2 * (k.rx + 24); n.y = k.y + ey2 / e2 * (k.ry + 16); n.vx *= .3; n.vy *= .3; }
        n.age += dt; n.alpha = n.fading ? Math.max(0, n.alpha - dt / 3600) : Math.min(1, n.alpha + dt / 1600);
        if (n.fading && n.alpha <= 0) { gnodes.delete(n.name); for (let i = gedges.length - 1; i >= 0; i--) if (gedges[i].a === n.name || gedges[i].b === n.name) gedges.splice(i, 1); }
      }
      // community fields: a soft tinted cloud under each group of three or more, with the community's summary name set above it
      ctx.textBaseline = 'middle';
      for (const c of COMMUNITIES) {
        const mem = arr.filter(n => n.com === c && n.alpha > .05); if (mem.length < 2) continue;
        // the field is the convex-ish hull of the members, softened: circles at members plus along each pair closer than the community span
        const span = Math.min(W, H) * .32;
        const al = Math.min(1, mem.reduce((s, n) => s + n.alpha, 0) / mem.length) * Math.min(1, (mem.length - 1) / 2);
        // one quiet dashed outline per community: the padded convex hull of its members (no filled circles)
        if (mem.length >= 3) {
          const pts = mem.map(n => [n.x, n.y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
          const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
          const lower = []; for (const p of pts) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
          const upper = []; for (const p of [...pts].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
          const hull = lower.slice(0, -1).concat(upper.slice(0, -1));
          const cx = hull.reduce((s, p) => s + p[0], 0) / hull.length, cy = hull.reduce((s, p) => s + p[1], 0) / hull.length;
          ctx.globalAlpha = al * .3; ctx.strokeStyle = ink; ctx.lineWidth = .8; ctx.setLineDash([2, 5]); ctx.lineJoin = 'round'; ctx.beginPath();
          hull.forEach((p, i) => { const dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy) || 1, x = p[0] + dx / d * 34, y = p[1] + dy / d * 34; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
          ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
        }
        if (mem.length >= 3) {
          const cx = mem.reduce((s, n) => s + n.x, 0) / mem.length, top = Math.min(...mem.map(n => n.y)) - 58;
          if (Math.hypot((cx - k.x) / k.rx, (top - k.y) / k.ry) > 1.05) { ctx.globalAlpha = al * .55; ctx.fillStyle = ink; ctx.font = '600 10px "Source Serif 4", "Noto Serif JP", serif'; ctx.textAlign = 'center'; ctx.fillText(c.name.toUpperCase() + ' · ' + mem.length, cx, top); }
        }
      }
      ctx.font = '11px "Source Serif 4", "Noto Serif JP", serif'; ctx.textAlign = 'center';
      for (const e of gedges) {
        const a = gnodes.get(e.a), b = gnodes.get(e.b); if (!a || !b) continue;
        e.t = Math.min(1, e.t + dt / 2000); const u = ease(e.t), al = Math.min(a.alpha, b.alpha);
        ctx.globalAlpha = al * (.32 + e.act * .5); ctx.strokeStyle = e.act > .1 ? cyan : ink; ctx.lineWidth = .9 + e.act * .8; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u); ctx.stroke();
        if (e.carry) { const c = e.carry, w = ease(Math.min(1, c.t)); ctx.globalAlpha = al; ctx.fillStyle = cyan; ctx.beginPath(); ctx.arc(c.from.x + (c.to.x - c.from.x) * w, c.from.y + (c.to.y - c.from.y) * w, 2.4, 0, Math.PI * 2); ctx.fill(); }
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, midIn = Math.hypot((mx - k.x) / k.rx, (my - k.y) / k.ry) < 1.05, longEnough = Math.hypot(b.x - a.x, b.y - a.y) > 90;
        if (e.t >= 1 && !midIn && longEnough) { // labels only where they have room and never over the hero copy
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.abs(ang) > Math.PI / 2 ? ang + Math.PI : ang);
          const w = ctx.measureText(e.label).width + 8; ctx.globalAlpha = al; ctx.fillStyle = col('--color-bg', '#f3f2f2'); ctx.fillRect(-w / 2, -7, w, 14);
          ctx.globalAlpha = al * .6; ctx.fillStyle = ink; ctx.font = 'italic 11px "Source Serif 4", serif'; ctx.fillText(e.label, 0, 0); ctx.restore();
          ctx.font = '11px "Source Serif 4", "Noto Serif JP", serif';
        } else if (e.t < 1) { ctx.globalAlpha = al; ctx.fillStyle = cyan; ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 2.2, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.font = '13px "Source Serif 4", "Noto Serif JP", serif';
      // labels: outward side (away from the hero), knocked out of the paper so they never collide with lines; nudged apart when two would overlap
      const placed = [];
      for (const n of arr.sort((a, b) => a.y - b.y)) {
        const deg = degree.get(n.name) || 0, r = 2.6 + Math.min(4, deg) * .7, fresh = n.age < 1800 ? 1 - n.age / 1800 : 0, lit = Math.max(fresh, n.act);
        if (n.act > .05) { ctx.globalAlpha = n.alpha * n.act * .35; ctx.fillStyle = cyan; ctx.beginPath(); ctx.arc(n.x, n.y, r + 6 + (1 - n.act) * 10, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = n.alpha; ctx.fillStyle = lit > .05 ? cyan : ink; ctx.beginPath(); ctx.arc(n.x, n.y, r + fresh * 2, 0, Math.PI * 2); ctx.fill();
        if (deg >= 3) { ctx.globalAlpha = n.alpha * .6; ctx.strokeStyle = ink; ctx.lineWidth = .9; ctx.beginPath(); ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2); ctx.stroke(); }
        const shown = n.age < 1800 ? n.name.slice(0, Math.ceil(n.name.length * n.age / 1800)) : n.name;
        const left = n.x < k.x, tw = ctx.measureText(shown).width;
        let ly = n.y; for (const q of placed) { if (Math.abs(q.x - n.x) < 120 && Math.abs(q.y - ly) < 15) ly = q.y + 15; }
        placed.push({ x: n.x, y: ly });
        const lx = left ? n.x - r - 8 - tw : n.x + r + 8;
        ctx.globalAlpha = n.alpha * .85; ctx.fillStyle = col('--color-bg', '#f3f2f2'); ctx.fillRect(lx - 3, ly - 8, tw + 6, 16);
        ctx.globalAlpha = n.alpha * (.75 + lit * .25); ctx.fillStyle = lit > .3 ? col('--color-accent-700', '#006786') : ink; ctx.textAlign = 'left'; ctx.fillText(shown, lx, ly);
        ctx.textAlign = 'center';
      }
      // the agents: a cyan ring with a dot, a short trail behind, and a small 'agent' tag while walking
      ctx.font = 'italic 10px "Source Serif 4", serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (const g of self.agentsG) {
        ctx.globalAlpha = g.alpha; ctx.strokeStyle = cyan; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(g.x, g.y, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = cyan; ctx.beginPath(); ctx.arc(g.x, g.y, 2.2, 0, Math.PI * 2); ctx.fill();
        if (g.phase !== 'leave' && g.from) { const sx = g.from.x, sy = g.from.y; ctx.globalAlpha = g.alpha * .5; ctx.beginPath(); ctx.moveTo(sx + (g.x - sx) * .6, sy + (g.y - sy) * .6); ctx.lineTo(g.x, g.y); ctx.stroke(); }
        ctx.globalAlpha = g.alpha * .7; ctx.fillStyle = col('--color-accent-700', '#006786'); ctx.fillText('agent', g.x + 11, g.y - 8);
      }
      ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
    };

    // Day: the same sky as a printed star chart — ink figures on the paper, names set in the serif, a faint plate grid.
    const tickChart = (ts, dt) => {
      const react = opts.pointerReact !== false, p = self.ptr;
      const drift = reduced ? 0 : (ts - t0) * .0025;
      ctx.clearRect(0, 0, W, H);
      const pos = n => ({ x: ((n.x + drift) % (W + 40) + (W + 40)) % (W + 40) - 20, y: n.y });
      // plate grid: hairlines every 120px, drifting with the sky
      ctx.globalAlpha = .06; ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.setLineDash([2, 6]);
      for (let x = ((drift % 120) + 120) % 120; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 60; y < H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.setLineDash([]);
      ctx.lineWidth = .8;
      for (const [i, j] of edges) {
        const a = pos(nodes[i]), b = pos(nodes[j]); if (Math.abs(a.x - b.x) > W / 2) continue;
        ctx.globalAlpha = .45; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      if (react && p.x > -1e3) {
        for (const n of nodes) { if (n.field) continue; const q = pos(n), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 180) { ctx.globalAlpha = (1 - d / 180) * .6; ctx.strokeStyle = cyan; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } }
      }
      if (!reduced && !frozen && ts > spawnAt && pulses.length < 6 && edges.length) {
        // [shingolab] 線が描かれない辺（回り込みで両端が画面の逆側に分かれたもの）には点を流さない
        const e = edges[Math.floor(Math.random() * edges.length)], ea = pos(nodes[e[0]]), eb = pos(nodes[e[1]]);
        if (Math.abs(ea.x - eb.x) <= W / 2) pulses.push({ a: nodes[e[0]], b: nodes[e[1]], t: 0, wraps: true });
        spawnAt = ts + 1400 + Math.random() * 1600;
      }
      drawPulses(dt, cyan, pos);
      for (const n of nodes) {
        const q = pos(n);
        if (n.field) { ctx.globalAlpha = .22; ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(q.x, q.y, n.r * .9, 0, Math.PI * 2); ctx.fill(); continue; }
        // printed star: solid dot; the brighter the star, the larger the dot, with a thin halo ring on the brightest
        ctx.globalAlpha = 1; ctx.fillStyle = n.flash > 0 ? cyan : ink; ctx.beginPath(); ctx.arc(q.x, q.y, n.r * .9, 0, Math.PI * 2); ctx.fill();
        if (n.r > 2.4) { ctx.globalAlpha = .5; ctx.strokeStyle = ink; ctx.lineWidth = .8; ctx.beginPath(); ctx.arc(q.x, q.y, n.r * 1.9, 0, Math.PI * 2); ctx.stroke(); }
        if (n.flash > 0) { ctx.globalAlpha = n.flash; ctx.strokeStyle = cyan; ctx.beginPath(); ctx.arc(q.x, q.y, n.r + 8 * (1 - n.flash), 0, Math.PI * 2); ctx.stroke(); n.flash -= dt / 700; }
      }
      ctx.globalAlpha = .55; ctx.fillStyle = ink; ctx.font = 'italic 13px "Source Serif 4", "Noto Serif JP", serif'; ctx.textAlign = 'center';
      for (const l of labels) { const q = pos(l); ctx.fillText(l.name, q.x, q.y); }
      ctx.globalAlpha = 1;
    };

    const tickNight = (ts, dt) => {
      // [shingolab] 実際の空は日周運動しかしないので、演出のための横流しはしない
      const drift = (reduced || realSky) ? 0 : (ts - t0) * .0025; // the whole sky wheels very slowly
      ctx.clearRect(0, 0, W, H);
      const pos = realSky ? (n => n) : (n => ({ x: ((n.x + drift) % (W + 40) + (W + 40)) % (W + 40) - 20, y: n.y }));
      // constellation lines
      ctx.lineWidth = .8;
      for (const [i, j] of edges) {
        const a = pos(nodes[i]), b = pos(nodes[j]); if (Math.abs(a.x - b.x) > W / 2) continue;
        ctx.globalAlpha = .28; ctx.strokeStyle = '#9fb4d6';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      // [shingolab] 星からカーソルへ線を伸ばす演出は外した（実際の星空に無いものなので）
      if (!reduced && !frozen && ts > spawnAt && pulses.length < 6 && edges.length) {
        // [shingolab] 線が描かれない辺（回り込みで両端が画面の逆側に分かれたもの）には点を流さない
        const e = edges[Math.floor(Math.random() * edges.length)], ea = pos(nodes[e[0]]), eb = pos(nodes[e[1]]);
        if (realSky || Math.abs(ea.x - eb.x) <= W / 2) pulses.push({ a: nodes[e[0]], b: nodes[e[1]], t: 0, wraps: !realSky });
        spawnAt = ts + 1400 + Math.random() * 1600;
      }
      drawPulses(dt, '#8fd3ea', pos);
      ctx.globalCompositeOperation = 'lighter';
      for (const n of nodes) {
        const q = pos(n);
        // slow breathing from noise, not a blink: ±12%
        const br = n.field ? 1 : .88 + noise(ts * .0003 + n.seed) * .24;
        ctx.globalAlpha = n.a * br; ctx.fillStyle = n.c;
        if (!n.field) { ctx.globalAlpha = n.a * br * .18; ctx.beginPath(); ctx.arc(q.x, q.y, n.r * 3.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = n.a * br; }
        ctx.beginPath(); ctx.arc(q.x, q.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    // [shingolab] pos は生成時のクロージャに閉じ込めず引数で受ける。空は時間とともに流れるので、
    // 生成時の変換を使い続けると点が星座線から少しずつ離れていく
    const drawPulses = (dt, color, pos) => {
      for (let i = pulses.length - 1; i >= 0; i--) {
        const q = pulses[i]; q.t += dt / 1600;
        const A = pos ? pos(q.a) : q.a, B = pos ? pos(q.b) : q.b, t = ease(Math.min(1, q.t));
        // 流している途中で辺が画面端の回り込みをまたいだら、線が消えるので点も消す
        if (q.wraps && Math.abs(A.x - B.x) > W / 2) { pulses.splice(i, 1); continue; }
        // [shingolab] 着いた瞬間に消さず、短い余韻を引いてから消える
        const out = q.t <= 1 ? 1 : 1 - (q.t - 1) / .6;
        if (out <= 0) { pulses.splice(i, 1); continue; }
        if (q.t >= 1 && !q.arrived) { q.arrived = true; q.b.flash = 1; }
        const x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t;
        // 尾は始点側を透明にして先端に向かって濃くする（一様な線だと消え際が硬い）
        const tail = ctx.createLinearGradient(A.x, A.y, x, y);
        tail.addColorStop(0, 'transparent'); tail.addColorStop(1, color);
        ctx.globalAlpha = .3 * out; ctx.strokeStyle = tail; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(x, y); ctx.stroke(); ctx.lineWidth = 1;
        ctx.globalAlpha = out; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    };

    const tick = ts => {
      if (!t0) t0 = ts;
      const dt = Math.min(40, ts - last || 16); last = ts;
      if (night) tickNight(ts, dt); else if (chart) tickChart(ts, dt); else if (orbits) tickOrbits(ts, dt); else if (flow) tickFlow(ts, dt); else if (rain) tickRain(ts, dt); else if (letterRain) tickLetterRain(ts, dt); else if (letterRain3) tickLetterRain3D(ts, dt); else if (flock) tickFlock(ts, dt); else if (branch) tickBranch(ts, dt); else if (circuit) tickCircuit(ts, dt); else if (neural) tickNeural(ts, dt); else if (attention) tickAttention(ts, dt); else if (agents) tickAgents(ts, dt); else if (typeset) tickType(ts, dt); else if (halftone) tickHalftone(ts, dt); else if (contour) tickContour(ts, dt); else if (columns) tickColumns(ts, dt); else if (graph) tickGraph(ts, dt); else if (figures) tickFigures(ts, dt); else tickPaper(ts, dt);
      if (!frozen) self.raf = requestAnimationFrame(tick);
    };
    self.raf = requestAnimationFrame(tick);
  };
  start();
  return { update(o) { Object.assign(opts, o); }, restart() { stop(); start(); }, destroy: stop, options: opts };
}
global.ShingolabBg = ShingolabBg;
// [shingolab] ホームの回廊 (corridor-world) が同じ星空を 3D の空間に置けるよう、星のデータと計算を出す
// [shingolab] 夜の星空で「どの星を、画面のどこに、どの大きさと明るさで描くか」を返す (seedNight の実際の空と同じ決まり)。
// ホームの回廊は、これを元に星を 3D の空間へ置く。着いた先のページに描かれる星と同じ位置に収めるため。
// 画面の外にある星 (seen: false) も返す。回廊では視点が動くので、外の星も見えることがある
const skySnapshot = (W, H, view = SKY_VIEW, ms = skyTime(), obs = OBSERVER) => {
  const sky = makeSky(W, H, ms, obs.lat, obs.lon, view);
  const field = []; let inView = 0;
  for (let i = 0; i < 2400; i++) {
    const q = sky.star(hash(i * 2 + 1) * 24, Math.asin(hash(i * 2 + 2) * 2 - 1) / DEG);
    if (!q || sky.low(q.alt)) continue;
    const seen = !(q.x < -40 || q.x > W + 40 || q.y < -40 || q.y > H + 40);
    if (seen) inView++;
    field.push({ x: q.x, y: q.y, r: .3 + Math.pow(hash(i * 3 + 3), 3) * 1.3, a: .25 + hash(i * 3 + 5) * .5, c: TINTS[Math.floor(hash(i * 5 + 7) * TINTS.length)], rank: hash(i * 7 + 13), seen, id: i });
  }
  const want = Math.round((W * H) / 3600), keep = inView > want ? want / inView : 1;
  const figures = [];
  for (const name of Object.keys(CONSTELLATIONS)) {
    const k = CONSTELLATIONS[name], pts = k.stars.map(([ra, dec]) => sky.star(ra, dec));
    if (pts.some(q => !q || sky.low(q.alt))) continue;
    if (sky.low(pts.reduce((t, q) => t + q.alt, 0) / pts.length, 8)) continue;
    const cx = pts.reduce((t, q) => t + q.x, 0) / pts.length, cy = pts.reduce((t, q) => t + q.y, 0) / pts.length;
    if (cx < -W * .2 || cx > W * 1.2 || cy < -H * .2 || cy > H * 1.2) continue;
    figures.push({ name, stars: pts.map((q, i) => ({ x: q.x, y: q.y, r: 1.1 + Math.max(0, 3.6 - k.mag[i]) * .55, a: .85, c: starTint(name, i) })), lines: k.lines });
  }
  return { stars: field.filter(s => s.rank <= keep), figures };
};
ShingolabBg.sky = { CONSTELLATIONS, OBSERVER, TINTS, skyTime, gmstDeg, altAz, starTint, hash, snapshot: skySnapshot };
})(window);
