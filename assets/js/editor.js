const startBtn = document.getElementById('start-btn');
const exitBtn = document.getElementById('exit-btn');
const suggestionList = document.getElementById('suggestions');

function show(id) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active');
  });
  document.getElementById(id).classList.add('active');
    if (id === 'editor') fitCanvas();
}
startBtn.addEventListener('click', () => {
  undoStack.length = 0;
  redoStack.length = 0;
  generate();
  renderCanvas();
  renderInspector();
  show('editor');
});

exitBtn.addEventListener('click', () => show('start'));

const templates = [
  [
    { id: 'h1', type: 'headline', text: 'Youth Camp registration', x: 40, y: 60, width: 300, size: 22, color: '#4b3f3b', bg: '', align: 'left', weight: 700 },
    { id: 'h2', type: 'subhead', text: 'Sign up for an adventure with friends!', x: 40, y: 120, width: 300, size: 28, color: '#4b3f3b', bg: '', align: 'left', weight: 600 },
    { id: 'body', type: 'body', text: 'Join us this summer for Faith, Fellowship and Fun!', x: 40, y: 180, width: 300, size: 14, color: '#E5D3DB', bg: '', align: 'left', weight: 400 },
    { id: 'input', type: 'input', text: 'Full name', x: 40, y: 260, width: 300, size: 16, color: '#4b3f3b', bg: '#ffffff', align: 'left', weight: 400 },
    { id: 'button', type: 'button', text: 'Register', x: 40, y: 320, width: 160, size: 14, color: '#ffffff', bg: '#8ccfd6', align: 'center', weight: 600 },
    { id: 'caption', type: 'caption', text: 'Free for youth under 13.', x: 40, y: 380, width: 300, size: 12, color: '#cbbcb7', bg: '', align: 'left', weight: 400 }
  ],
  [
    { id: 'h1', type: 'headline', text: 'Design Student Association', x: 40, y: 60, width: 300, size: 24, color: '#4b3f3b', bg: '', align: 'left', weight: 700 },
    { id: 'h2', type: 'subhead', text: 'A place for community and growth.', x: 40, y: 120, width: 300, size: 26, color: '#4b3f3b', bg: '', align: 'left', weight: 600 },
    { id: 'body', type: 'body', text: 'Register to be a member of our design community and gain access to exclusive events and resources.', x: 40, y: 180, width: 300, size: 16, color: '#cbbcb7', bg: '', align: 'left', weight: 400 },
    { id: 'input', type: 'input', text: 'Email address', x: 40, y: 260, width: 300, size: 16, color: '#4b3f3b', bg: '#ffffff', align: 'left', weight: 400 },
    { id: 'button', type: 'button', text: 'Register', x: 40, y: 320, width: 160, size: 14, color: '#ffffff', bg: '#8ccfd6', align: 'center', weight: 600 },
    { id: 'caption', type: 'caption', text: 'Club fees apply.', x: 40, y: 380, width: 300, size: 14, color: '#E5D3DB', bg: '', align: 'left', weight: 400 }
  ],
  [
    { id: 'h1', type: 'headline', text: "Mama's Soul Food", x: 40, y: 60, width: 300, size: 20, color: '#4b3f3b', bg: '', align: 'left', weight: 700 },
    { id: 'h2', type: 'subhead', text: 'Catering Service Request.', x: 40, y: 120, width: 300, size: 24, color: '#4b3f3b', bg: '', align: 'left', weight: 600 },
    { id: 'body', type: 'body', text: 'Skip the cooking! Let us handle it for you.', x: 40, y: 180, width: 300, size: 14, color: '#cbbcb7', bg: '', align: 'left', weight: 400 },
    { id: 'body2', type: 'body', text: 'Schedule a call with us to discuss your catering needs and we will provide you with a quote.', x: 40, y: 230, width: 300, size: 14, color: '#4b3f3b', bg: '', align: 'left', weight: 400 },
    { id: 'input', type: 'input', text: 'Name and Email', x: 40, y: 310, width: 300, size: 16, color: '#4b3f3b', bg: '#ffffff', align: 'left', weight: 400 },
    { id: 'button', type: 'button', text: 'Book Call', x: 40, y: 370, width: 160, size: 14, color: '#ffffff', bg: '#8ccfd6', align: 'center', weight: 600 },
    { id: 'caption', type: 'caption', text: 'A member of our team will reach out to you within two business days.', x: 40, y: 430, width: 300, size: 12, color: '#cbbcb7', bg: '', align: 'left', weight: 400 }
  ]
];

let state = { 
  canvasBg: '#f5f3ee',
  elements: []
};

let startLayout = [];

function generate() {
  selectedId = null;
  const index = Math.floor(Math.random() * templates.length);
  const copy = JSON.parse(JSON.stringify(templates[index]));

  copy.forEach(el => {
    el.x = Math.floor(Math.random() * (560 - el.width));
    el.y = Math.floor(Math.random() * 600);
  });

  state.elements = copy;
    startLayout = JSON.parse(JSON.stringify(copy));
}

const undoStack = [];
const redoStack = [];
let lastInspectorSave = 0;

function snapshot() {
  return JSON.parse(JSON.stringify(state));
}

function record() {
  undoStack.push(snapshot());
  if (undoStack.length > 100) undoStack.shift();
  redoStack.length = 0;
}

function restore(saved) {
  state = saved;
  if (!state.elements.find(el => el.id === selectedId)) {
    selectedId = null;
  }
  renderCanvas();
  renderInspector();
}

function undo() {
  if (undoStack.length === 0) return;
  redoStack.push(snapshot());
  restore(undoStack.pop());
}

function redo() {
  if (redoStack.length === 0) return;
  undoStack.push(snapshot());
  restore(redoStack.pop());
}

document.getElementById('undo-btn').addEventListener('click', undo);
document.getElementById('redo-btn').addEventListener('click', redo);

document.addEventListener('keydown', e => {
  if (!e.ctrlKey) return;

  const key = e.key.toLowerCase();
  if (key === 'z') {
    e.preventDefault();
    undo();
  }
  if (key === 'y') {
    e.preventDefault();
    redo();
  }
});

const inspector = document.getElementById('inspector');

function renderInspector() {
  const el = state.elements.find(item => item.id === selectedId);

  if (!el) {
    inspector.innerHTML = `
      <p>Select an element to edit it, or change the canvas colour below.</p>
      <label>Canvas colour <input type="color" data-prop="canvasBg" value="${state.canvasBg}"></label>
    `;
    return;
  }

  inspector.innerHTML = `
    <label>Size <input type="range" min="12" max="72" data-prop="size" value="${el.size}"></label>
    <label>Width <input type="range" min="80" max="560" data-prop="width" value="${el.width}"></label>
    <label>Text colour <input type="color" data-prop="color" value="${el.color}"></label>
    <label>Background <input type="color" data-prop="bg" value="${el.bg || '#ffffff'}"></label>
    <label>Align
      <select data-prop="align">
        <option value="left">Left</option>
        <option value="center">Centre</option>
        <option value="right">Right</option>
      </select>
    </label>
  `;

  inspector.querySelector('select').value = el.align; 
}

inspector.addEventListener('input', e => {
  const prop = e.target.dataset.prop;

  if (prop === 'canvasBg') {
    state.canvasBg = e.target.value;
    renderCanvas();
    return;
  }

  const el = state.elements.find(item => item.id === selectedId);
  if (!el) return;

  const now = Date.now();
  if (now - lastInspectorSave > 500) record();
  lastInspectorSave = now;

  el[prop] = e.target.type === 'range' ? Number(e.target.value) : e.target.value;
  renderCanvas();
});

const scoreNumber = document.getElementById('score-number');
const barFill = document.getElementById('bar-fill');
const scoreHint = document.getElementById('score-hint');
const saveBtn = document.getElementById('save-btn');

function renderScore() {
  const result = evaluate(state); 
    suggestionList.innerHTML = '';

  result.checks.forEach(check => {
    if (!check.pass) {
      const li = document.createElement('li');
      li.textContent = check.label;
      suggestionList.appendChild(li);
    }
  });

  if (suggestionList.children.length === 0) {
    suggestionList.innerHTML = '<li>Nice work! Your design passes!</li>';
  }
  scoreNumber.textContent = result.total;
  barFill.style.width = result.total + '%';
  saveBtn.disabled = result.total < PASS;

  if (result.total >= PASS) {
    scoreHint.textContent = 'Nice work. You can save now.';
  } else 
    scoreHint.textContent = 'So close! You need ' + PASS + '% to save.';
  }

  const savedDesigns = [];
const modal = document.getElementById('modal');

saveBtn.addEventListener('click', () => {
  savedDesigns.push(JSON.parse(JSON.stringify(state)));
  drawElements(document.getElementById('before-board'), startLayout, state.canvasBg);
  drawElements(document.getElementById('after-board'), state.elements, state.canvasBg);
  modal.showModal();
});

document.getElementById('keep-btn').addEventListener('click', () => {
  modal.close();
});

document.getElementById('new-btn').addEventListener('click', () => {
  modal.close();
  undoStack.length = 0;
  redoStack.length = 0;
  generate();
  renderCanvas();
  renderInspector();
});

document.getElementById('home-btn').addEventListener('click', () => {
  modal.close();
  show('start');
}); 

