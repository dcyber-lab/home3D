// 给工人的只读页面（view.html）：效果图 + 一个按钮看施工图，别的都没有。
//   效果图 = 两张，用一个小开关切：链接里定下来的视角（一般是客厅）和主卧。灯光也是链接里定的。
//            可以拖着转一转，但不能走动，也没有任何能改的东西。
//   施工图 = 所有图纸从上到下排成一页，往下划着看；再点一次按钮（或者手机的返回键）回到效果图。
import { DRAWINGS, hasDetail } from './drawings.js';
import { h, setText } from './dom.js';
import { FLOOR_FINISHES } from './materials.js';
import { P, E } from './i18n.js';

// 图纸顺序：先客厅吊顶（布置 → 剖面 → 转角），再主卧、灯带清单、全屋平面
const ORDER = ['living', 'section', 'detail', 'corner', 'master', 'bom', 'plan'];

/** opts.share = { date, dataVersion, stale }，opts.initView = 效果图用哪个视角 */
export function initViewer(app, opts) {
  const root = document.getElementById('ui');
  const data = app.data;
  const option = app.state.option;
  const opt = data.ceiling.living.options[option];
  const has = (id) => data.cameras.some((c) => c.id === id);
  const view = has(opts.initView) ? opts.initView : 'overview';
  const share = opts.share;

  // 效果图两张：链接里定的那个视角 + 主卧床头墙。链接本身定的就是主卧时，另一张用「斜看沙发墙」
  const first = view === 'master' && has('diag') ? 'diag' : view;
  const views = has('master') && first !== 'master' ? [first, 'master'] : [first];
  const viewName = (id) => (id === 'master' ? P('主卧', 'Master bedroom')
    : id === 'bed2' ? P('次卧', 'Bedroom 2')
      : id === 'overview' || id === 'plan' ? P('全屋', 'Whole unit') : P('客厅', 'Living room'));
  let current = view;

  app.controls.setLookOnly();

  // 第二行写客厅吊顶用的是哪个做法；看主卧那张时不显示，免得以为主卧也是这个做法
  const optLine = h('p', {}, h('b', {}, option), opt.name);
  const head = h('header', { id: 'view-head' }, h('h1', {}, data.meta.title), optLine);

  // 有施工详图的做法（E2）就不再放那张简单剖面
  const detail = hasDetail(data, option);
  const sheets = ORDER.filter((id) => !(detail && id === 'section'))
    .map((id) => DRAWINGS.find((d) => d.id === id))
    .filter((d) => d && (!d.when || d.when(app)));

  // 图纸上没写的材质和墙漆，在最后列一行
  const finishes = [
    ['墙面', app.M.wallOptions()[app.M.wallFinish].label],
    ['天花和边吊', app.M.ceilingOptions()[app.M.ceilingFinish].label],
    ['地板', FLOOR_FINISHES[app.M.floorFinish].label],
  ];

  const layout = h('main', { id: 'layout', hidden: true },
    sheets.map((d) => h('section', { class: 'plate', 'data-id': d.id, html: d.make(app) })),
    h('p', { class: 'foot finishes' }, P(
      finishes.map(([k, v]) => `${k}：${v}`).join(' · '),
      finishes.map(([k, v]) => `${E(k)}: ${E(v)}`).join(' · '))),
    h('p', { class: 'foot' }, P(
      `只读 · ${share.date} 生成 · 数据版本 ${data.meta.version}${share.stale ? `（链接生成时是 ${share.dataVersion}，尺寸之后更新过，以现在的为准）` : ''} · 要改请找业主`,
      `Read-only · issued ${share.date} · data version ${data.meta.version}${share.stale ? ` (link made at ${share.dataVersion}; dimensions updated since, follow this page)` : ''} · For any change, ask the owner`)));

  const button = h('button', { id: 'view-btn', class: 'btn', onclick: () => (layout.hidden ? open() : close()) });

  const tabs = views.map((id) => h('button', { class: 'seg', 'data-k': id, onclick: () => go(id) }, viewName(id)));
  const rooms = h('div', { id: 'view-rooms', class: 'segs', hidden: views.length < 2 }, tabs);
  function go(id) {
    current = id;
    for (const b of tabs) b.classList.toggle('on', b.dataset.k === id);
    optLine.hidden = id === 'master' || id === 'bed2';
    app.gotoView(id, false);
  }

  function show(on) {
    const was = !layout.hidden;
    layout.hidden = !on;
    rooms.hidden = on || views.length < 2;
    setText(button, on ? P('回效果图', '3D view', '效果图') : P('看施工图', 'Layout', '施工图'));
    if (on && !was) layout.scrollTop = 0;
    if (!on && was) app.gotoView(current, false);  // 回到效果图时视角复位，转乱了也不怕
  }

  // 打开施工图记一步历史：手机上按返回键是回到效果图，不是退出页面
  const inLayout = () => !!(history.state && history.state.layout);
  function open() {
    history.pushState({ layout: true }, '');
    show(true);
  }
  function close() {
    if (inLayout()) history.back();
    else show(false);
  }
  window.addEventListener('popstate', () => show(inLayout()));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !layout.hidden) close(); });

  root.append(head, rooms, layout, button);

  app.applyLights();
  app.annotations.sync();
  go(view);
  show(inLayout());
}
