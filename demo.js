// Interactive figures. A lesson places one with a line such as  <!-- demo:aim -->
{
const NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180;
const C = { ink: 'var(--ink)', dim: 'var(--dim)', line: 'var(--line)', soft: 'var(--soft)', teal: 'var(--k)', red: 'var(--red)', orange: 'var(--s)', bg: 'var(--bg)' };
const el = (parent, tag, attrs = {}, text) => {
  const svg = parent.namespaceURI === NS || tag === 'svg', e = svg ? document.createElementNS(NS, tag) : document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return parent.appendChild(e), e;
};
const put = (e, attrs, text) => { for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), n1 = v => (Math.abs(v) < .05 ? 0 : v).toFixed(1);
const slider = (box, label, min, max, value, unit, fn) => {
  const l = el(box, 'label'), s = el(l, 'span', {}, label), i = el(l, 'input', { type: 'range', min, max, step: 1, value }), o = el(l, 'output');
  i.oninput = () => fn(+i.value);
  return v => { i.value = v; o.textContent = Math.round(v) + unit; };
};
// Lets you drag `node`; fn gets the position in the coordinates of the drawing
const drag = (svg, node, fn) => {
  node.style.cursor = 'grab'; node.style.touchAction = 'none';
  node.onpointerdown = e => { node.setPointerCapture(e.pointerId); e.preventDefault(); };
  node.onpointermove = e => {
    if (!node.hasPointerCapture(e.pointerId)) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); fn(p.x, p.y);
  };
};
const text = (svg, x, y, color, s = '', anchor = 'middle', size = 15, weight = 600) =>
  el(svg, 'text', { x, y, fill: color, 'text-anchor': anchor, 'font-size': size, 'font-weight': weight, stroke: C.bg, 'stroke-width': 4, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, s);
const arcPath = (x, y, r, a) => {          // from straight up, clockwise by a degrees (-180..180)
  const q = t => `${x + r * Math.sin(t * RAD)} ${y - r * Math.cos(t * RAD)}`;
  return `M${q(0)}A${r} ${r} 0 0 ${a > 0 ? 1 : 0} ${q(a)}`;
};
const person = (svg, color) => { const g = el(svg, 'g'); el(g, 'path', { d: 'M0 -25L10 -10L-10 -10Z', fill: color }); el(g, 'circle', { r: 14, fill: color, stroke: C.bg, 'stroke-width': 2 }); return g; };
const start = (box, title, hint, h) => {
  el(box, 'p', { class: 'demo-title' }, title); el(box, 'p', { class: 'demo-hint' }, hint);
  return h && el(box, 'svg', { viewBox: `0 0 760 ${h}`, role: 'img', 'aria-label': title });
};

// On a phone, the right part of the drawing goes below the left part
const stack = (svg, side, wide, narrow, move) => {
  const fit = () => { const small = svg.parentNode.clientWidth < 560; svg.setAttribute('viewBox', small ? narrow : wide); svg.classList.toggle('small', small); side.setAttribute('transform', small ? move : ''); };
  addEventListener('resize', fit); fit();
};

const DEMO = {
  // ------------------------------------------------ 1.1 decimal, hexadecimal, binary, bytes in memory
  numbers(box) {
    start(box, 'Try it: one number, four views', 'Type in one of the boxes, or click on the bits.');
    let v = 100;
    const row = el(box, 'div', { class: 'demo-row' }), field = name => { const l = el(row, 'label', { class: 'field' }); el(l, 'span', {}, name); return el(l, 'input', { type: 'text', spellcheck: 'false', autocomplete: 'off' }); };
    const dec = field('decimal'), hex = field('hexadecimal'), bits = el(box, 'div', { class: 'bits' }), mem = el(box, 'p', { class: 'demo-out', 'aria-live': 'polite' });
    const b = [...Array(16)].map((_, i) => { const k = el(bits, 'button', { type: 'button' }); k.onclick = () => { v ^= 1 << (15 - i); show(); }; return k; });
    const show = from => {
      if (from !== dec) dec.value = v;
      if (from !== hex) hex.value = v.toString(16).toUpperCase();
      b.forEach((k, i) => { const on = v >> (15 - i) & 1; k.textContent = on; k.className = on ? 'on' : ''; k.setAttribute('aria-label', `bit ${15 - i}, worth ${1 << (15 - i)}: ${on}`); k.title = 'worth ' + (1 << (15 - i)); });
      const h = v.toString(16).toUpperCase().padStart(8, '0');
      mem.textContent = 'As a 4-byte number in memory: ' + h.match(/../g).reverse().join(' ');
    };
    dec.oninput = () => { if (/^\d+$/.test(dec.value) && +dec.value < 65536) { v = +dec.value; show(dec); } };
    hex.oninput = () => { if (/^(0x)?[0-9a-f]{1,4}$/i.test(hex.value)) { v = parseInt(hex.value, 16); show(hex); } };
    dec.onblur = hex.onblur = () => show();
    show();
  },

  // ------------------------------------------------ 5.6 the yaw to an enemy
  aim(box) {
    const svg = start(box, 'Try it: the yaw to an enemy', 'Drag the red enemy around you, also behind you. You see the map from above, with +y at the top and +x on the left.', 380);
    const X = 270, Y = 190, S = 1.2;
    let dx = 60, dy = 120;
    el(svg, 'line', { x1: X, y1: 14, x2: X, y2: 366, stroke: C.line, 'stroke-width': 1.5 }); el(svg, 'line', { x1: 24, y1: Y, x2: 516, y2: Y, stroke: C.line, 'stroke-width': 1.5 });
    text(svg, X + 18, 22, C.dim, '+y', 'middle', 14, 400); text(svg, 34, Y - 12, C.dim, '+x', 'middle', 14, 400);
    const lx = el(svg, 'line', { stroke: C.red, 'stroke-width': 3 }), ly = el(svg, 'line', { stroke: C.teal, 'stroke-width': 3 }), hyp = el(svg, 'line', { stroke: C.ink, 'stroke-width': 2 });
    const arc = el(svg, 'path', { fill: 'none', stroke: C.orange, 'stroke-width': 3 });
    const tx = text(svg, 0, 0, C.red), ty = text(svg, 0, 0, C.teal), me = person(svg, C.teal), foe = person(svg, C.red);
    const side = el(svg, 'g'), out = ['dx', 'dy', 'atan2(dx, dy)', 'yaw', 'dx / dy', 'atan(dx / dy)'].map((t, i) => { const y = 60 + i * 44 + (i > 3 ? 24 : 0); text(side, 540, y, C.dim, t, 'start', 14, 400); return text(side, 744, y, i === 3 ? C.orange : C.ink, '', 'end', i === 3 ? 20 : 16); });
    const warn = text(side, 540, 340, C.red, '', 'start', 14);
    const ctl = el(box, 'div', { class: 'demo-row' });
    const sx = slider(ctl, 'dx', -200, 200, dx, '', v => { dx = v; show(); }), sy = slider(ctl, 'dy', -140, 140, dy, '', v => { dy = v; show(); });
    const show = () => {
      const ex = X - dx * S, ey = Y - dy * S, a = Math.atan2(dx, dy) / RAD, yaw = (360 - a) % 360;
      put(lx, { x1: X, y1: ey, x2: ex, y2: ey }); put(ly, { x1: X, y1: Y, x2: X, y2: ey }); put(hyp, { x1: X, y1: Y, x2: ex, y2: ey });
      put(arc, { d: arcPath(X, Y, 46, Math.abs(a) > 179.9 ? -179.9 : -a) });
      put(tx, { x: (X + ex) / 2, y: ey + (dy >= 0 ? -19 : 33) }, 'dx = ' + Math.round(dx)); put(ty, { x: X + (dx >= 0 ? 12 : -12), y: (Y + ey) / 2 + 5, 'text-anchor': dx >= 0 ? 'start' : 'end' }, 'dy = ' + Math.round(dy));
      put(me, { transform: `translate(${X} ${Y}) rotate(${-a})` }); put(foe, { transform: `translate(${ex} ${ey}) rotate(${180 - a})` });
      const ratio = dy ? dx / dy : NaN, plain = dy ? Math.atan(ratio) / RAD : NaN;
      [Math.round(dx), Math.round(dy), n1(a), n1(yaw), dy ? ratio.toFixed(2) : 'not possible', dy ? n1(plain) : '-'].forEach((t, i) => { out[i].textContent = t; });
      warn.textContent = dy < 0 ? 'behind you: atan is wrong here' : dy ? '' : 'division by zero';
      sx(dx); sy(dy);
    };
    stack(svg, side, '0 0 760 380', '20 0 500 690', 'translate(-390 350)');
    drag(svg, foe, (x, y) => { dx = clamp((X - x) / S, -200, 200); dy = clamp((Y - y) / S, -140, 140); show(); });
    show();
  },

  // ------------------------------------------------ 5.1 / 5.9 from the world to a pixel
  project(box) {
    const svg = start(box, 'Try it: from the world to a pixel', 'Drag the red enemy, and turn your view with the slider. The grey picture shows what you see.', 360);
    const X = 180, Y = 205, S = .85, W = 340, H = W * 9 / 16, SX = 400, SY = 62, F = 640 / Math.tan(50 * RAD);
    let dx = 60, dy = 120, yaw = 0;
    const cone = el(svg, 'path', { fill: 'var(--tealbg)', stroke: C.teal }), ray = el(svg, 'line', { stroke: C.red, 'stroke-width': 2 });
    const axis = el(svg, 'line', { stroke: C.dim, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });
    const me = person(svg, C.teal), foe = person(svg, C.red);
    const side = el(svg, 'g'); text(svg, X, 20, C.dim, 'from above', 'middle', 14, 400); text(side, SX + W / 2, SY - 16, C.dim, 'your screen, 1280 x 720', 'middle', 14, 400);
    el(side, 'rect', { x: SX, y: SY, width: W, height: H, fill: C.soft, stroke: C.teal, 'stroke-width': 2 });
    const id = 'clip' + Math.random().toString(36).slice(2); el(el(side, 'clipPath', { id }), 'rect', { x: SX, y: SY, width: W, height: H });
    const inside = el(side, 'g', { 'clip-path': `url(#${id})` });
    el(inside, 'rect', { x: SX, y: SY + H / 2, width: W, height: H / 2, fill: C.line, 'fill-opacity': .6 });
    const body = el(inside, 'rect', { fill: C.red, rx: 3 }), head = el(inside, 'circle', { fill: C.red });
    el(side, 'path', { d: `M${SX + W / 2 - 8} ${SY + H / 2}h16M${SX + W / 2} ${SY + H / 2 - 8}v16`, stroke: C.ink, 'stroke-width': 2 });
    const l = [0, 1, 2].map(i => text(side, SX, SY + H + 30 + i * 26, i === 2 ? C.orange : C.ink, '', 'start', 15));
    const ctl = el(box, 'div', { class: 'demo-row' });
    const sw = slider(ctl, 'yaw', 0, 359, yaw, '°', v => { yaw = v; show(); }), sx = slider(ctl, 'dx', -180, 180, dx, '', v => { dx = v; show(); }), sy = slider(ctl, 'dy', -160, 200, dy, '', v => { dy = v; show(); });
    const show = () => {
      const s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD);
      const forward = -s * dx + c * dy, right = -c * dx - s * dy;      // yaw 0 looks along +y, 90 along -x
      const p = (f, r) => [X + (s * f + c * r) * S, Y - (c * f - s * r) * S];
      const R = 180, t = Math.tan(50 * RAD) * R, ex = X - dx * S, ey = Y - dy * S;
      put(cone, { d: `M${p(0, 0)}L${p(R * .8, -t * .8)}L${p(R * .8, t * .8)}Z` });
      const tip = p(R * .8, 0); put(axis, { x1: X, y1: Y, x2: tip[0], y2: tip[1] });
      put(ray, { x1: X, y1: Y, x2: ex, y2: ey }); put(me, { transform: `translate(${X} ${Y}) rotate(${yaw})` });
      put(foe, { transform: `translate(${ex} ${ey}) rotate(${180 - Math.atan2(dx, dy) / RAD})` });
      const seen = forward > 4, px = 640 + right / forward * F, k = W / 1280, size = seen ? F / forward : 0;
      body.style.display = head.style.display = seen ? '' : 'none';
      if (seen) {
        const cx = SX + px * k, top = SY + H / 2, u = size * k;          // eyes at the height of the horizon, feet 14 lower
        put(body, { x: cx - 3.2 * u, y: top + 1.5 * u, width: 6.4 * u, height: 12.5 * u }); put(head, { cx, cy: top - .5 * u, r: 2.4 * u });
      }
      l[0].textContent = `forward = ${Math.round(forward)}, to the right = ${Math.round(right)}`;
      l[1].textContent = seen ? `${Math.round(right)} / ${Math.round(forward)} * 537 = ${n1(right / forward * F)} pixels from the middle` : 'forward is not positive: the enemy is behind you';
      l[2].textContent = !seen ? 'draw nothing' : px < 0 || px > 1280 ? `x = ${Math.round(px)}: outside the screen` : `x = 640 ${right < 0 ? '-' : '+'} ${n1(Math.abs(right / forward * F))} = ${n1(px)}`;
      l[2].setAttribute('fill', seen ? C.orange : C.red);
      sw(yaw); sx(dx); sy(dy);
    };
    stack(svg, side, '0 0 760 360', '0 0 360 660', 'translate(-390 300)');
    drag(svg, foe, (x, y) => { dx = clamp((X - x) / S, -180, 180); dy = clamp((Y - y) / S, -160, 200); show(); });
    show();
  }
};
for (const box of document.querySelectorAll('.demo')) DEMO[box.dataset.demo]?.(box);
}
