// The pause sheet, and the pages that others hang on it. Whoever brings a part fills his own slot and nothing else:
//   pause.row(slot, { label, value: () => 'On', tap: () => {} })          one switch. value is read again after every tap, and each time the sheet opens
//   pause.panel(slot, { label, build(element), done() })                  a page of its own, with Back. build is called each time it opens, on an empty element about 300 px wide that scrolls. The ride stays in sight above it
// slot: the element or its id. An empty slot takes no room. pause.open(label) opens such a page from anywhere else, for example from the setup.
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
export function createPause({ tell = s => s } = {}) {
  const rows = [], pages = {}, head = el('h2'), inside = el('div', { className: 'inside stack' }), back = el('button', { type: 'button', className: 'btn go', textContent: 'Back' }), sheet = el('section', { className: 'sheet panel', id: 'panel' }, head, inside, el('div', { className: 'foot' }, back)); let now = null;
  sheet.setAttribute('role', 'dialog'); document.body.append(sheet); const at = s => typeof s === 'string' ? document.getElementById(s.replace(/^#/, '')) : s;
  const pause = {
    row(slot, { label, value, tap }) { const v = el('span'), b = el('button', { type: 'button', className: 'line', onclick: () => { tap(); pause.read(); } }, el('span', { textContent: tell(label) }), v); rows.push(() => { v.textContent = value ? value() : ''; }); at(slot).append(b); pause.read(); return b; },
    panel(slot, page) { pages[page.label] = page; const b = el('button', { type: 'button', className: 'line more', onclick: () => pause.open(page.label) }, el('span', { textContent: tell(page.label) })); if (slot) at(slot).append(b); return b; },
    open(label) { const p = pages[label]; if (!p) return false; if (now) pause.close(); now = p; head.textContent = tell(p.label); sheet.setAttribute('aria-label', head.textContent); inside.replaceChildren(); p.build(inside); if (now !== p) return true; /* it only led on */ inside.scrollTop = 0; document.body.classList.add('panel-open'); return true; },
    close() { if (!now) return; const p = now; now = null; document.body.classList.remove('panel-open'); p.done?.(); inside.replaceChildren(); pause.read(); },
    read() { for (const f of rows) f(); }, get page() { return now ? now.label : ''; }
  };
  back.onclick = pause.close; return pause;
}
