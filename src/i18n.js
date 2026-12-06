// 中英对照：给工人的只读链接可以选「中英对照」，中文后面跟一句英文。
// 英文按新加坡装修工地的叫法和英式拼写：false ceiling、L-box、box-up、cove light、
// access panel、plasterboard、aircon、aluminium、centre、colour。
//
// 三种写法：
//   L('总宽', 'Overall width')   并排写在同一行（短标签，后面可以接数字）
//   P('一整段中文', 'English', '短中文')   一段话：中文一行、英文一行，上下排。
//                                 中英对照是给工人看的，字要少：第三项是那时用的短中文
//   纯中文字符串                  界面和图纸出字的地方会自动查下面的词表（数据里的名字都走这条路）
// 平时（只有中文）这三种写法都原样返回中文，页面跟以前一模一样。

const MARK = String.fromCharCode(0x200b);           // 标记「这一串已经带英文了」，出字的时候去掉
let lang = 'zh';

/** 中英对照模式下，出了字但词表里查不到英文的中文（测试用） */
export const missing = new Set();

export function setLang(l) {
  lang = l === 'bi' ? 'bi' : 'zh';
  if (typeof document !== 'undefined') document.documentElement.dataset.lang = lang;
}
export const isBi = () => lang === 'bi';

const CJK = /[\u3400-\u9fff]/;
export const clean = (s) => String(s).replaceAll(MARK, '');

/** 并排：中文 English */
export function L(zh, en) {
  return lang === 'bi' ? `${MARK}${zh} ${en}` : zh;
}

/**
 * 一段话：中英对照时返回 { zh, en }，上下排。
 * short = 中英对照时用的短中文（给工人看的版本字要少）；不给就用原来的中文
 */
export function P(zh, en, short) {
  return lang === 'bi' ? { zh: clean(short ?? zh), en: clean(en) } : zh;
}

/** 查词表，只要英文（拼英文句子用）。查不到就原样用中文，并记下来 */
export function E(zh) {
  const s = clean(zh);
  if (!CJK.test(s)) return s;
  const en = DICT[s];
  if (en != null) return en;
  if (lang === 'bi') missing.add(s);
  return s;
}

/** 查词表，返回英文或 null（不记缺漏） */
export function lookup(zh) {
  const en = DICT[clean(zh)];
  return en == null ? null : en;
}

/** 出字用：中英对照时把一串中文变成「中文 English」。已经带英文的原样出 */
export function B(s) {
  if (s == null) return '';
  s = String(s);
  if (lang !== 'bi') return s;
  if (s.includes(MARK)) return clean(s);
  if (!CJK.test(s)) return s;
  const en = DICT[s];
  if (en == null) { missing.add(s); return s; }
  return en ? `${s} ${en}` : s;
}

/** 界面用：拆成 [中文, 英文]；没有英文时第二项是 null */
export function pair(s) {
  if (s && typeof s === 'object' && 'zh' in s) return [s.zh, s.en];
  s = String(s);
  if (lang !== 'bi') return [s, null];
  if (s.includes(MARK)) return [clean(s), null];
  if (!CJK.test(s)) return [s, null];
  const en = DICT[s];
  if (en == null) { missing.add(s); return [s, null]; }
  return [s, en || null];
}

/* ------------------------------------------------------------------ */
/*  词表                                                               */
/* ------------------------------------------------------------------ */

const DICT = {
  /* ---- 房间 ---- */
  '客厅': 'Living Room',
  '餐厅': 'Dining',
  '阳台': 'Balcony',
  '入户走廊': 'Foyer',
  '厨房': 'Kitchen',
  '次卧': 'Bedroom 2',
  '主卧': 'Master Bedroom',
  '走廊': 'Corridor',
  '客卫': 'Common Bath',
  '主卫': 'Master Bath',
  '入户': 'Foyer',

  /* ---- 墙 ---- */
  '沙发墙': 'Sofa wall',
  '电视墙': 'TV wall',
  '床头墙': 'Bedhead wall',
  '阳台墙': 'Balcony wall',
  '窗墙': 'Window wall',
  '床头墙（外墙）': 'Bedhead wall (external wall)',

  /* ---- 客厅吊顶做法 ---- */
  '拆旧，只做一层 150': 'Hack existing box-up, one 150 layer only',
  '旧的保留 + 外面加一层 150': 'Keep existing box-up + add one 150 layer outside',
  '旧的保留 + 13 cm 挡板洗墙': 'Keep existing box-up + 13 cm baffle for wall-wash',
  '整条做到 300 厚': 'Whole run 300 deep',
  '旧的整条加宽到 22 cm': 'Widen whole existing box-up to 22 cm',
  '只加宽下半截': 'Widen lower half only',
  '一层：x 0–0.35，z 2.45–2.60': 'One layer: x 0–0.35, z 2.45–2.60',
  '旧边吊 x 0–0.10、z 2.30–2.60；新边吊 x 0.10–0.35、z 2.45–2.60': 'Existing box-up x 0–0.10, z 2.30–2.60; new L-box x 0.10–0.35, z 2.45–2.60',
  '旧边吊 x 0–0.10、z 2.30–2.60；外侧挡板 x 0.10–0.118、z 2.17–2.60': 'Existing box-up x 0–0.10, z 2.30–2.60; outer baffle x 0.10–0.118, z 2.17–2.60',
  '一层：x 0–0.35，z 2.30–2.60（整个 U 形都是 300）': 'One layer: x 0–0.35, z 2.30–2.60 (whole U-shape is 300 deep)',
  'x 0–0.22、z 2.30–2.60 整块；侧面 z 2.435–2.475 有一条凸出 0.035 的上照铝槽': 'x 0–0.22, z 2.30–2.60 solid; uplight aluminium profile on the side at z 2.435–2.475, sticking out 0.035',
  '下半截 x 0–0.22、z 2.30–2.45；上半截旧的 x 0–0.12、z 2.45–2.60；台阶上 x 0.12–0.22 是灯槽': 'Lower half x 0–0.22, z 2.30–2.45; upper half (existing) x 0–0.12, z 2.45–2.60; light cove on the step at x 0.12–0.22',
  '旧边吊里面是空盒子才能做': 'Only possible if the existing box-up is hollow (not a beam)',
  '旧边吊会挡掉一点光斑外圈': 'Existing box-up cuts off a little of the outer beam',
  '没有射灯；沙发墙这侧没有朝上的灯槽': 'No spotlights; no up-facing cove on the sofa wall side',
  '灯带离天花 0.15': 'LED strip is 0.15 below the ceiling',
  '22 cm 下半截是直的，一直到阳台墙': 'The 22 cm lower half runs straight, all the way to the balcony wall',

  /* ---- 灯光场景、视角 ---- */
  '晚上全开': 'Night, all on',
  '只开射灯': 'Spotlights only',
  '只开灯带': 'Cove light only',
  '白天': 'Daytime',
  'C 没有射灯，这里开的是洗墙灯带': 'Option C has no spotlights; the wall-wash LED strip is on instead',
  '阳台白纱透光，用来判断边吊显不显重': 'Daylight through the balcony day curtain, to judge how heavy the L-box looks',
  '鸟瞰全屋': 'Whole unit',
  '平面': 'Plan',
  '斜看沙发墙': 'Sofa wall (angled)',
  '正对沙发墙': 'Sofa wall (front)',
  '近看边吊': 'L-box close-up',
  '阳台转角': 'Balcony corner',
  '回看餐厅端': 'Dining end',
  '主卧床头墙': 'Master bedhead wall',
  '入户往里看': 'From main door',
  '从餐厅端看沙发墙和阳台': 'Sofa wall and balcony seen from the dining end',
  '光斑形状、间距和高度': 'Beam shape, spacing and height',
  '边吊台阶、灯槽挡边': 'L-box step and cove lip',
  'R0.30 圆弧转角': 'R0.30 curved corner',
  '餐厅端灯槽和旧边吊': 'Dining-end cove and existing box-up',
  'M1、M2 光斑和 L 形灯槽': 'M1, M2 beams and L-shaped cove',
  '进门第一眼': 'First view from the main door',

  /* ---- 界面 ---- */
  '只读': 'Read-only',
  '收起面板': 'Hide panel',
  '打开面板': 'Show panel',
  '客厅吊顶做法（已定）': 'Living ceiling (confirmed)',
  '看剖面': 'Section',
  '天花布置图': 'Ceiling layout',
  '灯光场景': 'Lighting',
  '视角': 'Views',
  '显示': 'Show',
  '家具': 'Furniture',
  '画框': 'Picture frames',
  '窗帘': 'Curtains',
  '尺寸标注': 'Dimensions',
  '房间名': 'Room names',
  '新旧分色': 'Old / new colours',
  '其他房间照明': 'Other rooms lit',
  '评估射灯光斑时可以先拿掉': 'Hide these to check the spotlight beams on the wall',
  '从屋外看时显示': 'Shown when viewing from outside',
  '旧边吊灰蓝，新做的暖黄': 'Existing box-up in grey-blue, new work in warm yellow',
  '文档里没有这些灯，开着只是为了看清户型': 'These lights are not in the design; they are on only so the layout can be seen',
  '主卧射灯': 'Master spotlights',
  '曝光': 'Exposure',
  '剖切高度': 'Cut height',
  '不切': 'Off',
  '材质和墙漆（已定）': 'Finishes, paint (confirmed)',
  '墙面': 'Walls',
  '天花和边吊': 'Ceiling and L-box',
  '地板': 'Floor',
  '屏幕上的颜色只能参考，以立邦色卡实物为准。': 'Screen colours are for reference only. Follow the actual Nippon Paint colour card.',
  '工具': 'Tools',
  '量距离': 'Measure',
  '退出测量': 'Stop measuring',
  '清除测量': 'Clear',
  '施工图': 'Drawings',
  '存截图': 'Save image',
  '待现场确认': 'To confirm on site',
  '环绕': 'Orbit',
  '漫游': 'Walk',
  '拖动旋转 · 滚轮缩放 · 右键平移 · 双击地面走进去 · 点家具看尺寸': 'Drag to rotate · Scroll to zoom · Right-drag to pan · Double-click floor to walk in · Click furniture for sizes',
  '拖动转头 · 滚轮 / WASD 走动 · 双击地面走过去 · 点家具看尺寸': 'Drag to look around · Scroll / WASD to move · Double-click floor to walk there · Click furniture for sizes',
  '依次点两个点量距离 · Esc 退出': 'Click two points to measure · Esc to stop',
  '单指旋转 · 双指缩放平移 · 双击地面走进去 · 点家具看尺寸': 'One finger to rotate · Two fingers to zoom and pan · Double-tap floor to walk in · Tap furniture for sizes',
  '单指转头 · 双指捏合前进后退 · 双击地面走过去': 'One finger to look around · Pinch to move · Double-tap floor to walk there',
  '依次点两个点量距离': 'Tap two points to measure',
  '关闭': 'Close',
  '款式': 'Type',
  '面料': 'Finish',
  '宽 × 深 × 高': 'W × D × H',
  'x 范围': 'x range',
  'y 范围': 'y range',
  '离地': 'Above floor',
  '坐标原点在客厅沙发墙内表面 × 阳台推拉门线：x 向右，y 向入户门。': 'Origin: inside face of the living room sofa wall × balcony sliding door line. x goes right, y goes towards the main door.',
  '打印 / 存 PDF': 'Print / Save PDF',
  '下载 SVG': 'Download SVG',
  '无射灯': 'No spotlights',
  '不装射灯': 'Spotlights omitted',
  '洗墙灯带': 'Wall-wash LED strip',

  /* ---- 施工图：图名 ---- */
  '当前做法剖面': 'Section',
  '六种剖面对比': 'Six options compared',
  '客厅天花布置': 'Living ceiling layout',
  '主卧天花布置': 'Master ceiling layout',
  '灯带和铝槽清单': 'LED strip and profile list',
  '全屋平面': 'Floor plan',

  /* ---- 施工图：零件和标注 ---- */
  '原天花（楼板）': 'Original ceiling (slab)',
  '原天花': 'Original ceiling',
  '说明': 'Notes',
  '旧边吊（保留）': 'Existing box-up (keep)',
  '旧边吊': 'Existing box-up',
  '新做的': 'New work',
  '新做的边吊': 'New L-box',
  '铝槽': 'Aluminium profile',
  '灯带': 'LED strip',
  '射灯': 'Spotlight',
  '吊扇': 'Ceiling fan',
  '↑ 阳台': 'Balcony',
  '↓ 餐厅（横向旧边吊）': 'Dining (existing box-up across)',
  '电视墙（空调侧，不做边吊）': 'TV wall (aircon side, no L-box)',
  '净长，不含损耗；明细见「灯带和铝槽清单」': 'Net length, no wastage. See LED strip list',
  '净长，不含损耗': 'Net length, no wastage',
  '↑ 窗墙': 'Window wall',
  '↓ 衣柜 / 主卫门': 'Wardrobe / Master Bath door',
  '原点': 'Origin',
  'x →（沙发墙 → 卧室）': '(Sofa wall → bedrooms)',
  'y ↓（阳台 → 入户门）': '(Balcony → main door)',
  '木地板': 'Timber floor',
  '瓷砖': 'Tiles',
  '窗 / 推拉门': 'Window / sliding door',
  '旧边吊 0.10 × 0.30 沿沙发墙通长': 'Existing box-up 0.10 × 0.30, full length of sofa wall',

  /* ---- 灯带清单 ---- */
  '位置': 'Location',
  '灯带 (m)': 'LED strip (m)',
  '铝槽直段 (m)': 'Profile, straight (m)',
  '圆弧处 (m)': 'At curves (m)',
  '用哪种铝槽': 'Which profile',
  '小计': 'Subtotal',
  '全屋合计（净长）': 'Whole unit total (net)',
  '阳台端灯槽': 'Balcony-end cove',
  '餐厅端灯槽': 'Dining-end cove',
  '沙发墙洗墙灯带': 'Sofa wall wall-wash strip',
  '沙发墙上照铝槽': 'Sofa wall uplight profile',
  '沙发墙灯槽': 'Sofa wall cove',
  '窗墙灯槽': 'Window wall cove',
  '床头墙灯槽': 'Bedhead wall cove',
  '入户柜柜内': 'Inside foyer cabinet',
  '主卧 · L 形边吊': 'Master Bedroom · L-shaped L-box',
  '12 × 12 mm 不带边铝槽': '12 × 12 mm aluminium profile (no flange)',
  '上照铝槽（凸出 3.5 cm）': 'Uplight profile (sticks out 3.5 cm)',
  '45° 斜角铝槽（建议）': '45° corner profile (suggested)',
  '拟用': 'proposed',
  '平放粘在灯槽槽底，不用开槽嵌进石膏板。硬铝槽弯不了圆弧，转角处截成短段拼，或者那一段不用': 'Stick it flat on the cove floor; no need to recess it into the plasterboard. A rigid profile cannot bend round the curve: at the corners cut it into short pieces, or leave it out there',

  /* ---- 施工详图 ---- */
  '保留': 'Keep',
  '新旧接缝': 'Old / new joint',
  '贴带防裂': 'Tape to prevent cracks',
  '各部分怎么做': 'How to build each part',
  '旧的（保留）': 'Existing (keep)',
  '新做的板': 'New board',
  '两个射灯之间：龙骨（示意）': 'Between two spotlights: framing (indicative)',
  '龙骨（示意）': 'Framing (indicative)',
  '施工顺序': 'Work sequence',
  '注意': 'Take note',
  '阳台墙（推拉门上方）': 'Balcony wall (above sliding door)',
  '→ 往电视墙': 'To TV wall',
  '↓ 往餐厅': 'To dining',
  'O 圆心': 'Centre',
  'A 圆弧起点': 'Curve start',
  'B 圆弧终点': 'Curve end',
  '阳台端边吊：背板后面封到顶': 'Balcony-end L-box: closed up to ceiling behind back board',
  '下半截外沿（红虚线）': 'Lower half outer edge (red dashed)',
  '图例': 'Legend',
  '新做，封到顶': 'New, closed up to ceiling',
  '灯槽（上面敞开）': 'Light cove (open on top)',
  '挡边': 'Cove lip',
  '灯带中心线': 'LED strip centre line',
  '斜线：下面是下半截': 'Hatched: lower half is below',
  '从下面抬头看：三个高度': 'Looking up from below: three levels',
  '下半截不动': 'Lower half unchanged',
  '后面：下半截的侧面': 'Behind: side of lower half',
  '龙骨空腔': 'Framed void',
  '封到顶': 'Closed up to ceiling',
  '转角怎么做': 'How to build the corner',
  '餐厅端的转角': 'Corner at the dining end',
  'O、A 离': 'O and A from',

  /* ---- 待现场确认 ---- */
  '客厅段长度（阳台门到餐厅端灯带）': 'Living room length (balcony door to dining-end cove)',
  '按开发商平面图量的，实际可能约 4.9；射灯间距按 4.50 排': 'Scaled from the developer floor plan; actual may be about 4.9. Spotlight spacing is set out on 4.50',
  '原天花高度': 'Original ceiling height',
  '2.60（假设）': '2.60 (assumed)',
  '所有边吊高度都从这里往下算': 'All L-box levels are measured down from it',
  '入户走廊手写「2393 高」': 'Foyer: handwritten "2393 high"',
  '按吊顶高度建模': 'modelled as the false ceiling height',
  '不确定是走廊吊顶高度还是柜子高度': 'Not sure if it is the foyer false ceiling height or the cabinet height',
  '沙发墙旧边吊里面': 'Inside the existing box-up at the sofa wall',
  '未知': 'unknown',
  '空盒子才能做 A、D；是梁就只能 B、C、E1、E2': 'A and D need a hollow box; if it is a beam, only B, C, E1, E2 are possible',
  '餐厅端横向边吊': 'Existing box-up across the dining end',
  '高 0.30、宽约 0.40': '0.30 deep, about 0.40 wide',
  '只在照片里看到，没量': 'Seen in photos only, not measured',
  '原餐厅灯位的位置': 'Position of the existing dining light point',
  '没量': 'not measured',
  '餐桌吊灯的电源从这里接；如果不在餐桌正上方，线要从吊顶里引到吊灯位置': 'Dining pendant takes power from here; if it is not above the table, run the cable inside the false ceiling to the pendant',
  '主卧射灯离床头墙 0.22': 'Master spotlights 0.22 from bedhead wall',
  '开孔外沿到 0.2575，过了灯槽背板（0.25）': 'cutout edge at 0.2575, past the cove back board (0.25)',
  '背板在两个射灯处要让开，灯体伸进灯槽、挨着灯带；想让灯体整个在实心部分里，离墙要在 0.20 以内，或者床头墙这条边吊加宽 2 cm': 'Back board must give way at both spotlights; lamp body sits inside the cove next to the LED strip. To keep it inside the solid part: 0.20 or less from wall, or widen this L-box by 2 cm',
  '主卧床头墙旧边吊': 'Existing box-up at master bedhead wall',
  '宽 0.10、高 0.30、底离地 2.30（照客厅的取）': '0.10 wide, 0.30 deep, underside 2.30 above floor (copied from living room)',
  '主卧按客厅做法 B 做，但主卧的旧边吊没量过；窗墙那一条有没有旧边吊也不清楚，现在按没有': 'Master follows living room Option B, but its existing box-up is not measured. Not known if the window wall also has one; assumed none',
  '门窗洞口、入户柜、厨卫布置': 'Door and window openings, foyer cabinet, kitchen and bath layout',
  '假设': 'assumed',
  '文档没给尺寸，按酷家乐平面估': 'No sizes given; estimated from the designer floor plan',

  /* ---- 家具名字 ---- */
  '三人沙发': '3-seater sofa',
  '地毯': 'Rug',
  '电视柜': 'TV console',
  '电视': 'TV',
  '圆边几': 'Round side table',
  '大盆栽': 'Large potted plant',
  '画框组': 'Picture frames',
  '客厅吊扇': 'Living ceiling fan',
  '客厅空调': 'Living aircon',
  '四人餐桌': 'Dining table',
  '餐桌吊灯': 'Dining pendant',
  '长条吊灯': 'Linear pendant',
  '餐椅': 'Dining chair',
  '边柜': 'Sideboard',
  '洗衣机': 'Washing machine',
  '入户柜': 'Foyer cabinet',
  '次卧双人床': 'Bedroom 2 double bed',
  '次卧书桌': 'Bedroom 2 study table',
  '书桌椅': 'Study chair',
  '层架': 'Shelving rack',
  '次卧衣柜': 'Bedroom 2 wardrobe',
  '主卧双人床': 'Master double bed',
  '床头柜': 'Bedside table',
  '主卧书桌': 'Master study table',
  '五斗柜': 'Chest of drawers',
  '主卧衣柜': 'Master wardrobe',
  '主卧吊扇 F2': 'Master ceiling fan F2',
  '主卧空调': 'Master aircon',
  '厨房台面（灶）': 'Hob countertop',
  '厨房台面（水槽）': 'Sink countertop',
  '吊柜': 'Top cabinet',
  '冰箱': 'Fridge',
  '客卫洗手台': 'Common Bath vanity',
  '客卫马桶': 'Common Bath toilet bowl',
  '淋浴隔断': 'Shower screen',
  '主卫洗手台': 'Master Bath vanity',
  '主卫马桶': 'Master Bath toilet bowl',

  /* ---- 家具备注 ---- */
  '黑色皮，靠沙发墙': 'Black leather, against the sofa wall',
  '黑白点状图案': 'Black and white dot pattern',
  '胡桃木低柜': 'Low walnut cabinet',
  '评估射灯光斑时可以先隐藏': 'Can be hidden to check the spotlight beams',
  '五叶木色吸顶吊扇': '5-blade wood-colour ceiling fan, flush mount',
  '壁挂机，电视墙一侧靠上': 'Wall-mounted unit, high on the TV wall side',
  '浅木色，靠沙发墙': 'Light wood, against the sofa wall',
  '靠沙发墙，柜内灯带 3 m；位置和尺寸是假设': 'Against the sofa wall, 3 m LED strip inside; position and size are assumed',
  '床头靠窗墙': 'Bedhead against the window wall',
  '业主：1.5 m 宽，离衣柜那头 80–230 cm；长 2.0 假设': 'Owner: 1.5 m wide, 80–230 cm from the wardrobe end; length 2.0 assumed',
  '在床和衣柜之间的 80 cm 里；尺寸假设': 'In the 80 cm between bed and wardrobe; size assumed',
  '业主：约从离衣柜 240 cm 到窗边；模型里窗边留了 24 cm 给窗帘': 'Owner: from about 240 cm from the wardrobe to the window; 24 cm left at the window for curtains',
  '木色到顶，下半截抽屉，在主卫门旁': 'Wood colour, full height, drawers in the lower half, beside the Master Bath door',
  'u 1.50，v 2.20，吸顶': 'u 1.50, v 2.20, flush mount',

  /* ---- 组件款式 ---- */
  '沙发': 'Sofa',
  '单人椅': 'Armchair',
  '椅子': 'Chair',
  '茶几': 'Coffee table',
  '餐桌': 'Dining table',
  '书桌': 'Study table',
  '柜子': 'Cabinet',
  '衣柜': 'Wardrobe',
  '入户柜（带灯带）': 'Foyer cabinet (with LED strip)',
  '床': 'Bed',
  '盆栽': 'Potted plant',
  '壁挂空调': 'Wall-mounted aircon',
  '厨房台面': 'Kitchen countertop',
  '洗手台': 'Vanity',
  '马桶': 'Toilet bowl',
  '玻璃隔断': 'Glass screen',
  '落地灯': 'Floor lamp',
  '方盒（占位）': 'Box (placeholder)',

  /* ---- 面料、地板、墙漆 ---- */
  '黑色皮': 'Black leather',
  '棕色皮': 'Tan leather',
  '灰色布': 'Grey fabric',
  '米色布': 'Beige fabric',
  '深灰布': 'Dark grey fabric',
  '墨绿布': 'Dark green fabric',
  '深棕布': 'Dark brown fabric',
  '胡桃木': 'Walnut',
  '浅橡木': 'Light oak',
  '深木色': 'Dark wood',
  '白色': 'White',
  '黑色': 'Black',
  '灰色': 'Grey',
  '绿植': 'Plant green',
  '玻璃': 'Glass',
  '黑白点地毯': 'Black and white dot rug',
  '素色地毯': 'Plain rug',
  '蜜色橡木': 'Honey oak',
  '灰橡木': 'Grey oak',
  '暖白': 'Warm white',
  '奶油': 'Cream',
  '浅灰褐': 'Greige',
  '浅灰': 'Light grey',
};
