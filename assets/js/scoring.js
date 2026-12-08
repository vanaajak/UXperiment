const ORDER = ['h1','h2','body','input','button','caption'];
const LABELS = {h1:'Headline',h2:'Subheading',body:'Body text',input:'Input field',button:'Button',caption:'Caption'};
const PRINCIPLES = {align:'Alignment & Spacing',hier:'Hierarchy',contrast:'Contrast',access:'Accessibility'};
const SCALE = [8,16,24,32,40,48,56,64];
const PASS = 80;
const CANVAS_W = 560, CANVAS_H = 640;

const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const snap8 = v => Math.round(v / 8) * 8;

// Color contrast guide from the WCAG
function toLinear(channel){
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance(hex){
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}
function contrast(a, b){
  const brighter = Math.max(luminance(a), luminance(b));
  const darker = Math.min(luminance(a), luminance(b));
  return (brighter + 0.05) / (darker + 0.05);

function evaluate(st){
  const E = st.els, h1 = E.h1, h2 = E.h2, body = E.body, cap = E.caption, btn = E.button, inp = E.input;
  const checks = [];
  const add = (p, label, ok) => checks.push({p, label, ok: !!ok});
const blockH = k => Math.ceil((heights[k] || 40) / 8) * 8;

  // Alignment & Spacing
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

  // Hierarchy
  add('hier', 'Headline must be the largest text', h1.size > h2.size && h1.size > body.size);
  add('hier', 'Subheading should sit between headline and body size', h2.size > body.size && h2.size < h1.size);
  add('hier', 'Headline should be at least 1.5× body size', h1.size >= 1.5 * body.size);
  add('hier', 'Headline needs 28px+ and weight 600+', h1.size >= 28 && h1.weight >= 600);

  // Contrast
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

  // Accessibility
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