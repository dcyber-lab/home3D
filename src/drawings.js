// 施工图（SVG）：沙发墙吊顶剖面、做法 E2 的施工详图、客厅 / 主卧天花布置、灯带清单、全屋平面。
// 全部从 data/home.json 的同一套数字画出来，跟 3D 模型不会对不上。
import { uPath, arc, hatchRect, livingSpotInfo, stripSchedule } from './ceiling.js';

const C = {
  ink: '#1f2328', sub: '#5c6370', line: '#2b2f36',
  wall: '#8d9096', old: '#a9b0ba', neu: '#eadfc8', alu: '#c9ccd1',
  led: '#f39c12', spot: '#3a3b40', beam: 'rgba(245,190,70,0.45)',
  dim: '#b3261e', wood: '#f1e8d8', tile: '#e6e8ea', marble: '#f3f2ee', balc: '#ebebe6',
};

const LED_TEXT = '#b9770e';     // 灯带长度的文字（比灯带线深一点，白底上看得清）
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const cm = (m) => `${f1(m * 100)} cm`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function text(x, y, s, o = {}) {
  const { size = 12, fill = C.ink, anchor = 'start', weight = 400, rotate } = o;
  const tr = rotate ? ` transform="rotate(${rotate} ${x} ${y})"` : '';
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}"${tr}>${esc(s)}</text>`;
}

function dimH(x0, x1, y, label, o = {}) {
  const t = 4;
  const ty = o.below ? y + 13 : y - 5;
  return `<g stroke="${C.dim}" stroke-width="1" fill="none"><path d="M${x0} ${y}H${x1}M${x0} ${y - t}V${y + t}M${x1} ${y - t}V${y + t}"/></g>` +
    text((x0 + x1) / 2, ty, label, { size: o.size || 11, fill: C.dim, anchor: 'middle' });
}

function dimV(x, y0, y1, label, o = {}) {
  const t = 4;
  const tx = o.left ? x - 6 : x + 6;
  return `<g stroke="${C.dim}" stroke-width="1" fill="none"><path d="M${x} ${y0}V${y1}M${x - t} ${y0}H${x + t}M${x - t} ${y1}H${x + t}"/></g>` +
    text(tx, (y0 + y1) / 2 + 4, label, { size: o.size || 11, fill: C.dim, anchor: o.left ? 'end' : 'start' });
}

function wrap(w, h, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif" role="img" aria-label="${esc(title)}">` +
    `<rect width="${w}" height="${h}" fill="#ffffff"/>${body}</svg>`;
}

/* ------------------------------------------------------------------ */
/*  剖面                                                               */
/* ------------------------------------------------------------------ */

/** 一个做法在沙发墙这一条的剖面零件（单位 m）。noSpots = 这个做法移除了客厅射灯 */
export function sectionParts(data, key, noSpots = false) {
  const Lc = data.ceiling.living;
  return sectionOf({ opt: Lc.options[key], c: Lc.common, H: data.heights.ceiling, old: data.ceiling.oldBox, fromWall: Lc.common.spots.fromWall, noSpots });
}

/** 主卧床头墙这一条的剖面。有旧边吊时就是客厅做法 B 的样子：旧的保留 + 外面加一层 150 */
export function masterSectionParts(data) {
  const m = data.ceiling.master;
  const opt = { kind: 'u', sofaWidth: m.headBand, under: m.under, keepOldBox: !!m.oldBox, spotZ: m.under };
  const old = m.oldBox ? { x: m.oldBox.u, z: m.oldBox.z } : data.ceiling.oldBox;
  return sectionOf({ opt, c: data.ceiling.living.common, H: data.heights.ceiling, old, fromWall: m.spots[0].u, noSpots: false });
}

/** opt = 这一条边吊的做法参数，c = 灯槽的公共参数，old = 旧边吊 { x, z } */
function sectionOf({ opt, c, H, old, fromWall, noSpots }) {
  const parts = [];           // { x0, x1, z0, z1, kind: 'new' | 'old' | 'alu' }
  const leds = [];            // { x, z, dir: 'up' | 'wash' }
  const R = (x0, x1, z0, z1, kind) => parts.push({ x0, x1, z0, z1, kind });
  const tf = c.troughFloor;
  if (opt.kind === 'u') {
    const wS = opt.sofaWidth, u = opt.under;
    R(0, wS, u, u + tf, 'new');
    R(0, wS - c.trough, u + tf, H, 'new');
    R(wS - c.lipThickness, wS, u + tf, u + c.lipHeight, 'new');
    if (opt.lower) R(opt.lower.x[0], opt.lower.x[1], opt.lower.z[0], opt.lower.z[1], 'new');
    leds.push({ x: wS - c.lipThickness - c.ledFromLip, z: u + tf + 0.008, dir: 'up' });
  } else if (opt.kind === 'wash') {
    R(opt.baffle.x[0], opt.baffle.x[1], opt.baffle.z[0], opt.baffle.z[1], 'new');
    leds.push({ x: opt.wash.x, z: opt.wash.z - 0.006, dir: 'wash' });
  } else if (opt.kind === 'e1') {
    const b = opt.block, ch = opt.channel;
    R(b.x[0], b.x[1], b.z[0], b.z[1], 'new');
    R(b.x[1], b.x[1] + ch.out, ch.z[0], ch.z[0] + 0.004, 'alu');
    R(b.x[1] + ch.out - 0.004, b.x[1] + ch.out, ch.z[0], ch.z[1], 'alu');
    leds.push({ x: b.x[1] + 0.015, z: ch.z[0] + 0.012, dir: 'up' });
  }
  if (opt.keepOldBox) R(old.x[0], old.x[1], old.z[0], old.z[1], 'old');
  const spot = opt.spotZ != null && !noSpots ? { x: fromWall, z: opt.spotZ } : null;
  const lowest = Math.min(...parts.map((p) => p.z0));
  const widest = Math.max(...parts.filter((p) => p.kind !== 'alu').map((p) => p.x1));
  return { parts, leds, spot, opt, H, lowest, widest, old };
}

const SECTION_BOTTOM = 2.04;   // 剖面图里墙画到离地多高为止

function sectionBody(data, key, S, ox, oy, compact, noSpots = false) {
  return sectionDraw(sectionParts(data, key, noSpots), S, ox, oy, compact, '沙发墙');
}

function sectionDraw(sec, S, ox, oy, compact, wallLabel) {
  const { opt, H, old } = sec;
  const X = (x) => ox + (x * 100 + 12) * S;
  const Y = (z) => oy + (272 - z * 100) * S;
  const fs = compact ? 10 : 11.5;
  let s = '';
  // 墙、楼板
  s += `<rect x="${X(-0.10)}" y="${Y(2.68)}" width="${10 * S}" height="${(268 - SECTION_BOTTOM * 100) * S}" fill="${C.wall}"/>`;
  s += `<rect x="${X(-0.10)}" y="${Y(2.68)}" width="${72 * S}" height="${8 * S}" fill="${C.wall}"/>`;
  s += text(X(0.26), Y(2.64) + 4, '原天花（楼板）', { size: compact ? 10 : 12, fill: '#fff', anchor: 'middle' });
  s += text(X(-0.05) + 4, Y(SECTION_BOTTOM + 0.1), wallLabel, { size: compact ? 10 : 12, fill: '#fff', anchor: 'middle', rotate: -90 });
  // 零件
  const fill = { new: C.neu, old: C.old, alu: C.alu };
  for (const p of sec.parts) {
    s += `<rect x="${X(p.x0).toFixed(1)}" y="${Y(p.z1).toFixed(1)}" width="${((p.x1 - p.x0) * 100 * S).toFixed(1)}" height="${((p.z1 - p.z0) * 100 * S).toFixed(1)}" fill="${fill[p.kind]}" stroke="${C.line}" stroke-width="1"/>`;
  }
  // 射灯
  let floor = sec.lowest;
  if (sec.spot) {
    const { x, z } = sec.spot;
    s += `<polygon points="${X(x - 0.0375)},${Y(z)} ${X(x + 0.0375)},${Y(z)} ${X(x + 0.07)},${Y(z - 0.08)} ${X(x - 0.07)},${Y(z - 0.08)}" fill="${C.beam}"/>`;
    s += `<rect x="${X(x - 0.0375)}" y="${Y(z + 0.09)}" width="${7.5 * S}" height="${9 * S}" fill="${C.spot}"/>`;
    floor = Math.min(floor, z - 0.08);
  }
  // 灯带
  for (const l of sec.leds) {
    s += `<circle cx="${X(l.x)}" cy="${Y(l.z)}" r="${1.1 * S}" fill="${C.led}" stroke="${C.line}" stroke-width="0.8"/>`;
    const a = l.dir === 'up' ? [0, -5.5] : [-3.2, 5];
    s += `<path d="M${X(l.x)} ${Y(l.z)}l${a[0] * S} ${a[1] * S}" stroke="${C.led}" stroke-width="2" stroke-dasharray="3 3"/>`;
  }
  // 标高
  const levels = new Map([[H, '原天花']]);
  levels.set(opt.under, opt.kind === 'wash' || opt.kind === 'e1' ? '两端边吊底' : opt.lower ? '台阶（两端边吊底）' : '边吊底');
  if (opt.kind === 'e1' || opt.lower) levels.set(old.z[0], '下半截底');
  else if (opt.keepOldBox) levels.set(old.z[0], '旧边吊底');
  if (opt.baffle) levels.set(opt.baffle.z[0], '挡板底');
  const lx = X(0.44);
  for (const [z, name] of levels) {
    s += `<path d="M${X(sec.widest) + 5} ${Y(z)}H${lx}" stroke="${C.dim}" stroke-width="1" stroke-dasharray="4 3"/>`;
    s += text(lx + 4, Y(z) + 4, `${name}  离地 ${z.toFixed(2)}`, { size: fs, fill: C.dim });
  }
  // 宽度
  const yb = Y(floor) + (compact ? 14 : 18);
  s += dimH(X(0), X(sec.widest), yb, `总宽 ${cm(sec.widest)}`, { below: true, size: compact ? 10 : 11 });
  if (opt.keepOldBox) s += dimH(X(0), X(old.x[1]), yb + (compact ? 24 : 28), `旧 ${cm(old.x[1])}`, { below: true, size: compact ? 10 : 11 });
  if (sec.spot) s += text(X(sec.spot.x + 0.085), Y(sec.spot.z - 0.045), `射灯离墙 ${cm(sec.spot.x)}`, { size: compact ? 10 : 11, fill: C.sub });
  return s;
}

function legend(x, y, items) {
  let s = '';
  items.forEach(([fill, label], i) => {
    s += `<rect x="${x}" y="${y + i * 20}" width="14" height="12" fill="${fill}" stroke="${C.line}" stroke-width="0.8"/>`;
    s += text(x + 20, y + i * 20 + 10.5, label, { size: 11.5, fill: C.sub });
  });
  return s;
}

export function sectionSVG(data, key, noSpots = false) {
  const opt = data.ceiling.living.options[key];
  const removed = opt.spotZ != null && noSpots;
  const info = livingSpotInfo(data, key);
  const S = 7.5;
  const w = 900, h = 82 + (272 - SECTION_BOTTOM * 100) * S + 30;
  let s = text(28, 36, `做法 ${key} · ${opt.name}${removed ? '（不装客厅射灯）' : ''}`, { size: 19, weight: 700 });
  s += text(28, 58, '沙发墙这一条的剖面（站在客厅面向阳台看：左边是沙发墙，上边是原天花）', { size: 12, fill: C.sub });
  s += sectionBody(data, key, S, 24, 82, false, noSpots);
  const lines = [
    opt.shape,
    removed ? '这个做法不装客厅射灯，沙发墙这一条只有灯带；检修口照留，灯带的驱动要用'
      : info ? `射灯：${info.count} 个，光束角 ${info.beam}°，离墙 ${cm(info.fromWall)}，${info.spacing ? `间距 ${info.spacing.toFixed(2)} m，` : ''}嵌在离地 ${opt.spotZ.toFixed(2)} 的底面；光斑最亮尖离地约 ${info.tip.toFixed(2)} m` : '没有射灯；洗墙灯带藏在旧边吊底下，朝墙往下',
    opt.kind === 'wash' ? '沙发墙这侧没有朝上的灯槽；阳台端、餐厅端的灯槽照常做' : '灯带在灯槽里，离挡边内侧 7 cm，发光面朝上，只照亮天花',
    opt.caveat && !(removed && /光斑/.test(opt.caveat)) ? `注意：${opt.caveat}` : '',
  ].filter(Boolean);
  // 右侧说明
  let yy = 120;
  s += text(610, yy, '说明', { size: 13, weight: 700 }); yy += 8;
  for (const t of lines) {
    for (const row of breakText(t, 22)) { yy += 19; s += text(610, yy, row, { size: 12, fill: C.sub }); }
    yy += 8;
  }
  const items = [[C.old, '旧边吊（保留）'], [C.neu, '新做的'], [C.alu, '铝槽'], [C.led, '灯带']];
  if (opt.spotZ != null && !removed) items.push([C.spot, '射灯']);
  s += legend(610, yy + 16, items);
  return wrap(w, h, s, `做法 ${key} 剖面`);
}

/** 按宽度折行：汉字算 1，英文数字算 0.55；不把数字、单位拆开，行首不放标点 */
function breakText(t, width) {
  const tokens = t.match(/[A-Za-z0-9.×–°+\-]+|\s+|./g) || [];
  const wide = (tok) => [...tok].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 1 : 0.55), 0);
  const rows = [];
  let cur = '', len = 0;
  for (const tok of tokens) {
    const tw = wide(tok);
    if (len + tw > width && cur && !/^[，。；、：）)」]$/.test(tok)) { rows.push(cur.trim()); cur = ''; len = 0; }
    cur += tok; len += tw;
  }
  if (cur.trim()) rows.push(cur.trim());
  return rows;
}

export function sectionsAllSVG(data, spotsOff = {}) {
  const keys = Object.keys(data.ceiling.living.options);
  const S = 4.2;
  const cw = 420, chh = 372;
  const w = cw * 3 + 20, h = chh * 2 + 70;
  let s = text(24, 36, '客厅沙发墙吊顶：六种做法的剖面对比', { size: 19, weight: 700 });
  keys.forEach((k, i) => {
    const ox = 12 + (i % 3) * cw, oy = 60 + Math.floor(i / 3) * chh;
    const opt = data.ceiling.living.options[k];
    const removed = opt.spotZ != null && !!spotsOff[k];
    s += text(ox + 10, oy + 22, `${k} · ${opt.name}`, { size: 13.5, weight: 700 });
    s += sectionBody(data, k, S, ox + 4, oy + 34, true, removed);
    const info = livingSpotInfo(data, k);
    const note = removed ? '不装客厅射灯 · 只有灯带' : info ? `${info.count} 个 ${info.beam}° · 射灯底 ${opt.spotZ.toFixed(2)} · 光斑尖离地 ${info.tip.toFixed(2)}` : '无射灯 · 洗墙';
    s += text(ox + 10, oy + chh - 22, note, { size: 11, fill: C.sub });
  });
  s += legend(w - 150, 14, [[C.old, '旧边吊'], [C.neu, '新做的']]);
  return wrap(w, h, s, '六种做法剖面对比');
}

/* ------------------------------------------------------------------ */
/*  天花布置                                                            */
/* ------------------------------------------------------------------ */

const pts = (arr, X, Y) => arr.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');

export function livingPlanSVG(data, key, noSpots = false) {
  const Lc = data.ceiling.living, c = Lc.common, opt = Lc.options[key];
  const W = Lc.x[1], L = Lc.y[1];
  const S = 118, ox = 150, oy = 150;
  const X = (x) => ox + x * S, Y = (y) => oy + y * S;
  const w = ox + W * S + 300, h = oy + L * S + 70;
  const old = data.ceiling.oldBox;
  let s = text(28, 36, `客厅天花布置 · 做法 ${key}（${opt.name}${opt.spotZ != null && noSpots ? '，不装客厅射灯' : ''}）`, { size: 19, weight: 700 });
  s += text(28, 58, '从上往下看，方向跟平面图一致：上边是阳台，左边是沙发墙。单位 m。', { size: 12, fill: C.sub });
  s += `<rect x="${X(0)}" y="${Y(0)}" width="${W * S}" height="${L * S}" fill="#fafafa" stroke="${C.line}" stroke-width="2.5"/>`;
  const wE = c.endBand, R = c.cornerRadius;
  const mid = c.lipThickness + c.ledFromLip;
  const sched = stripSchedule(data, key);
  if (opt.kind === 'wash') {
    const x0 = opt.baffle.x[1];
    s += `<rect x="${X(x0)}" y="${Y(0)}" width="${(W - x0) * S}" height="${wE * S}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<rect x="${X(x0)}" y="${Y(L - wE)}" width="${(W - x0) * S}" height="${wE * S}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<rect x="${X(0)}" y="${Y(0)}" width="${old.x[1] * S}" height="${L * S}" fill="${C.old}" stroke="${C.line}"/>`;
    s += `<rect x="${X(opt.baffle.x[0])}" y="${Y(0)}" width="${Math.max(2, (opt.baffle.x[1] - opt.baffle.x[0]) * S)}" height="${L * S}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<path d="M${X(x0)} ${Y(wE - mid)}H${X(W)}M${X(x0)} ${Y(L - wE + mid)}H${X(W)}" stroke="${C.led}" stroke-width="2.5"/>`;
    s += `<path d="M${X(opt.wash.x)} ${Y(0.02)}V${Y(L - 0.02)}" stroke="${C.led}" stroke-width="2.5" stroke-dasharray="7 4"/>`;
    s += text(X(0.2), Y(2.25), `洗墙灯带 ${sched.living[2].length.toFixed(2)}（藏在旧边吊底下，虚线）`, { size: 11.5, fill: LED_TEXT, rotate: 0 });
    s += text(X((W + x0) / 2 + 0.5), Y(wE + 0.14), `灯带 ${sched.living[0].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
    s += text(X((W + x0) / 2 + 0.5), Y(L - wE - 0.08), `灯带 ${sched.living[1].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
  } else {
    const wS = opt.sofaWidth;
    const closure = [[W, L], [0, L], [0, 0], [W, 0]];
    s += `<polygon points="${pts([...uPath(W, L, wS, wE, wE, R, 0, 14), ...closure], X, Y)}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<polyline points="${pts(uPath(W, L, wS, wE, wE, R, c.trough, 14), X, Y)}" fill="none" stroke="${C.sub}" stroke-dasharray="4 3"/>`;
    if (opt.kind === 'e1') {
      const b = opt.block.x[1];
      s += `<rect x="${X(0)}" y="${Y(0)}" width="${b * S}" height="${L * S}" fill="${C.neu}" stroke="${C.line}"/>`;
      const c1 = [wS + R, wE + R], c2 = [wS + R, L - wE - R];
      const rl = R - 0.015, yb = wE - mid;
      s += `<polyline points="${pts([[W, yb], [c1[0], yb]], X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
      s += `<polyline points="${pts([[c2[0], L - yb], [W, L - yb]], X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
      s += `<polyline points="${pts([...arc(c1, rl, -Math.PI / 2, -Math.PI, 12), ...arc(c2, rl, Math.PI, Math.PI / 2, 12)], X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
    } else {
      s += `<polyline points="${pts(uPath(W, L, wS, wE, wE, R, mid, 14), X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
      if (opt.lower) s += `<rect x="${X(0)}" y="${Y(0)}" width="${opt.lower.x[1] * S}" height="${L * S}" fill="none" stroke="${C.line}" stroke-dasharray="6 3"/>`;
      if (opt.keepOldBox && !opt.lower) s += `<rect x="${X(0)}" y="${Y(0)}" width="${old.x[1] * S}" height="${L * S}" fill="${C.old}" stroke="${C.line}"/>`;
    }
    s += dimH(X(0), X(wS), Y(3.72), `${wS.toFixed(2)}`, { below: true });
    s += text(X(wS + R * 0.55), Y(wE + R * 0.5 + 0.12), `R${R.toFixed(2)} · 弧长 ${sched.living[1].length.toFixed(2)}`, { size: 11, fill: C.dim });
    s += text(X(wS + R * 0.55), Y(L - wE - R * 0.35), `R${R.toFixed(2)} · 弧长 ${sched.living[3].length.toFixed(2)}`, { size: 11, fill: C.dim });
    // 每段灯带的长度
    s += text(X((W + wS + R) / 2 + 0.35), Y(wE + 0.14), `灯带 ${sched.living[0].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
    s += text(X((W + wS + R) / 2 + 0.35), Y(L - wE - 0.08), `灯带 ${sched.living[4].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
    s += text(X(wS + 0.14), Y(1.6), `灯带 ${sched.living[2].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle', rotate: -90 });
  }
  s += dimV(X(1.9), Y(0), Y(wE), `${wE.toFixed(2)}`);
  s += dimV(X(1.9), Y(L - wE), Y(L), `${wE.toFixed(2)}`);
  // 射灯 + 检修口
  const removed = opt.spotZ != null && noSpots;
  if (opt.spotZ != null) {
    const sx = c.spots.fromWall, ys = c.spots.y;
    if (!removed) {
      ys.forEach((y, i) => {
        s += `<circle cx="${X(sx)}" cy="${Y(y)}" r="${0.045 * S}" fill="#fff" stroke="${C.line}" stroke-width="1.4"/><path d="M${X(sx) - 8} ${Y(y)}h16M${X(sx)} ${Y(y) - 8}v16" stroke="${C.line}" stroke-width="0.8"/>`;
        s += text(X(-0.12), Y(y) + 4, `S${i + 1}`, { size: 11.5, anchor: 'end', weight: 700 });
      });
      const chain = [0, ...ys, L];
      for (let i = 0; i < chain.length - 1; i++) s += dimV(X(-0.52), Y(chain[i]), Y(chain[i + 1]), (chain[i + 1] - chain[i]).toFixed(2), { left: true });
      s += dimH(X(0), X(sx), Y(ys[0]) - 20, '', {});
      s += text(X(sx) + 34, Y(ys[0]) - 16, `离墙 ${sx.toFixed(2)}`, { size: 11, fill: C.dim });
    }
    const hr = hatchRect(data, key);
    s += `<rect x="${X(hr.x0)}" y="${Y(hr.y0)}" width="${hr.width * S}" height="${hr.length * S}" fill="none" stroke="${C.dim}" stroke-dasharray="4 3"/>`;
    s += text(X(Math.max(hr.x1, sx + 0.1)) + 8, Y((hr.y0 + hr.y1) / 2) + 4, `检修口 ${c.hatch.id}  ${hr.width.toFixed(2)} × ${hr.length.toFixed(2)}`, { size: 11, fill: C.dim });
  }
  // 吊扇
  const fan = data.furniture.find((f) => f.type === 'fan' && f.room === 'living');
  if (fan) {
    const fx = (fan.x[0] + fan.x[1]) / 2, fy = (fan.y[0] + fan.y[1]) / 2, fr = (fan.x[1] - fan.x[0]) / 2;
    s += `<circle cx="${X(fx)}" cy="${Y(fy)}" r="${fr * S}" fill="none" stroke="${C.sub}" stroke-dasharray="6 4"/>`;
    s += text(X(fx), Y(fy) + 4, '吊扇', { size: 11.5, fill: C.sub, anchor: 'middle' });
  }
  // 外围尺寸和朝向
  s += dimH(X(0), X(W), Y(0) - 26, `客厅宽 ${W.toFixed(3)}（实测）`);
  s += dimV(X(W) + 30, Y(0), Y(L), `客厅段 ${L.toFixed(2)}（待现场确认）`);
  s += text(X(W / 2), Y(0) - 50, '↑ 阳台', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(W / 2), Y(L) + 30, '↓ 餐厅（横向旧边吊）', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(0) - 98, Y(L / 2), '沙发墙', { size: 12.5, anchor: 'middle', weight: 700, rotate: -90 });
  s += text(X(W) + 14, Y(0.9), '电视墙（空调侧，不做边吊）', { size: 11.5, fill: C.sub, rotate: 90 });
  s += legend(X(W) + 70, Y(L) - 96, [[C.neu, '新做的边吊'], [C.old, '旧边吊'], [C.led, '灯带']]);
  if (!removed && opt.spotZ != null) s += text(X(W) + 70, Y(L) - 126, `射灯 ${c.spots.y.length} 个，光束角 ${c.spots.beam}°`, { size: 11.5, fill: C.sub });
  // 灯带和铝槽小计
  s += text(X(W) + 70, Y(L) - 196, `灯带共 ${sched.sum(sched.living).toFixed(2)} m`, { size: 12.5, fill: LED_TEXT, weight: 700 });
  s += text(X(W) + 70, Y(L) - 177, `铝槽直段 ${sched.straight(sched.living).toFixed(2)} m` + (sched.arcCount(sched.living) ? `，圆弧 ${sched.arcCount(sched.living)} 处 ${sched.arcs(sched.living).toFixed(2)} m` : ''), { size: 11.5, fill: C.sub });
  s += text(X(W) + 70, Y(L) - 159, '净长，不含损耗；明细见「灯带和铝槽清单」', { size: 10.5, fill: C.sub });
  s += text(X(W) + 70, Y(L) - 108, `边吊底离地 ${opt.under.toFixed(2)}${removed ? '，不装客厅射灯' : opt.spotZ != null && opt.spotZ !== opt.under ? `，射灯在 ${opt.spotZ.toFixed(2)} 那层` : ''}`, { size: 11.5, fill: C.sub });
  return wrap(w, h, s, '客厅天花布置');
}

export function masterPlanSVG(data, beam) {
  const m = data.ceiling.master, c = data.ceiling.living.common;
  const U = m.size.u, VV = m.size.v, R = m.cornerRadius;
  const S = 128, ox = 150, oy = 150;
  // 画成跟平面图同向：床头墙在右，窗墙在上
  const X = (u) => ox + (U - u) * S, Y = (v) => oy + v * S;
  const ob = m.oldBox;
  const w = ox + U * S + 320 + 480, h = oy + VV * S + 70;
  const mid = c.lipThickness + c.ledFromLip;
  const cc = [m.headBand + R, m.windowBand + R];
  const path = (o) => [[U, m.windowBand - o], ...arc(cc, R + o, -Math.PI / 2, -Math.PI, 14), [m.headBand - o, VV]];
  let s = text(28, 36, `主卧天花布置 · L 形边吊${ob ? '（床头墙按客厅做法 B：旧边吊保留 + 外面加一层 150）' : ''}`, { size: 19, weight: 700 });
  s += text(28, 58, '从上往下看，方向跟平面图一致：上边是窗墙，右边是床头墙。单位 m。', { size: 12, fill: C.sub });
  s += `<rect x="${X(U)}" y="${Y(0)}" width="${U * S}" height="${VV * S}" fill="#fafafa" stroke="${C.line}" stroke-width="2.5"/>`;
  s += `<polygon points="${pts([...path(0), [0, VV], [0, 0], [U, 0]], X, Y)}" fill="${C.neu}" stroke="${C.line}"/>`;
  s += `<polyline points="${pts(path(c.trough), X, Y)}" fill="none" stroke="${C.sub}" stroke-dasharray="4 3"/>`;
  s += `<polyline points="${pts(path(mid), X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
  // 床头墙的旧边吊（保留）
  if (ob) s += `<rect x="${X(ob.u[1])}" y="${Y(0)}" width="${(ob.u[1] - ob.u[0]) * S}" height="${VV * S}" fill="${C.old}" stroke="${C.line}"/>`;
  const bed = data.furniture.find((f) => f.id === 'master_bed');
  if (bed) {
    const u0 = m.headWallX - bed.x[1], u1 = m.headWallX - bed.x[0], v0 = bed.y[0] - m.windowWallY, v1 = bed.y[1] - m.windowWallY;
    s += `<rect x="${X(u1)}" y="${Y(v0)}" width="${(u1 - u0) * S}" height="${(v1 - v0) * S}" fill="none" stroke="${C.sub}" stroke-dasharray="6 4"/>`;
    s += text(X((u0 + u1) / 2 + 0.3), Y(v1) - 28, `床 ${(v1 - v0).toFixed(2)} 宽`, { size: 12, fill: C.sub, anchor: 'middle' });
    s += text(X((u0 + u1) / 2 + 0.3), Y(v1) - 11, `离衣柜 ${(VV - v1).toFixed(2)} · 离窗墙 ${v0.toFixed(2)}`, { size: 10.5, fill: C.sub, anchor: 'middle' });
  }
  const fan = data.furniture.find((f) => f.type === 'fan' && f.room === 'master');
  if (fan) {
    const fu = m.headWallX - (fan.x[0] + fan.x[1]) / 2, fv = (fan.y[0] + fan.y[1]) / 2 - m.windowWallY, fr = (fan.x[1] - fan.x[0]) / 2;
    s += `<circle cx="${X(fu)}" cy="${Y(fv)}" r="${fr * S}" fill="none" stroke="${C.sub}" stroke-dasharray="2 4"/>`;
    s += text(X(fu), Y(fv) - fr * S - 6, `吊扇 F2（u ${fu.toFixed(2)}，v ${fv.toFixed(2)}）`, { size: 11, fill: C.sub, anchor: 'middle' });
  }
  let prev = 0;
  for (const sp of m.spots) {
    s += `<circle cx="${X(sp.u)}" cy="${Y(sp.v)}" r="${0.045 * S}" fill="#fff" stroke="${C.line}" stroke-width="1.4"/><path d="M${X(sp.u) - 8} ${Y(sp.v)}h16M${X(sp.u)} ${Y(sp.v) - 8}v16" stroke="${C.line}" stroke-width="0.8"/>`;
    s += text(X(0) + 44, Y(sp.v) + 4, sp.id, { size: 12, weight: 700 });
    s += dimV(X(0) + 26, Y(prev), Y(sp.v), '', {});
    s += text(X(0) + 44, Y((prev + sp.v) / 2) + 4, (sp.v - prev).toFixed(2), { size: 11, fill: C.dim });
    prev = sp.v;
  }
  s += dimV(X(0) + 26, Y(prev), Y(VV), '');
  s += text(X(0) + 44, Y((prev + VV) / 2) + 4, (VV - prev).toFixed(2), { size: 11, fill: C.dim });
  s += dimH(X(m.spots[0].u), X(0), Y(m.spots[0].v) - 20, '');
  s += text(X(m.spots[0].u) - 8, Y(m.spots[0].v) - 16, `离墙 ${m.spots[0].u.toFixed(2)}`, { size: 11, fill: C.dim, anchor: 'end' });
  const hs = m.hatch.size;
  const hu0 = ob ? ob.u[1] + 0.01 : 0.01;      // 检修口让开旧边吊
  s += `<rect x="${X(hu0 + hs[0])}" y="${Y(m.hatch.v - hs[1] / 2)}" width="${hs[0] * S}" height="${hs[1] * S}" fill="none" stroke="${C.dim}" stroke-dasharray="4 3"/>`;
  s += text(X(hu0 + hs[0]) - 6, Y(m.hatch.v) + 4, `检修口 ${m.hatch.id}`, { size: 11, fill: C.dim, anchor: 'end' });
  s += dimH(X(m.headBand), X(0), Y(3.0), m.headBand.toFixed(2), { below: true });
  s += dimV(X(1.9), Y(0), Y(m.windowBand), m.windowBand.toFixed(2), { left: true });
  const sched = stripSchedule(data, data.ceiling.living.default);
  s += text(X(m.headBand + R * 0.6), Y(m.windowBand + R * 0.55), `R${R.toFixed(2)} · 弧长 ${sched.master[1].length.toFixed(2)}`, { size: 11, fill: C.dim, anchor: 'end' });
  // 每段灯带的长度
  s += text(X(2.05), Y(m.windowBand + 0.14), `灯带 ${sched.master[0].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
  s += text(X(m.headBand + 0.08), Y(3.46), `灯带 ${sched.master[2].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'end' });
  s += text(X(0) + 120, Y(VV) - 122, `灯带共 ${sched.sum(sched.master).toFixed(2)} m`, { size: 12.5, fill: LED_TEXT, weight: 700 });
  s += text(X(0) + 120, Y(VV) - 103, `铝槽直段 ${sched.straight(sched.master).toFixed(2)} m，圆弧 ${sched.arcCount(sched.master)} 处 ${sched.arcs(sched.master).toFixed(2)} m`, { size: 11.5, fill: C.sub });
  s += text(X(0) + 120, Y(VV) - 85, '净长，不含损耗', { size: 10.5, fill: C.sub });
  s += dimH(X(U), X(0), Y(0) - 26, `宽 ${U.toFixed(2)}（实测）`);
  s += dimV(X(U) - 26, Y(0), Y(VV), '', { left: true });
  s += text(X(U) - 40, Y(VV / 2), `床头墙 ${VV.toFixed(2)}（实测，到衣柜前面）`, { size: 11, fill: C.dim, anchor: 'middle', rotate: -90 });
  s += text(X(U / 2), Y(0) - 50, '↑ 窗墙', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(0) + 96, Y(VV / 2), '床头墙（外墙）', { size: 12.5, anchor: 'middle', weight: 700, rotate: 90 });
  s += text(X(U / 2), Y(VV) + 30, '↓ 衣柜 / 主卫门', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(0) + 120, Y(VV) - 64, `边吊底离地 ${m.under.toFixed(2)}`, { size: 11.5, fill: C.sub });
  s += text(X(0) + 120, Y(VV) - 44, `射灯光束角 ${beam}°（24° / 36° 待定）`, { size: 11.5, fill: C.sub });
  s += legend(X(0) + 120, Y(VV) - 28, ob ? [[C.neu, '新做的边吊'], [C.old, '旧边吊（保留）'], [C.led, '灯带']] : [[C.neu, '新做的边吊'], [C.led, '灯带']]);
  // 右边附一张床头墙这一条的剖面
  const ix = X(0) + 330, iy = 96;
  s += text(ix + 8, iy + 14, '床头墙这一条的剖面（从窗墙往衣柜方向看）', { size: 13, weight: 700 });
  s += sectionDraw(masterSectionParts(data), 4.2, ix, iy + 26, true, '床头墙');
  const notes = ob ? [
    `旧边吊保留：宽 ${cm(ob.u[1])}、高 ${cm(ob.z[1] - ob.z[0])}，底离地 ${ob.z[0].toFixed(2)}（尺寸照客厅的取，待现场量）`,
    `外面新做一层：做到离墙 ${cm(m.headBand)}，底离地 ${m.under.toFixed(2)}`,
    `射灯 ${m.spots.map((sp) => sp.id).join('、')} 装在新做的那层底面，离墙 ${cm(m.spots[0].u)}`,
    '窗墙那一条按一层 150 做（有没有旧边吊待确认）',
  ] : [`一层 150：做到离墙 ${cm(m.headBand)}，底离地 ${m.under.toFixed(2)}`, `射灯离墙 ${cm(m.spots[0].u)}`];
  notes.forEach((t, i) => { s += text(ix + 8, iy + 26 + (272 - SECTION_BOTTOM * 100) * 4.2 + 34 + i * 20, `· ${t}`, { size: 11.5, fill: C.sub }); });
  return wrap(w, h, s, '主卧天花布置');
}

/* ------------------------------------------------------------------ */
/*  全屋平面                                                            */
/* ------------------------------------------------------------------ */

export function floorPlanSVG(data) {
  const S = 66, ox = 130, oy = 100;
  const X = (x) => ox + (x + 0.3) * S, Y = (y) => oy + (y + 2.1) * S;
  const w = X(9.1) + 80, h = Y(10.8) + 50;
  const fills = { floor_wood: C.wood, floor_marble: C.marble, floor_tile: C.tile, floor_tile_dark: C.tile, floor_balcony: C.balc };
  let s = text(28, 36, `${data.meta.title} 全屋平面`, { size: 19, weight: 700 });
  s += text(28, 58, '内表面尺寸，单位 m。原点（红点）= 客厅沙发墙内表面 × 阳台推拉门线。', { size: 12, fill: C.sub });
  for (const f of data.floors) {
    const p = f.poly || [[f.rect[0], f.rect[1]], [f.rect[2], f.rect[1]], [f.rect[2], f.rect[3]], [f.rect[0], f.rect[3]]];
    s += `<polygon points="${pts(p, X, Y)}" fill="${fills[f.mat] || '#eee'}"/>`;
  }
  // 家具
  for (const it of data.furniture) {
    if (it.hidden || it.type === 'frames' || it.type === 'ac' || it.type === 'tv') continue;
    const x = X(it.x[0]), y = Y(it.y[0]), ww = (it.x[1] - it.x[0]) * S, hh = (it.y[1] - it.y[0]) * S;
    if (it.type === 'fan') {
      s += `<circle cx="${x + ww / 2}" cy="${y + hh / 2}" r="${ww / 2}" fill="none" stroke="#9aa0a8" stroke-dasharray="3 4"/>`;
      continue;
    }
    if (it.z0 > 1) { s += `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="none" stroke="#b0a089" stroke-dasharray="3 3"/>`; continue; }
    const rug = it.type === 'rug';
    s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${ww.toFixed(1)}" height="${hh.toFixed(1)}" rx="2" fill="${rug ? 'rgba(120,110,90,0.10)' : 'rgba(150,120,80,0.22)'}" stroke="#8b7557" stroke-width="${rug ? 0.6 : 1}"/>`;
    const underLabel = data.rooms.some((r) => {
      const lx = (r.x[0] + r.x[1]) / 2, ly = (r.y[0] + r.y[1]) / 2;
      return lx > it.x[0] - 0.5 && lx < it.x[1] + 0.5 && ly > it.y[0] - 0.25 && ly < it.y[1] + 0.3;
    });
    if (!rug && !underLabel && ww * hh > 2600 && it.type !== 'chair') {
      const vertical = hh > ww * 1.4;
      s += text(x + ww / 2, y + hh / 2 + 4, it.name, { size: 10, fill: '#5a4a35', anchor: 'middle', rotate: vertical ? -90 : 0 });
    }
  }
  // 墙
  for (const wl of data.walls) {
    s += `<rect x="${X(wl.x[0]).toFixed(1)}" y="${Y(wl.y[0]).toFixed(1)}" width="${((wl.x[1] - wl.x[0]) * S).toFixed(1)}" height="${((wl.y[1] - wl.y[0]) * S).toFixed(1)}" fill="#3c4047"/>`;
    const axis = wl.x[1] - wl.x[0] >= wl.y[1] - wl.y[0] ? 'x' : 'y';
    for (const o of wl.openings || []) {
      const r = axis === 'x'
        ? [X(o.at[0]), Y(wl.y[0]) - 0.5, (o.at[1] - o.at[0]) * S, (wl.y[1] - wl.y[0]) * S + 1]
        : [X(wl.x[0]) - 0.5, Y(o.at[0]), (wl.x[1] - wl.x[0]) * S + 1, (o.at[1] - o.at[0]) * S];
      const win = o.fill !== 'door';
      s += `<rect x="${r[0].toFixed(1)}" y="${r[1].toFixed(1)}" width="${r[2].toFixed(1)}" height="${r[3].toFixed(1)}" fill="${win ? '#cfe3ee' : '#ffffff'}" stroke="#3c4047" stroke-width="0.8"/>`;
      if (o.fill === 'door') {
        const hingeA = o.hinge === 'end' ? o.at[1] : o.at[0];
        const width = o.at[1] - o.at[0];
        const sign = o.swing === '+' ? 1 : -1;
        const dirA = o.hinge === 'end' ? -1 : 1;
        let hx, hy, cx, cy, ex, ey;
        if (axis === 'x') {
          const face = sign > 0 ? wl.y[1] : wl.y[0];
          [hx, hy] = [hingeA, face]; [cx, cy] = [hingeA + dirA * width, face]; [ex, ey] = [hingeA, face + sign * width];
        } else {
          const face = sign > 0 ? wl.x[1] : wl.x[0];
          [hx, hy] = [face, hingeA]; [cx, cy] = [face, hingeA + dirA * width]; [ex, ey] = [face + sign * width, hingeA];
        }
        const cross = (cx - hx) * (ey - hy) - (cy - hy) * (ex - hx);
        s += `<path d="M${X(hx)} ${Y(hy)}L${X(ex)} ${Y(ey)}A${width * S} ${width * S} 0 0 ${cross > 0 ? 0 : 1} ${X(cx)} ${Y(cy)}" fill="none" stroke="#6b7280" stroke-width="0.9"/>`;
      }
    }
  }
  // 阳台栏杆、旧边吊
  s += `<polyline points="${pts(data.balcony.rail, X, Y)}" fill="none" stroke="#3c4047" stroke-width="3"/>`;
  const ob = data.ceiling.oldBox;
  s += `<rect x="${X(ob.x[0])}" y="${Y(ob.y[0])}" width="${Math.max(3, (ob.x[1] - ob.x[0]) * S)}" height="${(ob.y[1] - ob.y[0]) * S}" fill="rgba(243,156,18,0.55)"/>`;
  s += text(X(0.16), Y(8.4), '旧边吊 0.10 × 0.30 沿沙发墙通长', { size: 10.5, fill: '#b9770e', rotate: 90 });
  // 房间名
  for (const r of data.rooms) {
    const cx = X((r.x[0] + r.x[1]) / 2), cy = Y((r.y[0] + r.y[1]) / 2);
    s += text(cx, cy - 2, r.name, { size: 13, weight: 700, anchor: 'middle' });
    if (r.size) s += text(cx, cy + 14, r.size, { size: 10.5, fill: C.sub, anchor: 'middle' });
  }
  // 外围尺寸
  const Lc = data.ceiling.living;
  s += dimV(X(-0.2) - 26, Y(0), Y(ob.y[1]), `沙发墙 ${ob.y[1].toFixed(2)}`, { left: true });
  s += dimH(X(0), X(Lc.x[1]), Y(-2.0) - 4, `${Lc.x[1].toFixed(3)}`);
  const m = data.ceiling.master;
  s += dimH(X(m.headWallX - m.size.u), X(m.headWallX), Y(-1.74) - 12, `${m.size.u.toFixed(2)}`);
  s += dimV(X(8.99) + 22, Y(m.windowWallY), Y(m.windowWallY + m.size.v), `${m.size.v.toFixed(2)}`);
  const b2 = data.rooms.find((r) => r.id === 'bedroom2');
  if (b2) s += dimH(X(b2.x[0]), X(b2.x[1]), Y(-1.74) - 12, `${(b2.x[1] - b2.x[0]).toFixed(2)}`);
  s += `<circle cx="${X(0)}" cy="${Y(0)}" r="5" fill="#d93025"/>`;
  s += text(X(0) - 10, Y(0) + 4, '原点', { size: 11, fill: '#d93025', anchor: 'end', weight: 700 });
  s += text(X(4.2), Y(9.1), 'x →（沙发墙 → 卧室）', { size: 11.5, fill: C.sub });
  s += text(X(4.2), Y(9.45), 'y ↓（阳台 → 入户门）', { size: 11.5, fill: C.sub });
  s += legend(X(4.2), Y(9.75), [[C.wood, '木地板'], [C.tile, '瓷砖'], ['#cfe3ee', '窗 / 推拉门']]);
  return wrap(w, h, s, '全屋平面');
}

/* ------------------------------------------------------------------ */
/*  灯带和铝槽清单                                                      */
/* ------------------------------------------------------------------ */

function table(x, y, cols, rows) {
  const rh = 27;
  const W = cols.reduce((a, col) => a + col.w, 0);
  const bg = { head: '#1f2328', group: '#e9e5dc', sum: '#f6f4ee', total: '#fdf0d5' };
  let s = '';
  rows.forEach((r, i) => {
    const yy = y + i * rh;
    s += `<rect x="${x}" y="${yy}" width="${W}" height="${rh}" fill="${bg[r.kind] || '#ffffff'}"/>`;
    let cx = x;
    r.cells.forEach((cell, j) => {
      const col = cols[j];
      const right = col.align === 'right';
      if (cell != null && cell !== '') s += text(right ? cx + col.w - 12 : cx + 12, yy + 18, cell, { size: 12.5, fill: r.kind === 'head' ? '#ffffff' : C.ink, anchor: right ? 'end' : 'start', weight: r.kind ? 700 : 400 });
      cx += col.w;
    });
    s += `<path d="M${x} ${yy + rh}H${x + W}" stroke="#d9d5cb" stroke-width="1"/>`;
  });
  s += `<rect x="${x}" y="${y}" width="${W}" height="${rows.length * rh}" fill="none" stroke="${C.line}" stroke-width="1.2"/>`;
  return { svg: s, height: rows.length * rh, width: W };
}

export function scheduleSVG(data, key) {
  const sch = stripSchedule(data, key);
  const opt = data.ceiling.living.options[key];
  const ch = data.lights.channel || { name: '铝槽' };
  const allow = data.lights.orderAllowance ?? 0.1;
  const profile = { std: ch.name, uplight: '上照铝槽（凸出 3.5 cm）', wash: '45° 斜角铝槽（建议）' };
  const f = (n) => n.toFixed(2);
  const cols = [{ w: 250 }, { w: 120, align: 'right' }, { w: 130, align: 'right' }, { w: 130, align: 'right' }, { w: 270 }];
  const rows = [{ kind: 'head', cells: ['位置', '灯带 (m)', '铝槽直段 (m)', '圆弧处 (m)', '用哪种铝槽'] }];
  const group = (title, list) => {
    rows.push({ kind: 'group', cells: [title, '', '', '', ''] });
    for (const sg of list) rows.push({ cells: [sg.name, f(sg.length), sg.kind === 'straight' ? f(sg.length) : '', sg.kind === 'arc' ? f(sg.length) : '', profile[sg.profile]] });
    rows.push({ kind: 'sum', cells: ['小计', f(sch.sum(list)), f(sch.straight(list)), sch.arcCount(list) ? f(sch.arcs(list)) : '', ''] });
  };
  group(`客厅 · 做法 ${key}（${opt.name}）`, sch.living);
  group('主卧 · L 形边吊', sch.master);
  group('入户', sch.cabinet);
  rows.push({ kind: 'total', cells: ['全屋合计（净长）', f(sch.total), f(sch.straight(sch.all)), f(sch.arcs(sch.all)), ''] });

  const w = 980;
  let s = text(28, 36, `灯带和铝槽清单 · 客厅做法 ${key}`, { size: 19, weight: 700 });
  s += text(28, 58, '长度都按灯带中心线量，是净长，不含损耗。单位 m。各段取到厘米，小计按原数相加，可能差 1 cm。', { size: 12, fill: C.sub });
  const t = table(28, 80, cols, rows);
  s += t.svg;
  let y = 80 + t.height + 34;

  // 订货参考
  const up = (n, step) => Math.ceil((n * (1 + allow)) / step - 1e-9) * step;
  s += text(28, y, `订货参考（加 ${Math.round(allow * 100)}% 损耗）`, { size: 14, weight: 700 }); y += 24;
  const order = [`灯带：净长 ${f(sch.total)} m → 约 ${up(sch.total, 0.5).toFixed(1)} m`];
  for (const p of ['std', 'uplight', 'wash']) {
    const st = sch.straight(sch.all, p), ar = sch.arcs(sch.all, p);
    if (!st && !ar) continue;
    let line = `${profile[p]}：直段净长 ${f(st)} m → 约 ${up(st, 1)} m`;
    if (ar) line += `；圆弧 ${sch.arcCount(sch.all, p)} 处共 ${f(ar)} m，要用短段拼的话再加 ${Math.ceil(ar * (1 + allow))} m`;
    order.push(line);
  }
  for (const line of order) { s += text(40, y, `· ${line}`, { size: 12.5 }); y += 21; }
  y += 14;

  // 说明
  s += text(28, y, '说明', { size: 14, weight: 700 }); y += 24;
  const notes = [
    ch.name ? `${ch.name}（${ch.status || '拟用'}）：内宽约 ${ch.innerWidth} mm，灯带宽度不能超过 ${ch.maxStripWidth} mm。${ch.note || ''}` : '',
    '圆弧转角：灯带平放时一般不能侧着弯，转角处要用可侧弯的灯带，或者分成几段直的用线接起来（跟灯带卖家确认）。',
    opt.kind === 'e1' ? '做法 E1：沙发墙和两个转角用的是从侧面凸出 3.5 cm 的上照铝槽，不是灯槽里平放的那种。' : '',
    opt.kind === 'wash' ? '做法 C：洗墙灯带藏在旧边吊底下，朝墙往下照，建议用 45° 斜角铝槽。' : '',
    `客厅段长度现在按 ${(data.ceiling.living.y[1] - data.ceiling.living.y[0]).toFixed(2)} m 算，还没现场确认。实际每长 10 cm，沙发墙这一条的灯带和铝槽各多 10 cm。`,
    `入户柜的 ${f(data.lights.entryCabinet.length)} m 是建模说明里写的数，柜子尺寸定了以后按实际改。`,
    '主卧灯带建模说明里写的是约 5.59 m，这里按灯带中心线算出来略长，订货按长的来。',
  ].filter(Boolean);
  for (const n of notes) {
    const lines = breakText(n, 68);
    lines.forEach((row, i) => { s += text(i === 0 ? 40 : 53, y, (i === 0 ? '· ' : '') + row, { size: 12, fill: C.sub }); y += 19; });
    y += 5;
  }
  return wrap(w, y + 20, s, '灯带和铝槽清单');
}

/* ------------------------------------------------------------------ */
/*  施工详图：「只加宽下半截」的做法（E2）                                */
/*  ① 沙发墙直段剖面  ② 转角                                           */
/* ------------------------------------------------------------------ */

const mm = (m) => String(Math.round(m * 1000));
const BOARD = 0.012;             // 详图上画的板厚（m）；实际用 9 还是 12 按施工队习惯
const D = { lower: '#d3bf94', solid: '#dfd2b6', frame: '#e6c79a', guide: '#d98880', hatch: '#8a6d3b' };

/** 这个做法有没有施工详图：旧边吊保留、只把下半截加宽、台阶上做灯槽 */
export function hasDetail(data, key) {
  const o = data.ceiling.living.options[key];
  return !!(o && o.kind === 'u' && o.lower && o.keepOldBox);
}

function detailGeom(data, key) {
  const Lc = data.ceiling.living, c = Lc.common, opt = Lc.options[key], old = data.ceiling.oldBox;
  const wS = opt.sofaWidth, u = opt.under, R = c.cornerRadius;
  return {
    data, key, Lc, c, opt, old, wS, u, R,
    H: data.heights.ceiling,
    zl: opt.lower.z[0],                          // 下半截底
    zFloor: u + c.troughFloor,                   // 灯槽底面
    zLip: u + c.lipHeight,                       // 挡边顶
    xOld: old.x[1],                              // 旧边吊外侧面
    xBack: wS - c.trough,                        // 灯槽背板完成面
    xLipIn: wS - c.lipThickness,                 // 挡边内侧
    xLed: wS - c.lipThickness - c.ledFromLip,    // 灯带中心
    ledOff: c.lipThickness + c.ledFromLip,       // 灯带中心线离挡边外沿
    wE: c.endBand,
    cx: wS + R, cy: c.endBand + R,               // 转角圆心（离沙发墙、离阳台墙）
    spot: data.lights.spot,
    fromWall: c.spots.fromWall,
  };
}

function frameOf(S, ox, oy, leftCm, zTop) {
  return { S, X: (x) => ox + (x * 100 + leftCm) * S, Y: (z) => oy + (zTop - z) * 100 * S };
}

function rc(F, x0, x1, z0, z1, fill, o = {}) {
  const { stroke = C.line, sw = 1.1, dash, opacity } = o;
  const xa = Math.min(F.X(x0), F.X(x1)), wv = Math.abs(F.X(x1) - F.X(x0));
  return `<rect x="${xa.toFixed(1)}" y="${F.Y(z1).toFixed(1)}" width="${wv.toFixed(1)}" height="${((z1 - z0) * 100 * F.S).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity != null ? ` opacity="${opacity}"` : ''}/>`;
}

function balloon(x, y, n) {
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="#fff" stroke="${C.ink}" stroke-width="1.4"/>` + text(x, y + 4.5, String(n), { size: 12.5, anchor: 'middle', weight: 700 });
}

/** 引出线：从标号 (x0, y0) 指到零件上的 (x1, y1)，再画标号 */
function callout(x0, y0, x1, y1, n) {
  return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${C.ink}" stroke-width="1" fill="none"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.6" fill="${C.ink}"/>` + balloon(x0, y0, n);
}

function para(x, y, str, width, o = {}) {
  const lh = o.lh || Math.round((o.size || 12) * 1.6);
  let s = '';
  breakText(str, width).forEach((row, i) => { s += text(x + (i ? (o.indent || 0) : 0), y, row, o); y += lh; });
  return { s, y };
}

/** 一串带标号的条目，返回 { s, y }。marks = 'num'（圆圈数字）或 'dot' */
function listing(x, y, items, width, o = {}) {
  const size = o.size || 12.5;
  let s = '';
  items.forEach((t, i) => {
    if (o.marks === 'dot') s += text(x + 2, y, '·', { size: size + 2, weight: 700 });
    else s += balloon(x + 11, y - 4.5, o.start != null ? o.start + i : i + 1);
    const p = para(x + (o.marks === 'dot' ? 14 : 30), y, t, width, { size, fill: o.fill || C.ink });
    s += p.s;
    y = p.y + (o.gap ?? 7);
  });
  return { s, y };
}

/** 标高尺：一根竖线，左边是相邻两层的差，右边是离地高度和名字 */
function levelRuler(F, xr, levels, fromX) {
  let s = '';
  const zs = levels.map((l) => l[0]);
  s += `<path d="M${xr} ${F.Y(Math.max(...zs))}V${F.Y(Math.min(...zs))}" stroke="${C.dim}" stroke-width="1"/>`;
  levels.forEach(([z, name], i) => {
    const y = F.Y(z);
    s += `<path d="M${fromX(z)} ${y}H${xr - 5}" stroke="${D.guide}" stroke-width="0.9" stroke-dasharray="4 3"/>`;
    s += `<path d="M${xr - 5} ${y}H${xr + 5}" stroke="${C.dim}" stroke-width="1"/>`;
    s += text(xr + 9, y + 4, name ? `${mm(z)}  ${name}` : mm(z), { size: 12, fill: C.dim });
    if (i) s += text(xr - 8, (F.Y(levels[i - 1][0]) + y) / 2 + 4, mm(Math.abs(levels[i - 1][0] - z)), { size: 11, fill: C.dim, anchor: 'end' });
  });
  return s;
}

/**
 * 沙发墙这一条在某个位置的剖面。at = 灯槽背板、挡边、灯带在这个位置离墙多远：
 * 直段是固定的；转角处它们跟着圆弧往房间里移，下半截不动。
 */
function stepSection(F, G, at, o = {}) {
  const { H, zl, u, zFloor, zLip, xOld, wS, old } = G;
  const { xMax = 0.46, zBot = 2.12, zTop = H + 0.10, wall = 0.10, spot = false, frame = false } = o;
  const corner = at.lipOut > wS + 1e-4;
  let s = '';
  s += rc(F, -wall, 0, zBot, zTop, C.wall, { stroke: 'none' });
  s += rc(F, -wall, xMax, H, zTop, C.wall, { stroke: 'none' });
  s += rc(F, old.x[0], xOld, old.z[0], old.z[1], C.old);
  // 下半截：空腔、龙骨、底板、外侧立板
  s += rc(F, xOld, wS - BOARD, zl + BOARD, u, '#ffffff', { stroke: 'none' });
  if (frame) {
    const t = 0.025;
    s += rc(F, xOld, xOld + t, zl + BOARD, u, D.frame, { sw: 0.8 });
    s += rc(F, wS - BOARD - t, wS - BOARD, zl + BOARD, u, D.frame, { sw: 0.8 });
    s += rc(F, xOld + t, wS - BOARD - t, zl + BOARD, zl + BOARD + t, D.frame, { sw: 0.8 });
    s += rc(F, xOld + t, wS - BOARD - t, u - t, u, D.frame, { sw: 0.8 });
  }
  if (spot) {
    const x = G.fromWall, cut = G.spot.cutout, trim = G.spot.trimOuter;
    s += `<polygon points="${F.X(x - cut / 2)},${F.Y(zl - 0.004)} ${F.X(x + cut / 2)},${F.Y(zl - 0.004)} ${F.X(x + cut / 2 + 0.028)},${F.Y(zl - 0.062)} ${F.X(x - cut / 2 - 0.028)},${F.Y(zl - 0.062)}" fill="${C.beam}"/>`;
    s += rc(F, xOld, x - cut / 2, zl, zl + BOARD, C.neu);
    s += rc(F, x + cut / 2, wS - BOARD, zl, zl + BOARD, C.neu);
    s += rc(F, x - cut / 2, x + cut / 2, zl, zl + G.spot.housing, C.spot, { stroke: 'none' });
    s += rc(F, x - trim / 2, x + trim / 2, zl - 0.004, zl, '#f4f4f2', { sw: 0.9 });
  } else {
    s += rc(F, xOld, wS - BOARD, zl, zl + BOARD, C.neu);
  }
  s += rc(F, wS - BOARD, wS, zl, corner ? u : zLip, C.neu);                 // 外侧立板（直段一块到挡边顶）
  s += rc(F, xOld, corner ? at.lipOut : wS - BOARD, u, zFloor, C.neu);       // 灯槽底板
  if (corner) s += rc(F, at.lipIn, at.lipOut, zFloor, zLip, C.neu);          // 圆弧挡边
  // 灯槽背板（转角处背板离旧边吊远了，中间是空腔）
  if (at.back - xOld > 0.03) {
    s += rc(F, xOld, at.back - BOARD, zFloor, H, '#ffffff', { stroke: 'none' });
    s += rc(F, at.back - BOARD, at.back, zFloor, H, C.neu);
  } else {
    s += rc(F, xOld, at.back, zFloor, H, C.neu);
  }
  // 铝槽和灯带
  s += rc(F, at.led - 0.006, at.led + 0.006, zFloor, zFloor + 0.012, C.alu, { sw: 0.9 });
  s += `<circle cx="${F.X(at.led)}" cy="${F.Y(zFloor + 0.007)}" r="${Math.max(2.4, 0.33 * F.S)}" fill="${C.led}" stroke="${C.line}" stroke-width="0.7"/>`;
  s += `<path d="M${F.X(at.led)} ${F.Y(zFloor + 0.02)}V${F.Y(H - 0.012)}" stroke="${C.led}" stroke-width="2" stroke-dasharray="3 3"/>`;
  return s;
}

/* ---------------------------- ① 直段剖面 ---------------------------- */

export function detailSectionSVG(data, key, noSpots = false) {
  const G = detailGeom(data, key);
  const { opt, c, H, zl, u, zFloor, zLip, xOld, wS, xBack, xLipIn, xLed, old } = G;
  const withSpot = !noSpots && opt.spotZ != null;
  const info = livingSpotInfo(data, key);
  const hr = hatchRect(data, key);
  const w = 1120;
  const F = frameOf(12, 28, 104, 10, H + 0.10);
  const { X, Y } = F;
  const zBot = zl - 0.17;
  const cut = G.spot.cutout;
  let s = '';
  s += text(28, 38, `做法 ${key} 施工详图 ① 沙发墙直段剖面`, { size: 20, weight: 700 });
  s += text(28, 62, `${opt.name}。站在客厅面向阳台看，左边是沙发墙。尺寸单位 mm，标高是离完成地面的高度。`, { size: 12.5, fill: C.sub });
  s += text(28, 82, `适用范围：沙发墙中间的直段。两头离端墙 ${mm(G.cy)} 以内是转角，见「${key} 转角详图」。`, { size: 12.5, fill: C.sub });

  s += stepSection(F, G, { back: xBack, lipIn: xLipIn, lipOut: wS, led: xLed }, { zBot, spot: withSpot, xMax: 0.375 });
  s += text(X(0.205), Y(H + 0.05) + 4.5, '原天花（楼板）', { size: 12.5, fill: '#fff' });
  s += text(X(-0.05) + 4, Y(zl - 0.09), '沙发墙', { size: 12.5, fill: '#fff', anchor: 'middle', rotate: -90 });
  s += text(X(xOld / 2), Y(old.z[0] + 0.115), '旧边吊', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(xOld / 2), Y(old.z[0] + 0.115) + 17, '保留', { size: 12, anchor: 'middle' });
  s += text(X(xOld / 2), Y(old.z[0] + 0.115) + 34, `${mm(xOld)} × ${mm(old.z[1] - old.z[0])}`, { size: 11, anchor: 'middle', fill: '#3c4047' });

  // 标高尺
  const xr = X(0.405);
  s += levelRuler(F, xr, [[H, '原天花'], [zLip, '挡边顶'], [zFloor, '灯槽底面'], [u, '台阶线'], [zl, '下半截底 = 旧边吊底']], (z) => (z >= H ? X(xBack) : X(wS)) + 4);

  // 标号
  const bx = X(0.29);
  s += balloon(X(0.18), Y(H + 0.05), 1);
  s += balloon(X(xOld / 2), Y(old.z[0] + 0.215), 2);
  s += callout(bx, Y(zl + 0.048), X(0.196), Y(zl + 0.006), 3);
  s += callout(bx, Y(zl + 0.105), X(wS - 0.006), Y(zl + 0.105), 4);
  s += callout(bx, Y(u + 0.01), X(0.19), Y(u + 0.01), 5);
  s += callout(X(0.176), Y(H - 0.066), X(xBack - 0.009), Y(H - 0.066), 6);
  s += callout(bx, Y(H - 0.04), X(xLed + 0.004), Y(zFloor + 0.011), 7);
  if (withSpot) s += callout(bx, Y(zl - 0.05), X(G.fromWall + G.spot.trimOuter / 2 - 0.006), Y(zl - 0.002), 8);

  // 灯槽净宽
  s += dimH(X(xBack), X(xLipIn), Y(H - 0.02), `净宽 ${mm(xLipIn - xBack)}`, { below: true });
  // 新旧接缝
  s += `<circle cx="${X(xOld)}" cy="${Y(zl)}" r="8" fill="none" stroke="${C.dim}" stroke-width="2"/>`;
  s += text(X(xOld) - 12, Y(zl) + 22, '新旧接缝', { size: 12, fill: C.dim, anchor: 'end', weight: 700 });
  s += text(X(xOld) - 12, Y(zl) + 38, '贴带防裂', { size: 11.5, fill: C.dim, anchor: 'end' });
  // 宽度
  const yb = Y(zl) + 84;
  s += dimH(X(0), X(xOld), yb, `旧 ${mm(xOld)}`);
  s += dimH(X(xOld), X(wS), yb, `新加宽 ${mm(wS - xOld)}`);
  s += dimH(X(0), X(wS), yb + 32, `总宽 ${mm(wS)}`);
  if (withSpot) s += dimH(X(0), X(G.fromWall), yb + 64, `射灯中心离墙 ${mm(G.fromWall)}`);
  s += `<path d="M${X(0)} ${Y(zl) + 6}V${yb + (withSpot ? 70 : 38)}M${X(wS)} ${Y(zl) + 6}V${yb + 38}" stroke="${C.dim}" stroke-width="0.6" stroke-dasharray="2 3"/>`;

  // 右栏：各部分怎么做
  const cx0 = 800;
  s += text(cx0, 122, '各部分怎么做', { size: 14.5, weight: 700 });
  const partsList = [
    '原天花（楼板）：不动。',
    `旧边吊 ${mm(xOld)} × ${mm(old.z[1] - old.z[0])}：保留，不拆、不开孔。里面是梁还是空盒子，开工前先确认。`,
    `下半截底板：从旧边吊侧面往外接 ${mm(wS - xOld)}，底面跟旧边吊底齐平（离地 ${mm(zl)}）。`,
    `外侧立板：一块板从 ${mm(zl)} 立到 ${mm(zLip)}，高 ${mm(zLip - zl)}，外表面离墙 ${mm(wS)}。最上面 ${mm(zLip - u)} 就是灯槽的挡边。`,
    `灯槽底板：盖在下半截上面，下表面在台阶线（离地 ${mm(u)}，跟两端边吊的底一样高）。上表面放灯带，离地 ${mm(zFloor)}、离原天花 ${mm(H - zFloor)}，挡边比它高 ${mm(zLip - zFloor)}。`,
    `灯槽背板：旧边吊上半截的侧面包一层板，完成面离墙 ${mm(xBack)}，从槽底一直到原天花。`,
    `灯带 + 铝槽：平放在槽底、靠背板一侧，中心离背板 ${mm(xLed - xBack)}（离墙 ${mm(xLed)}），发光面朝上。`,
  ];
  if (withSpot) partsList.push(`射灯：开孔 Ø${mm(cut)}，中心离墙 ${mm(G.fromWall)}，嵌在下半截底面。共 ${info.count} 个，位置见「客厅天花布置」。`);
  let L = listing(cx0, 150, partsList, 19.5, { gap: 9 });
  s += L.s;
  s += legend(cx0, L.y + 8, [[C.old, '旧的（保留）'], [C.neu, '新做的板'], [C.alu, '铝槽'], [C.led, '灯带'], ...(withSpot ? [[C.spot, '射灯']] : [])]);

  // 第二排：龙骨示意 + 施工顺序
  let y0 = Y(zBot) + 46;
  s += `<path d="M28 ${y0 - 24}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y0, withSpot ? '两个射灯之间：龙骨（示意）' : '龙骨（示意）', { size: 14.5, weight: 700 });
  const F2 = frameOf(7.4, 28, y0 + 16, 8, H + 0.07);
  s += stepSection(F2, G, { back: xBack, lipIn: xLipIn, lipOut: wS, led: xLed }, { zBot: zl - 0.06, zTop: H + 0.07, wall: 0.08, frame: true, xMax: 0.36 });
  const fy = F2.Y(zl - 0.06) + 22;
  let P = listing(28, fy, [
    `龙骨横撑固定在旧边吊侧面，间距不超过 400${withSpot ? '，让开每个射灯和检修口' : '，让开检修口'}。`,
    '旧边吊是梁：膨胀螺丝直接打在梁侧。是空盒子：打在它里面的龙骨上，不要只吃石膏板。',
    '龙骨用木方还是轻钢、板用 9 还是 12，按施工队习惯；图上板厚按 12 画。',
  ], 25, { marks: 'dot', size: 12, fill: C.sub, gap: 5 });
  s += P.s;
  const leftEnd = P.y;

  const sx = 410;
  s += text(sx, y0, '施工顺序', { size: 14.5, weight: 700 });
  const steps = [
    `先确认三件事：原天花实际多高（图上按 ${mm(H)}）、旧边吊实际多宽多高（图上 ${mm(xOld)} × ${mm(old.z[1] - old.z[0])}）、旧边吊里面是梁还是空盒子。`,
    `弹线，以旧边吊为准：下半截底 = 旧边吊底；台阶线 = 往上 ${mm(u - zl)}；挡边顶 = 再往上 ${mm(zLip - u)}（离原天花 ${mm(H - zLip)}）；外沿 = 离沙发墙 ${mm(wS)}。`,
    `走线：${withSpot ? '射灯线、' : ''}灯带线先拉好，线头留在${withSpot ? '射灯孔和' : ''}检修口的位置。`,
    `钉龙骨（见左图），下半截从阳台墙一直做到餐厅端的旧横吊，中间不断、不拐弯。`,
    `封板：底板 → 外侧立板（一块立到 ${mm(zLip)}）→ 灯槽底板 → 背板。`,
    `做两个转角和两端的边吊（见「${key} 转角详图」）。`,
    `开孔：${withSpot ? `射灯孔 Ø${mm(cut)}（以买到的灯具开孔尺寸为准）；` : ''}检修口 ${mm(hr.width)} × ${mm(hr.length)}。`,
    '接缝贴带、批灰、打磨、刷漆。灯槽里面（槽底、背板、挡边内侧）也要刷白，反光才均匀。',
    `装铝槽和灯带${withSpot ? '、射灯' : ''}，通电试亮没问题再收口。`,
  ];
  L = listing(sx, y0 + 28, steps, 52, { gap: 7 });
  s += L.s;

  // 第三排：注意、待现场确认
  let y1 = Math.max(leftEnd, L.y) + 22;
  s += `<path d="M28 ${y1 - 18}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y1 + 4, '注意', { size: 14.5, weight: 700, fill: C.dim });
  const cautions = [];
  if (withSpot) {
    cautions.push(`射灯孔很挤：孔边离旧边吊侧面只有 ${f1((G.fromWall - cut / 2 - xOld) * 1000)}，离外侧立板内面约 ${mm(wS - BOARD - G.fromWall - cut / 2)}。这两边放不下通长的龙骨，射灯的卡簧要朝沙发墙的长度方向。`);
    cautions.push(`下半截里面净高约 ${mm(u - zl - BOARD)}、净宽约 ${mm(wS - BOARD - xOld)}：射灯连散热器的总高选 ${mm(Math.floor((u - zl - BOARD - 0.02) * 100) / 100)} 以内的，驱动从射灯孔塞进去。`);
  }
  cautions.push(`新旧接缝（图上红圈）：底面离墙 ${mm(xOld)} 的地方有一条通长的新旧接缝${withSpot ? '，紧挨着射灯灯圈' : ''}。贴网格带和接缝纸带再批灰；想彻底避开，就用整张新板把旧边吊的底面一起盖住（底会低一个板厚）。`);
  if (hr.narrowed) cautions.push(`检修口：旧边吊不能开，只能开在新做的 ${mm(wS - xOld)} 里，做成 ${mm(hr.width)} × ${mm(hr.length)}（建模说明里是 ${mm(c.hatch.size[0])} × ${mm(c.hatch.size[1])}，这个做法放不下）。灯带驱动选细长款，要能从这个口放进去。`);
  cautions.push(`定位尺寸（离墙 ${mm(wS)}、挡边顶离原天花 ${mm(H - zLip)}、底跟旧边吊齐平）要保证；板厚和龙骨规格可以按施工队的习惯调。`);
  L = listing(28, y1 + 30, cautions, 82, { marks: 'dot', gap: 6 });
  s += L.s;
  y1 = L.y + 16;
  s += text(28, y1 + 4, '待现场确认', { size: 14.5, weight: 700 });
  L = listing(28, y1 + 30, [
    `原天花高度：图上按 ${mm(H)}，是假设值。实际不一样时，以「挡边顶离原天花 ${mm(H - zLip)}、底跟旧边吊齐平」为准，中间的台阶线跟着调。`,
    `旧边吊：实测 ${mm(xOld)} × ${mm(old.z[1] - old.z[0])}，里面是什么还不知道。`,
    `客厅段长度：现在按 ${(G.Lc.y[1] - G.Lc.y[0]).toFixed(2)} m，影响射灯间距和灯带长度，不影响这张剖面。`,
  ], 82, { marks: 'dot', gap: 6, fill: C.sub });
  s += L.s;
  return wrap(w, L.y + 16, s, `做法 ${key} 施工详图：直段剖面`);
}

/* ------------------------------ ② 转角 ------------------------------ */

export function detailCornerSVG(data, key, noSpots = false) {
  const G = detailGeom(data, key);
  const { opt, c, H, zl, u, zFloor, zLip, xOld, wS, R, wE, cx, cy, old } = G;
  const withSpot = !noSpots && opt.spotZ != null;
  const sched = stripSchedule(data, key);
  const w = 1120;
  const S = 7, ox = 96, oy = 196, wall = 0.10, xMax = 0.98, yMax = 0.98;
  const X = (x) => ox + (x + wall) * 100 * S, Y = (y) => oy + (y + wall) * 100 * S;
  const O = [cx, cy];
  const edge = (o, n = 28) => [[xMax, wE - o], ...arc(O, R + o, -Math.PI / 2, -Math.PI, n), [wS - o, yMax]];
  const closure = [[0, yMax], [0, 0], [xMax, 0]];
  const poly = (list, fill, o = {}) => `<polygon points="${pts(list, X, Y)}" fill="${fill}" stroke="${o.stroke || 'none'}" stroke-width="${o.sw || 1}"${o.opacity != null ? ` opacity="${o.opacity}"` : ''}/>`;
  const line = (list, o = {}) => `<polyline points="${pts(list, X, Y)}" fill="none" stroke="${o.stroke || C.line}" stroke-width="${o.sw || 1}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  const ycut = wE + R / 2;                                   // 3—3 切在转角中间
  const dy = cy - ycut;
  const atX = (r) => cx - Math.sqrt(r * r - dy * dy);
  const cornerAt = { lipOut: atX(R), lipIn: atX(R + c.lipThickness), back: atX(R + c.trough), led: atX(R + G.ledOff) };
  const over45 = R * (1 - Math.SQRT1_2);
  const ledR = R + G.ledOff;
  const chord = 2 * ledR * Math.sin(Math.PI / 12);

  let s = `<defs><pattern id="dt-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="${D.hatch}" stroke-width="1.3"/></pattern></defs>`;
  s += text(28, 38, `做法 ${key} 施工详图 ② 转角`, { size: 20, weight: 700 });
  s += text(28, 62, '画的是阳台端的转角，从上往下看，方向跟平面图一致：上边是阳台墙，左边是沙发墙。餐厅端的转角左右一样、上下对称。', { size: 12.5, fill: C.sub });
  s += text(28, 82, '尺寸单位 mm，标高是离完成地面的高度。一句话：下半截笔直通到墙，只有它上面的灯槽和挡边拐圆弧。', { size: 12.5, fill: C.sub });

  // 墙
  s += `<rect x="${X(-wall)}" y="${Y(-wall)}" width="${(xMax + wall) * 100 * S}" height="${wall * 100 * S}" fill="${C.wall}"/>`;
  s += `<rect x="${X(-wall)}" y="${Y(-wall)}" width="${wall * 100 * S}" height="${(yMax + wall) * 100 * S}" fill="${C.wall}"/>`;
  s += text(X(0.62), Y(-wall / 2) + 4.5, '阳台墙（推拉门上方）', { size: 12.5, fill: '#fff', anchor: 'middle' });
  s += text(X(-wall / 2) + 4.5, Y(0.74), '沙发墙', { size: 12.5, fill: '#fff', anchor: 'middle', rotate: -90 });
  // 原天花（房间里看得到的那一片）
  s += `<rect x="${X(0)}" y="${Y(0)}" width="${xMax * 100 * S}" height="${yMax * 100 * S}" fill="#fbfaf7"/>`;
  // 边吊：封到顶的部分、灯槽、挡边
  s += poly([...edge(0), ...closure], C.neu);
  s += poly([...edge(c.trough), ...closure], D.solid);
  s += poly([...edge(c.lipThickness), ...edge(c.trough).reverse()], '#ffffff');
  // 下半截（在下面）：斜线
  s += `<rect x="${X(xOld)}" y="${Y(0)}" width="${(wS - xOld) * 100 * S}" height="${yMax * 100 * S}" fill="url(#dt-hatch)" opacity="0.5"/>`;
  s += `<rect x="${X(0)}" y="${Y(0)}" width="${xOld * 100 * S}" height="${yMax * 100 * S}" fill="${C.old}" stroke="${C.line}" stroke-width="1"/>`;
  s += poly([...edge(0), ...edge(c.lipThickness).reverse()], '#8f8166');
  s += line(edge(c.trough), { sw: 1.2 });
  s += line(edge(0), { sw: 2.2 });
  s += line(edge(G.ledOff), { stroke: C.led, sw: 3 });
  // 下半截外沿：直的，到阳台墙（转角里跟挡边分开的那一段画虚线）
  s += line([[wS, 0], [wS, cy]], { stroke: C.dim, sw: 2.4, dash: '9 5' });
  // 折断边
  s += `<path d="M${X(xMax)} ${Y(0)}V${Y(yMax)}M${X(0)} ${Y(yMax)}H${X(xMax)}" stroke="${C.sub}" stroke-width="1" stroke-dasharray="2 4"/>`;
  s += text(X(xMax) - 6, Y(yMax) - 28, '→ 往电视墙', { size: 11.5, fill: C.sub, anchor: 'end' });
  s += text(X(xMax) - 6, Y(yMax) - 10, '↓ 往餐厅', { size: 11.5, fill: C.sub, anchor: 'end' });

  // 射灯
  if (withSpot) {
    c.spots.y.forEach((y, i) => {
      if (y > yMax - 0.06) return;
      s += `<circle cx="${X(G.fromWall)}" cy="${Y(y)}" r="${(G.spot.cutout / 2) * 100 * S}" fill="#fff" fill-opacity="0.9" stroke="${C.line}" stroke-width="1.4"/>`;
      s += `<path d="M${X(G.fromWall) - 9} ${Y(y)}h18M${X(G.fromWall)} ${Y(y) - 9}v18" stroke="${C.line}" stroke-width="0.8"/>`;
      s += text(X(G.fromWall) + 5, Y(y) - 6, `S${i + 1}`, { size: 11, weight: 700 });
    });
  }

  // 圆心和半径
  const rad = (deg, r, label, at) => {
    const a = (deg * Math.PI) / 180;
    const p = [cx - r * Math.cos(a), cy - r * Math.sin(a)];
    const m = [cx - r * at * Math.cos(a), cy - r * at * Math.sin(a)];
    // 文字顺着半径写；接近竖直的那条倒过来写（从下往上读），都放在线的「上」侧
    const rot = deg > 60 ? deg - 180 : deg;
    const ra = (rot * Math.PI) / 180;
    return `<path d="M${X(cx)} ${Y(cy)}L${X(p[0])} ${Y(p[1])}" stroke="${C.dim}" stroke-width="1"/><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="2.6" fill="${C.dim}"/>` +
      text(X(m[0]) + 7 * Math.sin(ra), Y(m[1]) - 7 * Math.cos(ra), label, { size: 12, fill: C.dim, anchor: 'middle', rotate: rot, weight: 700 });
  };
  s += rad(8, R + G.ledOff, `R${mm(R + G.ledOff)} 灯带中心`, 0.56);
  s += rad(45, R, `R${mm(R)} 挡边外沿`, 0.6);
  s += rad(80, R + c.trough, `R${mm(R + c.trough)} 灯槽背板`, 0.56);
  s += `<path d="M${X(cx) - 9} ${Y(cy)}h18M${X(cx)} ${Y(cy) - 9}v18" stroke="${C.dim}" stroke-width="1.6"/>`;
  s += text(X(cx) + 12, Y(cy) + 18, 'O 圆心', { size: 12.5, fill: C.dim, weight: 700 });
  const dot = (p, name, dxl, dyl) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.2" fill="${C.ink}"/>` + text(X(p[0]) + dxl, Y(p[1]) + dyl, name, { size: 12.5, weight: 700 });
  s += dot([wS, cy], 'A 圆弧起点', 12, 20);
  s += dot([cx, wE], 'B 圆弧终点', 10, 20);

  // 平面里的文字
  s += text(X(xOld / 2) + 4.5, Y(0.82), '旧边吊（保留）', { size: 11.5, anchor: 'middle', rotate: -90 });
  s += text(X(0.70), Y(wE - c.trough / 2 - c.lipThickness / 2) + 4, `灯槽 宽 ${mm(c.trough)}`, { size: 12, fill: C.sub, anchor: 'middle' });
  s += text(X(0.70), Y((wE - c.trough) / 2) + 4, '阳台端边吊：背板后面封到顶', { size: 12, fill: '#5d5138', anchor: 'middle' });
  s += `<path d="M${X(wS)} ${Y(0.055)}H${X(0.275)}" stroke="${C.dim}" stroke-width="1"/>`;
  s += text(X(0.28), Y(0.055) - 3, '下半截外沿（红虚线）', { size: 12, fill: C.dim, weight: 700 });
  s += text(X(0.28), Y(0.055) + 13, `直的，一直到阳台墙；底 ${mm(zl)}`, { size: 11.5, fill: C.dim });
  s += text(X(0.60), Y(0.80), `原天花 ${mm(H)}`, { size: 12.5, fill: C.sub, anchor: 'middle' });

  // 剖切位置
  const cutH = (y, n) => `<path d="M${X(-0.06)} ${Y(y)}H${X(0.60)}" stroke="${C.ink}" stroke-width="1.3" stroke-dasharray="14 4 2 4"/>` +
    `<path d="M${X(-0.06)} ${Y(y)}v-12M${X(0.60)} ${Y(y)}v-12" stroke="${C.ink}" stroke-width="2.2"/>` +
    text(X(-0.06) + 7, Y(y) - 5, n, { size: 13, weight: 700, fill: '#fff' }) + text(X(0.60) + 7, Y(y) - 4, n, { size: 13, weight: 700 });
  s += cutH(ycut, '3');
  s += cutH(0.90, '1');
  const x2 = 0.83;
  s += `<path d="M${X(x2)} ${Y(-0.06)}V${Y(0.50)}" stroke="${C.ink}" stroke-width="1.3" stroke-dasharray="14 4 2 4"/>`;
  s += `<path d="M${X(x2)} ${Y(-0.06)}h-12M${X(x2)} ${Y(0.50)}h-12" stroke="${C.ink}" stroke-width="2.2"/>`;
  s += text(X(x2) + 6, Y(-0.06) + 9, '2', { size: 13, weight: 700, fill: '#fff' }) + text(X(x2) + 6, Y(0.50) + 2, '2', { size: 13, weight: 700 });

  // 尺寸：上边三排、左边两列
  const yw = Y(-wall), xw = X(-wall);
  s += dimH(X(0), X(xOld), yw - 12, mm(xOld));
  s += dimH(X(xOld), X(wS), yw - 12, mm(wS - xOld));
  s += dimH(X(0), X(wS), yw - 40, `下半截宽 ${mm(wS)}`);
  s += dimH(X(0), X(cx), yw - 68, `圆心 O 离沙发墙 ${mm(cx)}`);
  s += dimV(xw - 14, Y(0), Y(wE), mm(wE), { left: true });
  s += dimV(xw - 14, Y(wE), Y(cy), mm(cy - wE), { left: true });
  s += dimV(xw - 50, Y(0), Y(cy), mm(cy), { left: true });
  s += text(xw - 62, Y(cy) + 20, 'O、A 离', { size: 11, fill: C.dim, anchor: 'middle' });
  s += text(xw - 62, Y(cy) + 34, '阳台墙', { size: 11, fill: C.dim, anchor: 'middle' });
  s += dimV(X(0.93), Y(0), Y(wE - c.trough), mm(wE - c.trough));
  s += dimV(X(0.93), Y(wE - c.trough), Y(wE), mm(c.trough));

  // 右栏：图例、各层标高、从下面看
  const rx = X(xMax) + 22;
  s += text(rx, oy - 62, '图例', { size: 14.5, weight: 700 });
  s += legend(rx, oy - 46, [[C.old, '旧边吊（保留）'], [D.solid, '新做，封到顶'], ['#ffffff', '灯槽（上面敞开）'], ['#8f8166', '挡边'], [C.led, '灯带中心线']]);
  s += `<rect x="${rx}" y="${oy + 54}" width="14" height="12" fill="url(#dt-hatch)" stroke="${C.line}" stroke-width="0.8"/>` + text(rx + 20, oy + 64.5, `斜线：下面是下半截`, { size: 11.5, fill: C.sub });

  const ky = oy + 108;
  s += text(rx, ky, '从下面抬头看：三个高度', { size: 14.5, weight: 700 });
  const kS = 2.05, kx = rx, kyy = ky + 14;
  const KX = (x) => kx + x * 100 * kS, KY = (y) => kyy + y * 100 * kS;
  const kp = (list) => pts(list, KX, KY);
  s += `<rect x="${KX(0)}" y="${KY(0)}" width="${xMax * 100 * kS}" height="${yMax * 100 * kS}" fill="#fbfaf7" stroke="${C.line}" stroke-width="1"/>`;
  s += `<polygon points="${kp([...edge(0, 20).filter((p) => p[1] <= cy + 1e-6), [wS, 0], [xMax, 0]])}" fill="${C.neu}" stroke="${C.line}" stroke-width="1"/>`;
  s += `<rect x="${KX(0)}" y="${KY(0)}" width="${wS * 100 * kS}" height="${yMax * 100 * kS}" fill="${D.lower}" stroke="${C.line}" stroke-width="1"/>`;
  s += text(KX(wS / 2) + 4.5, KY(0.62), `底 ${mm(zl)}`, { size: 12, weight: 700, anchor: 'middle', rotate: -90 });
  s += text(KX(0.62), KY(wE / 2) + 4.5, `底 ${mm(u)}`, { size: 12, weight: 700, anchor: 'middle' });
  s += text(KX(0.62), KY(0.66), `原天花 ${mm(H)}`, { size: 12, fill: C.sub, anchor: 'middle' });
  let P = para(rx, KY(yMax) + 24, `沙发墙这一条宽 ${mm(wS)}、底 ${mm(zl)} 的下半截笔直通到阳台墙。它上面的挡边和灯槽，从离阳台墙 ${mm(cy)} 的 A 点开始往房间里拐，画四分之一圆，接到阳台端边吊（底 ${mm(u)}）的 B 点。拐出来的那一小块底面跟阳台端边吊是同一个面。`, 16.5, { size: 12, fill: C.sub });
  s += P.s;

  // 第二排：两个剖面
  const y0 = Math.max(Y(yMax), P.y) + 52;
  s += `<path d="M28 ${y0 - 26}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y0, `3—3  转角中间（离阳台墙 ${mm(ycut)}），面向阳台看`, { size: 14.5, weight: 700 });
  const F3 = frameOf(9, 28, y0 + 18, 8, H + 0.07);
  const hasSpotHere = withSpot && c.spots.y.some((y) => Math.abs(y - ycut) < 0.04);
  s += stepSection(F3, G, cornerAt, { zBot: zl - 0.13, zTop: H + 0.07, wall: 0.08, spot: hasSpotHere, xMax: 0.355 });
  s += text(F3.X(xOld / 2), F3.Y(old.z[0] + 0.15), '旧边吊', { size: 11.5, anchor: 'middle' });
  s += levelRuler(F3, F3.X(0.395), [[H, ''], [zLip, ''], [zFloor, ''], [u, ''], [zl, '']], (z) => (z >= H ? F3.X(cornerAt.back) : z >= u ? F3.X(cornerAt.lipOut) : F3.X(wS)) + 4);
  s += dimH(F3.X(wS), F3.X(cornerAt.lipOut), F3.Y(u) + 20, '');
  s += text(F3.X(cornerAt.lipOut) + 8, F3.Y(u) + 24, `底板挑出 ${mm(cornerAt.lipOut - wS)}`, { size: 11.5, fill: C.dim, weight: 700 });
  s += `<path d="M${F3.X(wS)} ${F3.Y(u) + 2}V${F3.Y(u) + 24}M${F3.X(cornerAt.lipOut)} ${F3.Y(u) + 2}V${F3.Y(u) + 24}" stroke="${C.dim}" stroke-width="0.6" stroke-dasharray="2 3"/>`;
  s += text(F3.X(wS) + 8, F3.Y(zl + 0.07), '下半截不动', { size: 11.5, fill: C.sub });
  s += text(F3.X(wS) + 8, F3.Y(zl + 0.07) + 16, `外沿还在离墙 ${mm(wS)}`, { size: 11.5, fill: C.sub });
  const n3 = F3.Y(zl - 0.13) + 22;
  P = para(28, n3, `跟直段比：下半截一点没变；它上面那块灯槽底板往房间里多挑出 ${mm(cornerAt.lipOut - wS)}，挡边立在它的圆弧边上，灯槽和灯带跟着整体外移。背板离旧边吊远了，中间是空的，上面封到顶。`, 37, { size: 12, fill: C.sub });
  s += P.s;
  const end3 = P.y;

  // 2—2：面向沙发墙看，阳台墙在右手边
  const yR = 0.45, ox2 = 622;
  s += text(ox2, y0, '2—2  阳台端边吊，面向沙发墙看（阳台墙在右）', { size: 14.5, weight: 700 });
  const F4 = { S: 9, X: (y) => ox2 + (yR - y) * 100 * 9, Y: (z) => y0 + 18 + (H + 0.07 - z) * 100 * 9 };
  const zB2 = zl - 0.13;
  s += rc(F4, -0.08, 0, zB2, H + 0.07, C.wall, { stroke: 'none' });
  s += rc(F4, -0.08, yR, H, H + 0.07, C.wall, { stroke: 'none' });
  s += text(F4.X(-0.04) + 4, F4.Y(zl - 0.02), '阳台墙', { size: 11.5, fill: '#fff', anchor: 'middle', rotate: -90 });
  // 后面看到的：下半截的侧面
  s += rc(F4, 0, yR, zl, u, D.lower, { sw: 0.9, opacity: 0.75 });
  s += text(F4.X(0.23), F4.Y(zl + 0.085), '后面：下半截的侧面', { size: 12, anchor: 'middle', weight: 700 });
  s += text(F4.X(0.23), F4.Y(zl + 0.085) + 17, `高 ${mm(u - zl)}，一直通到阳台墙`, { size: 11.5, anchor: 'middle' });
  // 切到的：阳台端边吊
  const yBack = wE - c.trough, yLipIn = wE - c.lipThickness, yLed = wE - G.ledOff;
  s += rc(F4, 0, yBack - BOARD, zFloor, H, '#ffffff', { stroke: 'none' });
  s += rc(F4, yBack - BOARD, yBack, zFloor, H, C.neu);
  s += rc(F4, 0, yLipIn, u, zFloor, C.neu);
  s += rc(F4, yLipIn, wE, u, zLip, C.neu);
  s += rc(F4, yLed - 0.006, yLed + 0.006, zFloor, zFloor + 0.012, C.alu, { sw: 0.9 });
  s += `<circle cx="${F4.X(yLed)}" cy="${F4.Y(zFloor + 0.007)}" r="3" fill="${C.led}" stroke="${C.line}" stroke-width="0.7"/>`;
  s += `<path d="M${F4.X(yLed)} ${F4.Y(zFloor + 0.02)}V${F4.Y(H - 0.012)}" stroke="${C.led}" stroke-width="2" stroke-dasharray="3 3"/>`;
  s += text(F4.X(yBack / 2), F4.Y(zFloor + 0.07), '龙骨空腔', { size: 11.5, fill: C.sub, anchor: 'middle' });
  s += text(F4.X(yBack / 2), F4.Y(zFloor + 0.07) + 16, '封到顶', { size: 11.5, fill: C.sub, anchor: 'middle' });
  s += dimH(F4.X(wE), F4.X(0), F4.Y(zl) + 30, `边吊宽 ${mm(wE)}`, { below: true });
  s += dimH(F4.X(wE), F4.X(yBack), F4.Y(H - 0.02), mm(c.trough), { below: true });
  // 标高（左边）
  const xl = F4.X(yR) + 6;
  for (const [z, name] of [[zLip, '挡边顶'], [u, '边吊底'], [zl, '下半截底']]) {
    s += `<path d="M${xl - 4} ${F4.Y(z)}H${F4.X(z === zl ? yR : wE) - 4}" stroke="${D.guide}" stroke-width="0.9" stroke-dasharray="4 3"/>`;
    s += text(xl - 8, F4.Y(z) + 4, `${name} ${mm(z)}`, { size: 11.5, fill: C.dim, anchor: 'end' });
  }
  P = para(ox2, n3, `阳台端边吊是普通的一层：宽 ${mm(wE)}、底 ${mm(u)}，灯槽和挡边跟沙发墙直段是同一个尺寸、同一个高度，所以转一圈能接平。下半截比它低 ${mm(u - zl)}，在离沙发墙 ${mm(wS)} 的地方形成一个台阶。`, 37, { size: 12, fill: C.sub });
  s += P.s;

  // 第三排：转角怎么做
  let y1 = Math.max(end3, P.y) + 30;
  s += `<path d="M28 ${y1 - 22}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y1 + 4, '转角怎么做', { size: 14.5, weight: 700 });
  const dn = data.ceiling.diningTransverse;
  let L = listing(28, y1 + 32, [
    `下半截不拐弯：照直段的做法一直做到阳台墙。转角里它的侧面（离墙 ${mm(wS)}、高 ${mm(u - zl)}）一直露到墙。`,
    `找圆心 O：离沙发墙 ${mm(cx)}、离阳台墙 ${mm(cy)}。在 O 点钉个钉子拉线画圆：挡边外沿 R${mm(R)}，灯槽背板 R${mm(R + c.trough)}，灯带中心 R${mm(ledR)}。`,
    `转角底板：标高 ${mm(u)}，跟阳台端边吊的底是同一个面，最好跟它用一整块板。按 R${mm(R)} 锯出内凹的圆弧，从 A 点（在下半截外沿上，离阳台墙 ${mm(cy)}）到 B 点（在阳台端边吊外沿上，离沙发墙 ${mm(cx)}）。最宽的地方比下半截外沿多挑出约 ${mm(over45)}。`,
    `圆弧挡边：高 ${mm(c.lipHeight)}（顶离地 ${mm(zLip)}）、厚 ${mm(c.lipThickness)}，立在底板的圆弧边上。用能弯的薄板叠两层，或者在板背面锯缝再弯。过了 A 点，挡边就是直段那块外侧立板的上沿，两头要对平。`,
    `圆弧背板：R${mm(R + c.trough)}，从槽底（${mm(zFloor)}）做到原天花，同样弯。背板和两面墙之间的角落封实。`,
    `转角的灯带：弧长约 ${mm(sched.living[1].length)}。硬铝槽弯不了，这一段不装铝槽，或者截成 3 小段（每段约 ${mm(chord)}）拼。灯带平放时不能侧着弯：用可侧弯的款，或者分段直着贴、段和段之间用线接。`,
    `批灰时把圆弧和直段的接头磨顺。挡边顶面转一圈都在同一个高度（${mm(zLip)}）。`,
  ], 82, { gap: 7 });
  s += L.s;
  y1 = L.y + 14;
  s += text(28, y1 + 4, '餐厅端的转角', { size: 14.5, weight: 700 });
  L = listing(28, y1 + 30, [
    `做法一样，上下对称：把「阳台墙」换成「餐厅端旧横吊朝客厅的那个侧面」，圆心离沙发墙 ${mm(cx)}、离那个侧面 ${mm(cy)}。`,
    Math.abs(dn.z[0] - zl) < 1e-6
      ? `下半截一直顶到旧横吊。两者的底都是离地 ${mm(zl)}，接平，接缝贴带。`
      : `下半截一直顶到旧横吊。旧横吊底离地 ${mm(dn.z[0])}，跟下半截底（${mm(zl)}）差 ${mm(Math.abs(dn.z[0] - zl))}。`,
    `餐厅端新做的边吊（宽 ${mm(wE)}、底 ${mm(u)}）贴在旧横吊的侧面上，旧横吊在它后面往下多露 ${mm(u - dn.z[0])}。旧横吊的尺寸是照片估的，没量过。`,
  ], 82, { marks: 'dot', gap: 6 });
  s += L.s;
  y1 = L.y + 14;
  s += text(28, y1 + 4, '注意', { size: 14.5, weight: 700, fill: C.dim });
  const notes = [];
  const s1 = withSpot ? c.spots.y.find((y) => y < cy) : null;
  if (s1 != null) notes.push(`第一个射灯（离阳台墙 ${mm(s1)}）在转角范围里。它装在下半截的底面，跟上面的圆弧不冲突，但这里上面的底板是挑出来的，龙骨要让开射灯孔。`);
  notes.push(`窗帘轨如果装在阳台端边吊的底面（离地 ${mm(u)}），走到离沙发墙 ${mm(wS)} 的地方会碰到下半截的侧面，轨道要在这里收头。装之前跟窗帘师傅对一下。`);
  notes.push('圆弧部分对手工要求高，建议先用夹板做一块 1:1 的圆弧模板，两个转角共用，保证两头一样。');
  L = listing(28, y1 + 30, notes, 82, { marks: 'dot', gap: 6 });
  s += L.s;
  return wrap(w, L.y + 16, s, `做法 ${key} 施工详图：转角`);
}

export const DRAWINGS = [
  { id: 'section', name: '当前做法剖面', make: (app) => sectionSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'sections', name: '六种剖面对比', make: (app) => sectionsAllSVG(app.data, app.state.spotsOff) },
  { id: 'detail', name: (app) => `${app.state.option} 剖面详图`, when: (app) => hasDetail(app.data, app.state.option), make: (app) => detailSectionSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'corner', name: (app) => `${app.state.option} 转角详图`, when: (app) => hasDetail(app.data, app.state.option), make: (app) => detailCornerSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'living', name: '客厅天花布置', make: (app) => livingPlanSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'master', name: '主卧天花布置', make: (app) => masterPlanSVG(app.data, app.state.masterBeam) },
  { id: 'bom', name: '灯带和铝槽清单', make: (app) => scheduleSVG(app.data, app.state.option) },
  { id: 'plan', name: '全屋平面', make: (app) => floorPlanSVG(app.data) },
];
