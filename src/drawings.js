// 施工图（SVG）：沙发墙吊顶剖面、做法 E2 的施工详图、客厅 / 主卧天花布置、灯带清单、全屋平面。
// 全部从 data/home.json 的同一套数字画出来，跟 3D 模型不会对不上。
import { uPath, arc, hatchRect, livingSpotInfo, stripSchedule } from './ceiling.js';
import { L, P, E, B, pair, lookup, clean, isBi } from './i18n.js';

const C = {
  ink: '#1f2328', sub: '#5c6370', line: '#2b2f36',
  wall: '#8d9096', old: '#a9b0ba', neu: '#eadfc8', alu: '#c9ccd1',
  led: '#f39c12', spot: '#3a3b40', beam: 'rgba(245,190,70,0.45)',
  dim: '#b3261e', wood: '#f1e8d8', tile: '#e6e8ea', marble: '#f3f2ee', balc: '#ebebe6',
};

const LED_TEXT = '#b9770e';     // 灯带长度的文字（比灯带线深一点，白底上看得清）
const EN_FILL = '#3f5573';      // 中英对照时，成段的英文用这个颜色，跟中文分得开
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const cm = (m) => `${f1(m * 100)} cm`;
const dist = (m) => m.toFixed(3).replace(/(\.\d\d)0$/, '$1');   // 米，毫米位是 0 就不写：4.425 / 0.70
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/**
 * 出一行字。s 可以是：
 *   字符串        中英对照时自动查词表，出成「中文 English」
 *   { zh, en }   上下两行，英文小一号（P() 在中英对照时返回的就是这个）
 * o.raw = 原样出，不查词表（已经折好行的段落用）
 */
function text(x, y, s, o = {}) {
  const { size = 12, fill = C.ink, anchor = 'start', weight = 400, rotate, raw, halo } = o;
  const tr = rotate ? ` transform="rotate(${rotate} ${x} ${y})"` : '';
  // halo = 字底下垫一圈底色，压在线上也看得清
  const hl = halo ? ` stroke="${halo}" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke"` : '';
  const head = `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}"${hl}${tr}>`;
  if (s && typeof s === 'object') {
    const es = Math.round(size * 9) / 10;
    return `${head}<tspan x="${x.toFixed(1)}">${esc(s.zh)}</tspan><tspan x="${x.toFixed(1)}" dy="${(size * 1.18).toFixed(1)}" font-size="${es}">${esc(s.en)}</tspan></text>`;
  }
  return `${head}${esc(raw ? clean(s) : B(s))}</text>`;
}

/** o.start = 标注文字从 x0 起往右写；o.after = 写在尺寸线右端外面（默认写在尺寸线正中间） */
function dimH(x0, x1, y, label, o = {}) {
  const t = 4;
  const ty = o.after ? y + 4 : o.below ? y + 13 : y - 5;
  const tx = o.after ? Math.max(x0, x1) + 8 : o.start ? Math.min(x0, x1) + 2 : (x0 + x1) / 2;
  return `<g stroke="${C.dim}" stroke-width="1" fill="none"><path d="M${x0} ${y}H${x1}M${x0} ${y - t}V${y + t}M${x1} ${y - t}V${y + t}"/></g>` +
    text(tx, ty, label, { size: o.size || 11, fill: C.dim, anchor: o.after || o.start ? 'start' : 'middle' });
}

function dimV(x, y0, y1, label, o = {}) {
  const t = 4;
  const tx = o.left ? x - 6 : x + 6;
  return `<g stroke="${C.dim}" stroke-width="1" fill="none"><path d="M${x} ${y0}V${y1}M${x - t} ${y0}H${x + t}M${x - t} ${y1}H${x + t}"/></g>` +
    text(tx, (y0 + y1) / 2 + 4, label, { size: o.size || 11, fill: C.dim, anchor: o.left ? 'end' : 'start' });
}

function wrap(w, h, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif" role="img" aria-label="${esc(clean(title))}">` +
    `<rect width="${w}" height="${h}" fill="#ffffff"/>${body}</svg>`;
}

/**
 * 图名 + 图名下面的说明。中英对照时图名、每条说明下面各多一行英文，
 * 返回 { s, dy }：dy = 图身要往下挪多少（只有中文时是 0）
 */
function sheetHead(w, title, subs, o = {}) {
  const { ty = 36, ts = 19, sy = 58, ss = 12, gap = 20 } = o;
  const [tz, te] = pair(title);
  let s = text(28, ty, tz, { size: ts, weight: 700, raw: true });
  let y = sy;
  if (te) {
    y += Math.round(ts * 0.95);
    s += text(28, ty + Math.round(ts * 0.95), te, { size: Math.round(ts * 0.8), weight: 600, fill: EN_FILL, raw: true });
  }
  const lh = Math.round(ss * 1.42);
  for (const sub of subs) {
    const p = para(28, y, sub, (w - 56) / ss, { size: ss, fill: C.sub, lh });
    s += p.s;
    y = p.y + gap - lh;
  }
  return { s, dy: Math.max(0, y - (sy + subs.length * gap)) };
}
const shift = (body, dy) => (dy ? `<g transform="translate(0 ${dy})">${body}</g>` : body);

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
  // 中英对照时名字长，从墙脚往上写，不然会写出墙外
  s += isBi() ? text(X(-0.05) + 4, Y(SECTION_BOTTOM + 0.015), wallLabel, { size: compact ? 10 : 12, fill: '#fff', rotate: -90 })
    : text(X(-0.05) + 4, Y(SECTION_BOTTOM + 0.1), wallLabel, { size: compact ? 10 : 12, fill: '#fff', anchor: 'middle', rotate: -90 });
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
  const levels = new Map([[H, ['原天花', 'Original ceiling']]]);
  levels.set(opt.under, opt.kind === 'wash' || opt.kind === 'e1' ? ['两端边吊底', 'End L-box underside']
    : opt.lower ? ['台阶（两端边吊底）', 'Step (= end L-box underside)'] : ['边吊底', 'L-box underside']);
  if (opt.kind === 'e1' || opt.lower) levels.set(old.z[0], ['下半截底', 'Lower half underside']);
  else if (opt.keepOldBox) levels.set(old.z[0], ['旧边吊底', 'Existing box-up underside']);
  if (opt.baffle) levels.set(opt.baffle.z[0], ['挡板底', 'Baffle underside']);
  const lx = X(0.44);
  for (const [z, [name, en]] of levels) {
    s += `<path d="M${X(sec.widest) + 5} ${Y(z)}H${lx}" stroke="${C.dim}" stroke-width="1" stroke-dasharray="4 3"/>`;
    s += text(lx + 4, Y(z) + 4, P(`${name}  离地 ${z.toFixed(2)}`, `${en}, ${z.toFixed(2)} above floor`), { size: fs, fill: C.dim });
  }
  // 宽度
  const yb = Y(floor) + (compact ? 14 : 18);
  s += dimH(X(0), X(sec.widest), yb, `${L('总宽', 'Overall width')} ${cm(sec.widest)}`, { below: true, size: compact ? 10 : 11, start: isBi() });
  if (opt.keepOldBox) s += dimH(X(0), X(old.x[1]), yb + (compact ? 24 : 28), `${L('旧', 'Existing')} ${cm(old.x[1])}`, { below: true, size: compact ? 10 : 11, start: isBi() });
  if (sec.spot) s += text(X(sec.spot.x + 0.085), Y(sec.spot.z - (isBi() ? 0.078 : 0.045)), `${L('射灯离墙', 'Spotlight from wall')} ${cm(sec.spot.x)}`, { size: compact ? 10 : 11, fill: C.sub });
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
  const bi = isBi();
  const nx = bi ? 740 : 610;         // 右侧说明从哪里开始（中英对照时标高那一栏更宽）
  const w = bi ? 1040 : 900;
  const head = sheetHead(w, P(`做法 ${key} · ${opt.name}${removed ? '（不装客厅射灯）' : ''}`, `Option ${key} · ${E(opt.name)}${removed ? ' (no living room spotlights)' : ''}`), [
    P('沙发墙这一条的剖面（站在客厅面向阳台看：左边是沙发墙，上边是原天花）',
      'Section at the sofa wall, looking towards the balcony: sofa wall on the left, original ceiling on top.',
      '沙发墙剖面，面向阳台看：左边是沙发墙，上边是原天花'),
  ]);
  let s = sectionBody(data, key, S, 24, 82, false, noSpots);
  const lines = [
    bi ? '' : opt.shape,
    removed ? P('这个做法不装客厅射灯，沙发墙这一条只有灯带；检修口照留，灯带的驱动要用',
      'No living room spotlights; LED strip only. Keep the access panel for the LED driver.',
      '不装客厅射灯，只有灯带；检修口照留')
      : info ? P(`射灯：${info.count} 个，光束角 ${info.beam}°，离墙 ${cm(info.fromWall)}，${info.spacing ? `间距 ${info.spacing.toFixed(2)} m，` : ''}嵌在离地 ${opt.spotZ.toFixed(2)} 的底面；光斑最亮尖离地约 ${info.tip.toFixed(2)} m`,
        `Spotlights: ${info.count} nos., beam ${info.beam}°, ${cm(info.fromWall)} from wall, ${info.spacing ? `spacing ${info.spacing.toFixed(2)} m, ` : ''}recessed in the underside at ${opt.spotZ.toFixed(2)}.`,
        `射灯 ${info.count} 个，光束角 ${info.beam}°，离墙 ${cm(info.fromWall)}${info.spacing ? `，间距 ${info.spacing.toFixed(2)} m` : ''}，嵌在离地 ${opt.spotZ.toFixed(2)} 的底面`)
      : P('没有射灯；洗墙灯带藏在旧边吊底下，朝墙往下', 'No spotlights. Wall-wash LED strip hidden under the existing box-up, shining down the wall.'),
    opt.kind === 'wash' ? P('沙发墙这侧没有朝上的灯槽；阳台端、餐厅端的灯槽照常做', 'No up-facing cove on the sofa wall side. Balcony-end and dining-end coves as usual.')
      : P('灯带在灯槽里，离挡边内侧 7 cm，发光面朝上，只照亮天花', 'LED strip in the cove, 7 cm from the inside of the lip, facing up.', '灯带在灯槽里，离挡边内侧 7 cm，朝上'),
    opt.caveat && !(removed && /光斑/.test(opt.caveat)) ? P(`注意：${opt.caveat}`, `Take note: ${E(opt.caveat)}`) : '',
  ].filter(Boolean);
  // 右侧说明
  let yy = 120;
  s += text(nx, yy, '说明', { size: 13, weight: 700 }); yy += 8;
  for (const t of lines) {
    const p = para(nx, yy + 19, t, 22, { size: 12, fill: C.sub, lh: 19 });
    s += p.s;
    yy = p.y - 19 + 8;
  }
  const items = [[C.old, '旧边吊（保留）'], [C.neu, '新做的'], [C.alu, '铝槽'], [C.led, '灯带']];
  if (opt.spotZ != null && !removed) items.push([C.spot, '射灯']);
  s += legend(nx, yy + 16, items);
  const h = Math.max(82 + (272 - SECTION_BOTTOM * 100) * S + 30, yy + 16 + items.length * 20 + 16);
  return wrap(w, h + head.dy, head.s + shift(s, head.dy), `做法 ${key} 剖面`);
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

/** 英文按单词折行。width 的单位跟 breakText 一样：一个汉字宽 */
function breakEn(t, width) {
  const wide = (str) => [...str].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 1 : 0.56), 0);
  const rows = [];
  let cur = '';
  for (const word of String(t).split(' ')) {
    if (cur && wide(`${cur} ${word}`) > width) { rows.push(cur); cur = word; } else cur = cur ? `${cur} ${word}` : word;
  }
  if (cur) rows.push(cur);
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
  const W = Lc.x[1], LEN = Lc.y[1];
  // 餐桌吊灯：中心落在这张图范围里才画。画的时候左边多一道尺寸线、下面多两行说明
  const pend = data.furniture.find((f) => f.type === 'pendant_linear' && !f.hidden);
  const px = pend ? (pend.x[0] + pend.x[1]) / 2 : 0, py = pend ? (pend.y[0] + pend.y[1]) / 2 : 0;
  const showPend = !!pend && px > 0 && px < W && py > 0 && py < LEN;
  const tbl = showPend ? data.furniture.find((f) => f.type === 'dining_table' && !f.hidden && px > f.x[0] && px < f.x[1] && py > f.y[0] && py < f.y[1]) : null;
  const S = 118, ox = showPend ? 205 : 150, oy = 150;
  const X = (x) => ox + x * S, Y = (y) => oy + y * S;
  const w = ox + W * S + 300 + (isBi() ? 280 : 0), h = oy + LEN * S + (showPend ? (isBi() ? 158 : 128) : 70);
  const old = data.ceiling.oldBox;
  const head = sheetHead(w, P(`客厅天花布置 · 做法 ${key}（${opt.name}${opt.spotZ != null && noSpots ? '，不装客厅射灯' : ''}）`,
    `Living room ceiling layout · Option ${key} (${E(opt.name)}${opt.spotZ != null && noSpots ? ', no living room spotlights' : ''})`), [
    P('从上往下看，方向跟平面图一致：上边是阳台，左边是沙发墙。单位 m。', 'Plan view, same way round as the floor plan: balcony on top, sofa wall on the left. Units: m.', '从上往下看：上边是阳台，左边是沙发墙。单位 m。'),
  ]);
  let s = `<rect x="${X(0)}" y="${Y(0)}" width="${W * S}" height="${LEN * S}" fill="#fafafa" stroke="${C.line}" stroke-width="2.5"/>`;
  const wE = c.endBand, R = c.cornerRadius;
  const mid = c.lipThickness + c.ledFromLip;
  const sched = stripSchedule(data, key);
  if (opt.kind === 'wash') {
    const x0 = opt.baffle.x[1];
    s += `<rect x="${X(x0)}" y="${Y(0)}" width="${(W - x0) * S}" height="${wE * S}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<rect x="${X(x0)}" y="${Y(LEN - wE)}" width="${(W - x0) * S}" height="${wE * S}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<rect x="${X(0)}" y="${Y(0)}" width="${old.x[1] * S}" height="${LEN * S}" fill="${C.old}" stroke="${C.line}"/>`;
    s += `<rect x="${X(opt.baffle.x[0])}" y="${Y(0)}" width="${Math.max(2, (opt.baffle.x[1] - opt.baffle.x[0]) * S)}" height="${LEN * S}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<path d="M${X(x0)} ${Y(wE - mid)}H${X(W)}M${X(x0)} ${Y(LEN - wE + mid)}H${X(W)}" stroke="${C.led}" stroke-width="2.5"/>`;
    s += `<path d="M${X(opt.wash.x)} ${Y(0.02)}V${Y(LEN - 0.02)}" stroke="${C.led}" stroke-width="2.5" stroke-dasharray="7 4"/>`;
    s += text(X(0.2), Y(2.25), P(`洗墙灯带 ${sched.living[2].length.toFixed(2)}（藏在旧边吊底下，虚线）`, `Wall-wash LED strip ${sched.living[2].length.toFixed(2)} (hidden under existing box-up, dashed)`), { size: 11.5, fill: LED_TEXT, rotate: 0 });
    s += text(X((W + x0) / 2 + 0.5), Y(wE + 0.14), `${L('灯带', 'LED strip')} ${sched.living[0].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
    s += text(X((W + x0) / 2 + 0.5), Y(LEN - wE - 0.08), `${L('灯带', 'LED strip')} ${sched.living[1].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
  } else {
    const wS = opt.sofaWidth;
    const closure = [[W, LEN], [0, LEN], [0, 0], [W, 0]];
    s += `<polygon points="${pts([...uPath(W, LEN, wS, wE, wE, R, 0, 14), ...closure], X, Y)}" fill="${C.neu}" stroke="${C.line}"/>`;
    s += `<polyline points="${pts(uPath(W, LEN, wS, wE, wE, R, c.trough, 14), X, Y)}" fill="none" stroke="${C.sub}" stroke-dasharray="4 3"/>`;
    if (opt.kind === 'e1') {
      const b = opt.block.x[1];
      s += `<rect x="${X(0)}" y="${Y(0)}" width="${b * S}" height="${LEN * S}" fill="${C.neu}" stroke="${C.line}"/>`;
      const c1 = [wS + R, wE + R], c2 = [wS + R, LEN - wE - R];
      const rl = R - 0.015, yb = wE - mid;
      s += `<polyline points="${pts([[W, yb], [c1[0], yb]], X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
      s += `<polyline points="${pts([[c2[0], LEN - yb], [W, LEN - yb]], X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
      s += `<polyline points="${pts([...arc(c1, rl, -Math.PI / 2, -Math.PI, 12), ...arc(c2, rl, Math.PI, Math.PI / 2, 12)], X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
    } else {
      s += `<polyline points="${pts(uPath(W, LEN, wS, wE, wE, R, mid, 14), X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
      if (opt.lower) s += `<rect x="${X(0)}" y="${Y(0)}" width="${opt.lower.x[1] * S}" height="${LEN * S}" fill="none" stroke="${C.line}" stroke-dasharray="6 3"/>`;
      if (opt.keepOldBox && !opt.lower) s += `<rect x="${X(0)}" y="${Y(0)}" width="${old.x[1] * S}" height="${LEN * S}" fill="${C.old}" stroke="${C.line}"/>`;
    }
    s += dimH(X(0), X(wS), Y(3.72), `${wS.toFixed(2)}`, { below: true });
    s += text(X(wS + R * 0.55), Y(wE + R * 0.5 + 0.12), `R${R.toFixed(2)} · ${L('弧长', 'curve')} ${sched.living[1].length.toFixed(2)}`, { size: 11, fill: C.dim });
    // 画了餐桌的话，这行字挪到餐桌轮廓线上面
    const ry = Math.min(LEN - wE - R * 0.35, tbl ? tbl.y[0] - 0.06 : LEN);
    s += text(X(wS + R * 0.55), Y(ry), `R${R.toFixed(2)} · ${L('弧长', 'curve')} ${sched.living[3].length.toFixed(2)}`, { size: 11, fill: C.dim });
    // 每段灯带的长度
    const lx = X((W + wS + R) / 2 + (isBi() ? 0.6 : 0.35));
    s += text(lx, Y(wE + 0.14), `${L('灯带', 'LED strip')} ${sched.living[0].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
    s += text(lx, Y(LEN - wE - 0.08), `${L('灯带', 'LED strip')} ${sched.living[4].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
    s += text(X(wS + 0.14), Y(1.6), `${L('灯带', 'LED strip')} ${sched.living[2].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle', rotate: -90 });
  }
  s += dimV(X(1.9), Y(0), Y(wE), `${wE.toFixed(2)}`);
  s += dimV(X(1.9), Y(LEN - wE), Y(LEN), `${wE.toFixed(2)}`);
  // 射灯 + 检修口
  let over = '';                               // 要压在吊扇圈上面的字，最后画
  let hatchLabelY = null;
  const removed = opt.spotZ != null && noSpots;
  if (opt.spotZ != null) {
    const sx = c.spots.fromWall, ys = c.spots.y;
    if (!removed) {
      ys.forEach((y, i) => {
        s += `<circle cx="${X(sx)}" cy="${Y(y)}" r="${0.045 * S}" fill="#fff" stroke="${C.line}" stroke-width="1.4"/><path d="M${X(sx) - 8} ${Y(y)}h16M${X(sx)} ${Y(y) - 8}v16" stroke="${C.line}" stroke-width="0.8"/>`;
        s += text(X(-0.12), Y(y) + 4, `S${i + 1}`, { size: 11.5, anchor: 'end', weight: 700 });
      });
      const chain = [0, ...ys, LEN];
      for (let i = 0; i < chain.length - 1; i++) s += dimV(X(-0.52), Y(chain[i]), Y(chain[i + 1]), (chain[i + 1] - chain[i]).toFixed(2), { left: true });
      // 写在 S1、S2 中间的空白处；那里正好是转角「R · 弧长」那行字的话，改到 S2、S3 中间
      const rl = wE + R * 0.5 + 0.12;
      let ym = ys.length > 1 ? (ys[0] + ys[1]) / 2 : ys[0] - 0.17;
      if (ys.length > 2 && ym > rl - 0.17 && ym < rl + 0.11) ym = (ys[1] + ys[2]) / 2;
      const yd = Y(ym);
      s += dimH(X(0), X(sx), yd, '', {});
      s += text(X(sx) + 34, yd + 4, `${L('离墙', 'from wall')} ${sx.toFixed(2)}`, { size: 11, fill: C.dim });
    }
    const hr = hatchRect(data, key);
    s += `<rect x="${X(hr.x0)}" y="${Y(hr.y0)}" width="${hr.width * S}" height="${hr.length * S}" fill="none" stroke="${C.dim}" stroke-dasharray="4 3"/>`;
    hatchLabelY = Y((hr.y0 + hr.y1) / 2) + 4;
    over += text(X(Math.max(hr.x1, sx + 0.1)) + 8, hatchLabelY, `${L('检修口', 'Access panel')} ${c.hatch.id}  ${hr.width.toFixed(2)} × ${hr.length.toFixed(2)}`, { size: 11, fill: C.dim, halo: '#fafafa' });
  }
  // 吊扇
  const fan = data.furniture.find((f) => f.type === 'fan' && f.room === 'living');
  if (fan) {
    const fx = (fan.x[0] + fan.x[1]) / 2, fy = (fan.y[0] + fan.y[1]) / 2, fr = (fan.x[1] - fan.x[0]) / 2;
    s += `<circle cx="${X(fx)}" cy="${Y(fy)}" r="${fr * S}" fill="none" stroke="${C.sub}" stroke-dasharray="6 4"/>`;
    // 检修口的字正好压在圈心那一行时，「吊扇」两个字往上让一行
    let fty = Y(fy) + 4;
    if (hatchLabelY != null && Math.abs(fty - hatchLabelY) < 17) fty = hatchLabelY - 19;
    s += text(X(fx), fty, '吊扇', { size: 11.5, fill: C.sub, anchor: 'middle' });
  }
  s += over;
  // 餐桌吊灯：一根粗线 + 中心十字，标中心离阳台门线、离沙发墙的距离
  if (showPend) {
    const thin = `stroke="${C.dim}" stroke-width="0.7" stroke-dasharray="3 3" fill="none"`;
    if (tbl) {
      s += `<rect x="${X(tbl.x[0])}" y="${Y(tbl.y[0])}" width="${(tbl.x[1] - tbl.x[0]) * S}" height="${(tbl.y[1] - tbl.y[0]) * S}" fill="none" stroke="${C.sub}" stroke-dasharray="6 4"/>`;
      s += text(X(px) + 9, Y(LEN) + 15, P('餐桌', 'Dining table'), { size: 10.5, fill: C.sub });
    }
    const bh = Math.max(6, (pend.y[1] - pend.y[0]) * S);
    s += `<rect x="${X(pend.x[0])}" y="${Y(py) - bh / 2}" width="${(pend.x[1] - pend.x[0]) * S}" height="${bh}" rx="2" fill="${C.ink}" stroke="#fff" stroke-width="1"/>`;
    s += `<path d="M${X(px)} ${Y(py) - 10}v20" stroke="${C.dim}" stroke-width="1.2"/>`;
    s += text(X(-0.12), Y(py) + 4, 'P1', { size: 11.5, anchor: 'end', weight: 700, raw: true });
    // 离阳台门线：左边第二道尺寸线
    const xd = X(-0.52) - 50;
    s += `<path d="M${xd} ${Y(py)}H${X(-0.12) - 20}" ${thin}/>`;
    s += dimV(xd, Y(0), Y(py), dist(py), { left: true });
    // 离沙发墙：图下面
    const yd2 = Y(LEN) + 54;
    s += `<path d="M${X(px)} ${Y(py) + 10}V${yd2}M${X(0)} ${Y(LEN)}V${yd2}" ${thin}/>`;
    s += dimH(X(0), X(px), yd2, dist(px), { below: true });
    const pl = Math.max(pend.x[1] - pend.x[0], pend.y[1] - pend.y[0]);
    const z0 = pend.z0 || 0, top = z0 + pend.h;
    const kel = pend.opts && pend.opts.kelvin ? ` ${pend.opts.kelvin}K` : '';
    const above = tbl ? [`（离桌面 ${(z0 - tbl.h).toFixed(2)}）`, ` (${(z0 - tbl.h).toFixed(2)} above table)`] : ['', ''];
    s += text(X(0), Y(LEN) + 92, P(`P1 餐桌吊灯：长 ${pl.toFixed(2)}，灯底离地 ${z0.toFixed(2)}${above[0]}，暖光${kel}`,
      `P1 Dining pendant: ${pl.toFixed(2)} long, underside ${z0.toFixed(2)} above floor${above[1]}, warm white${kel}`), { size: 11.5, weight: 600 });
    s += text(X(0), Y(LEN) + (isBi() ? 126 : 110), P(`吊在餐厅端边吊底下（离地 ${top.toFixed(2)}），里面加木方；电源用原餐厅灯位，位置现场确认`,
      `Hang under dining-end L-box (${top.toFixed(2)}), add timber backing inside. Power from existing dining light point, confirm position on site`), { size: 11.5, fill: C.sub });
  }
  // 外围尺寸和朝向
  s += dimH(X(0), X(W), Y(0) - 26, L(`客厅宽 ${W.toFixed(3)}（实测）`, 'Living width, measured'));
  s += dimV(X(W) + 30, Y(0), Y(LEN), P(`客厅段 ${LEN.toFixed(2)}（待现场确认）`, 'Living length, to confirm on site'));
  s += text(X(W / 2), Y(0) - 50, '↑ 阳台', { size: 12.5, anchor: 'middle', weight: 700 });
  // 画了餐桌吊灯时：餐厅两个字让到餐桌右边，沙发墙三个字让到两道尺寸线外面
  if (showPend) s += text(X(tbl ? tbl.x[1] : px) + 16, Y(LEN) + 30, '↓ 餐厅（横向旧边吊）', { size: 12.5, weight: 700 });
  else s += text(X(W / 2), Y(LEN) + 30, '↓ 餐厅（横向旧边吊）', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(0) - (showPend ? 172 : 98), Y(LEN / 2), '沙发墙', { size: 12.5, anchor: 'middle', weight: 700, rotate: -90 });
  s += text(X(W) + 14, Y(0.9), '电视墙（空调侧，不做边吊）', { size: 11.5, fill: C.sub, rotate: 90 });
  s += legend(X(W) + 70, Y(LEN) - 96 + (opt.lower ? 18 : 0), [[C.neu, '新做的边吊'], [C.old, '旧边吊'], [C.led, '灯带']]);
  if (!removed && opt.spotZ != null) s += text(X(W) + 70, Y(LEN) - 126, L(`射灯 ${c.spots.y.length} 个，光束角 ${c.spots.beam}°`, `${c.spots.y.length} spotlights, beam ${c.spots.beam}°`), { size: 11.5, fill: C.sub });
  // 灯带和铝槽小计
  s += text(X(W) + 70, Y(LEN) - 196, `${L('灯带共', 'LED strip total')} ${sched.sum(sched.living).toFixed(2)} m`, { size: 12.5, fill: LED_TEXT, weight: 700 });
  s += text(X(W) + 70, Y(LEN) - 177, L(`铝槽直段 ${sched.straight(sched.living).toFixed(2)} m` + (sched.arcCount(sched.living) ? `，圆弧 ${sched.arcCount(sched.living)} 处 ${sched.arcs(sched.living).toFixed(2)} m` : ''),
    `Profile: straight ${sched.straight(sched.living).toFixed(2)} m` + (sched.arcCount(sched.living) ? `, ${sched.arcCount(sched.living)} curves ${sched.arcs(sched.living).toFixed(2)} m` : '')), { size: 11.5, fill: C.sub });
  s += text(X(W) + 70, Y(LEN) - 159, '净长，不含损耗；明细见「灯带和铝槽清单」', { size: 10.5, fill: C.sub });
  if (opt.lower) {
    // E2：最低的面是下半截底，台阶才是 opt.under。两个高度分两行写清楚，叫法跟剖面图一致
    const lz = opt.lower.z[0], here = !removed && opt.spotZ === lz;
    s += text(X(W) + 70, Y(LEN) - 108, L(`下半截底离地 ${lz.toFixed(2)}${here ? '（射灯在这层）' : removed ? '，不装客厅射灯' : ''}`,
      `Lower half underside ${lz.toFixed(2)}${here ? ' (spotlights here)' : removed ? ', no spotlights' : ''}`), { size: 11.5, fill: C.sub });
    s += text(X(W) + 70, Y(LEN) - 90, L(`台阶和两端边吊底 ${opt.under.toFixed(2)}`, `Step and end L-box underside ${opt.under.toFixed(2)}`), { size: 11.5, fill: C.sub });
  } else {
    s += text(X(W) + 70, Y(LEN) - 108, L(`边吊底离地 ${opt.under.toFixed(2)}${removed ? '，不装客厅射灯' : opt.spotZ != null && opt.spotZ !== opt.under ? `，射灯在 ${opt.spotZ.toFixed(2)} 那层` : ''}`,
      `L-box underside ${opt.under.toFixed(2)}${removed ? ', no spotlights' : opt.spotZ != null && opt.spotZ !== opt.under ? `; spotlights at ${opt.spotZ.toFixed(2)}` : ''}`), { size: 11.5, fill: C.sub });
  }
  return wrap(w, h + head.dy, head.s + shift(s, head.dy), '客厅天花布置');
}

export function masterPlanSVG(data, beam) {
  const m = data.ceiling.master, c = data.ceiling.living.common;
  const U = m.size.u, VV = m.size.v, R = m.cornerRadius;
  const S = 128, ox = 150, oy = 150;
  // 画成跟平面图同向：床头墙在右，窗墙在上
  const X = (u) => ox + (U - u) * S, Y = (v) => oy + v * S;
  const ob = m.oldBox;
  const bi = isBi();
  const w = ox + U * S + 320 + 480 + (bi ? 300 : 0), h = oy + VV * S + 70;
  const mid = c.lipThickness + c.ledFromLip;
  const cc = [m.headBand + R, m.windowBand + R];
  const path = (o) => [[U, m.windowBand - o], ...arc(cc, R + o, -Math.PI / 2, -Math.PI, 14), [m.headBand - o, VV]];
  const head = sheetHead(w, P(`主卧天花布置 · L 形边吊${ob ? '（床头墙按客厅做法 B：旧边吊保留 + 外面加一层 150）' : ''}`,
    `Master Bedroom ceiling layout · L-shaped L-box${ob ? ' (bedhead wall as living room Option B)' : ''}`,
    `主卧天花布置 · L 形边吊${ob ? '（床头墙按客厅做法 B）' : ''}`), [
    P('从上往下看，方向跟平面图一致：上边是窗墙，右边是床头墙。单位 m。', 'Plan view: window wall on top, bedhead wall on the right. Units: m.', '从上往下看：上边是窗墙，右边是床头墙。单位 m。'),
  ]);
  let s = `<rect x="${X(U)}" y="${Y(0)}" width="${U * S}" height="${VV * S}" fill="#fafafa" stroke="${C.line}" stroke-width="2.5"/>`;
  s += `<polygon points="${pts([...path(0), [0, VV], [0, 0], [U, 0]], X, Y)}" fill="${C.neu}" stroke="${C.line}"/>`;
  s += `<polyline points="${pts(path(c.trough), X, Y)}" fill="none" stroke="${C.sub}" stroke-dasharray="4 3"/>`;
  s += `<polyline points="${pts(path(mid), X, Y)}" fill="none" stroke="${C.led}" stroke-width="2.5"/>`;
  // 床头墙的旧边吊（保留）
  if (ob) s += `<rect x="${X(ob.u[1])}" y="${Y(0)}" width="${(ob.u[1] - ob.u[0]) * S}" height="${VV * S}" fill="${C.old}" stroke="${C.line}"/>`;
  const bed = data.furniture.find((f) => f.id === 'master_bed');
  if (bed) {
    const u0 = m.headWallX - bed.x[1], u1 = m.headWallX - bed.x[0], v0 = bed.y[0] - m.windowWallY, v1 = bed.y[1] - m.windowWallY;
    s += `<rect x="${X(u1)}" y="${Y(v0)}" width="${(u1 - u0) * S}" height="${(v1 - v0) * S}" fill="none" stroke="${C.sub}" stroke-dasharray="6 4"/>`;
    s += text(X((u0 + u1) / 2 + 0.3), Y(v1) - 28, L(`床 ${(v1 - v0).toFixed(2)} 宽`, 'Bed width'), { size: 12, fill: C.sub, anchor: 'middle' });
    s += text(X((u0 + u1) / 2 + 0.3), Y(v1) - 11, `离衣柜 ${(VV - v1).toFixed(2)} · 离窗墙 ${v0.toFixed(2)}`, { size: 10.5, fill: C.sub, anchor: 'middle', raw: true });
    // 英文写在床的虚线框下面，不跟吊扇的圆叠在一起
    if (bi) s += text(X((u0 + u1) / 2 + 0.3), Y(v1) + 13, `${(VV - v1).toFixed(2)} from wardrobe · ${v0.toFixed(2)} from window wall`, { size: 10, fill: C.sub, anchor: 'middle' });
  }
  const fan = data.furniture.find((f) => f.type === 'fan' && f.room === 'master');
  if (fan) {
    const fu = m.headWallX - (fan.x[0] + fan.x[1]) / 2, fv = (fan.y[0] + fan.y[1]) / 2 - m.windowWallY, fr = (fan.x[1] - fan.x[0]) / 2;
    s += `<circle cx="${X(fu)}" cy="${Y(fv)}" r="${fr * S}" fill="none" stroke="${C.sub}" stroke-dasharray="2 4"/>`;
    s += text(X(fu), Y(fv) - fr * S - 15, L(`吊扇 F2（u ${fu.toFixed(2)}，v ${fv.toFixed(2)}）`, 'Ceiling fan'), { size: 11, fill: C.sub, anchor: 'middle' });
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
  s += text(X(m.spots[0].u) - 8, Y(m.spots[0].v) - 16, `${L('离墙', 'from wall')} ${m.spots[0].u.toFixed(2)}`, { size: 11, fill: C.dim, anchor: 'end' });
  const hs = m.hatch.size;
  const hu0 = ob ? ob.u[1] + 0.01 : 0.01;      // 检修口让开旧边吊
  s += `<rect x="${X(hu0 + hs[0])}" y="${Y(m.hatch.v - hs[1] / 2)}" width="${hs[0] * S}" height="${hs[1] * S}" fill="none" stroke="${C.dim}" stroke-dasharray="4 3"/>`;
  s += text(X(hu0 + hs[0]) - 6, Y(m.hatch.v) + 4, `${L('检修口', 'Access panel')} ${m.hatch.id}`, { size: 11, fill: C.dim, anchor: 'end' });
  s += dimH(X(m.headBand), X(0), Y(3.0), m.headBand.toFixed(2), { below: true });
  s += dimV(X(1.9), Y(0), Y(m.windowBand), m.windowBand.toFixed(2), { left: true });
  const sched = stripSchedule(data, data.ceiling.living.default);
  s += text(X(m.headBand + R * 0.6), Y(m.windowBand + R * 0.55), `R${R.toFixed(2)} · ${L('弧长', 'curve')} ${sched.master[1].length.toFixed(2)}`, { size: 11, fill: C.dim, anchor: 'end' });
  // 每段灯带的长度
  s += text(X(2.05), Y(m.windowBand + 0.14), `${L('灯带', 'LED strip')} ${sched.master[0].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'middle' });
  s += text(X(m.headBand + 0.08), Y(3.46), `${L('灯带', 'LED strip')} ${sched.master[2].length.toFixed(2)}`, { size: 11.5, fill: LED_TEXT, anchor: 'end' });
  s += text(X(0) + 120, Y(VV) - 122, `${L('灯带共', 'LED strip total')} ${sched.sum(sched.master).toFixed(2)} m`, { size: 12.5, fill: LED_TEXT, weight: 700 });
  s += text(X(0) + 120, Y(VV) - 103, L(`铝槽直段 ${sched.straight(sched.master).toFixed(2)} m，圆弧 ${sched.arcCount(sched.master)} 处 ${sched.arcs(sched.master).toFixed(2)} m`,
    `Profile: straight ${sched.straight(sched.master).toFixed(2)} m, ${sched.arcCount(sched.master)} curve ${sched.arcs(sched.master).toFixed(2)} m`), { size: 11.5, fill: C.sub });
  s += text(X(0) + 120, Y(VV) - 85, '净长，不含损耗', { size: 10.5, fill: C.sub });
  s += dimH(X(U), X(0), Y(0) - 26, L(`宽 ${U.toFixed(2)}（实测）`, 'Width, measured'));
  s += dimV(X(U) - 26, Y(0), Y(VV), '', { left: true });
  s += text(X(U) - 40, Y(VV / 2), L(`床头墙 ${VV.toFixed(2)}（实测，到衣柜前面）`, 'Bedhead wall, measured to wardrobe front'), { size: 11, fill: C.dim, anchor: 'middle', rotate: -90 });
  s += text(X(U / 2), Y(0) - 50, '↑ 窗墙', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(0) + 96, Y(VV / 2), '床头墙（外墙）', { size: 12.5, anchor: 'middle', weight: 700, rotate: 90 });
  s += text(X(U / 2), Y(VV) + 30, '↓ 衣柜 / 主卫门', { size: 12.5, anchor: 'middle', weight: 700 });
  s += text(X(0) + 120, Y(VV) - 64, `${L('边吊底离地', 'L-box underside above floor')} ${m.under.toFixed(2)}`, { size: 11.5, fill: C.sub });
  s += text(X(0) + 120, Y(VV) - 44, L(`射灯光束角 ${beam}°`, `Spotlight beam ${beam}°`), { size: 11.5, fill: C.sub });
  s += legend(X(0) + 120, Y(VV) - 28, ob ? [[C.neu, '新做的边吊'], [C.old, '旧边吊（保留）'], [C.led, '灯带']] : [[C.neu, '新做的边吊'], [C.led, '灯带']]);
  // 右边附一张床头墙这一条的剖面
  const ix = X(0) + 330 + (bi ? 240 : 0), iy = 96;
  s += text(ix + 8, iy + 14, P('床头墙这一条的剖面（从窗墙往衣柜方向看）', 'Section at the bedhead wall (looking from window wall to wardrobe)', '床头墙剖面（从窗墙往衣柜方向看）'), { size: 13, weight: 700 });
  s += sectionDraw(masterSectionParts(data), 4.2, ix, iy + 26 + (bi ? 12 : 0), true, '床头墙');
  const ids = m.spots.map((sp) => sp.id);
  const notes = ob ? [
    P(`旧边吊保留：宽 ${cm(ob.u[1])}、高 ${cm(ob.z[1] - ob.z[0])}，底离地 ${ob.z[0].toFixed(2)}（尺寸照客厅的取，待现场量）`,
      `Keep existing box-up: ${cm(ob.u[1])} wide, ${cm(ob.z[1] - ob.z[0])} deep, underside ${ob.z[0].toFixed(2)} (assumed, measure on site)`,
      `旧边吊保留：宽 ${cm(ob.u[1])}、高 ${cm(ob.z[1] - ob.z[0])}，底离地 ${ob.z[0].toFixed(2)}（待现场量）`),
    P(`外面新做一层：做到离墙 ${cm(m.headBand)}，底离地 ${m.under.toFixed(2)}`, `New layer outside: out to ${cm(m.headBand)} from wall, underside ${m.under.toFixed(2)}`),
    P(`射灯 ${ids.join('、')} 装在新做的那层底面，离墙 ${cm(m.spots[0].u)}`, `Spotlights ${ids.join(', ')} in the underside of the new layer, ${cm(m.spots[0].u)} from wall`),
    P('窗墙那一条按一层 150 做（有没有旧边吊待确认）', 'Window wall side: one 150 layer (to confirm if there is an existing box-up)'),
  ] : [
    P(`一层 150：做到离墙 ${cm(m.headBand)}，底离地 ${m.under.toFixed(2)}`, `One 150 layer: out to ${cm(m.headBand)} from wall, underside ${m.under.toFixed(2)}`),
    P(`射灯离墙 ${cm(m.spots[0].u)}`, `Spotlights ${cm(m.spots[0].u)} from wall`),
  ];
  // 射灯开孔伸到灯槽底下时（实心部分只到「总宽 − 灯槽宽」），用红字提醒，免得照着图直接开孔
  const solid = m.headBand - data.ceiling.living.common.trough;
  const edge = Math.max(...m.spots.map((sp) => sp.u)) + data.lights.spot.cutout / 2;
  const warns = edge > solid + 0.0005 ? [
    P(`注意：射灯离墙 ${cm(m.spots[0].u)} 时，开孔外沿到 ${cm(edge)}，过了灯槽背板（${cm(solid)}）${cm(edge - solid)}`,
      `Note: at ${cm(m.spots[0].u)} the cutout edge is at ${cm(edge)}, ${cm(edge - solid)} past the cove back board (${cm(solid)})`),
    P('背板在射灯处要让开，灯体会伸进灯槽；开孔之前先跟业主确认', 'Back board must be notched; lamp body sits inside the cove. Ask the owner before cutting'),
  ] : [];
  let ny = iy + 26 + (272 - SECTION_BOTTOM * 100) * 4.2 + 34 + (bi ? 12 : 0);
  for (const t of [...notes, ...warns]) {
    const warn = warns.includes(t);
    const [zh, en] = pair(t);
    s += text(ix + 8, ny, `· ${zh}`, { size: 11.5, fill: warn ? C.dim : C.sub, weight: warn ? 600 : 400, raw: true });
    if (en) { ny += 15; s += text(ix + 17, ny, en, { size: 11, fill: warn ? C.dim : EN_FILL, raw: true }); }
    ny += 20;
  }
  return wrap(w, h + head.dy, head.s + shift(s, head.dy), '主卧天花布置');
}

/* ------------------------------------------------------------------ */
/*  全屋平面                                                            */
/* ------------------------------------------------------------------ */

export function floorPlanSVG(data) {
  const S = 66, ox = 130, oy = 100;
  const X = (x) => ox + (x + 0.3) * S, Y = (y) => oy + (y + 2.1) * S;
  const w = X(9.1) + 80, h = Y(10.8) + 50;
  const fills = { floor_wood: C.wood, floor_marble: C.marble, floor_tile: C.tile, floor_tile_dark: C.tile, floor_balcony: C.balc };
  const head = sheetHead(w, P(`${data.meta.title} 全屋平面`, `${data.meta.title} floor plan`), [
    P('内表面尺寸，单位 m。原点（红点）= 客厅沙发墙内表面 × 阳台推拉门线。', 'Inside-face dimensions, in m. Red dot = origin (inside face of living room sofa wall × balcony sliding door line).'),
  ]);
  let s = '';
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
      // 中英对照：名字下面跟一行英文（自己加的家具查不到英文，就只出中文）
      // 英文比家具还长就不写英文，免得压到旁边
      let en = isBi() ? lookup(it.name) : null;
      if (en && en.length * 4.6 > Math.max(ww, hh) + 4) en = null;
      s += text(x + ww / 2, y + hh / 2 + (en ? -2 : 4), en ? { zh: it.name, en } : it.name, { size: 10, fill: '#5a4a35', anchor: 'middle', rotate: vertical ? -90 : 0, raw: true });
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
  // 中英对照：这行字放进图例，不竖着写在图里（两行竖字会压住入户柜和门）
  const obSize = `${ob.x[1].toFixed(2)} × ${(ob.z[1] - ob.z[0]).toFixed(2)}`;
  if (!isBi()) s += text(X(0.16), Y(8.4), '旧边吊 0.10 × 0.30 沿沙发墙通长', { size: 10.5, fill: '#b9770e', rotate: 90 });
  // 房间名
  for (const r of data.rooms) {
    const cx = X((r.x[0] + r.x[1]) / 2), cy = Y((r.y[0] + r.y[1]) / 2);
    // 中英对照：英文名另起一行，房间小也放得下
    const en = isBi() ? lookup(r.name) : null;
    s += text(cx, cy - (en ? 14 : 2), en ? { zh: r.name, en } : r.name, { size: 13, weight: 700, anchor: 'middle' });
    if (r.size) s += text(cx, cy + (en ? 17 : 14), r.size, { size: 10.5, fill: C.sub, anchor: 'middle' });
  }
  // 外围尺寸
  const Lc = data.ceiling.living;
  s += dimV(X(-0.2) - 26, Y(0), Y(ob.y[1]), P(`沙发墙 ${ob.y[1].toFixed(2)}`, 'Sofa wall'), { left: true });
  s += dimH(X(0), X(Lc.x[1]), Y(-2.0) - 4, `${Lc.x[1].toFixed(3)}`);
  const m = data.ceiling.master;
  s += dimH(X(m.headWallX - m.size.u), X(m.headWallX), Y(-1.74) - 12, `${m.size.u.toFixed(2)}`);
  s += dimV(X(8.99) + 22, Y(m.windowWallY), Y(m.windowWallY + m.size.v), `${m.size.v.toFixed(2)}`);
  const b2 = data.rooms.find((r) => r.id === 'bedroom2');
  if (b2) s += dimH(X(b2.x[0]), X(b2.x[1]), Y(-1.74) - 12, `${(b2.x[1] - b2.x[0]).toFixed(2)}`);
  s += `<circle cx="${X(0)}" cy="${Y(0)}" r="5" fill="#d93025"/>`;
  s += text(X(0) - 10, Y(0) + (isBi() ? -2 : 4), P('原点', 'Origin'), { size: 11, fill: '#d93025', anchor: 'end', weight: 700 });
  s += text(X(4.2), Y(9.1), 'x →（沙发墙 → 卧室）', { size: 11.5, fill: C.sub });
  s += text(X(4.2), Y(9.45), 'y ↓（阳台 → 入户门）', { size: 11.5, fill: C.sub });
  const keys = [[C.wood, '木地板'], [C.tile, '瓷砖'], ['#cfe3ee', '窗 / 推拉门']];
  if (isBi()) keys.push(['rgba(243,156,18,0.55)', L('旧边吊（沿沙发墙）', `Existing box-up ${obSize}`)]);
  s += legend(X(4.2), Y(9.75), keys);
  return wrap(w, h + head.dy, head.s + shift(s, head.dy), '全屋平面');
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
  // 表格里地方窄：中英对照时英文写短的
  const cell = { std: L(ch.name, 'profile, no flange'), uplight: L(profile.uplight, 'uplight profile'), wash: L(profile.wash, '45° profile') };
  const f = (n) => n.toFixed(2);
  const bi = isBi();
  const cols = bi ? [{ w: 330 }, { w: 170, align: 'right' }, { w: 240, align: 'right' }, { w: 180, align: 'right' }, { w: 370 }]
    : [{ w: 250 }, { w: 120, align: 'right' }, { w: 130, align: 'right' }, { w: 130, align: 'right' }, { w: 270 }];
  const rows = [{ kind: 'head', cells: ['位置', '灯带 (m)', '铝槽直段 (m)', '圆弧处 (m)', '用哪种铝槽'] }];
  const group = (title, list) => {
    rows.push({ kind: 'group', cells: [title, '', '', '', ''] });
    for (const sg of list) rows.push({ cells: [sg.name, f(sg.length), sg.kind === 'straight' ? f(sg.length) : '', sg.kind === 'arc' ? f(sg.length) : '', cell[sg.profile]] });
    rows.push({ kind: 'sum', cells: ['小计', f(sch.sum(list)), f(sch.straight(list)), sch.arcCount(list) ? f(sch.arcs(list)) : '', ''] });
  };
  group(L(`客厅 · 做法 ${key}（${opt.name}）`, `Living Room · Option ${key}`), sch.living);
  group('主卧 · L 形边吊', sch.master);
  group('入户', sch.cabinet);
  rows.push({ kind: 'total', cells: ['全屋合计（净长）', f(sch.total), f(sch.straight(sch.all)), f(sch.arcs(sch.all)), ''] });

  const w = bi ? 1346 : 980;
  const head = sheetHead(w, P(`灯带和铝槽清单 · 客厅做法 ${key}`, `LED strip and aluminium profile list · Living room Option ${key}`), [
    P('长度都按灯带中心线量，是净长，不含损耗。单位 m。各段取到厘米，小计按原数相加，可能差 1 cm。', 'Lengths are along the LED strip centre line: net, no wastage. Units: m.', '长度按灯带中心线量，是净长，不含损耗。单位 m。'),
  ]);
  const t = table(28, 80, cols, rows);
  let s = t.svg;
  let y = 80 + t.height + 34;

  // 订货参考
  const up = (n, step) => Math.ceil((n * (1 + allow)) / step - 1e-9) * step;
  s += text(28, y, L(`订货参考（加 ${Math.round(allow * 100)}% 损耗）`, `To order (with ${Math.round(allow * 100)}% wastage)`), { size: 14, weight: 700 }); y += 24;
  const order = [P(`灯带：净长 ${f(sch.total)} m → 约 ${up(sch.total, 0.5).toFixed(1)} m`, `LED strip: net ${f(sch.total)} m → order about ${up(sch.total, 0.5).toFixed(1)} m`)];
  for (const p of ['std', 'uplight', 'wash']) {
    const st = sch.straight(sch.all, p), ar = sch.arcs(sch.all, p);
    if (!st && !ar) continue;
    let line = `${profile[p]}：直段净长 ${f(st)} m → 约 ${up(st, 1)} m`;
    let en = `${E(profile[p])}: straight net ${f(st)} m → order about ${up(st, 1)} m`;
    if (ar) {
      line += `；圆弧 ${sch.arcCount(sch.all, p)} 处共 ${f(ar)} m，要用短段拼的话再加 ${Math.ceil(ar * (1 + allow))} m`;
      en += `. ${sch.arcCount(sch.all, p)} curves, ${f(ar)} m in total: add ${Math.ceil(ar * (1 + allow))} m if using short pieces there`;
    }
    order.push(P(line, en));
  }
  for (const line of order) {
    const [zh, en] = pair(line);
    s += text(40, y, `· ${zh}`, { size: 12.5, raw: true }); y += 21;
    if (en) { s += text(53, y - 3, en, { size: 12, fill: EN_FILL, raw: true }); y += 20; }
  }
  y += 14;

  // 说明
  s += text(28, y, '说明', { size: 14, weight: 700 }); y += 24;
  const len = (data.ceiling.living.y[1] - data.ceiling.living.y[0]).toFixed(2);
  const notes = [
    ch.name ? P(`${ch.name}（${ch.status || '拟用'}）：内宽约 ${ch.innerWidth} mm，灯带宽度不能超过 ${ch.maxStripWidth} mm。${ch.note || ''}`,
      `${E(ch.name)} (${E(ch.status || '拟用')}): inside width about ${ch.innerWidth} mm; LED strip not wider than ${ch.maxStripWidth} mm. Stick it flat on the cove floor.`,
      `${ch.name}（${ch.status || '拟用'}）：内宽约 ${ch.innerWidth} mm，灯带宽度不超过 ${ch.maxStripWidth} mm。平放粘在槽底。`) : '',
    P('圆弧转角：灯带平放时一般不能侧着弯，转角处要用可侧弯的灯带，或者分成几段直的用线接起来（跟灯带卖家确认）。',
      'Curved corners: a flat LED strip cannot bend sideways. Use a side-bending strip, or short straight pieces joined by wire. Check with the supplier.',
      '圆弧转角：灯带平放不能侧弯，用可侧弯的款，或分成几段直的用线接（跟卖家确认）。'),
    opt.kind === 'e1' ? P('做法 E1：沙发墙和两个转角用的是从侧面凸出 3.5 cm 的上照铝槽，不是灯槽里平放的那种。',
      'Option E1: the sofa wall and the two corners use the uplight profile that sticks out 3.5 cm from the side, not the flat one.') : '',
    opt.kind === 'wash' ? P('做法 C：洗墙灯带藏在旧边吊底下，朝墙往下照，建议用 45° 斜角铝槽。',
      'Option C: wall-wash LED strip hidden under the existing box-up, shining down the wall. A 45° corner profile is suggested.') : '',
    P(`客厅段长度现在按 ${len} m 算，还没现场确认。实际每长 10 cm，沙发墙这一条的灯带和铝槽各多 10 cm。`,
      `Living room length is taken as ${len} m, not confirmed on site. Every 10 cm longer adds 10 cm of strip and profile at the sofa wall.`,
      `客厅段长度按 ${len} m 算，未现场确认。每长 10 cm，沙发墙的灯带和铝槽各多 10 cm。`),
    P(`入户柜的 ${f(data.lights.entryCabinet.length)} m 是建模说明里写的数，柜子尺寸定了以后按实际改。`,
      `Foyer cabinet: ${f(data.lights.entryCabinet.length)} m is from the design notes. Update when the cabinet size is confirmed.`,
      `入户柜的 ${f(data.lights.entryCabinet.length)} m 是说明里的数，柜子定了再改。`),
    P('主卧灯带建模说明里写的是约 5.59 m，这里按灯带中心线算出来略长，订货按长的来。',
      'Master Bedroom: design notes say about 5.59 m; the centre-line length here is slightly longer. Order by the longer figure.',
      '主卧灯带说明里写约 5.59 m，这里算出来略长，订货按长的来。'),
  ].filter(Boolean);
  for (const n of notes) {
    const [zh, en] = pair(n);
    breakText(zh, bi ? 96 : 68).forEach((row, i) => { s += text(i === 0 ? 40 : 53, y, (i === 0 ? '· ' : '') + row, { size: 12, fill: C.sub, raw: true }); y += 19; });
    if (en) for (const row of breakEn(en, 96)) { s += text(53, y, row, { size: 12, fill: EN_FILL, raw: true }); y += 19; }
    y += 5;
  }
  return wrap(w, y + 20 + head.dy, head.s + shift(s, head.dy), '灯带和铝槽清单');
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

/** 一段话，自动折行。中英对照时中文下面跟一段英文（P() 给的，或者词表里查到的） */
function para(x, y, str, width, o = {}) {
  const lh = o.lh || Math.round((o.size || 12) * 1.6);
  const [zh, en] = pair(str);
  let s = '';
  breakText(zh, width).forEach((row, i) => { s += text(x + (i ? (o.indent || 0) : 0), y, row, { ...o, raw: true }); y += lh; });
  if (en) for (const row of breakEn(en, width)) { s += text(x + (o.indent || 0), y, row, { ...o, raw: true, fill: EN_FILL, weight: 400 }); y += lh; }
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
    s += text(xr + 9, y + 4, name && typeof name === 'object' ? { zh: `${mm(z)}  ${name.zh}`, en: name.en } : name ? `${mm(z)}  ${name}` : mm(z), { size: 12, fill: C.dim });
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
  const bi = isBi();
  const w = bi ? 1210 : 1120;
  const F = frameOf(12, 28, 104, 10, H + 0.10);
  const { X, Y } = F;
  const zBot = zl - 0.17;
  const cut = G.spot.cutout;
  const head = sheetHead(w, P(`做法 ${key} 施工详图 ① 沙发墙直段剖面`, `Option ${key} construction detail ① Section at the straight run of the sofa wall`), [
    P(`${opt.name}。站在客厅面向阳台看，左边是沙发墙。尺寸单位 mm，标高是离完成地面的高度。`,
      `${E(opt.name)}. Looking towards the balcony; sofa wall on the left. Units: mm. Levels = height above finished floor (FFL).`,
      `${opt.name}。面向阳台看，左边是沙发墙。单位 mm，标高 = 离完成地面的高度。`),
    P(`适用范围：沙发墙中间的直段。两头离端墙 ${mm(G.cy)} 以内是转角，见「${key} 转角详图」。`,
      `For the straight run only. Within ${mm(G.cy)} of each end wall is the corner: see "${key} corner detail".`,
      `适用：沙发墙中间的直段。两头 ${mm(G.cy)} 以内是转角，见「${key} 转角详图」。`),
  ], { ty: 38, ts: 20, sy: 62, ss: 12.5 });
  let s = '';

  s += stepSection(F, G, { back: xBack, lipIn: xLipIn, lipOut: wS, led: xLed }, { zBot, spot: withSpot, xMax: 0.375 });
  // 中英对照时这行字长，挪到标号 ① 的左边，不然会写出楼板
  s += bi ? text(X(0.163), Y(H + 0.05) + 4.5, '原天花（楼板）', { size: 12.5, fill: '#fff', anchor: 'end' })
    : text(X(0.205), Y(H + 0.05) + 4.5, '原天花（楼板）', { size: 12.5, fill: '#fff' });
  s += text(X(-0.05) + 4, Y(zl - 0.09), '沙发墙', { size: 12.5, fill: '#fff', anchor: 'middle', rotate: -90 });
  const oy0 = Y(old.z[0] + 0.115);
  if (bi) {
    s += text(X(xOld / 2), oy0, '旧边吊', { size: 12.5, anchor: 'middle', weight: 700, raw: true });
    s += text(X(xOld / 2), oy0 + 16, 'Existing', { size: 11.5, anchor: 'middle', weight: 700 });
    s += text(X(xOld / 2), oy0 + 30, 'box-up', { size: 11.5, anchor: 'middle', weight: 700 });
    s += text(X(xOld / 2), oy0 + 50, L('保留', 'Keep'), { size: 12, anchor: 'middle' });
    s += text(X(xOld / 2), oy0 + 68, `${mm(xOld)} × ${mm(old.z[1] - old.z[0])}`, { size: 11, anchor: 'middle', fill: '#3c4047' });
  } else {
    s += text(X(xOld / 2), oy0, '旧边吊', { size: 12.5, anchor: 'middle', weight: 700 });
    s += text(X(xOld / 2), oy0 + 17, '保留', { size: 12, anchor: 'middle' });
    s += text(X(xOld / 2), oy0 + 34, `${mm(xOld)} × ${mm(old.z[1] - old.z[0])}`, { size: 11, anchor: 'middle', fill: '#3c4047' });
  }

  // 标高尺
  const xr = X(0.405);
  s += levelRuler(F, xr, [[H, L('原天花', 'Original ceiling')], [zLip, L('挡边顶', 'Lip top')], [zFloor, L('灯槽底面', 'Cove floor')], [u, L('台阶线', 'Step line')],
    [zl, P('下半截底 = 旧边吊底', 'Lower half underside = existing underside')]], (z) => (z >= H ? X(xBack) : X(wS)) + 4);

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
  s += dimH(X(xBack), X(xLipIn), Y(H - 0.02), `${L('净宽', 'Clear')} ${mm(xLipIn - xBack)}`, isBi() ? { after: true } : { below: true });
  // 新旧接缝
  s += `<circle cx="${X(xOld)}" cy="${Y(zl)}" r="8" fill="none" stroke="${C.dim}" stroke-width="2"/>`;
  if (bi) {
    // 左边是墙，地方窄：中文一行、英文两行
    s += text(X(xOld) - 12, Y(zl) + 22, '新旧接缝 贴带', { size: 12, fill: C.dim, anchor: 'end', weight: 700, raw: true });
    s += text(X(xOld) - 12, Y(zl) + 37, 'Old/new joint:', { size: 11, fill: C.dim, anchor: 'end' });
    s += text(X(xOld) - 12, Y(zl) + 50, 'tape it', { size: 11, fill: C.dim, anchor: 'end' });
  } else {
    s += text(X(xOld) - 12, Y(zl) + 22, '新旧接缝', { size: 12, fill: C.dim, anchor: 'end', weight: 700 });
    s += text(X(xOld) - 12, Y(zl) + 38, '贴带防裂', { size: 11.5, fill: C.dim, anchor: 'end' });
  }
  // 宽度
  const yb = Y(zl) + 84;
  s += dimH(X(0), X(xOld), yb, `${L('旧', 'Old')} ${mm(xOld)}`);
  s += dimH(X(xOld), X(wS), yb, `${L('新加宽', 'New')} ${mm(wS - xOld)}`);
  s += dimH(X(0), X(wS), yb + 32, `${L('总宽', 'Overall width')} ${mm(wS)}`);
  if (withSpot) s += dimH(X(0), X(G.fromWall), yb + 64, `${L('射灯中心离墙', 'Spotlight centre from wall')} ${mm(G.fromWall)}`, { start: bi });
  s += `<path d="M${X(0)} ${Y(zl) + 6}V${yb + (withSpot ? 70 : 38)}M${X(wS)} ${Y(zl) + 6}V${yb + 38}" stroke="${C.dim}" stroke-width="0.6" stroke-dasharray="2 3"/>`;

  // 右栏：各部分怎么做
  const cx0 = bi ? 876 : 800;
  s += text(cx0, 122, '各部分怎么做', { size: 14.5, weight: 700 });
  const oldSize = `${mm(xOld)} × ${mm(old.z[1] - old.z[0])}`;
  const partsList = [
    P('原天花（楼板）：不动。', 'Original ceiling (slab): do not touch.'),
    P(`旧边吊 ${oldSize}：保留，不拆、不开孔。里面是梁还是空盒子，开工前先确认。`,
      `Existing box-up ${oldSize}: keep. No hacking, no holes.`,
      `旧边吊 ${oldSize}：保留，不拆、不开孔。`),
    P(`下半截底板：从旧边吊侧面往外接 ${mm(wS - xOld)}，底面跟旧边吊底齐平（离地 ${mm(zl)}）。`,
      `Lower half bottom board: extend ${mm(wS - xOld)} outwards, flush with the existing underside (${mm(zl)}).`,
      `下半截底板：往外接 ${mm(wS - xOld)}，底跟旧边吊底齐平（${mm(zl)}）。`),
    P(`外侧立板：一块板从 ${mm(zl)} 立到 ${mm(zLip)}，高 ${mm(zLip - zl)}，外表面离墙 ${mm(wS)}。最上面 ${mm(zLip - u)} 就是灯槽的挡边。`,
      `Outer side board: one board from ${mm(zl)} up to ${mm(zLip)} (${mm(zLip - zl)} high), outer face ${mm(wS)} from wall. Its top ${mm(zLip - u)} is the cove lip.`,
      `外侧立板：一块板从 ${mm(zl)} 到 ${mm(zLip)}（高 ${mm(zLip - zl)}），外表面离墙 ${mm(wS)}。最上面 ${mm(zLip - u)} 是挡边。`),
    P(`灯槽底板：盖在下半截上面，下表面在台阶线（离地 ${mm(u)}，跟两端边吊的底一样高）。上表面放灯带，离地 ${mm(zFloor)}、离原天花 ${mm(H - zFloor)}，挡边比它高 ${mm(zLip - zFloor)}。`,
      `Cove base board: underside at the step line (${mm(u)}), top face at ${mm(zFloor)}.`,
      `灯槽底板：下表面在台阶线（${mm(u)}），上表面 ${mm(zFloor)}。`),
    P(`灯槽背板：旧边吊上半截的侧面包一层板，完成面离墙 ${mm(xBack)}，从槽底一直到原天花。`,
      `Cove back board: finished face ${mm(xBack)} from wall, from cove floor up to the ceiling.`,
      `灯槽背板：完成面离墙 ${mm(xBack)}，从槽底到原天花。`),
    P(`灯带 + 铝槽：平放在槽底、靠背板一侧，中心离背板 ${mm(xLed - xBack)}（离墙 ${mm(xLed)}），发光面朝上。`,
      `LED strip + aluminium profile: flat on the cove floor, centre ${mm(xLed)} from wall, facing up.`,
      `灯带 + 铝槽：平放在槽底，中心离墙 ${mm(xLed)}，朝上。`),
  ];
  if (withSpot) partsList.push(P(`射灯：开孔 Ø${mm(cut)}，中心离墙 ${mm(G.fromWall)}，嵌在下半截底面。共 ${info.count} 个，位置见「客厅天花布置」。`,
    `Spotlights: Ø${mm(cut)} cut-out, centre ${mm(G.fromWall)} from wall, ${info.count} nos. Positions: see living room ceiling layout.`,
    `射灯：开孔 Ø${mm(cut)}，中心离墙 ${mm(G.fromWall)}，共 ${info.count} 个，位置见「客厅天花布置」。`));
  let Lst = listing(cx0, 150, partsList, bi ? 22.5 : 19.5, { gap: bi ? 7 : 9 });
  s += Lst.s;
  s += legend(cx0, Lst.y + 8, [[C.old, '旧的（保留）'], [C.neu, '新做的板'], [C.alu, '铝槽'], [C.led, '灯带'], ...(withSpot ? [[C.spot, '射灯']] : [])]);
  const rightEnd = Lst.y + 8 + (withSpot ? 5 : 4) * 20;

  // 第二排：龙骨示意 + 施工顺序
  let y0 = Math.max(Y(zBot) + 46, rightEnd + 40);
  s += `<path d="M28 ${y0 - 24}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y0, withSpot ? P('两个射灯之间：龙骨（示意）', 'Between two spotlights: framing (indicative)') : P('龙骨（示意）', 'Framing (indicative)'), { size: 14.5, weight: 700 });
  const F2 = frameOf(7.4, 28, y0 + 16 + (bi ? 17 : 0), 8, H + 0.07);
  s += stepSection(F2, G, { back: xBack, lipIn: xLipIn, lipOut: wS, led: xLed }, { zBot: zl - 0.06, zTop: H + 0.07, wall: 0.08, frame: true, xMax: 0.36 });
  const fy = F2.Y(zl - 0.06) + 22;
  let Pg = listing(28, fy, [
    P(`龙骨横撑固定在旧边吊侧面，间距不超过 400${withSpot ? '，让开每个射灯和检修口' : '，让开检修口'}。`,
      `Fix framing to the side of the existing box-up, max 400 apart. Keep clear of ${withSpot ? 'spotlights and ' : ''}the access panel.`,
      `龙骨固定在旧边吊侧面，间距 ≤ 400，让开${withSpot ? '射灯和' : ''}检修口。`),
    P('旧边吊是梁：膨胀螺丝直接打在梁侧。是空盒子：打在它里面的龙骨上，不要只吃石膏板。',
      'Beam: anchor bolts into the side of the beam. Hollow box: fix into its framing, not into plasterboard only.',
      '是梁：膨胀螺丝打在梁侧。是空盒子：打在里面的龙骨上。'),
    P('龙骨用木方还是轻钢、板用 9 还是 12，按施工队习惯；图上板厚按 12 画。',
      'Timber or metal framing, 9 or 12 mm board: your usual practice. Drawn with 12 mm.',
      '木方或轻钢、9 或 12 板，按习惯；图上按 12 画。'),
  ], 25, { marks: 'dot', size: 12, fill: C.sub, gap: 5 });
  s += Pg.s;
  const leftEnd = Pg.y;

  const sx = 410;
  s += text(sx, y0, '施工顺序', { size: 14.5, weight: 700 });
  const steps = [
    P(`先确认三件事：原天花实际多高（图上按 ${mm(H)}）、旧边吊实际多宽多高（图上 ${oldSize}）、旧边吊里面是梁还是空盒子。`,
      `Check first: actual ceiling height (drawn ${mm(H)}), existing box-up size (drawn ${oldSize}), beam or hollow inside.`,
      `先确认：原天花高度（图上 ${mm(H)}）、旧边吊尺寸（图上 ${oldSize}）、里面是梁还是空盒子。`),
    P(`弹线，以旧边吊为准：下半截底 = 旧边吊底；台阶线 = 往上 ${mm(u - zl)}；挡边顶 = 再往上 ${mm(zLip - u)}（离原天花 ${mm(H - zLip)}）；外沿 = 离沙发墙 ${mm(wS)}。`,
      `Mark lines from the existing box-up: lower half underside = existing underside; step line ${mm(u - zl)} up; lip top ${mm(zLip - u)} more; outer edge ${mm(wS)} from sofa wall.`,
      `弹线：下半截底 = 旧边吊底；台阶线往上 ${mm(u - zl)}；挡边顶再往上 ${mm(zLip - u)}；外沿离沙发墙 ${mm(wS)}。`),
    P(`走线：${withSpot ? '射灯线、' : ''}灯带线先拉好，线头留在${withSpot ? '射灯孔和' : ''}检修口的位置。`,
      `Run wiring for ${withSpot ? 'spotlights and ' : ''}LED strip first. Leave cable ends at the ${withSpot ? 'spotlight holes and ' : ''}access panel.`,
      `走线：${withSpot ? '射灯线、' : ''}灯带线先拉好，线头留在${withSpot ? '射灯孔和' : ''}检修口。`),
    P('钉龙骨（见左图），下半截从阳台墙一直做到餐厅端的旧横吊，中间不断、不拐弯。',
      'Fix framing (see left). Lower half runs straight from the balcony wall to the dining end: no break, no turn.',
      '钉龙骨（见左图）：下半截从阳台墙直通到餐厅端，不断、不拐弯。'),
    P(`封板：底板 → 外侧立板（一块立到 ${mm(zLip)}）→ 灯槽底板 → 背板。`,
      `Board up: bottom board → outer side board (one piece up to ${mm(zLip)}) → cove base board → back board.`),
    P(`做两个转角和两端的边吊（见「${key} 转角详图」）。`, `Build the two corners and the end L-boxes (see "${key} corner detail").`),
    P(`开孔：${withSpot ? `射灯孔 Ø${mm(cut)}（以买到的灯具开孔尺寸为准）；` : ''}检修口 ${mm(hr.width)} × ${mm(hr.length)}。`,
      `Cut holes: ${withSpot ? `spotlights Ø${mm(cut)} (follow the actual fitting); ` : ''}access panel ${mm(hr.width)} × ${mm(hr.length)}.`,
      `开孔：${withSpot ? `射灯孔 Ø${mm(cut)}（以灯具为准）；` : ''}检修口 ${mm(hr.width)} × ${mm(hr.length)}。`),
    P('接缝贴带、批灰、打磨、刷漆。灯槽里面（槽底、背板、挡边内侧）也要刷白，反光才均匀。',
      'Tape joints, skim coat, sand, paint. Paint the inside of the cove white too.',
      '贴带、批灰、打磨、刷漆。灯槽里面也要刷白。'),
    P(`装铝槽和灯带${withSpot ? '、射灯' : ''}，通电试亮没问题再收口。`,
      `Install profile, LED strip${withSpot ? ' and spotlights' : ''}. Test the lights before closing up.`,
      `装铝槽、灯带${withSpot ? '、射灯' : ''}，试亮后再收口。`),
  ];
  Lst = listing(sx, y0 + 28, steps, bi ? 58 : 52, { gap: 7 });
  s += Lst.s;

  // 第三排：注意、待现场确认
  let y1 = Math.max(leftEnd, Lst.y) + 22;
  s += `<path d="M28 ${y1 - 18}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y1 + 4, '注意', { size: 14.5, weight: 700, fill: C.dim });
  const cautions = [];
  if (withSpot) {
    const gapOld = f1((G.fromWall - cut / 2 - xOld) * 1000), gapOut = mm(wS - BOARD - G.fromWall - cut / 2);
    const maxH = mm(Math.floor((u - zl - BOARD - 0.02) * 100) / 100);
    cautions.push(P(`射灯孔很挤：孔边离旧边吊侧面只有 ${gapOld}，离外侧立板内面约 ${gapOut}。这两边放不下通长的龙骨，射灯的卡簧要朝沙发墙的长度方向。`,
      `Spotlight hole is tight: ${gapOld} from the existing box-up, about ${gapOut} from the outer board. No framing fits on these two sides; turn the spring clips along the wall.`,
      `射灯孔很挤：离旧边吊 ${gapOld}，离外侧立板约 ${gapOut}。两边放不下龙骨，卡簧朝沙发墙的长度方向。`));
    cautions.push(P(`下半截里面净高约 ${mm(u - zl - BOARD)}、净宽约 ${mm(wS - BOARD - xOld)}：射灯连散热器的总高选 ${maxH} 以内的，驱动从射灯孔塞进去。`,
      `Clear space inside the lower half: about ${mm(u - zl - BOARD)} high, ${mm(wS - BOARD - xOld)} wide. Use spotlights not more than ${maxH} high. Push the driver in through the hole.`,
      `下半截里面净高约 ${mm(u - zl - BOARD)}、净宽约 ${mm(wS - BOARD - xOld)}：射灯总高 ${maxH} 以内，驱动从射灯孔塞进去。`));
  }
  cautions.push(P(`新旧接缝（图上红圈）：底面离墙 ${mm(xOld)} 的地方有一条通长的新旧接缝${withSpot ? '，紧挨着射灯灯圈' : ''}。贴网格带和接缝纸带再批灰；想彻底避开，就用整张新板把旧边吊的底面一起盖住（底会低一个板厚）。`,
    `Old/new joint (red circle): runs full length at ${mm(xOld)} from wall${withSpot ? ', right beside the spotlight trim' : ''}. Mesh tape and joint tape, then skim coat.`,
    `新旧接缝（红圈）：离墙 ${mm(xOld)}，通长${withSpot ? '，紧挨射灯灯圈' : ''}。贴网格带和接缝纸带再批灰。`));
  if (hr.narrowed) cautions.push(P(`检修口：旧边吊不能开，只能开在新做的 ${mm(wS - xOld)} 里，做成 ${mm(hr.width)} × ${mm(hr.length)}（建模说明里是 ${mm(c.hatch.size[0])} × ${mm(c.hatch.size[1])}，这个做法放不下）。灯带驱动选细长款，要能从这个口放进去。`,
    `Access panel: only in the new ${mm(wS - xOld)} part, size ${mm(hr.width)} × ${mm(hr.length)}. Choose a slim LED driver that fits through it.`,
    `检修口：只能开在新做的 ${mm(wS - xOld)} 里，${mm(hr.width)} × ${mm(hr.length)}。灯带驱动选细长款。`));
  cautions.push(P(`定位尺寸（离墙 ${mm(wS)}、挡边顶离原天花 ${mm(H - zLip)}、底跟旧边吊齐平）要保证；板厚和龙骨规格可以按施工队的习惯调。`,
    `Must keep: ${mm(wS)} from wall, lip top ${mm(H - zLip)} below ceiling, underside flush with the existing box-up. Board thickness and framing: your usual practice.`,
    `要保证：离墙 ${mm(wS)}、挡边顶离原天花 ${mm(H - zLip)}、底跟旧边吊齐平。板厚和龙骨按习惯。`));
  Lst = listing(28, y1 + 30, cautions, bi ? 90 : 82, { marks: 'dot', gap: 6 });
  s += Lst.s;
  y1 = Lst.y + 16;
  s += text(28, y1 + 4, '待现场确认', { size: 14.5, weight: 700 });
  const lenL = (G.Lc.y[1] - G.Lc.y[0]).toFixed(2);
  Lst = listing(28, y1 + 30, [
    P(`原天花高度：图上按 ${mm(H)}，是假设值。实际不一样时，以「挡边顶离原天花 ${mm(H - zLip)}、底跟旧边吊齐平」为准，中间的台阶线跟着调。`,
      `Ceiling height: drawn as ${mm(H)} (assumed). If different, keep "lip top ${mm(H - zLip)} below ceiling, underside flush with existing box-up" and adjust the step line.`,
      `原天花高度：图上按 ${mm(H)}（假设）。不一样时以「挡边顶离原天花 ${mm(H - zLip)}、底跟旧边吊齐平」为准。`),
    P(`旧边吊：实测 ${oldSize}，里面是什么还不知道。`, `Existing box-up: measured ${oldSize}. Inside not known yet.`),
    P(`客厅段长度：现在按 ${lenL} m，影响射灯间距和灯带长度，不影响这张剖面。`,
      `Living room length: taken as ${lenL} m. Affects spotlight spacing and strip length, not this section.`,
      `客厅段长度：按 ${lenL} m，影响射灯间距和灯带长度。`),
  ], bi ? 90 : 82, { marks: 'dot', gap: 6, fill: C.sub });
  s += Lst.s;
  return wrap(w, Lst.y + 16 + head.dy, head.s + shift(s, head.dy), `做法 ${key} 施工详图：直段剖面`);
}

/* ------------------------------ ② 转角 ------------------------------ */

export function detailCornerSVG(data, key, noSpots = false) {
  const G = detailGeom(data, key);
  const { opt, c, H, zl, u, zFloor, zLip, xOld, wS, R, wE, cx, cy, old } = G;
  const withSpot = !noSpots && opt.spotZ != null;
  const sched = stripSchedule(data, key);
  const bi = isBi();
  const w = bi ? 1210 : 1120;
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

  const head = sheetHead(w, P(`做法 ${key} 施工详图 ② 转角`, `Option ${key} construction detail ② Corner`), [
    P('画的是阳台端的转角，从上往下看，方向跟平面图一致：上边是阳台墙，左边是沙发墙。餐厅端的转角左右一样、上下对称。',
      'Balcony-end corner in plan view: balcony wall on top, sofa wall on the left. The dining-end corner is the mirror image.',
      '画的是阳台端的转角，从上往下看：上边是阳台墙，左边是沙发墙。餐厅端的转角上下对称。'),
    P('尺寸单位 mm，标高是离完成地面的高度。一句话：下半截笔直通到墙，只有它上面的灯槽和挡边拐圆弧。',
      'Units: mm. Levels = height above finished floor (FFL). In short: the lower half runs straight to the wall; only the cove and lip above it turn the curve.',
      '单位 mm。一句话：下半截笔直通到墙，只有它上面的灯槽和挡边拐圆弧。'),
  ], { ty: 38, ts: 20, sy: 62, ss: 12.5 });
  let s = `<defs><pattern id="dt-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="${D.hatch}" stroke-width="1.3"/></pattern></defs>`;

  // 墙
  s += `<rect x="${X(-wall)}" y="${Y(-wall)}" width="${(xMax + wall) * 100 * S}" height="${wall * 100 * S}" fill="${C.wall}"/>`;
  s += `<rect x="${X(-wall)}" y="${Y(-wall)}" width="${wall * 100 * S}" height="${(yMax + wall) * 100 * S}" fill="${C.wall}"/>`;
  s += text(X(bi ? 0.44 : 0.62), Y(-wall / 2) + 4.5, '阳台墙（推拉门上方）', { size: 12.5, fill: '#fff', anchor: 'middle' });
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
  // 三条半径在圆心附近挤在一起：中英对照时字写短（全称在下面的做法 ② 里）
  s += rad(8, R + G.ledOff, bi ? `R${mm(R + G.ledOff)} ${L('灯带', 'LED')}` : `R${mm(R + G.ledOff)} 灯带中心`, bi ? 0.6 : 0.56);
  s += rad(45, R, bi ? `R${mm(R)} ${L('挡边', 'Lip')}` : `R${mm(R)} 挡边外沿`, 0.6);
  s += rad(80, R + c.trough, bi ? `R${mm(R + c.trough)} ${L('背板', 'Back')}` : `R${mm(R + c.trough)} 灯槽背板`, bi ? 0.6 : 0.56);
  s += `<path d="M${X(cx) - 9} ${Y(cy)}h18M${X(cx)} ${Y(cy) - 9}v18" stroke="${C.dim}" stroke-width="1.6"/>`;
  s += text(X(cx) + 12, Y(cy) + 18, 'O 圆心', { size: 12.5, fill: C.dim, weight: 700 });
  const dot = (p, name, dxl, dyl) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.2" fill="${C.ink}"/>` + text(X(p[0]) + dxl, Y(p[1]) + dyl, name, { size: 12.5, weight: 700 });
  s += dot([wS, cy], 'A 圆弧起点', 12, 20);
  s += dot([cx, wE], 'B 圆弧终点', 10, 20);

  // 平面里的文字
  s += text(X(xOld / 2) + 4.5, Y(0.82), '旧边吊（保留）', { size: 11.5, anchor: 'middle', rotate: -90 });
  s += text(X(0.70), Y(wE - c.trough / 2 - c.lipThickness / 2) + 4, L(`灯槽 宽 ${mm(c.trough)}`, 'Cove width'), { size: 12, fill: C.sub, anchor: 'middle' });
  s += text(X(0.70), Y((wE - c.trough) / 2) + (bi ? 16 : 4), P('阳台端边吊：背板后面封到顶', 'Balcony-end L-box: closed up to ceiling behind the back board'), { size: 12, fill: '#5d5138', anchor: 'middle' });
  s += `<path d="M${X(wS)} ${Y(0.055)}H${X(0.275)}" stroke="${C.dim}" stroke-width="1"/>`;
  s += text(X(0.28), Y(0.055) - 3, '下半截外沿（红虚线）', { size: 12, fill: C.dim, weight: 700 });
  s += text(X(0.28), Y(0.055) + 13, L(`直的，一直到阳台墙；底 ${mm(zl)}`, 'Straight to balcony wall'), { size: 11.5, fill: C.dim });
  s += text(X(0.60), Y(0.80), `${L('原天花', 'Original ceiling')} ${mm(H)}`, { size: 12.5, fill: C.sub, anchor: 'middle' });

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
  s += dimH(X(0), X(wS), yw - 40, `${L('下半截宽', 'Lower half width')} ${mm(wS)}`);
  s += dimH(X(0), X(cx), yw - 68, L(`圆心 O 离沙发墙 ${mm(cx)}`, 'Centre O from sofa wall'));
  s += dimV(xw - 14, Y(0), Y(wE), mm(wE), { left: true });
  s += dimV(xw - 14, Y(wE), Y(cy), mm(cy - wE), { left: true });
  s += dimV(xw - 50, Y(0), Y(cy), mm(cy), { left: true });
  // 第一个射灯在转角外面时，接着标它离 A 点多远
  const sOut = withSpot ? c.spots.y.find((y) => y >= cy && y <= yMax - 0.06) : null;
  if (sOut != null && sOut - cy > 0.03) s += dimV(xw - 14, Y(cy), Y(sOut), mm(sOut - cy), { left: true });
  // 这行说明写在尺寸线上头（写在下头会挨着射灯那个尺寸，容易连起来读错）
  const oy0 = Y(0) - (bi ? 50 : 24);
  s += text(xw - 62, oy0, 'O、A 离', { size: 11, fill: C.dim, anchor: 'middle', raw: true });
  s += text(xw - 62, oy0 + 14, '阳台墙', { size: 11, fill: C.dim, anchor: 'middle', raw: true });
  if (bi) {
    s += text(xw - 62, oy0 + 29, 'O, A from', { size: 10, fill: C.dim, anchor: 'middle' });
    s += text(xw - 62, oy0 + 41, 'balcony wall', { size: 10, fill: C.dim, anchor: 'middle' });
  }
  s += dimV(X(0.93), Y(0), Y(wE - c.trough), mm(wE - c.trough));
  s += dimV(X(0.93), Y(wE - c.trough), Y(wE), mm(c.trough));

  // 右栏：图例、各层标高、从下面看
  const rx = X(xMax) + 22;
  s += text(rx, oy - 62, '图例', { size: 14.5, weight: 700 });
  s += legend(rx, oy - 46, [[C.old, '旧边吊（保留）'], [D.solid, '新做，封到顶'], ['#ffffff', '灯槽（上面敞开）'], ['#8f8166', '挡边'], [C.led, '灯带中心线']]);
  s += `<rect x="${rx}" y="${oy + 54}" width="14" height="12" fill="url(#dt-hatch)" stroke="${C.line}" stroke-width="0.8"/>` + text(rx + 20, oy + 64.5, `斜线：下面是下半截`, { size: 11.5, fill: C.sub });

  const ky = oy + 108;
  s += text(rx, ky, P('从下面抬头看：三个高度', 'Looking up from below: three levels'), { size: 14.5, weight: 700 });
  const kS = 2.05, kx = rx, kyy = ky + 14 + (bi ? 16 : 0);
  const KX = (x) => kx + x * 100 * kS, KY = (y) => kyy + y * 100 * kS;
  const kp = (list) => pts(list, KX, KY);
  s += `<rect x="${KX(0)}" y="${KY(0)}" width="${xMax * 100 * kS}" height="${yMax * 100 * kS}" fill="#fbfaf7" stroke="${C.line}" stroke-width="1"/>`;
  s += `<polygon points="${kp([...edge(0, 20).filter((p) => p[1] <= cy + 1e-6), [wS, 0], [xMax, 0]])}" fill="${C.neu}" stroke="${C.line}" stroke-width="1"/>`;
  s += `<rect x="${KX(0)}" y="${KY(0)}" width="${wS * 100 * kS}" height="${yMax * 100 * kS}" fill="${D.lower}" stroke="${C.line}" stroke-width="1"/>`;
  s += text(KX(wS / 2) + 4.5, KY(0.62), `${L('底', 'Underside')} ${mm(zl)}`, { size: 12, weight: 700, anchor: 'middle', rotate: -90 });
  s += text(KX(0.62), KY(wE / 2) + 4.5, `${L('底', 'Underside')} ${mm(u)}`, { size: 12, weight: 700, anchor: 'middle' });
  s += text(KX(0.62), KY(0.66), P(`原天花 ${mm(H)}`, 'Original ceiling'), { size: 12, fill: C.sub, anchor: 'middle' });
  let Pg = para(rx, KY(yMax) + 24, P(`沙发墙这一条宽 ${mm(wS)}、底 ${mm(zl)} 的下半截笔直通到阳台墙。它上面的挡边和灯槽，从离阳台墙 ${mm(cy)} 的 A 点开始往房间里拐，画四分之一圆，接到阳台端边吊（底 ${mm(u)}）的 B 点。拐出来的那一小块底面跟阳台端边吊是同一个面。`,
    `Lower half (${mm(wS)} wide, underside ${mm(zl)}) runs straight to the balcony wall. Lip and cove above it turn at A (${mm(cy)} from balcony wall), a quarter circle to B on the balcony-end L-box (underside ${mm(u)}).`,
    `下半截（宽 ${mm(wS)}、底 ${mm(zl)}）笔直通到阳台墙。上面的挡边和灯槽从 A 点（离阳台墙 ${mm(cy)}）拐四分之一圆，接到阳台端边吊（底 ${mm(u)}）的 B 点。`), bi ? 24 : 16.5, { size: 12, fill: C.sub });
  s += Pg.s;

  // 第二排：两个剖面
  const y0 = Math.max(Y(yMax), Pg.y) + 52;
  const yt = bi ? 17 : 0;            // 中英对照时小标题多一行英文，下面的图跟着往下
  s += `<path d="M28 ${y0 - 26}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y0, P(`3—3  转角中间（离阳台墙 ${mm(ycut)}），面向阳台看`, `3—3  Middle of the corner (${mm(ycut)} from balcony wall), looking towards the balcony`), { size: 14.5, weight: 700 });
  const F3 = frameOf(9, 28, y0 + 18 + yt, 8, H + 0.07);
  const hasSpotHere = withSpot && c.spots.y.some((y) => Math.abs(y - ycut) < 0.04);
  s += stepSection(F3, G, cornerAt, { zBot: zl - 0.13, zTop: H + 0.07, wall: 0.08, spot: hasSpotHere, xMax: 0.355 });
  s += text(F3.X(xOld / 2), F3.Y(old.z[0] + 0.15), P('旧边吊', 'Existing box-up'), { size: 11.5, anchor: 'middle' });
  s += levelRuler(F3, F3.X(0.395), [[H, ''], [zLip, ''], [zFloor, ''], [u, ''], [zl, '']], (z) => (z >= H ? F3.X(cornerAt.back) : z >= u ? F3.X(cornerAt.lipOut) : F3.X(wS)) + 4);
  s += dimH(F3.X(wS), F3.X(cornerAt.lipOut), F3.Y(u) + 20, '');
  s += text(F3.X(cornerAt.lipOut) + 8, F3.Y(u) + 24, P(`底板挑出 ${mm(cornerAt.lipOut - wS)}`, 'Board overhang'), { size: 11.5, fill: C.dim, weight: 700 });
  s += `<path d="M${F3.X(wS)} ${F3.Y(u) + 2}V${F3.Y(u) + 24}M${F3.X(cornerAt.lipOut)} ${F3.Y(u) + 2}V${F3.Y(u) + 24}" stroke="${C.dim}" stroke-width="0.6" stroke-dasharray="2 3"/>`;
  if (bi) {
    // 右边紧挨着标高尺：中文两行在上，英文两行在下，都不超过尺子
    s += text(F3.X(wS) + 8, F3.Y(zl + 0.07) - 4, '下半截不动', { size: 11.5, fill: C.sub, raw: true });
    s += text(F3.X(wS) + 8, F3.Y(zl + 0.07) + 11, `外沿离墙 ${mm(wS)}`, { size: 11.5, fill: C.sub, raw: true });
    s += text(F3.X(wS) + 8, F3.Y(zl + 0.07) + 26, 'Lower half same,', { size: 10.5, fill: EN_FILL });
    s += text(F3.X(wS) + 8, F3.Y(zl + 0.07) + 39, `edge ${mm(wS)} from wall`, { size: 10.5, fill: EN_FILL });
  } else {
    s += text(F3.X(wS) + 8, F3.Y(zl + 0.07), '下半截不动', { size: 11.5, fill: C.sub });
    s += text(F3.X(wS) + 8, F3.Y(zl + 0.07) + 16, `外沿还在离墙 ${mm(wS)}`, { size: 11.5, fill: C.sub });
  }
  const n3 = F3.Y(zl - 0.13) + 22;
  Pg = para(28, n3, P(`跟直段比：下半截一点没变；它上面那块灯槽底板往房间里多挑出 ${mm(cornerAt.lipOut - wS)}，挡边立在它的圆弧边上，灯槽和灯带跟着整体外移。背板离旧边吊远了，中间是空的，上面封到顶。`,
    `Compared with the straight run: lower half is the same. The cove base board sticks out ${mm(cornerAt.lipOut - wS)} more; lip, cove and LED strip move out with it. Behind the back board is a void, closed up to the ceiling.`,
    `跟直段比：下半截不变；灯槽底板多挑出 ${mm(cornerAt.lipOut - wS)}，挡边、灯槽和灯带整体外移。背板后面是空的，封到顶。`), bi ? 44 : 37, { size: 12, fill: C.sub });
  s += Pg.s;
  const end3 = Pg.y;

  // 2—2：面向沙发墙看，阳台墙在右手边
  const yR = 0.45, ox2 = bi ? 716 : 622;
  s += text(ox2, y0, P('2—2  阳台端边吊，面向沙发墙看（阳台墙在右）', '2—2  Balcony-end L-box, facing the sofa wall (balcony wall on the right)'), { size: 14.5, weight: 700 });
  const F4 = { S: 9, X: (y) => ox2 + (yR - y) * 100 * 9, Y: (z) => y0 + 18 + yt + (H + 0.07 - z) * 100 * 9 };
  const zB2 = zl - 0.13;
  s += rc(F4, -0.08, 0, zB2, H + 0.07, C.wall, { stroke: 'none' });
  s += rc(F4, -0.08, yR, H, H + 0.07, C.wall, { stroke: 'none' });
  s += text(F4.X(-0.04) + 4, F4.Y(zl - 0.02), '阳台墙', { size: 11.5, fill: '#fff', anchor: 'middle', rotate: -90 });
  // 后面看到的：下半截的侧面
  s += rc(F4, 0, yR, zl, u, D.lower, { sw: 0.9, opacity: 0.75 });
  s += text(F4.X(0.23), F4.Y(zl + 0.085), '后面：下半截的侧面', { size: 12, anchor: 'middle', weight: 700 });
  s += text(F4.X(0.23), F4.Y(zl + 0.085) + 17, P(`高 ${mm(u - zl)}，一直通到阳台墙`, `${mm(u - zl)} high, runs to the balcony wall`), { size: 11.5, anchor: 'middle' });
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
  s += dimH(F4.X(wE), F4.X(0), F4.Y(zl) + 30, `${L('边吊宽', 'L-box width')} ${mm(wE)}`, { below: true });
  s += dimH(F4.X(wE), F4.X(yBack), F4.Y(H - 0.02), mm(c.trough), { below: true });
  // 标高（左边）
  const xl = F4.X(yR) + 6;
  for (const [z, name, en] of [[zLip, '挡边顶', 'Lip top'], [u, '边吊底', 'L-box underside'], [zl, '下半截底', 'Lower half underside']]) {
    s += `<path d="M${xl - 4} ${F4.Y(z)}H${F4.X(z === zl ? yR : wE) - 4}" stroke="${D.guide}" stroke-width="0.9" stroke-dasharray="4 3"/>`;
    s += text(xl - 8, F4.Y(z) + 4, P(`${name} ${mm(z)}`, en), { size: 11.5, fill: C.dim, anchor: 'end' });
  }
  Pg = para(ox2, n3, P(`阳台端边吊是普通的一层：宽 ${mm(wE)}、底 ${mm(u)}，灯槽和挡边跟沙发墙直段是同一个尺寸、同一个高度，所以转一圈能接平。下半截比它低 ${mm(u - zl)}，在离沙发墙 ${mm(wS)} 的地方形成一个台阶。`,
    `Balcony-end L-box is one normal layer: ${mm(wE)} wide, underside ${mm(u)}. Cove and lip are the same size and level as the sofa wall run, so they join flush. The lower half is ${mm(u - zl)} lower: a step at ${mm(wS)} from the sofa wall.`,
    `阳台端边吊是普通一层：宽 ${mm(wE)}、底 ${mm(u)}，灯槽和挡边跟直段同尺寸同高度，能接平。下半截比它低 ${mm(u - zl)}，在离沙发墙 ${mm(wS)} 处形成台阶。`), bi ? 38 : 37, { size: 12, fill: C.sub });
  s += Pg.s;

  // 第三排：转角怎么做
  let y1 = Math.max(end3, Pg.y) + 30;
  s += `<path d="M28 ${y1 - 22}H${w - 28}" stroke="#d9d5cb" stroke-width="1"/>`;
  s += text(28, y1 + 4, '转角怎么做', { size: 14.5, weight: 700 });
  const dn = data.ceiling.diningTransverse;
  const wide = bi ? 90 : 82;
  let Lst = listing(28, y1 + 32, [
    P(`下半截不拐弯：照直段的做法一直做到阳台墙。转角里它的侧面（离墙 ${mm(wS)}、高 ${mm(u - zl)}）一直露到墙。`,
      `Lower half does not turn: build it straight to the balcony wall, same as the straight run. Its side (${mm(wS)} from wall, ${mm(u - zl)} high) shows all the way to the wall.`,
      `下半截不拐弯：照直段一直做到阳台墙。侧面（离墙 ${mm(wS)}、高 ${mm(u - zl)}）一直露到墙。`),
    P(`找圆心 O：离沙发墙 ${mm(cx)}、离阳台墙 ${mm(cy)}。在 O 点钉个钉子拉线画圆：挡边外沿 R${mm(R)}，灯槽背板 R${mm(R + c.trough)}，灯带中心 R${mm(ledR)}。`,
      `Find centre O: ${mm(cx)} from sofa wall, ${mm(cy)} from balcony wall. Nail at O and swing a string: lip edge R${mm(R)}, cove back board R${mm(R + c.trough)}, LED centre R${mm(ledR)}.`,
      `找圆心 O：离沙发墙 ${mm(cx)}、离阳台墙 ${mm(cy)}。钉钉子拉线画圆：挡边外沿 R${mm(R)}，灯槽背板 R${mm(R + c.trough)}，灯带中心 R${mm(ledR)}。`),
    P(`转角底板：标高 ${mm(u)}，跟阳台端边吊的底是同一个面，最好跟它用一整块板。按 R${mm(R)} 锯出内凹的圆弧，从 A 点（在下半截外沿上，离阳台墙 ${mm(cy)}）到 B 点（在阳台端边吊外沿上，离沙发墙 ${mm(cx)}）。最宽的地方比下半截外沿多挑出约 ${mm(over45)}。`,
      `Corner base board at ${mm(u)}, same face as the balcony-end L-box underside (one board is best). Cut curve R${mm(R)} from A to B. Max overhang about ${mm(over45)}.`,
      `转角底板：标高 ${mm(u)}，跟阳台端边吊的底同一个面，最好用一整块板。按 R${mm(R)} 从 A 点到 B 点锯圆弧。最多挑出约 ${mm(over45)}。`),
    P(`圆弧挡边：高 ${mm(c.lipHeight)}（顶离地 ${mm(zLip)}）、厚 ${mm(c.lipThickness)}，立在底板的圆弧边上。用能弯的薄板叠两层，或者在板背面锯缝再弯。过了 A 点，挡边就是直段那块外侧立板的上沿，两头要对平。`,
      `Curved lip: ${mm(c.lipHeight)} high (top at ${mm(zLip)}), ${mm(c.lipThickness)} thick, on the curved edge. Two layers of thin bendable board, or kerf-cut the back and bend. Line it up with the straight outer side board at A.`,
      `圆弧挡边：高 ${mm(c.lipHeight)}（顶 ${mm(zLip)}）、厚 ${mm(c.lipThickness)}，立在圆弧边上。薄板叠两层弯，或背面锯缝再弯。在 A 点跟直段外侧立板对平。`),
    P(`圆弧背板：R${mm(R + c.trough)}，从槽底（${mm(zFloor)}）做到原天花，同样弯。背板和两面墙之间的角落封实。`,
      `Curved back board: R${mm(R + c.trough)}, from cove floor (${mm(zFloor)}) up to the ceiling. Close up the corner behind it.`,
      `圆弧背板：R${mm(R + c.trough)}，从槽底（${mm(zFloor)}）到原天花。背板后面的角落封实。`),
    P(`转角的灯带：弧长约 ${mm(sched.living[1].length)}。硬铝槽弯不了，这一段不装铝槽，或者截成 3 小段（每段约 ${mm(chord)}）拼。灯带平放时不能侧着弯：用可侧弯的款，或者分段直着贴、段和段之间用线接。`,
      `LED strip at the corner: about ${mm(sched.living[1].length)} long. Rigid profile cannot bend: leave it out here, or use 3 short pieces (about ${mm(chord)} each). Use a side-bending LED strip, or short straight pieces joined by wire.`,
      `转角灯带：弧长约 ${mm(sched.living[1].length)}。硬铝槽弯不了：这段不装，或截 3 小段（每段约 ${mm(chord)}）拼。灯带用可侧弯的款，或分段直贴用线接。`),
    P(`批灰时把圆弧和直段的接头磨顺。挡边顶面转一圈都在同一个高度（${mm(zLip)}）。`,
      `Sand the joint between curve and straight run smooth. Lip top is at one level all round (${mm(zLip)}).`,
      `圆弧和直段的接头磨顺。挡边顶转一圈同一高度（${mm(zLip)}）。`),
  ], wide, { gap: 7 });
  s += Lst.s;
  y1 = Lst.y + 14;
  s += text(28, y1 + 4, '餐厅端的转角', { size: 14.5, weight: 700 });
  Lst = listing(28, y1 + 30, [
    P(`做法一样，上下对称：把「阳台墙」换成「餐厅端旧横吊朝客厅的那个侧面」，圆心离沙发墙 ${mm(cx)}、离那个侧面 ${mm(cy)}。`,
      `Same method, mirrored. Use the living-room face of the existing dining-end box-up in place of the balcony wall. Centre: ${mm(cx)} from sofa wall, ${mm(cy)} from that face.`,
      `做法一样，上下对称：「阳台墙」换成餐厅端旧横吊朝客厅的侧面。圆心离沙发墙 ${mm(cx)}、离那个侧面 ${mm(cy)}。`),
    Math.abs(dn.z[0] - zl) < 1e-6
      ? P(`下半截一直顶到旧横吊。两者的底都是离地 ${mm(zl)}，接平，接缝贴带。`,
        `Lower half runs right up to the existing dining-end box-up. Both undersides at ${mm(zl)}: join flush, tape the joint.`,
        `下半截顶到旧横吊，两者的底都是 ${mm(zl)}，接平，接缝贴带。`)
      : P(`下半截一直顶到旧横吊。旧横吊底离地 ${mm(dn.z[0])}，跟下半截底（${mm(zl)}）差 ${mm(Math.abs(dn.z[0] - zl))}。`,
        `Lower half runs right up to the existing dining-end box-up. Its underside is at ${mm(dn.z[0])}, ${mm(Math.abs(dn.z[0] - zl))} different from the lower half (${mm(zl)}).`),
    P(`餐厅端新做的边吊（宽 ${mm(wE)}、底 ${mm(u)}）贴在旧横吊的侧面上，旧横吊在它后面往下多露 ${mm(u - dn.z[0])}。旧横吊的尺寸是照片估的，没量过。`,
      `New dining-end L-box (${mm(wE)} wide, underside ${mm(u)}) is fixed to the side of the existing box-up, which shows ${mm(u - dn.z[0])} below it. Existing box-up size is from photos, not measured.`,
      `餐厅端新边吊（宽 ${mm(wE)}、底 ${mm(u)}）贴在旧横吊侧面，旧横吊往下多露 ${mm(u - dn.z[0])}。旧横吊尺寸是照片估的。`),
  ], wide, { marks: 'dot', gap: 6 });
  s += Lst.s;
  y1 = Lst.y + 14;
  s += text(28, y1 + 4, '注意', { size: 14.5, weight: 700, fill: C.dim });
  const notes = [];
  const s1 = withSpot ? c.spots.y.find((y) => y < cy) : null;
  if (s1 != null) notes.push(P(`第一个射灯（离阳台墙 ${mm(s1)}）在转角范围里。它装在下半截的底面，跟上面的圆弧不冲突，但这里上面的底板是挑出来的，龙骨要让开射灯孔。`,
    `Spotlight 1 (${mm(s1)} from balcony wall) is inside the corner zone. It sits in the lower half, no clash with the curve. Keep framing clear of its hole.`,
    `第一个射灯（离阳台墙 ${mm(s1)}）在转角范围里，装在下半截底面，跟圆弧不冲突；龙骨让开射灯孔。`));
  else if (sOut != null) notes.push(P(`第一个射灯 S1 离阳台墙 ${mm(sOut)}，在转角范围（到 ${mm(cy)}）外面 ${mm(sOut - cy)}，装在下半截底面，不碰圆弧。`,
    `Spotlight S1 is ${mm(sOut)} from balcony wall, ${mm(sOut - cy)} past the corner zone (ends at ${mm(cy)}). It sits in the lower half, clear of the curve.`,
    `第一个射灯 S1 离阳台墙 ${mm(sOut)}，在转角（到 ${mm(cy)}）外面 ${mm(sOut - cy)}，不碰圆弧。`));
  notes.push(P(`窗帘轨如果装在阳台端边吊的底面（离地 ${mm(u)}），走到离沙发墙 ${mm(wS)} 的地方会碰到下半截的侧面，轨道要在这里收头。装之前跟窗帘师傅对一下。`,
    `Curtain track under the balcony-end L-box (${mm(u)}) will hit the side of the lower half at ${mm(wS)} from the sofa wall. Stop the track there. Check with the curtain installer first.`,
    `窗帘轨装在阳台端边吊底面（${mm(u)}）的话，到离沙发墙 ${mm(wS)} 处会碰到下半截侧面，在这里收头。先跟窗帘师傅对一下。`));
  notes.push(P('圆弧部分对手工要求高，建议先用夹板做一块 1:1 的圆弧模板，两个转角共用，保证两头一样。',
    'Make a 1:1 plywood template of the curve and use it for both corners so they match.',
    '圆弧先用夹板做 1:1 模板，两个转角共用。'));
  Lst = listing(28, y1 + 30, notes, wide, { marks: 'dot', gap: 6 });
  s += Lst.s;
  return wrap(w, Lst.y + 16 + head.dy, head.s + shift(s, head.dy), `做法 ${key} 施工详图：转角`);
}

export const DRAWINGS = [
  { id: 'section', name: '当前做法剖面', make: (app) => sectionSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'sections', name: '六种剖面对比', make: (app) => sectionsAllSVG(app.data, app.state.spotsOff) },
  { id: 'detail', name: (app) => P(`${app.state.option} 剖面详图`, `${app.state.option} section detail`), when: (app) => hasDetail(app.data, app.state.option), make: (app) => detailSectionSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'corner', name: (app) => P(`${app.state.option} 转角详图`, `${app.state.option} corner detail`), when: (app) => hasDetail(app.data, app.state.option), make: (app) => detailCornerSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'living', name: '客厅天花布置', make: (app) => livingPlanSVG(app.data, app.state.option, !!app.state.spotsOff[app.state.option]) },
  { id: 'master', name: '主卧天花布置', make: (app) => masterPlanSVG(app.data, app.state.masterBeam) },
  { id: 'bom', name: '灯带和铝槽清单', make: (app) => scheduleSVG(app.data, app.state.option) },
  { id: 'plan', name: '全屋平面', make: (app) => floorPlanSVG(app.data) },
];
