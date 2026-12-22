// spectra.js — спектры в едином масштабе; все подписи снизу строго на одном уровне по Y;
// частоты автоматически форматируются в Гц или кГц.

function fmtFreqGlobal(val) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const abs = Math.abs(val);
  if (abs < 1e-6) return '0 Гц';
  if (abs >= 1000) {
    const khz = val / 1000;
    if (Math.abs(khz) >= 10) {
      return (Math.round(khz * 10) / 10).toFixed(1) + ' кГц';
    }
    return khz.toFixed(2) + ' кГц';
  }
  if (abs >= 10) {
    return val.toFixed(1) + ' Гц';
  }
  return val.toFixed(2) + ' Гц';
}

function buildSpectra(params) {
  const { fm, fc, m } = params; // fm, fc в Гц
  const F  = fm;
  const f0 = fc;

  const globalMaxFreq = Math.max(2 * f0 + F * 4, f0 * 1.8);
  const halfBand = Math.max(F * 3.2, f0 * 0.18);
  const sharedBands = [
    { center: 0,      half: halfBand },
    { center: f0,     half: halfBand },
    { center: 2 * f0, half: halfBand },
  ];
  const sharedYMax = 1.05;

  // 1. S_AM(t)
  renderSpectrum('spec1', {
    color: 'var(--accent)',
    stems: [
      { f: f0 - F, amp: m * 0.5, label: 'f₀−F' },
      { f: f0,     amp: 1.0,     label: 'f₀ (несущая)' },
      { f: f0 + F, amp: m * 0.5, label: 'f₀+F' },
    ],
    bands: sharedBands,
    maxFreq: globalMaxFreq,
    yMax: sharedYMax,
  });

  // 2. Uд(t)
  renderSpectrum('spec2', {
    color: 'var(--accent2)',
    stems: [
      { f: 0,          amp: 0.60,     label: 'DC' },
      { f: F,          amp: m * 0.60, label: 'F' },
      { f: f0 - F,     amp: m * 0.35, label: 'f₀−F' },
      { f: f0,         amp: 0.85,     label: 'f₀ (несущая)' },
      { f: f0 + F,     amp: m * 0.35, label: 'f₀+F' },
      { f: 2 * f0 - F, amp: m * 0.15, label: '2f₀−F' },
      { f: 2 * f0,     amp: 0.40,     label: '2f₀' },
      { f: 2 * f0 + F, amp: m * 0.15, label: '2f₀+F' },
    ],
    bands: sharedBands,
    maxFreq: globalMaxFreq,
    yMax: sharedYMax,
  });

  // 3. Uфнч(t)
  renderSpectrum('spec3', {
    color: 'var(--accent3)',
    stems: [
      { f: 0, amp: 0.60,     label: 'DC' },
      { f: F, amp: m * 0.55, label: 'F' },
    ],
    bands: sharedBands,
    maxFreq: globalMaxFreq,
    yMax: sharedYMax,
  });

  // 4. u(t)
  renderSpectrum('spec4', {
    color: 'var(--accent4)',
    stems: [
      { f: F, amp: m * 0.55, label: 'F' },
    ],
    bands: sharedBands,
    maxFreq: globalMaxFreq,
    yMax: sharedYMax,
  });
}

function makeScale(maxFreq, bands, padL, innerW) {
  const sorted = bands.slice().sort((a, b) => a.center - b.center);
  const segs = [];
  const gapWeight  = 1.0;
  const bandWeight = 2.2;

  if (sorted[0].center - sorted[0].half > 0) {
    segs.push({ from: 0, to: sorted[0].center - sorted[0].half, isBand: false, weight: gapWeight });
  }

  sorted.forEach((b, i) => {
    const from = Math.max(0, b.center - b.half);
    const to   = Math.min(maxFreq, b.center + b.half);
    segs.push({ from, to, isBand: true, center: b.center, half: b.half, weight: bandWeight });

    const nextFrom = (i + 1 < sorted.length)
      ? Math.max(0, sorted[i + 1].center - sorted[i + 1].half)
      : maxFreq;
    if (nextFrom > to) {
      segs.push({ from: to, to: nextFrom, isBand: false, weight: gapWeight });
    }
  });

  const totalWeight = segs.reduce((s, sg) => s + sg.weight, 0);
  let acc = padL;
  segs.forEach(sg => {
    sg.pxFrom = acc;
    sg.pxTo   = acc + (sg.weight / totalWeight) * innerW;
    acc = sg.pxTo;
  });

  return function scaleF(f) {
    for (const sg of segs) {
      if (f >= sg.from && f <= sg.to) {
        const t = (f - sg.from) / (sg.to - sg.from || 1);
        return sg.pxFrom + t * (sg.pxTo - sg.pxFrom);
      }
    }
    if (f < segs[0].from) return segs[0].pxFrom;
    return segs[segs.length - 1].pxTo;
  };
}

function renderSpectrum(svgId, cfg) {
  const svg = document.getElementById(svgId);
  if (!svg) return;

  const W = 760, H = 300;
  const padL = 44, padR = 28, padT = 34, padB = 108;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxFreq = cfg.maxFreq || 600;
  const bands   = cfg.bands || [{ center: maxFreq / 2, half: maxFreq / 2 }];
  const yMax    = cfg.yMax || 1.05;

  const scaleF = makeScale(maxFreq, bands, padL, innerW);
  const scaleA = a => padT + innerH - (a / yMax) * innerH * 0.85;

  let html = '';

  for (let i = 1; i < 4; i++) {
    const gy = padT + (innerH * i) / 4;
    html += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" class="spec-grid"/>`;
  }

  html += `<line x1="${padL}" y1="${padT + innerH}" x2="${W - padR}" y2="${padT + innerH}" class="spec-axis"/>`;
  html += `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + innerH}" class="spec-axis"/>`;
  html += `<text x="${padL - 8}" y="${padT + 10}" class="spec-axislbl">Umk</text>`;
  html += `<text x="${W - padR}" y="${padT + innerH + 18}" class="spec-axislbl">f</text>`;

  if (!cfg.stems) { svg.innerHTML = html; return; }

  const items = cfg.stems
    .slice()
    .sort((a, b) => a.f - b.f)
    .map(st => ({
      ...st,
      x: scaleF(st.f),
      yTop: scaleA(st.amp),
      yBase: padT + innerH,
    }));

  // Разводка подписей частот СТРОГО на одном уровне Y, сдвиг только по X
  const minDistX = 58;
  const minX = padL + 26;
  const maxX = W - padR - 26;
  const yFreqFixed = padT + innerH + 16;

  items.forEach(it => { it.freqX = Math.max(minX, Math.min(maxX, it.x)); });

  for (let pass = 0; pass < 15; pass++) {
    for (let i = 0; i < items.length - 1; i++) {
      const a = items[i];
      const b = items[i + 1];
      const diff = b.freqX - a.freqX;
      if (diff < minDistX) {
        const shift = (minDistX - diff) / 2;
        a.freqX -= shift;
        b.freqX += shift;
      }
    }
    items.forEach(it => {
      it.freqX = Math.max(minX, Math.min(maxX, it.freqX));
    });
  }

  // Разводка подписей амплитуд вверх
  const placedAmp = [];
  items.forEach(it => {
    let ax = it.x;
    let ay = it.yTop - 8;
    let attempt = 0;
    while (attempt < 6) {
      let hit = false;
      for (const p of placedAmp) {
        if (Math.abs(ax - p.x) < 28 && Math.abs(ay - p.y) < 13) { hit = true; break; }
      }
      if (!hit) break;
      ay -= 13;
      attempt++;
    }
    it.ampX = ax;
    it.ampY = ay;
    placedAmp.push({ x: ax, y: ay });
  });

  items.forEach(it => {
    html += `<line x1="${it.x.toFixed(1)}" y1="${it.yBase}" x2="${it.x.toFixed(1)}" y2="${it.yTop.toFixed(1)}"
                   stroke="${cfg.color}" stroke-width="2.2" class="spec-stem"/>`;
    html += `<circle cx="${it.x.toFixed(1)}" cy="${it.yTop.toFixed(1)}" r="3.5" fill="${cfg.color}"/>`;
    html += `<text x="${it.ampX.toFixed(1)}" y="${it.ampY.toFixed(1)}" class="spec-amp" fill="${cfg.color}">${it.amp.toFixed(2)}</text>`;

    const label = it.label || ('f=' + it.f.toFixed(1));
    const freqStr = fmtFreqGlobal(it.f);

    if (Math.abs(it.freqX - it.x) > 2) {
      html += `<line x1="${it.x.toFixed(1)}" y1="${it.yBase}" x2="${it.freqX.toFixed(1)}" y2="${(yFreqFixed - 10).toFixed(1)}"
                     stroke="${cfg.color}" stroke-width="0.9" opacity="0.45"/>`;
    }

    html += `<text x="${it.freqX.toFixed(1)}" y="${yFreqFixed.toFixed(1)}"
                   class="spec-freq" fill="${cfg.color}" text-anchor="middle"
                   font-weight="600" font-size="10">${label}</text>`;
    html += `<text x="${it.freqX.toFixed(1)}" y="${(yFreqFixed + 11).toFixed(1)}"
                   class="spec-freq" fill="${cfg.color}" text-anchor="middle"
                   font-weight="400" font-size="9.5">${freqStr}</text>`;
  });

  svg.innerHTML = html;

  const card = svg.closest('.spectrum-card');
  if (card) {
    let summary = card.querySelector('.spec-summary');
    if (!summary) {
      summary = document.createElement('div');
      summary.className = 'spec-summary';
      summary.style.cssText =
        'margin-top:8px;padding-top:6px;border-top:1px dashed var(--border);' +
        'font:11.5px -apple-system,Segoe UI,sans-serif;color:var(--muted);line-height:1.45;';
      card.appendChild(summary);
    }
    const parts = items.map(it => {
      const label = it.label || 'f';
      return `${label} = <b style="color:${cfg.color}">${fmtFreqGlobal(it.f)}</b>`;
    });
    summary.innerHTML = 'Частоты: ' + parts.join(' · ');
  }
}