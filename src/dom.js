// 小小的 DOM 帮手，编辑页（ui.js）和只读页（viewer.js）共用。
import { B, pair } from './i18n.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = v;
    else if (k === 'title' || k === 'aria-label') el.setAttribute(k, B(v));
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    if (c.nodeType) el.append(c);
    else el.append(...textNodes(c));
  }
  return el;
}

/** 一串文字 → 节点。中英对照时中文后面跟一个 <span class="en">English</span> */
export function textNodes(s) {
  const [zh, en] = pair(s);
  const nodes = [document.createTextNode(zh)];
  if (en) {
    const span = document.createElement('span');
    span.className = 'en';
    span.lang = 'en';
    span.textContent = en;
    nodes.push(span);
  }
  return nodes;
}

export const setText = (el, s) => el.replaceChildren(...textNodes(s));
