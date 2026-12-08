const ORDER = ['h1','h2','body','input','button','caption'];
const LABELS = {h1:'Headline',h2:'Subheading',body:'Body text',input:'Input field',button:'Button',caption:'Caption'};
const PRINCIPLES = {align:'Alignment & Spacing',hier:'Hierarchy',contrast:'Contrast',access:'Accessibility'};
const SCALE = [8,16,24,32,40,48,56,64];
const PASS = 80;
const CANVAS_W = 560, CANVAS_H = 640;
const HISTORY_LIMIT = 100;
const DEFAULT_W = {h1:480,h2:480,body:480,input:320,button:220,caption:480};
const BASE_Y = {h1:28,h2:84,body:140,input:262,button:372,caption:432};
const TEMPLATES = [
  {h1:'Design Student Association', h2:'A place for community and growth.', 
    body:'Register to be a member of our design community and gain access to exclusive events and resources.', 
    input:'Email address', placeholder:'you@example.com', button:'Register',
     caption:'Club fees apply.'},

  {h1:'Youth Camp registration', h2:'Sign up for an adventure with friends!', 
    body:'Join us this summer for an unforgettable experience with your friends from Church!', 
    input:'Full name', placeholder:'Tochi Kanayo', button:'Register',
     caption:'Free for youth under 13.'},

  {h1:'Mama\'s Soul food ', h2:'Catering Service Request.',
     body:'Skip the cooking! Let us handle it for you. ', 
     body: 'Schedule a call with us to discuss your catering needs and we will provide you with a quote.',
     input:'Name and Email', placeholder:'e.g. Eliana Torres, 12/20/2026', button:'Book Call', caption:'A member of our team will reach out to you within 24 hours to confirm your request.'},
];

let s = null, original = null, selectedId = null, lastTemplate = -1, savedCount = 0;
let heights = {};         
let undoStack = [], redoStack = [], inTxn = false, txnTimer = null;

const $ = sel => document.querySelector(sel);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const snap8 = v => Math.round(v / 8) * 8;

function generate(){
  let t;
  do { t = Math.floor(Math.random() * TEMPLATES.length); } while (t === lastTemplate && TEMPLATES.length > 1);
  lastTemplate = t;
  const tx = TEMPLATES[t];
  const sizes = {h1:pick([14,15,16]), h2:pick([14,15,16]), body:pick([12,13,14]), input:14, button:14, caption:pick([10,11,12])};
  const els = {};
  ORDER.forEach(k => {
    els[k] = {
      id: k,
      text: k === 'input' ? tx.input : tx[k],
      placeholder: tx.placeholder,
      size: sizes[k],
      weight: k === 'h1' ? 400 : pick([400,500]),
      lh: pick([1.0,1.2,1.3]),
      color: pick(['#9ca3af','#b0b6c2','#c4c9d2','#6b7280']),
      bg: k === 'button' ? '#e5e7eb' : null,
      align: pick(['left','center','right']),
      x: pick([0,8,16,24]),
      y: BASE_Y[k] + pick([0,6,10,14]),
      w: DEFAULT_W[k],
      minH: k === 'button' ? pick([28,30,32]) : 40,
      label: false
    };
  });
  return {tIndex: t, canvasBg: pick(['#ffffff','#f3f4f6','#fff7ed']), els};
}

function luminance(hex){
  const n = parseInt(hex.slice(1), 16);
  const c = [(n>>16)&255, (n>>8)&255, n&255].map(v => {
    v /= 255;
    return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4);
  });
  return 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2];
}
function contrast(a, b){
  const l1 = luminance(a), l2 = luminance(b);
  const hi = Math.max(l1,l2), lo = Math.min(l1,l2);
  return (hi + 0.05) / (lo + 0.05);
}

const blockH = k => Math.ceil((heights[k] || 40) / 8) * 8;

function evaluate(st){
  const E = st.els, h1 = E.h1, h2 = E.h2, body = E.body, cap = E.caption, btn = E.button, inp = E.input;
  const checks = [];
  const add = (p, label, ok) => checks.push({p, label, ok: !!ok});

  ORDER.forEach(k => {
    const el = E[k], name = LABELS[k];
    add('align', `${name} left edge does not match the headline`, el.x === h1.x);
    add('align', `${name} alignment differs from the headline`, el.align === h1.align);
  });
  const stack = ORDER.map(k => E[k]).sort((a, b) => a.y - b.y);
  for (let i = 0; i < stack.length - 1; i++){
    const a = stack[i], b = stack[i + 1];
    const gap = b.y - (a.y + blockH(a.id));
    add('align', `Gap between ${LABELS[a.id]} and ${LABELS[b.id]} is not on the 8px scale`, SCALE.includes(gap));
  }

  add('hier', 'Headline must be the largest text', h1.size > h2.size && h1.size > body.size);
  add('hier', 'Subheading should sit between headline and body size', h2.size > body.size && h2.size < h1.size);
  add('hier', 'Headline should be at least 1.5× body size', h1.size >= 1.5 * body.size);
  const TEXT_ELEMENTS = ['h1', 'h2', 'body', 'input', 'button', 'caption'];

TEXT_ELEMENTS.forEach(name => {
  const el = E[name];

  const background = el.bg || st.canvasBg;

  const isLargeHeading = name === 'h1' && el.size >= 24;
  const ratioNeeded = isLargeHeading ? 3 : 4.5;

  const actualRatio = contrast(el.color, background);
  add(
    'contrast',
    `${LABELS[name]} text has contrast ${actualRatio.toFixed(1)}:1 (needs ${ratioNeeded}:1)`,
    actualRatio >= ratioNeeded
  );
});
    add('contrast', `${LABELS[k]} text has contrast ${ratio.toFixed(1)}:1 (needs ${need}:1)`, ratio >= need);
  });

  add('access', 'Body text should be at least 16px', body.size >= 16);
  add('access', 'Caption should be at least 14px', cap.size >= 14);
  add('access', 'Body line height should be 1.5 or higher', body.lh >= 1.5);
  add('access', 'Button tap target should be at least 44px', btn.minH >= 44);
  add('access', 'Input field needs a visible label', inp.label === true);

  const out = {}; let sum = 0;
  Object.keys(PRINCIPLES).forEach(p => {
    const list = checks.filter(c => c.p === p);
    const pct = Math.round(list.filter(c => c.ok).length / list.length * 100);
    out[p] = {pct, hints: [...new Set(list.filter(c => !c.ok).map(c => c.label))].slice(0, 3)};
    sum += pct;
  });
  out.total = Math.round(sum / 4);
  return out;
}

function record(){
  if (!inTxn){
    undoStack.push(clone(s));
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack = [];
  }
  inTxn = true;
  clearTimeout(txnTimer);
  txnTimer = setTimeout(() => { inTxn = false; }, 400);
}
function restore(state){
  inTxn = false;
  clearTimeout(txnTimer);
  s = state;
  $('#p-canvasBg').value = s.canvasBg;
  $('#canvas-hex').textContent = s.canvasBg;
  renderChips();
  renderControls();
  update();
}
function undo(){
  if (!undoStack.length) return;
  redoStack.push(clone(s));
  restore(undoStack.pop());
}
function redo(){
  if (!redoStack.length) return;
  undoStack.push(clone(s));
  restore(redoStack.pop());
}
function updateHistoryButtons(){
  $('#undo-btn').disabled = !undoStack.length;
  $('#redo-btn').disabled = !redoStack.length;
}

function elHTML(el){
  const wrap = `left:${el.x}px;top:${el.y}px;width:${el.w}px;text-align:${el.align}`;
  const base = `font-size:${el.size}px;font-weight:${el.weight};color:${el.color};line-height:${el.lh};` + (el.bg ? `background-color:${el.bg};` : '');
  const sel = el.id === selectedId ? ' selected' : '';
  let inner;
  if (el.id === 'input'){
    const lab = el.label ? `<span class="field-label">${el.text}</span>` : '';
    inner = `${lab}<span class="field" style="${base}min-height:${el.minH}px;">${el.placeholder}</span>`;
  } else if (el.id === 'button'){
    inner = `<span class="inner btnlike" style="${base}min-height:${el.minH}px;">${el.text}</span>`;
  } else {
    inner = `<span class="inner" style="${base}">${el.text}</span>`;
  }
  const handle = el.id === selectedId ? '<span class="resize-handle" title="Drag to resize"></span>' : '';
  return `<div class="el${sel}" data-id="${el.id}" role="button" tabindex="0" aria-label="${LABELS[el.id]}" style="${wrap}">${inner}${handle}</div>`;
}

function renderCanvas(){
  const c = $('#canvas');
  c.style.background = s.canvasBg;
  c.innerHTML = ORDER.map(k => elHTML(s.els[k])).join('');
  ORDER.forEach(k => {
    const node = c.querySelector(`.el[data-id="${k}"]`);
    heights[k] = node ? node.offsetHeight : 40;
  });
}

function renderScore(){
  const r = evaluate(s);
  const t = r.total;
  $('#score-num').textContent = t + '%';
  $('#bar').setAttribute('aria-valuenow', t);
  const fill = $('#bar-fill');
  fill.style.width = t + '%';
  fill.style.background = t >= PASS ? 'var(--good)' : t >= 50 ? 'var(--mid)' : 'var(--bad)';
  $('#scorecard').innerHTML = Object.keys(PRINCIPLES).map(p => {
    const {pct, hints} = r[p];
    const tip = hints.length
      ? `<ul class="hints">${hints.map(h => `<li>${h}</li>`).join('')}</ul>`
      : `<p class="hints">All checks passed.</p>`;
    return `<div class="principle"><div class="principle-head"><span>${PRINCIPLES[p]}</span><span>${pct}%</span></div><div class="mini"><div style="width:${pct}%"></div></div>${tip}</div>`;
  }).join('');
  $('#save-btn').disabled = t < PASS;
  $('#save-hint').textContent = t >= PASS
    ? 'Ready to save.'
    : `Reach ${PASS}% to unlock saving (${PASS - t} points to go).`;
}

function renderChips(){
  $('#chips').innerHTML = ORDER.map(k =>
    `<button class="chip" type="button" data-pick="${k}" aria-pressed="${k === selectedId}">${LABELS[k]}</button>`
  ).join('');
}

function rangeCtl(prop, name, min, max, step, val, unit){
  return `<div class="ctl"><label for="p-${prop}">${name} <output id="o-${prop}">${val}${unit}</output></label>
    <input type="range" id="p-${prop}" data-prop="${prop}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
}
function selectCtl(prop, name, opts, val){
  return `<div class="ctl"><label for="p-${prop}">${name}</label>
    <select id="p-${prop}" data-prop="${prop}">${opts.map(([v,t]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
}
function colorCtl(prop, name, val){
  return `<div class="ctl"><label for="p-${prop}">${name}</label>
    <input type="color" id="p-${prop}" data-prop="${prop}" value="${val}"></div>`;
}

function renderControls(){
  const box = $('#controls');
  if (!selectedId){
    box.innerHTML = '<p class="empty">Select an element on the canvas to edit it.</p>';
    return;
  }
  const el = s.els[selectedId];
  let h = `<h3 style="margin:0 0 12px;font-size:16px">${LABELS[selectedId]}</h3>`;
  h += rangeCtl('x', 'Left (X)', 0, CANVAS_W, 1, el.x, 'px');
  h += rangeCtl('y', 'Top (Y)', 0, CANVAS_H - 40, 1, el.y, 'px');
  h += rangeCtl('w', 'Width', 120, CANVAS_W, 1, el.w, 'px');
  h += rangeCtl('size', 'Font size', 10, 44, 1, el.size, 'px');
  h += selectCtl('weight', 'Weight', [[400,'Regular'],[500,'Medium'],[600,'Semibold'],[700,'Bold']], el.weight);
  h += rangeCtl('lh', 'Line height', 1, 2, 0.1, el.lh.toFixed(1), '');
  h += colorCtl('color', 'Text colour', el.color);
  h += colorCtl('bg', 'Background colour', el.bg || s.canvasBg);
  h += `<div class="ctl"><button class="btn" type="button" data-action="clearbg">Remove background</button></div>`;
  h += selectCtl('align', 'Alignment', [['left','Left'],['center','Center'],['right','Right']], el.align);
  if (selectedId === 'button' || selectedId === 'input'){
    h += rangeCtl('minH', 'Minimum height', 24, 64, 1, el.minH, 'px');
  }
  if (selectedId === 'input'){
    h += `<div class="ctl"><label class="check"><input type="checkbox" data-prop="label" ${el.label ? 'checked' : ''}> Show visible label</label></div>`;
  }
  h += `<div class="ctl"><button class="btn" type="button" data-action="snap">Snap position to 8px grid</button></div>`;
  h += `<div class="ctl"><button class="btn" type="button" data-action="align">Match headline's left edge and alignment</button></div>`;
  box.innerHTML = h;
}

function update(){
  renderCanvas();
  renderScore();
  updateHistoryButtons();
}

function pickElement(id){
  selectedId = id;
  update();
  renderChips();
  renderControls();
}

function loadState(state){
  s = state;
  selectedId = null;
  $('#p-canvasBg').value = s.canvasBg;
  $('#canvas-hex').textContent = s.canvasBg;
  renderChips();
  renderControls();
  update();
}

function newInterface(){
  const st = generate();
  original = clone(st);
  undoStack = [];
  redoStack = [];
  inTxn = false;
  loadState(st);
}

let scale = 1;
function fitCanvas(){
  const wrap = $('#canvas-wrap');
  if (!wrap || !wrap.clientWidth) return;
  scale = Math.min(1, wrap.clientWidth / CANVAS_W);
  $('#canvas').style.transform = `translateX(-50%) scale(${scale})`;
  wrap.style.height = (CANVAS_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);

function show(id){
  document.querySelectorAll('.screen').forEach(x => x.classList.toggle('active', x.id === id));
  window.scrollTo(0, 0);
  if (id === 'editor') fitCanvas();
}

function refreshStart(){
  $('#saved-count').textContent = 'Saved designs this session: ' + savedCount;
}

$('#start-btn').addEventListener('click', () => { show('editor'); newInterface(); });
$('#exit-btn').addEventListener('click', () => { show('start'); refreshStart(); });
$('#reset-btn').addEventListener('click', () => { record(); loadState(clone(original)); });
$('#undo-btn').addEventListener('click', undo);
$('#redo-btn').addEventListener('click', redo);

$('#canvas').addEventListener('click', e => {
  const el = e.target.closest('.el');
  if (el) pickElement(el.dataset.id);
});
$('#canvas').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('el')){
    e.preventDefault();
    const id = e.target.dataset.id;
    pickElement(id);
    const again = document.querySelector(`#canvas .el[data-id="${id}"]`);
    if (again) again.focus();
  }
});
$('#chips').addEventListener('click', e => {
  const b = e.target.closest('[data-pick]');
  if (b) pickElement(b.dataset.pick);
});

let drag = null;
let resize = null;
$('#canvas').addEventListener('pointerdown', e => {
  if (e.target.classList.contains('resize-handle')){
    e.preventDefault();
    const cur = s.els[selectedId];
    resize = {id: selectedId, node: e.target.closest('.el'), x: e.clientX, y: e.clientY, w: cur.w, h: cur.minH, size: cur.size, moved: false};
    return;
  }
  const node = e.target.closest('.el');
  if (!node) return;
  e.preventDefault();
  const el = s.els[node.dataset.id];
  drag = {id: node.dataset.id, node, x: e.clientX, y: e.clientY, ex: el.x, ey: el.y, moved: false};
});
window.addEventListener('pointermove', e => {
  if (resize){
    const dx = (e.clientX - resize.x) / scale, dy = (e.clientY - resize.y) / scale;
    if (!resize.moved && Math.hypot(dx, dy) < 4) return;
    if (!resize.moved) record();
    resize.moved = true;
    const el = s.els[resize.id];
    if (el.id === 'button' || el.id === 'input'){
      el.w = clamp(Math.round(resize.w + dx), 120, CANVAS_W - el.x);
      resize.node.style.width = el.w + 'px';
      el.minH = clamp(Math.round(resize.h + dy), 24, 64);
      const box = resize.node.querySelector('.inner, .field');
      if (box) box.style.minHeight = el.minH + 'px';
    } else {
      // Text: dragging the corner scales the font size
      el.size = clamp(Math.round(resize.size + (dx + dy) / 6), 10, 44);
      const txt = resize.node.querySelector('.inner');
      if (txt) txt.style.fontSize = el.size + 'px';
    }
    renderScore();
    return;
  }
  if (!drag) return;
  const dx = (e.clientX - drag.x) / scale, dy = (e.clientY - drag.y) / scale;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  if (!drag.moved) record();
  drag.moved = true;
  const el = s.els[drag.id];
  el.x = clamp(Math.round(drag.ex + dx), 0, CANVAS_W - el.w);
  el.y = clamp(Math.round(drag.ey + dy), 0, CANVAS_H - 40);
  drag.node.style.left = el.x + 'px';
  drag.node.style.top = el.y + 'px';
  renderScore();
});
window.addEventListener('pointerup', () => {
  if (resize){
    const r = resize;
    resize = null;
    if (r.moved) pickElement(r.id);
    return;
  }
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.moved) pickElement(d.id);
});


$('#controls').addEventListener('input', e => {
  const t = e.target;
  const p = t.dataset.prop;
  if (!p || !selectedId) return;
  record();
  const el = s.els[selectedId];
  let v;
  if (t.type === 'checkbox') v = t.checked;
  else if (t.type === 'range') v = parseFloat(t.value);
  else v = t.value;
  if (p === 'weight') v = parseInt(v, 10);
  el[p] = v;
  if (t.type === 'range'){
    const o = document.getElementById('o-' + p);
    if (o) o.textContent = (p === 'lh' ? Number(v).toFixed(1) : v) + (t.dataset.unit || '');
  }
  update();
});

$('#controls').addEventListener('click', e => {
  const a = e.target.closest('[data-action]');
  if (!a || !selectedId) return;
  record();
  const el = s.els[selectedId];
  const act = a.dataset.action;
  if (act === 'clearbg') el.bg = null;
  if (act === 'snap'){ el.x = snap8(el.x); el.y = snap8(el.y); }
  if (act === 'align'){ el.x = s.els.h1.x; el.align = s.els.h1.align; }
  renderControls();
  update();
});

$('#p-canvasBg').addEventListener('input', e => {
  record();
  s.canvasBg = e.target.value;
  $('#canvas-hex').textContent = s.canvasBg;
  update();
});

document.addEventListener('keydown', e => {
  if (!$('#editor').classList.contains('active')) return;
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey){ e.preventDefault(); undo(); }
  else if (k === 'y' || (k === 'z' && e.shiftKey)){ e.preventDefault(); redo(); }
});

let savedDesigns = [];
$('#save-btn').addEventListener('click', () => {
  const r = evaluate(s);
  if (r.total < PASS) return;
  savedCount++;
  savedDesigns.push({score: r.total, design: clone(s)});
  $('#m-score').textContent = r.total + '%';
  $('#modal').hidden = false;
  $('#m-continue').focus();
});
$('#m-continue').addEventListener('click', () => { $('#modal').hidden = true; });
$('#m-new').addEventListener('click', () => { $('#modal').hidden = true; newInterface(); });
$('#m-close').addEventListener('click', () => { $('#modal').hidden = true; show('start'); refreshStart(); });

refreshStart();