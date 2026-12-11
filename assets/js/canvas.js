let selectedId = null;
let drag = null;
let resizing = null;
let scale = 1;

const canvas = document.getElementById('canvas');

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Shrinks the canvas to fit the screen. The canvas is always 560px wide in the code.
function fitCanvas() {
  const stage = document.querySelector('.stage');
  if (stage.clientWidth === 0) return;

  scale = Math.min(1, stage.clientWidth / 560);
  canvas.style.transformOrigin = 'top left';
  canvas.style.transform = 'scale(' + scale + ')';
  stage.style.height = 640 * scale + 'px';
}

function renderCanvas() {
  canvas.style.background = state.canvasBg;
  canvas.innerHTML = '';

  state.elements.forEach(el => {
    const div = document.createElement('div');
    div.className = el.id === selectedId ? 'el selected' : 'el';
    div.dataset.id = el.id;
    div.textContent = el.text;

    Object.assign(div.style, {
      left: el.x + 'px',
      top: el.y + 'px',
      width: el.width + 'px',
      color: el.color,
      background: el.bg,
      fontSize: el.size + 'px',
      fontWeight: el.weight,
      textAlign: el.align
    });

    if (el.id === selectedId) {
      const handle = document.createElement('div');
      handle.className = 'resize-handle';
      div.appendChild(handle);
    }

    canvas.appendChild(div);
  });

  renderScore();
}

// Draws a copy of a layout into a small board, for the before and after view.
function drawElements(board, elements, bg) {
  board.style.background = bg;
  board.innerHTML = '';

  elements.forEach(el => {
    const div = document.createElement('div');
    div.className = 'el';
    div.textContent = el.text;

    Object.assign(div.style, {
      left: el.x + 'px',
      top: el.y + 'px',
      width: el.width + 'px',
      color: el.color,
      background: el.bg,
      fontSize: el.size + 'px',
      fontWeight: el.weight,
      textAlign: el.align
    });

    board.appendChild(div);
  });
}

canvas.addEventListener('pointerdown', e => {
  if (e.target.classList.contains('resize-handle')) {
    const el = state.elements.find(item => item.id === selectedId);
    resizing = {
      el,
      startX: e.clientX,
      startY: e.clientY,
      origWidth: el.width,
      origSize: el.size,
      saved: false
    };
    return;
  }

  const div = e.target.closest('.el');
  selectedId = div ? div.dataset.id : null;
  renderCanvas();
  renderInspector();

  if (!div) return;

  const el = state.elements.find(item => item.id === selectedId);
  drag = {
    el,
    startX: e.clientX,
    startY: e.clientY,
    origX: el.x,
    origY: el.y,
    saved: false
  };
});

window.addEventListener('pointermove', e => {
  if (resizing) {
    if (!resizing.saved) {
      record();
      resizing.saved = true;
    }

    const el = resizing.el;
    const dx = (e.clientX - resizing.startX) / scale;
    const dy = (e.clientY - resizing.startY) / scale;

    if (el.type === 'button' || el.type === 'input') {
      el.width = clamp(resizing.origWidth + dx, 80, 560 - el.x);
    } else {
      el.size = clamp(Math.round(resizing.origSize + (dx + dy) / 6), 12, 72);
    }

    renderCanvas();
    renderInspector();
    return;
  }

  if (!drag) return;

  if (!drag.saved) {
    record();
    drag.saved = true;
  }

  const dx = (e.clientX - drag.startX) / scale;
  const dy = (e.clientY - drag.startY) / scale;

  drag.el.x = clamp(drag.origX + dx, 0, 560 - drag.el.width);
  drag.el.y = clamp(drag.origY + dy, 0, 600);
  renderCanvas();
});

window.addEventListener('pointerup', () => {
  drag = null;
  resizing = null;
});

window.addEventListener('resize', fitCanvas);
