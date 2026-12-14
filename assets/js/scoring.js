const PASS = 75;

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(colourA, colourB) {
  const a = luminance(colourA);
  const b = luminance(colourB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function evaluate(state) {
  const els = state.elements;
  const checks = [];

  const headline = els.find(el => el.type === 'headline');
  const subhead = els.find(el => el.type === 'subhead');
  const body = els.find(el => el.type === 'body');
  const caption = els.find(el => el.type === 'caption');

  for (const el of els) {
    if (headline && el !== headline) {
      checks.push({
        group: 'alignment',
        label: 'Line up "' + el.text + '" with the headline',
        pass: el.x === headline.x
      });
    }
    checks.push({
      group: 'alignment',
      label: 'Move "' + el.text + '" away from the edge of the canvas',
      pass: el.x >= 16 && el.x + el.width <= 544
    });
  }
  if (headline && subhead && body) {
    const biggest = Math.max(...els.map(el => el.size));
    checks.push({
      group: 'hierarchy',
      label: 'Make the headline the biggest text',
      pass: headline.size === biggest
    });
    checks.push({
      group: 'hierarchy',
      label: 'Make the subhead smaller than the headline but bigger than the body',
      pass: subhead.size < headline.size && subhead.size > body.size
    });
    checks.push({
      group: 'hierarchy',
      label: 'Make the headline bigger than the body text',
      pass: headline.size >= body.size * 1.5
    });
  }

  for (const el of els) {
    const background = el.bg || state.canvasBg;
    const needed = el.type === 'headline' && el.size >= 24 ? 3 : 4.5;
    checks.push({
      group: 'contrast',
      label: 'Change the colours of "' + el.text + '" so that it is easier to read',,
      pass: contrast(el.color, background) >= needed
    });
  }

  if (headline) {
    checks.push({
      group: 'accessibility',
      label: 'Make the headline at least 24px',
      pass: headline.size >= 24
    });
  }
  if (body) {
    checks.push({
      group: 'accessibility',
      label: 'Make the body text at least 16px',
      pass: body.size >= 16
    });
  }
  if (caption) {
    checks.push({
      group: 'accessibility',
      label: 'Make the caption at least 14px',
      pass: caption.size >= 14
    });
  }
  for (const el of els) {
    if (el.type === 'button') {
      checks.push({
        group: 'accessibility',
        label: 'Make the button text at least 16px',
        pass: el.size >= 16
      });
    }
    if (el.type === 'input') {
      checks.push({
        group: 'accessibility',
        label: 'Consider adding a label to the input field!',
        pass: el.text !== ''
      });
    }
  }

  function scoreFor(group) {
    let count = 0;
    let passed = 0;
    for (const c of checks) {
      if (c.group === group) {
        count++;
        if (c.pass) passed++;
      }
    }
    if (count === 0) return 100;
    return Math.round((passed / count) * 100);
  }

  const alignment = scoreFor('alignment');
  const hierarchy = scoreFor('hierarchy');
  const contrastScore = scoreFor('contrast');
  const accessibility = scoreFor('accessibility');

  const total = Math.round((alignment + hierarchy + contrastScore + accessibility) / 4);

  return { total, alignment, hierarchy, contrast: contrastScore, accessibility, checks };
}
