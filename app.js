{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};

// theme
$('#theme').onclick = () => {
  const now = root.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  store.set('theme', root.dataset.theme = now === 'dark' ? 'light' : 'dark');
};

// chapter list on small screens
const menu = $('#menu'), open = on => { document.body.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); };
menu.onclick = () => open(!document.body.classList.contains('open'));
document.addEventListener('click', e => { if (document.body.classList.contains('open') && !e.target.closest('#nav,#menu')) open(false); });
const cur = $('#nav [aria-current]');
if (cur) $('#nav').scrollTop = cur.offsetTop - 200;

// lessons marked as done
let done; try { done = new Set(JSON.parse(store.get('done') || '[]')); } catch { done = new Set(); }
const paint = () => {
  for (const a of $$('a[data-lesson]')) a.classList.toggle('isdone', done.has(a.dataset.lesson));
  const b = $('#done');
  if (b) { const on = done.has(b.dataset.lesson); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Done' : 'Mark this lesson as done'; }
  const r = $('#resume'), next = $$('.chapter a[data-lesson]').find(a => !done.has(a.dataset.lesson));
  if (r && next && done.size) { r.href = next.getAttribute('href'); r.textContent = 'Continue with lesson ' + next.querySelector('b').textContent; }
};
if ($('#done')) $('#done').onclick = e => {
  const id = e.currentTarget.dataset.lesson;
  done.has(id) ? done.delete(id) : done.add(id);
  store.set('done', JSON.stringify([...done])); paint();
};
paint();

// copy buttons
for (const b of $$('.copy')) b.onclick = async () => {
  const text = b.closest('.code').querySelector('code').textContent;
  try { await navigator.clipboard.writeText(text); }
  catch {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500);
};

// pictures
const box = $('#box');
for (const z of $$('.zoom')) z.onclick = () => {
  const a = z.querySelector('img'), b = box.querySelector('img');
  b.src = a.src; b.alt = a.alt; box.showModal();
};
box.querySelector('button').onclick = () => box.close();

// progress bar and current section
const links = $$('aside a'), heads = links.map(a => document.getElementById(a.hash.slice(1)));
const onScroll = () => {
  const max = root.scrollHeight - innerHeight;
  if (document.body.classList.contains('lesson')) $('#progress').style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  let i = heads.findLastIndex(h => h && h.getBoundingClientRect().top < 130);
  links.forEach((a, n) => a.classList.toggle('on', n === i));
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// search
const q = $('#q'), hits = $('#hits'), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let sel = -1;
const search = () => {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean); sel = -1;
  if (!words.length) { hits.hidden = true; return; }
  const found = (window.SEARCH || []).map(([file, page, id, head, text]) => {
    const t = text.toLowerCase(), h = (page + ' ' + head).toLowerCase();
    if (!words.every(w => t.includes(w) || h.includes(w))) return null;
    const at = Math.max(0, Math.min(...words.map(w => t.indexOf(w)).filter(n => n >= 0), t.length) - 45);
    return { file, page, id, head, bit: text.slice(at, at + 150), score: words.filter(w => h.includes(w)).length };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 12);
  const re = new RegExp('(' + words.map(w => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  hits.innerHTML = found.map(f => `<a href="${f.file}${f.id ? '#' + f.id : ''}"><b>${esc(f.head || f.page)}</b><small>${f.head ? esc(f.page) + '. ' : ''}${esc(f.bit).replace(re, '<mark>$1</mark>')}</small></a>`).join('')
    || '<p>Nothing found. Try one word, such as "breakpoint" or "gold".</p>';
  hits.hidden = false;
};
q.oninput = search; q.onfocus = search;
q.onkeydown = e => {
  const a = [...hits.querySelectorAll('a')];
  if (e.key === 'Escape') { q.value = ''; search(); q.blur(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!a.length) return;
    sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length;
    a.forEach((x, i) => x.classList.toggle('on', i === sel)); a[sel].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && a.length) a[Math.max(0, sel)].click();
};
hits.onclick = e => { if (e.target.closest('a')) hits.hidden = true; };
document.addEventListener('click', e => { if (!e.target.closest('.find')) hits.hidden = true; });
document.addEventListener('keydown', e => {
  if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
  if (e.key === 'Escape') open(false);
});
}
