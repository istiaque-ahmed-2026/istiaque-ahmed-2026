// Builds the profile visuals in assets/v5. See MAINTENANCE.md for setup.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const opentype = require('opentype.js');
const SRC = path.join(__dirname, 'sources'), OUT = path.join(__dirname, '../assets/v5');
const FONTS = process.env.INTER_DIR || '/usr/share/fonts/opentype/inter';
const load = f => opentype.loadSync(path.join(FONTS, f));
const F = { display: load('InterDisplay-ExtraBold.otf'), mid: load('InterDisplay-Medium.otf'), bold: load('Inter-Bold.otf'), semi: load('Inter-SemiBold.otf') };
const r1 = n => Math.round(n * 10) / 10;
const data = f => `data:image/${f.endsWith('jpg') ? 'jpeg' : 'webp'};base64,` + fs.readFileSync(path.join(SRC, f)).toString('base64');
const T = {
  dark: { bg0: '#16181d', bg1: '#08090b', ink: '#f6f3ea', mut: '#a7aab1', line: '#2b2f37', chip: '#15181d', acc: '#f7c93e', cool: '#86b6ff', dot: '#343943', glow: .3, trace: '#3b414c', on: '#15130a' },
  light: { bg0: '#fffdf8', bg1: '#f1ecdd', ink: '#17181b', mut: '#5a5b60', line: '#d9d2bf', chip: '#fffefa', acc: '#dfa400', cool: '#2f67b5', dot: '#d3cbb6', glow: .14, trace: '#c5bda7', on: '#17140a' }
};
// Text becomes outlines, so it looks the same on every device.
function text(x, y, s, size, font, fill, anchor = 'start', track = 0) {
  const f = F[font], w = f.getAdvanceWidth(s, size) + track * (s.length - 1);
  let cx = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, d = '';
  const g = f.stringToGlyphs(s);
  g.forEach((q, i) => { d += q.getPath(cx, y, size).toPathData(1); cx += q.advanceWidth * size / f.unitsPerEm + track + (g[i + 1] ? f.getKerningValue(q, g[i + 1]) * size / f.unitsPerEm : 0); });
  return `<path fill="${fill}" d="${d}"/>`;
}
const svg = (w, h, title, c, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${title}</title><style>.still{display:none}@media (prefers-reduced-motion:reduce){.move{display:none}.still{display:inline}}</style><defs><linearGradient id="bg" x2=".6" y2="1"><stop stop-color="${c.bg0}"/><stop offset="1" stop-color="${c.bg1}"/></linearGradient><clipPath id="frame"><rect width="${w}" height="${h}" rx="16"/></clipPath>${defs}</defs><g clip-path="url(#frame)"><rect width="${w}" height="${h}" fill="url(#bg)"/>${body}</g><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="15.5" fill="none" stroke="${c.line}" stroke-width="1.5"/></svg>`;
const icon = (n, x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s / 24})" fill="${fill}" d="${fs.readFileSync(path.join(SRC, n + '.svg'), 'utf8').match(/ d="([^"]+)"/)[1]}"/>`;

function hero(t, gray, m) {
  const c = T[t], W = m ? 400 : 846, H = m ? 236 : 330, P = m ? 148 : 236, px = m ? 230 : 548, py = m ? 52 : 54, n = gray.n, p = P / n;
  const lv = {};
  gray.px.forEach(([l, bgd], i) => {
    const x = r1(px + (i % n + .5) * p), y = r1(py + (Math.floor(i / n) + .5) * p), v = t === 'dark' ? l : 1 - l;
    const lit = !bgd && (t === 'dark' ? l > .3 : l < .72), size = bgd ? .22 : Math.max(.3, Math.min(.95, .25 + v * .85)), q = (lit ? 'a' : bgd ? 'b' : 'c') + Math.round(size * 7);
    (lv[q] = lv[q] || []).push(`M${x} ${y}h0`);
  });
  const half = Object.entries(lv).map(([k, d]) => `<path stroke="${k[0] === 'a' ? (t === 'dark' ? c.acc : c.ink) : k[0] === 'b' ? c.dot : c.cool}" ${k[0] === 'c' ? 'opacity=".55"' : ''} stroke-width="${r1(+k.slice(1) / 7 * p)}" d="${d.join('')}"/>`).join('');
  const k = m ? 18 : 30, o = m ? 5 : 8, L = px - o, R = px + P + o, U = py - o, D = py + P + o;
  const corners = `M${L} ${U + k}V${U}H${L + k}M${R - k} ${U}H${R}V${U + k}M${R} ${D - k}V${D}H${R - k}M${L + k} ${D}H${L}V${D - k}`;
  const dur = '14s', key = 'keyTimes="0;.07;.27;.94;1" repeatCount="indefinite"';
  const ph = `<image href="${data('portrait.jpg')}" x="${px}" y="${py}" width="${P}" height="${P}"/>`;
  const tw = m ? 46 : 62, tag = `<rect x="${L - (m ? 1.5 : 2.5)}" y="${U - (m ? 22 : 31)}" width="${tw}" height="${m ? 20 : 28}" fill="${c.acc}"/>` + text(L - 2 + tw / 2, U - (m ? 7.5 : 11), 'face', m ? 13 : 18, 'bold', c.on, 'middle');
  const box = `<path d="${corners}" fill="none" stroke="${c.acc}" stroke-width="${m ? 3 : 5}"/>${tag}`;
  const defs = `<clipPath id="scan"><rect x="${px}" y="${py}" width="${P}" height="${P}"><animate attributeName="height" values="0;0;${P};${P};0" ${key} dur="${dur}"/></rect></clipPath>
<pattern id="dots" width="${m ? 10 : 14}" height="${m ? 10 : 14}" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.1" fill="${c.dot}"/></pattern><linearGradient id="fade"><stop offset=".3" stop-color="#000"/><stop offset=".75" stop-color="#fff"/></linearGradient><mask id="mk"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
<radialGradient id="glow"><stop stop-color="${c.acc}" stop-opacity="${c.glow}"/><stop offset="1" stop-color="${c.acc}" stop-opacity="0"/></radialGradient><linearGradient id="beam" x2="0" y2="1"><stop stop-color="${c.acc}" stop-opacity="0"/><stop offset="1" stop-color="${c.acc}" stop-opacity=".5"/></linearGradient>`;
  const bh = m ? 34 : 60, bx = m ? 205 : 470;
  const words = m ? text(22, 92, 'Istiaque', 42, 'display', c.ink, 'start', -1) + text(22, 134, 'Ahmed', 42, 'display', c.ink, 'start', -1) + text(23, 166, 'Computer vision', 18, 'mid', c.mut) + text(23, 188, 'and data science', 18, 'mid', c.mut)
    : text(46, 142, 'Istiaque', 84, 'display', c.ink, 'start', -2.4) + text(46, 222, 'Ahmed', 84, 'display', c.ink, 'start', -2.4) + text(49, 270, 'Computer vision and data science', 26, 'mid', c.mut);
  return svg(W, H, 'Istiaque Ahmed, computer vision and data science', c, `<rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#mk)"/><ellipse cx="${px + P / 2}" cy="${py + P / 2}" rx="${P * 1.25}" ry="${P}" fill="url(#glow)"/>
<rect x="${px}" y="${py}" width="${P}" height="${P}" fill="${c.bg1}"/><g stroke-linecap="round" fill="none">${half}</g>
<g class="move"><g clip-path="url(#scan)">${ph}</g><g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.065;.075;.262;.275;1" dur="${dur}" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 ${P};0 ${P}" keyTimes="0;.07;.27;1" dur="${dur}" repeatCount="indefinite"/><rect x="${bx}" y="${py - bh}" width="${W - bx}" height="${bh}" fill="url(#beam)"/><path d="M${bx} ${py}H${W}" stroke="${c.acc}" stroke-width="2.5"/></g></g>
<g><animate attributeName="opacity" values="0;0;1;0;1;1;0" keyTimes="0;.27;.28;.29;.3;.94;1" dur="${dur}" repeatCount="indefinite"/>${box}</g></g>
<g class="still">${ph}${box}</g>${words}`, defs);
}
function button(t, label, mark) {
  const c = T[t], tw = F.semi.getAdvanceWidth(label, 15.5), w = Math.ceil(tw + (mark ? 28 : 0) + 36), x = 18 + (mark ? 28 : 0);
  const g = mark === 'in' ? `<rect x="18" y="11.5" width="19" height="19" rx="3" fill="${c.acc}"/>` + text(27.5, 26, 'in', 13.5, 'bold', c.on, 'middle') : mark ? icon(mark, 17, 10.5, 21, c.acc) : '';
  return svg(w, 42, label, c, g + text(x, 26.5, label, 15.5, 'semi', c.ink)).replace(/rx="1(6|5\.5)"/g, 'rx="9"');
}
// Contact: a dotted globe with Dhaka detected on it, and four matching cards.
const C = {
  dark: { bg0: '#101a30', bg1: '#05070d', ink: '#f4f7ff', mut: '#9fb0cf', line: '#263552', land: '#7fb2ff', acc: '#f7c93e', on: '#15130a', sea: '#3d6fd0' },
  light: { bg0: '#ffffff', bg1: '#e6eefb', ink: '#111a2e', mut: '#50607d', line: '#c3d1ea', land: '#3b6fc4', acc: '#eab000', on: '#17140a', sea: '#9dbcf0' }
};
const globeData = JSON.parse(fs.readFileSync(path.join(SRC, 'globe.json')));
function contactPanel(t, m) {
  const c = C[t], W = m ? 400 : 846, H = m ? 440 : 300, R = m ? 165 : 225, gx = m ? 200 : 640, gy = m ? 385 : 262;
  const at = ([x, y]) => [r1(gx + x * R), r1(gy + y * R)], bands = [[], [], []];
  globeData.dots.forEach(([x, y, z]) => { const [px, py] = at([x, y]); if (py < H + 2) bands[z > .7 ? 2 : z > .35 ? 1 : 0].push(`M${px} ${py}h0`); });
  const land = bands.map((d, i) => `<path d="${d.join('')}" stroke="${c.land}" stroke-width="${(m ? .72 : 1) * [2, 2.8, 3.5][i]}" stroke-linecap="round" opacity="${[.35, .6, .95][i]}"/>`).join('');
  const [dx, dy] = at(globeData.places.dhaka);
  const arcs = ['a', 'b', 'c', 'd'].map(k => { const [x, y] = at(globeData.places[k]), mx = (x + dx) / 2, my = (y + dy) / 2, l = Math.hypot(x - dx, y - dy); return `M${x} ${y}Q${r1(mx)} ${r1(my - l * .42)} ${dx} ${dy}`; });
  const b = m ? 15 : 20, q = b * .5;
  const box = `M${dx - b} ${dy - q}V${dy - b}H${dx - q}M${dx + q} ${dy - b}H${dx + b}V${dy - q}M${dx + b} ${dy + q}V${dy + b}H${dx + q}M${dx - q} ${dy + b}H${dx - b}V${dy + q}`;
  const tw = m ? 52 : 62, th = m ? 20 : 24;
  const ping = [0, 1.5].map(d => `<circle class="move" cx="${dx}" cy="${dy}" r="4" fill="none" stroke="${c.acc}" stroke-width="1.5" opacity="0"><animate attributeName="r" values="4;${b * 2.4}" dur="3s" begin="${d}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="3s" begin="${d}s" repeatCount="indefinite"/></circle>`).join('');
  const globe = `<circle cx="${gx}" cy="${gy}" r="${R * 1.35}" fill="url(#halo)"/><circle cx="${gx}" cy="${gy}" r="${R}" fill="url(#sea)" stroke="${c.land}" stroke-opacity=".5"/>${land}<path d="${arcs.join('')}" fill="none" stroke="${c.acc}" stroke-opacity="${t === 'dark' ? .5 : .85}" stroke-width="1.4"/>` + arcs.map((d, i) => pulse(d, 3 + i * .4, i * .8, m ? 5 : 7)).join('') + ping + `<circle cx="${dx}" cy="${dy}" r="${m ? 3.5 : 4.5}" fill="${c.acc}"/><path d="${box}" fill="none" stroke="${c.acc}" stroke-width="${m ? 2.5 : 3}"/><rect x="${dx - b - 1.5}" y="${dy - b - th - 2}" width="${tw}" height="${th}" fill="${c.acc}"/>` + text(dx - b - 1.5 + tw / 2, dy - b - (m ? 8 : 9.5), 'Dhaka', m ? 13 : 15.5, 'bold', c.on, 'middle');
  const words = m ? text(24, 56, 'Have a unique idea', 34, 'display', c.ink, 'start', -.6) + text(24, 95, 'or an opportunity?', 34, 'display', c.ink, 'start', -.6) + text(25, 128, 'Tell me about it. If it’s a good fit,', 17.5, 'mid', c.mut) + text(25, 152, 'I’d love to work on it with you.', 17.5, 'mid', c.mut)
    : text(40, 112, 'Have a unique idea', 43, 'display', c.ink, 'start', -.9) + text(40, 162, 'or an opportunity?', 43, 'display', c.ink, 'start', -.9) + text(42, 207, 'Tell me about it. If it’s a good fit,', 19, 'mid', c.mut) + text(42, 234, 'I’d love to work on it with you.', 19, 'mid', c.mut);
  const defs = glowDefs(c) + `<radialGradient id="halo"><stop offset=".6" stop-color="${c.sea}" stop-opacity="${t === 'dark' ? .55 : .5}"/><stop offset="1" stop-color="${c.sea}" stop-opacity="0"/></radialGradient><radialGradient id="sea" cx=".6" cy=".25" r=".9"><stop stop-color="${t === 'dark' ? '#17305f' : '#ffffff'}"/><stop offset="1" stop-color="${t === 'dark' ? '#060b17' : '#d3e2fb'}"/></radialGradient>`;
  return svg(W, H, 'Have a unique idea or an opportunity? Tell me about it. If it’s a good fit, I’d love to work on it with you.', c, globe + words, defs);
}
function contact(t, kind, label, value, delay) {
  const c = C[t], W = 410, H = 104, col = t === 'dark' ? c.acc : '#8a6500', a = `fill="none" stroke="${col}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"`;
  const mark = { email: `<rect x="39" y="42" width="26" height="20" rx="3.500" ${a}/><path d="M40 45.500l12 9 12-9" ${a}/>`, location: `<path d="M52 66c-6-6.200-10-10.800-10-15.500a10 10 0 0 1 20 0c0 4.700-4 9.300-10 15.500z" ${a}/><circle cx="52" cy="50.500" r="3.500" ${a}/>`, linkedin: text(52, 61, 'in', 25, 'bold', col, 'middle'), portfolio: `<circle cx="52" cy="52" r="13" ${a}/><path d="M39 52h26M52 39c8 7.500 8 18.500 0 26M52 39c-8 7.500-8 18.500 0 26" ${a}/>` }[kind];
  const size = Math.min(19, 19 * 258 / F.display.getAdvanceWidth(value, 19));
  const edge = `<rect class="move" x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.acc}" stroke-width="2.500" stroke-linecap="round" pathLength="100" stroke-dasharray="9 91"><animate attributeName="stroke-dashoffset" values="100;0" dur="7s" begin="-${delay}s" repeatCount="indefinite"/></rect>`;
  return svg(W, H, `${label}: ${value}`, c, `<circle cx="${W}" cy="0" r="190" fill="url(#h)"/><path d="M26 36V26H36M68 26H78V36M78 68V78H68M36 78H26V68" fill="none" stroke="${c.land}" stroke-width="2"/>${mark}` + text(98, 43, label, 14.5, 'mid', c.mut) + text(98, 69, value, size, 'display', c.ink) + `<path d="M374 56l9-9m-7.500 0h7.500v7.500" ${a}/>` + edge, `<radialGradient id="h"><stop stop-color="${c.sea}" stop-opacity=".38"/><stop offset="1" stop-color="${c.sea}" stop-opacity="0"/></radialGradient>`);
}
// YouTube: the channel, its subjects and a play button made of dots.
function channel(t, m) {
  const c = C[t], W = m ? 400 : 846, H = m ? 472 : 300, step = m ? 9 : 11, cols = 27, rows = 18, x0 = m ? 200 - 13 * step : 522, y0 = m ? 276 : 57;
  const body = [], tri = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = Math.min(i, cols - 1 - i), v = Math.min(j, rows - 1 - j);
    if (u + v < 3) continue;
    const a = i - 10, inTri = a >= 0 && a <= 8.5 && Math.abs(j - 8.5) <= 4.8 * (1 - a / 8.5) + .2;
    const near = a >= -1.5 && a <= 10 && Math.abs(j - 8.5) <= 6.6 * (1 - a / 11);
    if (inTri) tri.push([i, j]); else if (!near) body.push([i, j]);
  }
  const d = l => l.map(([i, j]) => `M${r1(x0 + i * step)} ${r1(y0 + j * step)}h0`).join(''), w = (cols - 1) * step, h = (rows - 1) * step;
  const L = x0 - 17, R = x0 + w + 17, U = y0 - 17, D = y0 + h + 17, k = m ? 18 : 26;
  const corners = `M${L} ${U + k}V${U}H${L + k}M${R - k} ${U}H${R}V${U + k}M${R} ${D - k}V${D}H${R - k}M${L + k} ${D}H${L}V${D - k}`;
  const cx = x0 + w / 2, cy = y0 + h / 2;
  const scan = `<g class="move"><rect x="${L}" y="${U}" width="${R - L}" height="44" fill="url(#beam)"><animate attributeName="y" values="${U - 44};${D - 44};${U - 44}" dur="6s" repeatCount="indefinite"/></rect></g>`;
  const ax = m ? 58 : 84, ay = m ? 62 : 82, ar = m ? 34 : 42, nx = ax + ar + (m ? 16 : 22);
  const avatar = `<clipPath id="av"><circle cx="${ax}" cy="${ay}" r="${ar}"/></clipPath><image href="${data('channel.jpg')}" x="${ax - ar}" y="${ay - ar}" width="${ar * 2}" height="${ar * 2}" clip-path="url(#av)"/><circle cx="${ax}" cy="${ay}" r="${ar + 3.5}" fill="none" stroke="${c.acc}" stroke-width="2.5"/>`;
  const a = `fill="none" stroke="${t === 'dark' ? c.acc : '#8a6500'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  const marks = { CSE: 'M6 5l-5 5 5 5M14 5l5 5-5 5', Science: 'M7 2h6M8 2v6L3 16.500q-.6 1.500 1 1.500h12q1.600 0 1-1.500L12 8V2M5.500 13h9', Technology: 'M5 5h10v10H5zM8 5V2M12 5V2M8 18v-3M12 18v-3M5 8H2M5 12H2M18 8h-3M18 12h-3', AI: 'M10 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z' };
  let x = m ? 24 : 40, y = m ? 196 : 224;
  const chips = Object.entries(marks).map(([l, p]) => { const fs = m ? 13 : 15, cw = (m ? 36 : 42) + F.semi.getAdvanceWidth(l, fs) + (m ? 9 : 13), ch = m ? 32 : 38, s = m ? .8 : .9, q = `<rect x="${r1(x)}" y="${y}" width="${r1(cw)}" height="${ch}" rx="${ch / 2}" fill="${c.bg1}" stroke="${c.line}" stroke-width="1.5"/><path transform="translate(${r1(x + (m ? 11 : 14))} ${y + ch / 2 - 10 * s}) scale(${s})" d="${p}" ${a}/>` + text(x + (m ? 33 : 40), y + ch / 2 + (m ? 4.7 : 5.400), l, fs, 'semi', c.ink); x += cw + (m ? 5 : 8); return q; }).join('');
  const words = m ? text(nx, 56, 'Zero Days Code', 29, 'display', c.ink, 'start', -.5) + text(nx + 1, 82, 'YouTube creator', 16.5, 'semi', t === 'dark' ? c.acc : '#8a6500') + text(nx + 1, 104, 'May 2024 – Present · 770+ videos', 14.5, 'mid', c.mut) + text(24, 139, 'I make videos in Bangla about CSE,', 18.5, 'mid', c.ink) + text(24, 165, 'science, technology and AI.', 18.5, 'mid', c.ink)
    : text(nx, 73, 'Zero Days Code', 39, 'display', c.ink, 'start', -.8) + text(nx + 1, 101, 'YouTube creator', 18.5, 'semi', t === 'dark' ? c.acc : '#8a6500') + text(nx + 1, 126, 'May 2024 – Present · 770+ videos', 17, 'mid', c.mut) + text(40, 170, 'I make videos in Bangla about CSE,', 21.5, 'mid', c.ink) + text(40, 198, 'science, technology and AI.', 21.5, 'mid', c.ink);
  const defs = `<radialGradient id="halo"><stop stop-color="${c.sea}" stop-opacity="${t === 'dark' ? .6 : .55}"/><stop offset="1" stop-color="${c.sea}" stop-opacity="0"/></radialGradient><linearGradient id="beam" x2="0" y2="1"><stop stop-color="${c.acc}" stop-opacity="0"/><stop offset="1" stop-color="${c.acc}" stop-opacity=".35"/></linearGradient><clipPath id="box"><rect x="${L}" y="${U}" width="${R - L}" height="${D - U}"/></clipPath>`;
  return svg(W, H, 'Zero Days Code, my YouTube channel, May 2024 to present. I make videos in Bangla about CSE, science, technology and AI.', c, `<ellipse cx="${cx}" cy="${cy}" rx="${w * .85}" ry="${h * 1.05}" fill="url(#halo)"/><path d="${d(body)}" stroke="${c.land}" stroke-width="${step * .42}" stroke-linecap="round" opacity=".8"/><path d="${d(tri)}" stroke="${c.acc}" stroke-width="${step * .66}" stroke-linecap="round"/><g clip-path="url(#box)">${scan}</g><path d="${corners}" fill="none" stroke="${c.acc}" stroke-width="${m ? 2.5 : 3}"/>${avatar}${words}${chips}`, defs);
}
// About: the three things happening now, leading to the research goal.
const NOW = [
  ['10th semester', 'CSE at ULAB', 'Major in Data Science', 'M2 8l10-5 10 5-10 5zM6 10.500v5.500c3 3 9 3 12 0v-5.500M22 8v6'],
  ['Thesis Track', 'Phitron AI/ML course', 'Batch 2', 'M9.5 5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M2.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M10.8 7.2L6.2 15.8M13.2 7.2l4.6 8.6M7.5 18h9'],
  ['Coding Instructor', 'Kishor Coder', 'Internship, remote', 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 4.500l-3 15'],
];
function now(t) {
  const c = C[t], W = 846, H = 300, acc = t === 'dark' ? c.acc : '#8a6500';
  const gw = 470, gh = 54, gx = (W - gw) / 2, gy = 224, w = 254, h = 148;
  const at = i => [24 + i * 272, 24];
  const paths = NOW.map((_, i) => { const [x, y] = at(i); return i === 1 ? `M423 ${y + h}V${gy}` : `M${x + w / 2} ${y + h}V${y + h + 14}Q${x + w / 2} ${y + h + 24} ${x + w / 2 + (i ? -10 : 10)} ${y + h + 24}H${i ? 433 : 413}Q423 ${y + h + 24} 423 ${y + h + 34}V${gy}`; });
  const cards = NOW.map(([a, b, d, p], i) => {
    const [x, y] = at(i), ix = x + 20, iy = y + 18, tx = x + 20, ty = y + 90;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="13" fill="${t === 'dark' ? '#0a1122' : '#ffffff'}" stroke="${c.line}" stroke-width="1.5"/><path d="M${ix} ${iy + 11}V${iy}H${ix + 11}M${ix + 35} ${iy}H${ix + 46}V${iy + 11}M${ix + 46} ${iy + 35}V${iy + 46}H${ix + 35}M${ix + 11} ${iy + 46}H${ix}V${iy + 35}" fill="none" stroke="${c.land}" stroke-width="2"/><path transform="translate(${ix + 11} ${iy + 11})" d="${p}" fill="none" stroke="${acc}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` + text(tx, ty, a, 21, 'display', c.ink) + text(tx, ty + (23), b, 15, 'semi', acc) + text(tx, ty + (43), d, 14, 'mid', c.mut);
  }).join('');
  const goal = `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" rx="${27}" fill="${c.acc}"/>` + text(W / 2, gy + 34, 'Next: research in AI and sustainability', 20, 'display', c.on, 'middle');
  return svg(W, H, 'Now: 10th semester of CSE at ULAB, major in Data Science. Thesis Track, Phitron AI/ML course, Batch 2. Coding Instructor intern at Kishor Coder. Next: research in AI and sustainability.', c, `<ellipse cx="${W / 2}" cy="${H}" rx="${W * .6}" ry="${H * .7}" fill="url(#h)"/><path d="${paths.join('')}" fill="none" stroke="${c.land}" stroke-opacity=".7" stroke-width="1.8"/>` + paths.map((d, i) => pulse(d, 2.6, i * .6, 7)).join('') + cards + goal, glowDefs(c) + `<radialGradient id="h"><stop stop-color="${c.sea}" stop-opacity=".5"/><stop offset="1" stop-color="${c.sea}" stop-opacity="0"/></radialGradient>`);
}
// The same three cards side by side for small windows, and with wrapped titles for phones.
function nowCompact(t) {
  const c = C[t], W = 560, H = 236, acc = t === 'dark' ? c.acc : '#8a6500', w = 168, h = 128, gy = 176, y = 16;
  const at = i => 16 + i * 180;
  const paths = [0, 1, 2].map(i => i === 1 ? `M280 ${y + h}V${gy}` : `M${at(i) + w / 2} ${y + h}V${y + h + 6}Q${at(i) + w / 2} ${y + h + 14} ${at(i) + w / 2 + (i ? -8 : 8)} ${y + h + 14}H${i ? 288 : 272}Q280 ${y + h + 14} 280 ${y + h + 22}V${gy}`);
  const cards = NOW.map(([a, b, d, p], i) => {
    const x = at(i), ix = x + 13, iy = y + 13;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11" fill="${t === 'dark' ? '#0a1122' : '#ffffff'}" stroke="${c.line}" stroke-width="1.4"/><path d="M${ix} ${iy + 9}V${iy}H${ix + 9}M${ix + 29} ${iy}H${ix + 38}V${iy + 9}M${ix + 38} ${iy + 29}V${iy + 38}H${ix + 29}M${ix + 9} ${iy + 38}H${ix}V${iy + 29}" fill="none" stroke="${c.land}" stroke-width="1.8"/><path transform="translate(${ix + 9} ${iy + 9}) scale(.83)" d="${p}" fill="none" stroke="${acc}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` + text(x + 13, y + 75, a, 16.5, 'display', c.ink) + text(x + 13, y + 95, b, 13.5, 'semi', acc) + text(x + 13, y + 113, d, 12.5, 'mid', c.mut);
  }).join('');
  return svg(W, H, 'Now: 10th semester of CSE at ULAB, major in Data Science. Thesis Track, Phitron AI/ML course, Batch 2. Coding Instructor intern at Kishor Coder. Next: research in AI and sustainability.', c, `<ellipse cx="280" cy="${H}" rx="336" ry="165" fill="url(#h)"/><path d="${paths.join('')}" fill="none" stroke="${c.land}" stroke-opacity=".7" stroke-width="1.6"/>` + paths.map((d, i) => pulse(d, 2.6, i * .6, 6)).join('') + cards + `<rect x="95" y="${gy}" width="370" height="44" rx="22" fill="${c.acc}"/>` + text(280, gy + 28, 'Next: research in AI and sustainability', 16.5, 'display', c.on, 'middle'), glowDefs(c) + `<radialGradient id="h"><stop stop-color="${c.sea}" stop-opacity=".5"/><stop offset="1" stop-color="${c.sea}" stop-opacity="0"/></radialGradient>`);
}
const PHONE = [[['10th', 'semester'], 'CSE at ULAB', 'Data Science'], [['Thesis', 'Track'], 'Phitron AI/ML', 'Batch 2'], [['Coding', 'Instructor'], 'Kishor Coder', 'Internship']];
function nowPhone(t) {
  const c = C[t], W = 400, H = 246, acc = t === 'dark' ? c.acc : '#8a6500', w = 120, h = 148, y = 12, gy = 190, at = i => 12 + i * 128;
  const paths = [0, 1, 2].map(i => i === 1 ? `M200 ${y + h}V${gy}` : `M${at(i) + 60} ${y + h}V${y + h + 7}Q${at(i) + 60} ${y + h + 14} ${at(i) + 60 + (i ? -7 : 7)} ${y + h + 14}H${i ? 207 : 193}Q200 ${y + h + 14} 200 ${y + h + 21}V${gy}`);
  const cards = PHONE.map(([a, b, d], i) => {
    const x = at(i), ix = x + 11, iy = y + 12;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${t === 'dark' ? '#0a1122' : '#ffffff'}" stroke="${c.line}" stroke-width="1.3"/><path d="M${ix} ${iy + 8}V${iy}H${ix + 8}M${ix + 26} ${iy}H${ix + 34}V${iy + 8}M${ix + 34} ${iy + 26}V${iy + 34}H${ix + 26}M${ix + 8} ${iy + 34}H${ix}V${iy + 26}" fill="none" stroke="${c.land}" stroke-width="1.7"/><path transform="translate(${ix + 7.5} ${iy + 7.5}) scale(.79)" d="${NOW[i][3]}" fill="none" stroke="${acc}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>` + text(x + 11, y + 70, a[0], 16.5, 'display', c.ink) + text(x + 11, y + 89, a[1], 16.5, 'display', c.ink) + text(x + 11, y + 111, b, 13.5, 'semi', acc) + text(x + 11, y + 131, d, 13, 'mid', c.mut);
  }).join('');
  return svg(W, H, 'Now: 10th semester of CSE at ULAB, major in Data Science. Thesis Track, Phitron AI/ML course, Batch 2. Coding Instructor intern at Kishor Coder. Next: research in AI and sustainability.', c, `<ellipse cx="200" cy="${H}" rx="240" ry="172" fill="url(#h)"/><path d="${paths.join('')}" fill="none" stroke="${c.land}" stroke-opacity=".7" stroke-width="1.6"/>` + paths.map((d, i) => pulse(d, 2.6, i * .6, 6)).join('') + cards + `<rect x="22" y="${gy}" width="356" height="42" rx="21" fill="${c.acc}"/>` + text(200, gy + 27, 'Next: research in AI and sustainability', 16.5, 'display', c.on, 'middle'), glowDefs(c) + `<radialGradient id="h"><stop stop-color="${c.sea}" stop-opacity=".5"/><stop offset="1" stop-color="${c.sea}" stop-opacity="0"/></radialGradient>`);
}
// Experience: role, organisation and dates beside the organisation's logo.
function role(t, logo, title, org, when, delay) {
  const c = C[t], W = 410, H = 128, acc = t === 'dark' ? c.acc : '#8a6500', size = Math.min(19, 19 * 268 / F.display.getAdvanceWidth(title, 19));
  const edge = `<rect class="move" x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="none" stroke="${c.acc}" stroke-width="2.5" stroke-linecap="round" pathLength="100" stroke-dasharray="9 91"><animate attributeName="stroke-dashoffset" values="100;0" dur="7s" begin="-${delay}s" repeatCount="indefinite"/></rect>`;
  return svg(W, H, `${title}, ${org}, ${when}`, c, `<circle cx="${W}" cy="0" r="190" fill="url(#h)"/><clipPath id="l"><rect x="26" y="30" width="68" height="68" rx="14"/></clipPath><image href="${data(logo + '.jpg')}" x="26" y="30" width="68" height="68" clip-path="url(#l)"/><path d="M18 34V22H30M90 22H102V34M102 94V106H90M30 106H18V94" fill="none" stroke="${c.land}" stroke-width="2"/>` + text(120, 50, title, size, 'display', c.ink) + text(120, 75, org, 15.5, 'semi', acc) + text(120, 98, when, 14.5, 'mid', c.mut) + edge, `<radialGradient id="h"><stop stop-color="${c.sea}" stop-opacity=".38"/><stop offset="1" stop-color="${c.sea}" stop-opacity="0"/></radialGradient>`);
}
// Menu: one joined bar on wide screens, separate chips that can wrap on small ones.
const MENU = ['About', 'Experience', 'Projects', 'Skills', 'Achievements', 'Certificates', 'Contact'];
function menu(t, i, chip) {
  const c = T[t], l = MENU[i], W = chip ? Math.round(F.semi.getAdvanceWidth(l, 13) + 28) : i === 3 ? 120 : 121, H = chip ? 42 : 54, tw = F.semi.getAdvanceWidth(l, 15);
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"><title>${l}</title>`;
  if (chip) return head + `<rect x="1.75" y="2.75" width="${W - 3.5}" height="${H - 5.5}" rx="8" fill="${c.bg0}" stroke="${c.line}" stroke-width="1.5"/>` + text(W / 2, 25.7, l, 13, 'semi', c.ink, 'middle') + '</svg>';
  const x = i ? -20 : .75, w = i && i < MENU.length - 1 ? W + 40 : W + 19.25;
  return head + `<rect x="${x}" y=".75" width="${w}" height="${H - 1.5}" rx="13" fill="${c.bg0}" stroke="${c.line}" stroke-width="1.5"/>` + text(W / 2, 32, l, 15, 'semi', c.ink, 'middle') + `<rect x="${r1(W / 2 - tw / 2)}" y="40" width="16" height="2.5" rx="1.25" fill="${c.acc}"/></svg>`;
}
// Light/Dark switch above the menu. A README cannot run scripts, so it links to GitHub's own theme settings; the filled side is the theme in use.
function themeSwitch(t) {
  const c = T[t], on = t === 'light' ? 0 : 1;
  const sun = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', moon = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';
  const part = (i, d, l) => { const x = 4 + i * 82, col = i === on ? c.on : c.ink; return (i === on ? `<rect x="${x}" y="4" width="80" height="34" rx="17" fill="${c.acc}"/>` : '') + `<g transform="translate(${x + 12} 12.5) scale(.71)" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g>` + text(x + 35, 26, l, 14, 'semi', col); };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 42" width="170" height="42" role="img"><title>Light or dark: opens GitHub theme settings</title><rect x=".75" y=".75" width="168.5" height="40.5" rx="20.25" fill="${c.bg0}" stroke="${c.line}" stroke-width="1.5"/>${part(0, sun, 'Light')}${part(1, moon, 'Dark')}</svg>`;
}
const glowDefs = c => `<radialGradient id="p"><stop stop-color="${c.acc}"/><stop offset=".35" stop-color="${c.acc}" stop-opacity=".75"/><stop offset="1" stop-color="${c.acc}" stop-opacity="0"/></radialGradient>`;
const pulse = (d, dur, begin, r = 7) => `<circle class="move" r="${r}" fill="url(#p)" opacity="0"><animateMotion path="${d}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.85;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;

function pipeline(t) {
  const c = T[t], names = ['Raw image', 'EnlightenGAN', 'URetinex-Net', 'SCI', 'Zero-DCE', 'Zero-DCE++'];
  const chip = (x, y, w, h, ls, hot) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${hot ? c.acc : c.chip}" stroke="${hot ? c.acc : c.line}" stroke-width="1.3"/>` + ls.map((l, i) => text(x + w / 2, y + h / 2 + 5 + (i - (ls.length - 1) / 2) * 17, l, 14, 'semi', hot ? c.on : c.ink, 'middle')).join('');
  const ps = names.map((_, i) => `M150 ${37 + i * 38}C174 ${37 + i * 38} 166 132 192 132`);
  return svg(410, 264, 'Design of AME-UniPrior: the raw image and five enhanced versions go through a gate and fusion step to the DSFD face detector', c,
    `<circle cx="236" cy="132" r="95" fill="url(#p)" opacity="${c.glow * .6}"/><g fill="none" stroke="${c.trace}" stroke-width="1.6"><path d="${ps.join('')}"/><path d="M280 132H304"/></g>` + ps.map((d, i) => pulse(d, 2.4, i * .35)).join('') + pulse('M280 132H304', 1.2, .6) + names.map((e, i) => chip(20, 22 + i * 38, 130, 30, [e])).join('') + chip(192, 101, 88, 62, ['Gate and', 'fusion'], 1) + chip(304, 101, 88, 62, ['DSFD face', 'detector']), glowDefs(c));
}
const tools = [['python', 'Python'], ['pytorch', 'PyTorch'], ['pandas', 'Pandas'], ['cplusplus', 'C++'], ['c', 'C'], ['openjdk', 'Java'], ['react', 'React'], ['html5', 'HTML'], ['css', 'CSS'], ['mysql', 'MySQL'], ['git', 'Git'], ['linux', 'Linux']];
function circuit(t, m) {
  const c = T[t], W = m ? 400 : 846, H = m ? 498 : 290, chips = [], ps = [];
  const core = m ? [165, 22, 70, 54] : [373, 105, 100, 80];
  const pin = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="${c.bg1}" stroke="${c.trace}" stroke-width="1.6"/>`; let pins = '';
  tools.forEach(([ic, n], i) => {
    if (m) {
      const col = i % 2, row = i >> 1, x = col ? 242 : 20, y = 100 + row * 64, cy = y + 25, lane = 200 + (col ? 1 : -1) * (5 + (5 - row) * 5);
      chips.push(`<rect x="${x}" y="${y}" width="138" height="50" rx="9" fill="${c.chip}" stroke="${c.line}" stroke-width="1.3"/>` + icon(ic, x + 15, y + 13, 24, c.ink) + text(x + 52, y + 31, n, 17, 'semi', c.ink));
      const ex = col ? x : x + 138, dir = col ? -1 : 1; ps.push(`M${ex} ${cy}H${lane - dir * 8}L${lane} ${cy - 8}V76`); pins += pin(ex, cy);
    } else {
      const side = i < 6 ? 0 : 1, j = i % 6, col = j % 3, top = j < 3, x = (side ? 494 : 20) + col * 112, y = top ? 20 : 198, mx = x + 54;
      chips.push(`<rect x="${x}" y="${y}" width="108" height="72" rx="10" fill="${c.chip}" stroke="${c.line}" stroke-width="1.3"/>` + icon(ic, mx - 13, y + 12, 26, c.ink) + text(mx, y + 59, n, 15, 'semi', c.ink, 'middle'));
      const near = side ? col : 2 - col, lane = top ? 113 + near * 11 : 177 - near * 11, e = top ? 92 : 198, s = top ? 1 : -1, dir = side ? -1 : 1, end = side ? 473 : 373;
      ps.push(`M${mx} ${e}V${lane - s * 8}L${mx + dir * 8} ${lane}H${end}`); pins += pin(mx, e);
    }
  });
  const [x, y, w, h] = core, cx = x + w / 2, cy = y + h / 2, u = m ? 1 : 1.4;
  const mark = `<path d="M${cx - 9 * u} ${cy - 8 * u}l${-9 * u} ${8 * u}l${9 * u} ${8 * u}M${cx + 9 * u} ${cy - 8 * u}l${9 * u} ${8 * u}l${-9 * u} ${8 * u}M${cx + 4 * u} ${cy - 11 * u}l${-8 * u} ${22 * u}" fill="none" stroke="${c.on}" stroke-width="${3.2 * u}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg(W, H, 'Tools I use: ' + tools.map(x => x[1]).join(', '), c, `<circle cx="${cx}" cy="${cy}" r="${m ? 120 : 190}" fill="url(#p)" opacity="${c.glow * .65}"/><path d="${ps.join('')}" fill="none" stroke="${c.trace}" stroke-width="1.6"/>` + ps.map((d, i) => pulse(d, 2.6 + (i % 3) * .5, (i * 5 % 12) * .45)).join('') + pins + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11" fill="${c.acc}"/>` + mark + chips.join(''), glowDefs(c));
}
// Newest first. Keep the same order in README.md.
const cards = [
  ['break', 'Break Studio', 'Timers and layouts for livestream breaks', 'JavaScript · Node.js', 'Dec 2026'],
  ['countdown', 'Countdown', 'Recurring deadlines in one calendar', 'HTML · CSS · JavaScript', 'Dec 2026'],
  ['campus', 'Campus Connect', 'Skill exchange between students', 'PHP · MySQL', 'Aug 2026'],
  ['ticket', 'Online Ticket Booking', 'Bus seat booking and management', 'PHP · MySQL', 'Nov 2025'],
  ['priority', 'Priority Ticket Booking', 'CPU scheduling shown as a ticket queue', 'C++17 · WebAssembly', 'Fall 2025'],
  ['craft', 'CraftCycle', 'Marketplace for handmade goods', 'Java Swing', 'Summer 2025'],
];
function cardHtml(t, id, h, imgW, title, desc, stack, flip, date) {
  const c = T[t], a = flip ? 1 : -1;
  const scene = `<div style="position:absolute;left:0;right:0;top:0;height:${title ? 226 : h}px;perspective:900px;display:flex;align-items:center;justify-content:center"><div style="position:absolute;width:420px;height:230px;background:radial-gradient(closest-side,${c.acc}${t === 'dark' ? '4d' : '40'},transparent)"></div><div style="position:relative;transform:rotateX(9deg) rotateY(${a * 15}deg) rotateZ(${-a * 1.5}deg);width:${imgW}px;padding:5px;border-radius:12px;background:${t === 'dark' ? 'linear-gradient(135deg,#ffffff59,#ffffff12 45%,#f7c93e66)' : 'linear-gradient(135deg,#ffffff,#ffffff80 45%,#dfa40066)'};box-shadow:0 26px 40px -12px ${t === 'dark' ? '#000000d9' : '#4b3f1a66'},0 0 0 1px ${t === 'dark' ? '#ffffff24' : '#bfb59a'}"><img src="${data(id + '.webp')}" style="display:block;width:100%;max-height:${h > 300 ? 190 : 215}px;object-fit:cover;object-position:top left;border-radius:8px"></div></div>`;
  const info = title ? `<div style="position:absolute;left:22px;right:18px;top:236px"><div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:700 21px/1.2 'Inter Display'">${title}</span><span style="font:600 14px/1.2 Inter;color:${c.mut};white-space:nowrap">${date}</span></div><div style="font:400 15.5px/1.4 Inter;color:${c.mut};margin-top:3px">${desc}</div><div style="font:600 13.5px/1.4 Inter;margin-top:5px;color:${t === 'dark' ? c.acc : '#805d00'}">${stack}</div></div>` : '';
  return `<div id="${id}-${t}" style="position:relative;margin:12px;width:410px;height:${h}px;box-sizing:border-box;overflow:hidden;border-radius:16px;border:1.5px solid ${c.line};color:${c.ink};background:linear-gradient(160deg,${c.bg0},${c.bg1})">${scene}${info}</div>`;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 3200 }, deviceScaleFactor: 2 });
  const gray = await p.evaluate(async src => {
    const im = new Image(); im.src = src; await im.decode(); const n = 46, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, px = [], bg = [d[0], d[1], d[2]];
    for (let i = 0; i < d.length; i += 4) { const far = Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]), row = (i >> 2) / n | 0; px.push([(.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255, far < 34 && row < n * .8 && !(row > n * .6 && Math.abs((i >> 2) % n - n / 2) < 8)]); } return { n, px };
  }, data('portrait.jpg'));
  const w = (n, s) => fs.writeFileSync(path.join(OUT, n), s);
  for (const t of ['dark', 'light']) {
    w(`hero-${t}.svg`, hero(t, gray)); w(`hero-mobile-${t}.svg`, hero(t, gray, 1)); w(`pipeline-${t}.svg`, pipeline(t)); w(`tools-${t}.svg`, circuit(t)); w(`tools-mobile-${t}.svg`, circuit(t, 1));
    w(`theme-${t}.svg`, themeSwitch(t));
    MENU.forEach((l, i) => { w(`nav-${l.toLowerCase()}-${t}.svg`, menu(t, i)); w(`nav-${l.toLowerCase()}-mobile-${t}.svg`, menu(t, i, 1)); });
    for (const [n, l, k] of [['portfolio', 'Portfolio'], ['linkedin', 'LinkedIn', 'in'], ['youtube', 'YouTube', 'youtube'], ['research', 'Research journal']]) w(`link-${n}-${t}.svg`, button(t, l, k));
    w(`about-${t}.svg`, now(t)); w(`about-phone-${t}.svg`, nowPhone(t)); w(`about-compact-${t}.svg`, nowCompact(t));
    w(`experience-kishorcoder-${t}.svg`, role(t, 'kishorcoder', 'Coding Instructor', 'Kishor Coder · Internship', 'Nov 2026 – Present · Remote', 0));
    w(`experience-phitron-${t}.svg`, role(t, 'phitron', 'AI and Machine Learning Learner', 'Phitron · Batch 2', 'Mar 2026 – Present', 3.5));
    w(`experience-youtube-${t}.svg`, channel(t)); w(`experience-youtube-mobile-${t}.svg`, channel(t, 1));
    w(`contact-idea-${t}.svg`, contactPanel(t)); w(`contact-idea-mobile-${t}.svg`, contactPanel(t, 1));
    [['email', 'Email', 'istiaquearohit11@gmail.com'], ['linkedin', 'LinkedIn', 'istiaque-ahmed-rohit'], ['location', 'Location', 'Mohammadpur, Dhaka, Bangladesh'], ['portfolio', 'Portfolio', 'istiaque-ahmed-portfolio']].forEach((x, i) => w(`contact-${x[0]}-${t}.svg`, contact(t, ...x, i * 1.75)));
    await p.setContent(`<body style="margin:0;background:transparent">` + cardHtml(t, 'basa', 264, 300, '', '', '', 1) + cardHtml(t, 'ghorer', 264, 300) + cardHtml(t, 'salary-by-experience', 264, 345, '', '', '', 1) + cards.map(([i, n, d, s, m], k) => cardHtml(t, i, 326, 318, n, d, s, k % 2, m)).join(''));
    await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
    for (const id of ['basa', 'ghorer', 'salary-by-experience', ...cards.map(x => x[0])]) {
      const buf = await p.locator(`#${id}-${t}`).screenshot({ omitBackground: true });
      const u = await b.newPage(); const url = await u.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .9); }, 'data:image/png;base64,' + buf.toString('base64')); await u.close();
      fs.writeFileSync(path.join(OUT, `project-${id}-${t}.webp`), Buffer.from(url.split(',')[1], 'base64'));
    }
  }
  // Glyphs for the daily activity graphic, so the refresh job needs no fonts.
  const gl = {}; for (const k of ['display', 'mid']) { gl[k] = {}; for (const ch of [...Array(95)].map((_, i) => String.fromCharCode(32 + i)).concat(['–', '’', '·', '&'])) { const g = F[k].charToGlyph(ch); gl[k][ch] = [g.advanceWidth / F[k].unitsPerEm, g.getPath(0, 0, 100).toPathData(1)]; } }
  fs.writeFileSync(path.join(__dirname, '../scripts/glyphs.json'), JSON.stringify(gl));
  await b.close();
})();
