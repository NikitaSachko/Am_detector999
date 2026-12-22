// schematic.js — схема амплитудного детектора с мини-графиками,
// колонками масштабирования справа/снизу, бесконечным сигналом от левого края.

let _activeGroupId = null;

function buildSchematic(container) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1640 800');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  svg.innerHTML = `
    <defs>
      <style>
        .wire      { stroke: var(--text); stroke-width: 2; fill: none; }
        .comp      { stroke: var(--text); stroke-width: 2; fill: none; }
        .comp-fill { fill: var(--text); stroke: none; }
        .node      { fill: var(--text); }
        .term      { fill: var(--card); stroke: var(--text); stroke-width: 2; }
        .subl      { fill: var(--muted); font: 12px -apple-system, sans-serif; text-anchor: middle; }
        .lbl       { fill: var(--text);  font: 600 15px -apple-system, sans-serif; }
        .title     { fill: var(--muted); font: 13px -apple-system, sans-serif; text-anchor: middle; }
        .legend    { fill: var(--muted); font: 13px -apple-system, sans-serif; text-anchor: start; }
        .frame     { fill: var(--card); stroke-width: 2; rx: 12; }
        .sig       { fill: none; stroke-width: 2; }
        .sig-env   { fill: none; stroke-width: 1.6; stroke-dasharray: 5 4; opacity: 0.75; }
        .gridline  { stroke: var(--grid); stroke-width: 1; }
        .axis-line { stroke: var(--muted); stroke-width: 1.3; }
        .axis-bar  { fill: var(--bg); stroke: var(--border); stroke-width: 1; rx: 5; }
        .axis-grip { stroke: var(--muted); stroke-width: 1.2; opacity: 0.55; }
        .cur-line  { stroke-width: 1.2; stroke-dasharray: 3 3; opacity: 0.55; }
        .cur-dot   { stroke: var(--card); stroke-width: 2; }
        .cur-val   { font: 700 11px -apple-system, sans-serif; paint-order: stroke; stroke: var(--card); stroke-width: 3px; }

        .current-flow {
          fill: none; stroke-width: 3.5; stroke-linecap: round;
          stroke-dasharray: 10 14;
          animation: flowCurrent 0.9s linear infinite;
          will-change: stroke-dashoffset;
        }
        @keyframes flowCurrent { from { stroke-dashoffset: 24; } to { stroke-dashoffset: 0; } }

        .dash-conn {
          fill: none;
          stroke-width: 2.4;
          stroke-linecap: round;
          stroke-dasharray: 7 7;
          animation: flowDash 1.2s linear infinite;
          opacity: 0.9;
          will-change: stroke-dashoffset;
        }
        @keyframes flowDash { to { stroke-dashoffset: -28; } }

        .conn-dot { stroke: var(--card); stroke-width: 2; }

        .pulse-dot {
          animation: pulseDot 1.2s ease-in-out infinite;
          transform-box: fill-box; transform-origin: center;
        }
        @keyframes pulseDot {
          0%, 100% { opacity: 0.55; transform: scale(0.85); }
          50%      { opacity: 1;    transform: scale(1.25); }
        }

        .flow-in  { stroke: var(--blue);   filter: drop-shadow(0 0 2px rgba(29,95,138,.65)); }
        .flow-grn { stroke: var(--green);  filter: drop-shadow(0 0 2px rgba(46,125,71,.65)); }
        .flow-red { stroke: var(--rust);   filter: drop-shadow(0 0 2px rgba(181,69,36,.65)); }

        .dot-blue  { fill: var(--blue); }
        .dot-green { fill: var(--green); }
        .dot-red   { fill: var(--rust); }

        .el-group { cursor: pointer; transition: filter .15s ease; }
        .el-group:hover, .el-group.active { filter: drop-shadow(0 0 8px var(--hl)); }
        .hit-area { fill: transparent; stroke: none; pointer-events: all; }
      </style>
    </defs>

    <line x1="580" y1="520" x2="1120" y2="520" class="wire"/>

    <circle cx="580" cy="330" r="5.5" class="term"/>
    <circle cx="580" cy="520" r="5.5" class="term"/>
    <line x1="580" y1="340" x2="580" y2="510" class="wire"/>
    <line x1="556" y1="355" x2="556" y2="495" class="wire"/>
    <polygon points="556,347 550,362 562,362" class="comp-fill"/>
    <polygon points="556,503 550,488 562,488" class="comp-fill"/>
    <text x="540" y="430" class="lbl" text-anchor="end">S<tspan baseline-shift="sub" font-size="11">AM</tspan>(t)</text>

    <line x1="580" y1="330" x2="710" y2="330" class="wire"/>
    <line x1="580" y1="330" x2="710" y2="330" class="current-flow flow-in"/>

    <g class="el-group" data-el="vd1">
      <rect class="hit-area" x="690" y="280" width="90" height="85"/>
      <polygon points="710,308 710,352 754,330" class="comp"/>
      <line x1="754" y1="308" x2="754" y2="352" class="comp"/>
      <text x="730" y="294" class="lbl">VD1</text>
    </g>

    <line x1="754" y1="330" x2="930" y2="330" class="wire"/>
    <line x1="754" y1="330" x2="930" y2="330" class="current-flow flow-in"/>
    <circle cx="840" cy="330" r="4.5" class="node"/>
    <circle cx="930" cy="330" r="4.5" class="node"/>

    <g class="el-group" data-el="c1">
      <rect class="hit-area" x="800" y="380" width="100" height="100"/>
      <line x1="840" y1="330" x2="840" y2="410" class="wire"/>
      <line x1="812" y1="410" x2="868" y2="410" class="comp"/>
      <line x1="812" y1="428" x2="868" y2="428" class="comp"/>
      <line x1="840" y1="428" x2="840" y2="520" class="wire"/>
      <text x="882" y="424" class="lbl">C1</text>
    </g>
    <line x1="840" y1="330" x2="840" y2="410" class="current-flow flow-grn"/>
    <line x1="840" y1="428" x2="840" y2="520" class="current-flow flow-grn"/>
    <circle cx="840" cy="520" r="4.5" class="node"/>

    <g class="el-group" data-el="r1">
      <rect class="hit-area" x="895" y="340" width="110" height="155"/>
      <line x1="930" y1="330" x2="930" y2="375" class="wire"/>
      <rect x="914" y="375" width="32" height="100" class="comp"/>
      <line x1="930" y1="475" x2="930" y2="520" class="wire"/>
      <text x="962" y="430" class="lbl">R1</text>
    </g>
    <line x1="930" y1="330" x2="930" y2="375" class="current-flow flow-grn"/>
    <line x1="930" y1="475" x2="930" y2="520" class="current-flow flow-grn"/>
    <circle cx="930" cy="520" r="4.5" class="node"/>

    <g class="el-group" data-el="c2">
      <rect class="hit-area" x="980" y="265" width="100" height="115"/>
      <line x1="930" y1="330" x2="1020" y2="330" class="wire"/>
      <line x1="1020" y1="298" x2="1020" y2="362" class="comp"/>
      <line x1="1038" y1="298" x2="1038" y2="362" class="comp"/>
      <line x1="1038" y1="330" x2="1120" y2="330" class="wire"/>
      <text x="1029" y="284" class="lbl">C2</text>
    </g>
    <line x1="930" y1="330" x2="1020" y2="330" class="current-flow flow-red"/>
    <line x1="1038" y1="330" x2="1120" y2="330" class="current-flow flow-red"/>

    <circle cx="1120" cy="330" r="5.5" class="term"/>
    <circle cx="1120" cy="520" r="5.5" class="term"/>
    <line x1="1120" y1="340" x2="1120" y2="510" class="wire"/>
    <line x1="1144" y1="355" x2="1144" y2="495" class="wire"/>
    <polygon points="1144,347 1138,362 1150,362" class="comp-fill"/>
    <polygon points="1144,503 1138,488 1150,488" class="comp-fill"/>
    <text x="1160" y="430" class="lbl" text-anchor="start">u(t)</text>

    <line x1="580" y1="520" x2="930" y2="520" class="current-flow flow-in" opacity="0.4"/>
    <line x1="930" y1="520" x2="1120" y2="520" class="current-flow flow-red" opacity="0.4"/>

    <circle cx="645" cy="330" r="5" class="dot-blue  pulse-dot"/>
    <circle cx="790" cy="330" r="5" class="dot-blue  pulse-dot"/>
    <circle cx="840" cy="470" r="5" class="dot-green pulse-dot"/>
    <circle cx="930" cy="495" r="5" class="dot-green pulse-dot"/>
    <circle cx="1080" cy="330" r="5" class="dot-red   pulse-dot"/>

    <path class="dash-conn" stroke="var(--purple)"
          d="M 490 131 C 585 131, 640 205, 705 262 C 752 302, 772 296, 790 318"/>
    <circle cx="490" cy="131" r="4" class="conn-dot" fill="var(--purple)"/>
    <circle cx="790" cy="318" r="4.5" class="conn-dot" fill="var(--purple)"/>

    <path class="dash-conn" stroke="var(--blue)"
          d="M 490 360 C 520 360, 532 392, 552 422"/>
    <circle cx="490" cy="360" r="4" class="conn-dot" fill="var(--blue)"/>
    <circle cx="552" cy="422" r="4.5" class="conn-dot" fill="var(--blue)"/>

    <path class="dash-conn" stroke="var(--rust)"
          d="M 1170 228 C 1090 228, 1060 218, 980 224 C 922 228, 898 262, 886 324"/>
    <circle cx="1170" cy="228" r="4" class="conn-dot" fill="var(--rust)"/>
    <circle cx="886" cy="324" r="4.5" class="conn-dot" fill="var(--rust)"/>

    <path class="dash-conn" stroke="var(--green)"
          d="M 1170 430 C 1160 430, 1154 428, 1148 425"/>
    <circle cx="1170" cy="430" r="4" class="conn-dot" fill="var(--green)"/>
    <circle cx="1148" cy="425" r="4.5" class="conn-dot" fill="var(--green)"/>

    <text x="50" y="44" class="lbl" fill="var(--purple)">U<tspan baseline-shift="sub" font-size="11">д</tspan>(t)</text>
    <text x="270" y="44" class="title">после диода VD1 (полуволны + огибающая)</text>
    <rect x="40" y="54" width="450" height="155" rx="12" class="frame" stroke="var(--purple)"/>
    <path id="sig-ud-env-top" class="sig-env" stroke="var(--purple)" d=""/>
    <path id="sig-ud" class="sig" stroke="var(--purple)" d=""/>

    <text x="50" y="242" class="lbl" fill="var(--blue)">S<tspan baseline-shift="sub" font-size="11">AM</tspan>(t)</text>
    <text x="270" y="242" class="title">вход, АМ-сигнал (с огибающей)</text>
    <rect x="40" y="252" width="450" height="155" rx="12" class="frame" stroke="var(--blue)"/>
    <path id="sig-in-env-top" class="sig-env" stroke="var(--blue)" d=""/>
    <path id="sig-in-env-bot" class="sig-env" stroke="var(--blue)" d=""/>
    <path id="sig-in" class="sig" stroke="var(--blue)" d=""/>

    <text x="1180" y="140" class="lbl" fill="var(--rust)">U<tspan baseline-shift="sub" font-size="11">фнч</tspan>(t)</text>
    <text x="1410" y="140" class="title">огибающая на C1‖R1</text>
    <rect x="1170" y="150" width="440" height="155" rx="12" class="frame" stroke="var(--rust)"/>
    <path id="sig-rc" class="sig" stroke="var(--rust)" d=""/>

    <text x="1180" y="340" class="lbl" fill="var(--green)">u(t)</text>
    <text x="1410" y="340" class="title">выход после C2</text>
    <rect x="1170" y="350" width="440" height="155" rx="12" class="frame" stroke="var(--green)"/>
    <path id="sig-out" class="sig" stroke="var(--green)" d=""/>

    <text x="820" y="630" class="title">Схема амплитудного детектора на диоде VD1; точки показывают направление токов</text>
    <circle cx="180" cy="675" r="6" class="dot-blue"/>
    <text x="198" y="680" class="legend">I_вх = I_д — последовательный ток S_AM и VD1</text>
    <circle cx="600" cy="675" r="6" class="dot-green"/>
    <text x="618" y="680" class="legend">I_RC — контур фильтра C1 ‖ R1</text>
    <circle cx="980" cy="675" r="6" class="dot-red"/>
    <text x="998" y="680" class="legend">I_вых — ответвлённый ток через C2 в u(t)</text>
  `;

  container.appendChild(svg);
  bindGroups(svg);
  setupMiniChartZoom(svg);

  document.addEventListener('click', (ev) => {
    if (!svg.contains(ev.target)) closePopup(svg);
  });
}

const MINI_BOXES = [
  { id: 'sig-ud',  x: 40,   y: 54,  w: 450, h: 155 },
  { id: 'sig-in',  x: 40,   y: 252, w: 450, h: 155 },
  { id: 'sig-rc',  x: 1170, y: 150, w: 440, h: 155 },
  { id: 'sig-out', x: 1170, y: 350, w: 440, h: 155 },
];

const MINI_LAYOUT = { padL: 16, padT: 8, axisR: 22, axisB: 16 };

function getViewFor(path) {
  if (!path._view) {
    path._view = { zoomX: 1, zoomY: 1 };
  }
  return path._view;
}

function setupMiniChartZoom(svg) {
  const getSvgPoint = (clientX, clientY) => {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };

  const findBox = (p) => {
    for (const b of MINI_BOXES) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
    }
    return null;
  };

  const getAxisZone = (b, p) => {
    const plotX = b.x + MINI_LAYOUT.padL;
    const plotY = b.y + MINI_LAYOUT.padT;
    const plotW = b.w - MINI_LAYOUT.padL - MINI_LAYOUT.axisR - 6;
    const plotH = b.h - MINI_LAYOUT.padT - MINI_LAYOUT.axisB - 6;

    const inRight = p.x >= plotX + plotW && p.x <= b.x + b.w - 3 &&
                    p.y >= plotY && p.y <= plotY + plotH;
    const inBottom = p.y >= plotY + plotH && p.y <= b.y + b.h - 3 &&
                     p.x >= plotX && p.x <= plotX + plotW;
    if (inRight) return 'y';
    if (inBottom) return 'x';
    return null;
  };

  svg.addEventListener('wheel', (ev) => {
    const p = getSvgPoint(ev.clientX, ev.clientY);
    const b = findBox(p);
    if (!b) return;
    ev.preventDefault();

    const path = document.getElementById(b.id);
    if (!path) return;
    const v = getViewFor(path);

    const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
    const horizontalOnly = ev.shiftKey || (Math.abs(ev.deltaX) > Math.abs(ev.deltaY));
    const verticalOnly   = ev.altKey;

    if (horizontalOnly) {
      v.zoomX = Math.max(0.2, Math.min(25, v.zoomX * factor));
    } else if (verticalOnly) {
      v.zoomY = Math.max(0.2, Math.min(25, v.zoomY * factor));
    } else {
      v.zoomX = Math.max(0.2, Math.min(25, v.zoomX * factor));
      v.zoomY = Math.max(0.2, Math.min(25, v.zoomY * factor));
    }
  }, { passive: false });

  svg.addEventListener('dblclick', (ev) => {
    const p = getSvgPoint(ev.clientX, ev.clientY);
    const b = findBox(p);
    if (!b) return;
    const path = document.getElementById(b.id);
    if (path) path._view = { zoomX: 1, zoomY: 1 };
  });

  let axisDrag = null;
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.el-group') || ev.target.closest('.el-popup')) return;
    const p = getSvgPoint(ev.clientX, ev.clientY);
    const b = findBox(p);
    if (!b) return;

    const zone = getAxisZone(b, p);
    if (zone) {
      const path = document.getElementById(b.id);
      if (!path) return;
      const v = getViewFor(path);
      axisDrag = {
        pointerId: ev.pointerId,
        boxId: b.id,
        zone,
        start: p,
        zoomX: v.zoomX,
        zoomY: v.zoomY,
      };
      svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    }
  });

  svg.addEventListener('pointermove', (ev) => {
    const p = getSvgPoint(ev.clientX, ev.clientY);

    if (axisDrag && axisDrag.pointerId === ev.pointerId) {
      const path = document.getElementById(axisDrag.boxId);
      if (!path) return;
      const v = getViewFor(path);
      if (axisDrag.zone === 'x') {
        const dx = p.x - axisDrag.start.x;
        v.zoomX = Math.max(0.2, Math.min(25, axisDrag.zoomX * Math.exp(dx * 0.015)));
      } else if (axisDrag.zone === 'y') {
        const dy = axisDrag.start.y - p.y;
        v.zoomY = Math.max(0.2, Math.min(25, axisDrag.zoomY * Math.exp(dy * 0.015)));
      }
      return;
    }

    const b = findBox(p);
    if (b) {
      const zone = getAxisZone(b, p);
      svg.style.cursor = zone === 'y' ? 'ns-resize' : zone === 'x' ? 'ew-resize' : 'default';
    }
  });

  const endAxisDrag = (ev) => {
    if (axisDrag && axisDrag.pointerId === ev.pointerId) {
      if (svg.hasPointerCapture && svg.hasPointerCapture(ev.pointerId)) {
        svg.releasePointerCapture(ev.pointerId);
      }
      axisDrag = null;
    }
  };
  svg.addEventListener('pointerup', endAxisDrag);
  svg.addEventListener('pointercancel', endAxisDrag);

  let pinchState = null;
  svg.addEventListener('touchstart', (ev) => {
    if (ev.touches.length === 2) {
      const p1 = getSvgPoint(ev.touches[0].clientX, ev.touches[0].clientY);
      const p2 = getSvgPoint(ev.touches[1].clientX, ev.touches[1].clientY);
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const b = findBox(mid);
      if (!b) return;
      const path = document.getElementById(b.id);
      if (!path) return;
      const v = getViewFor(path);

      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      pinchState = {
        id: b.id,
        dist: Math.hypot(dx, dy),
        zoomX: v.zoomX,
        zoomY: v.zoomY,
      };
    }
  }, { passive: true });

  svg.addEventListener('touchmove', (ev) => {
    if (ev.touches.length === 2 && pinchState) {
      ev.preventDefault();
      const path = document.getElementById(pinchState.id);
      if (!path) return;
      const v = getViewFor(path);

      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = Math.max(0.2, Math.min(10, dist / pinchState.dist));

      v.zoomX = Math.max(0.2, Math.min(25, pinchState.zoomX * ratio));
      v.zoomY = Math.max(0.2, Math.min(25, pinchState.zoomY * ratio));
    }
  }, { passive: false });

  svg.addEventListener('touchend', (ev) => {
    if (ev.touches.length < 2) pinchState = null;
  }, { passive: true });
  svg.addEventListener('touchcancel', () => { pinchState = null; }, { passive: true });
}

const ELEMENT_INFO = {
  vd1: {
    title: 'Диод VD1 — детектор',
    text: 'Пропускает только положительные полуволны АМ-сигнала. Выполняет некогерентное детектирование — выделяет огибающую без опорного генератора.',
    params: [
      { key: 'vd1', label: 'Порог отсечки', min: 0, max: 0.5, step: 0.01, unit: '', fmt: v => Number(v).toFixed(2) }
    ]
  },
  c1: {
    title: 'Конденсатор C1 — сглаживающий',
    text: 'Вместе с R1 образует RC-фильтр нижних частот: заряжается на пиках и разряжается через R1, выделяя огибающую.',
    params: [
      { key: 'c1', label: 'Ёмкость C1', min: 0.1, max: 2000, step: 0.1, unit: 'нФ', fmt: v => Number(v) >= 1000 ? (Number(v)/1000).toFixed(1) + ' мкФ' : Number(v).toFixed(1) + ' нФ' }
    ]
  },
  r1: {
    title: 'Резистор R1 — нагрузка',
    text: 'Задаёт постоянную времени разряда τ = R1·C1 и является нагрузкой детектора.',
    params: [
      { key: 'r1', label: 'Сопротивление R1', min: 1, max: 50, step: 1, unit: 'кОм', fmt: v => Number(v).toFixed(0) }
    ]
  },
  c2: {
    title: 'Конденсатор C2 — разделительный',
    text: 'Убирает постоянную составляющую с выхода RC-фильтра — на выходе остаётся только переменная огибающая.',
    params: [
      { key: 'c2', label: 'Ёмкость C2', min: 1, max: 100, step: 1, unit: 'мкФ', fmt: v => Number(v).toFixed(0) }
    ]
  }
};

function bindGroups(svg) {
  const groups = svg.querySelectorAll('.el-group');
  groups.forEach(g => {
    const id = g.getAttribute('data-el');
    g.addEventListener('mouseenter', () => g.classList.add('active'));
    g.addEventListener('mouseleave', () => {
      if (_activeGroupId !== id) g.classList.remove('active');
    });
    g.addEventListener('click', ev => {
      ev.stopPropagation();
      if (_activeGroupId === id) { closePopup(svg); return; }
      openPopup(svg, g, id);
    });
  });
  svg.addEventListener('click', () => closePopup(svg));
}

function closePopup(svg) {
  const old = svg.querySelector('.el-popup');
  if (old) old.remove();
  svg.querySelectorAll('.el-group.active').forEach(e => e.classList.remove('active'));
  _activeGroupId = null;
}

function getStateValue(key) {
  if (!window.__detectorState) return 0;
  return window.__detectorState[key] ?? 0;
}

function openPopup(svg, group, id) {
  closePopup(svg);
  _activeGroupId = id;
  group.classList.add('active');

  const info = ELEMENT_INFO[id];
  if (!info) return;

  const bbox = group.getBBox();
  const vb   = svg.viewBox.baseVal;

  const popupW = 380;
  const nParams = info.params ? info.params.length : 0;
  const popupH = 160 + nParams * 72;

  let px = bbox.x + bbox.width / 2 - popupW / 2;
  let py = bbox.y - popupH - 22;
  if (py < 14) py = bbox.y + bbox.height + 22;
  px = Math.max(14, Math.min(px, vb.width - popupW - 14));

  const NS = 'http://www.w3.org/2000/svg';
  const pop = document.createElementNS(NS, 'g');
  pop.setAttribute('class', 'el-popup');

  let paramsHtml = '';
  if (info.params) {
    info.params.forEach(p => {
      const val = getStateValue(p.key);
      let min = p.min, max = p.max, step = p.step;
      if (p.key === 'c1') {
        if (val < 10) { min = 0.1; max = 10; step = 0.1; }
        else if (val < 100) { min = 1; max = 200; step = 1; }
        else { min = 10; max = 5000; step = 10; }
      }
      const unitLabel = (p.key === 'c1')
        ? (val >= 1000 ? 'мкФ' : 'нФ')
        : p.unit;
      const displayVal = (p.key === 'c1')
        ? (val >= 1000 ? (val / 1000).toFixed(2) : val.toFixed(1))
        : p.fmt(val);

      paramsHtml += `
        <div style="margin-top:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="color:var(--text);font-weight:600;font-size:14px;">${p.label}</span>
            <span style="color:var(--ui-accent);font-weight:700;font-size:14px;">
              <span data-val="${p.key}" data-unit="${unitLabel}">${displayVal}</span> ${unitLabel}
            </span>
          </div>
          <input type="range" data-key="${p.key}" data-unit="${unitLabel}"
                 min="${min}" max="${max}" step="${step}" value="${val}"
                 style="width:100%; accent-color:var(--ui-accent);"/>
        </div>`;
    });
  }

  pop.innerHTML = `
    <rect x="${px}" y="${py}" width="${popupW}" height="${popupH}" rx="14"
          fill="var(--card)" stroke="var(--ui-accent)" stroke-width="2"/>
    <text x="${px + 20}" y="${py + 32}" font-size="16" font-weight="700" fill="var(--text)">${info.title}</text>
    <g id="pop-close" style="cursor:pointer;">
      <rect x="${px + popupW - 42}" y="${py + 10}" width="32" height="32" rx="8" fill="var(--bg)"/>
      <text x="${px + popupW - 26}" y="${py + 33}" text-anchor="middle" font-size="20" font-weight="700" fill="var(--muted)">×</text>
    </g>
    <foreignObject x="${px + 18}" y="${py + 44}" width="${popupW - 36}" height="${popupH - 54}">
      <div xmlns="http://www.w3.org/1999/xhtml"
           style="font: 13.5px -apple-system, 'Segoe UI', sans-serif; color: var(--muted); line-height: 1.45;">
        ${info.text}
        ${paramsHtml}
      </div>
    </foreignObject>
  `;

  const closeBtn = pop.querySelector('#pop-close');
  closeBtn.addEventListener('click', ev => { ev.stopPropagation(); closePopup(svg); });

  pop.querySelectorAll('input[type=range]').forEach(r => {
    r.addEventListener('input', () => {
      const key = r.getAttribute('data-key');
      const val = Number(r.value);
      const span = pop.querySelector(`[data-val="${key}"]`);
      if (span) {
        if (key === 'c1') {
          const isUf = val >= 1000;
          span.textContent = isUf ? (val / 1000).toFixed(2) : val.toFixed(1);
          span.setAttribute('data-unit', isUf ? 'мкФ' : 'нФ');
          const unitNode = span.nextSibling;
          if (unitNode && unitNode.nodeType === 3) {
            unitNode.textContent = ' ' + (isUf ? 'мкФ' : 'нФ');
          }
        } else {
          span.textContent = key === 'vd1' ? val.toFixed(2) : val.toFixed(0);
        }
      }

      if (window.__detectorState) {
        window.__detectorState[key] = val;
        if (window.__onParamChange) window.__onParamChange(key, val);
      }
    });
    r.addEventListener('click', ev => ev.stopPropagation());
  });

  pop.addEventListener('click', ev => ev.stopPropagation());
  svg.appendChild(pop);
}

function updateMinis(res) {
  drawInBox('sig-ud',  res.ud,     40,   54,  450, 155, 'var(--purple)', res.envelopeUd);
  drawInBox('sig-in',  res.input,  40,   252, 450, 155, 'var(--blue)',   res.envelope);
  drawInBox('sig-rc',  res.rcOut,  1170, 150, 440, 155, 'var(--rust)');
  drawInBox('sig-out', res.output, 1170, 350, 440, 155, 'var(--green)');
}

function drawInBox(id, data, x0, y0, w, h, color, envelope) {
  const path = document.getElementById(id);
  if (!path) return;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = path.ownerSVGElement;

  const { padL, padT, axisR, axisB } = MINI_LAYOUT;
  const padR = axisR + 6;
  const padB = axisB + 6;

  const plotX = x0 + padL;
  const plotY = y0 + padT;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const yZero = plotY + plotH / 2;

  const clipId = 'clip-' + id;
  if (!svg.querySelector('#' + clipId)) {
    const defs = svg.querySelector('defs');
    const cp = document.createElementNS(NS, 'clipPath');
    cp.setAttribute('id', clipId);
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', plotX);
    r.setAttribute('y', plotY);
    r.setAttribute('width', plotW);
    r.setAttribute('height', plotH);
    r.setAttribute('rx', 4);
    cp.appendChild(r);
    defs.appendChild(cp);
  }
  path.setAttribute('clip-path', `url(#${clipId})`);

  const view = getViewFor(path);

  const targetPoints = 400;
  const step = Math.max(1, Math.floor(data.length / targetPoints));
  const isUnipolar = (id === 'sig-ud' || id === 'sig-rc');

  let mean = 0, count = 0;
  if (!isUnipolar) {
    for (let i = 0; i < data.length; i += step) {
      mean += data[i];
      count++;
    }
    mean = count ? mean / count : 0;
  }

  let maxDev = 1e-6;
  if (isUnipolar) {
    for (let i = 0; i < data.length; i += step) {
      const v = Math.abs(data[i]);
      if (v > maxDev) maxDev = v;
      if (envelope) {
        const ev = Math.abs(envelope[i]);
        if (ev > maxDev) maxDev = ev;
      }
    }
  } else {
    for (let i = 0; i < data.length; i += step) {
      const dev = Math.abs(data[i] - mean);
      if (dev > maxDev) maxDev = dev;
      if (envelope) {
        const ev = Math.abs(envelope[i] - mean);
        if (ev > maxDev) maxDev = ev;
      }
    }
  }

  if (isUnipolar) {
    if (path._maxDev === undefined) path._maxDev = maxDev;
    else if (maxDev > path._maxDev * 1.05) path._maxDev = maxDev;
    else path._maxDev += (maxDev - path._maxDev) * 0.03;
    path._mean = 0;
  } else {
    if (path._mean === undefined) path._mean = mean;
    else path._mean += (mean - path._mean) * 0.08;

    if (path._maxDev === undefined) path._maxDev = maxDev;
    else if (maxDev > path._maxDev * 1.05) path._maxDev = maxDev;
    else path._maxDev += (maxDev - path._maxDev) * 0.03;
  }

  const useMean   = isUnipolar ? 0 : path._mean;
  const useMaxDev = (path._maxDev || 1) * 1.1;

  if (!path._axesAdded) {
    const g = document.createElementNS(NS, 'g');
    let bg = '';

    for (let i = 1; i < 4; i++) {
      const gy = plotY + (plotH * i) / 4;
      bg += `<line x1="${plotX}" y1="${gy.toFixed(1)}" x2="${plotX + plotW}" y2="${gy.toFixed(1)}" class="gridline"/>`;
    }
    for (let i = 1; i < 6; i++) {
      const gx = plotX + (plotW * i) / 6;
      bg += `<line x1="${gx.toFixed(1)}" y1="${plotY}" x2="${gx.toFixed(1)}" y2="${plotY + plotH}" class="gridline"/>`;
    }

    bg += `<line x1="${plotX}" y1="${yZero.toFixed(1)}" x2="${plotX + plotW}" y2="${yZero.toFixed(1)}" class="axis-line"/>`;
    bg += `<line x1="${plotX}" y1="${plotY}" x2="${plotX}" y2="${plotY + plotH}" class="axis-line"/>`;

    bg += `<rect x="${plotX + plotW + 2}" y="${plotY}" width="${axisR}" height="${plotH}" rx="4" class="axis-bar"/>`;
    bg += `<rect x="${plotX}" y="${plotY + plotH + 2}" width="${plotW}" height="${axisB}" rx="4" class="axis-bar"/>`;

    const gx = plotX + plotW + 2 + axisR / 2;
    const gy = plotY + plotH / 2;
    bg += `<line x1="${gx - 3}" y1="${gy - 3}" x2="${gx + 3}" y2="${gy - 3}" class="axis-grip"/>`;
    bg += `<line x1="${gx - 3}" y1="${gy}"     x2="${gx + 3}" y2="${gy}"     class="axis-grip"/>`;
    bg += `<line x1="${gx - 3}" y1="${gy + 3}" x2="${gx + 3}" y2="${gy + 3}" class="axis-grip"/>`;

    const gxc = plotX + plotW / 2;
    const gyc = plotY + plotH + 2 + axisB / 2;
    bg += `<line x1="${gxc - 3}" y1="${gyc - 3}" x2="${gxc - 3}" y2="${gyc + 3}" class="axis-grip"/>`;
    bg += `<line x1="${gxc}"     y1="${gyc - 3}" x2="${gxc}"     y2="${gyc + 3}" class="axis-grip"/>`;
    bg += `<line x1="${gxc + 3}" y1="${gyc - 3}" x2="${gxc + 3}" y2="${gyc + 3}" class="axis-grip"/>`;

    for (let i = 0; i <= 2; i++) {
      const ty = plotY + (plotH * i) / 2;
      bg += `<line x1="${plotX + plotW}" y1="${ty}" x2="${plotX + plotW + 5}" y2="${ty}" class="axis-line"/>`;
    }
    for (let i = 0; i <= 4; i++) {
      const tx = plotX + (plotW * i) / 4;
      bg += `<line x1="${tx}" y1="${plotY + plotH}" x2="${tx}" y2="${plotY + plotH + 5}" class="axis-line"/>`;
    }

    bg += `<text x="${plotX + plotW + 2 + axisR / 2}" y="${plotY + 10}" text-anchor="middle" class="subl" font-size="7.5" fill="var(--ui-accent)">U</text>`;
    bg += `<text x="${plotX + plotW - 2}" y="${plotY + plotH + 2 + axisB - 3}" text-anchor="end" class="subl" font-size="7.5" fill="var(--ui-accent)">t</text>`;

    g.innerHTML = bg;
    path.parentNode.insertBefore(g, path);
    path._axesAdded = true;
  }

  const sampleAtS = (arr, s) => {
    if (!arr || arr.length < 2) return 0;
    const len = arr.length;
    const period = len - 1;
    const raw = s * view.zoomX;
    const idxRaw = raw * period;
    const idxWrap = ((idxRaw % period) + period) % period;
    const i0 = Math.floor(idxWrap);
    const i1 = Math.min(len - 1, i0 + 1);
    const a  = idxWrap - i0;
    return arr[i0] * (1 - a) + arr[i1] * a;
  };

  const yOf = (v) => {
    const norm = isUnipolar ? (v / useMaxDev) : ((v - useMean) / useMaxDev);
    const scaled = norm * view.zoomY;
    return yZero - scaled * (plotH / 2) * (isUnipolar ? 0.85 : 0.65);
  };

  const steps = 300;
  let d = '';
  for (let k = 0; k <= steps; k++) {
    const s = k / steps;
    const x = plotX + s * plotW;
    const val = sampleAtS(data, s);
    const y = yOf(val);
    d += (k === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
  }
  path.setAttribute('d', d);
  path.setAttribute('stroke', color);

  if (envelope) {
    const pTop = document.getElementById(id + '-env-top');
    const pBot = document.getElementById(id + '-env-bot');

    let dTop = '', dBot = '';
    for (let k = 0; k <= steps; k++) {
      const s = k / steps;
      const x = plotX + s * plotW;
      const ev = sampleAtS(envelope, s);

      let yTop, yBot;
      if (isUnipolar) {
        yTop = yOf(ev);
        yBot = yZero;
      } else {
        yTop = yOf(ev);
        yBot = yOf(-ev);
      }

      dTop += (k === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + yTop.toFixed(1) + ' ';
      dBot += (k === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + yBot.toFixed(1) + ' ';
    }

    if (pTop) {
      pTop.setAttribute('d', dTop);
      pTop.setAttribute('stroke', color);
      pTop.setAttribute('clip-path', `url(#${clipId})`);
    }
    if (pBot) {
      pBot.setAttribute('d', dBot);
      pBot.setAttribute('stroke', color);
      pBot.setAttribute('clip-path', `url(#${clipId})`);
    }
  }

  if (!path._cursor) {
    const gCur = document.createElementNS(NS, 'g');
    gCur.setAttribute('clip-path', `url(#${clipId})`);

    const line = document.createElementNS(NS, 'line');
    line.setAttribute('class', 'cur-line');
    line.setAttribute('stroke', color);

    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('class', 'cur-dot');
    dot.setAttribute('r', '4.2');
    dot.setAttribute('fill', color);

    const txt = document.createElementNS(NS, 'text');
    txt.setAttribute('class', 'cur-val');
    txt.setAttribute('fill', color);

    gCur.appendChild(line);
    gCur.appendChild(dot);
    gCur.appendChild(txt);
    path.parentNode.appendChild(gCur);

    path._cursor = { g: gCur, line, dot, txt };
  }

  const tSec = performance.now() / 1000;
  const sweepPeriod = 3.2;
  const phaseOffset = (x0 * 0.0015) % 1;
  const sCur = ((tSec / sweepPeriod) + phaseOffset) % 1;

  const cx = plotX + sCur * plotW;
  const val = sampleAtS(data, sCur);
  const cy = yOf(val);

  let curOpacity = 1;
  const fade = 0.06;
  if (sCur < fade) curOpacity = sCur / fade;
  else if (sCur > 1 - fade) curOpacity = (1 - sCur) / fade;

  const cur = path._cursor;
  cur.g.setAttribute('opacity', curOpacity.toFixed(2));

  cur.line.setAttribute('x1', cx.toFixed(1));
  cur.line.setAttribute('y1', plotY.toFixed(1));
  cur.line.setAttribute('x2', cx.toFixed(1));
  cur.line.setAttribute('y2', (plotY + plotH).toFixed(1));

  cur.dot.setAttribute('cx', cx.toFixed(1));
  cur.dot.setAttribute('cy', cy.toFixed(1));

  const sign = val >= 0 ? '+' : '−';
  const valStr = sign + Math.abs(val).toFixed(2);

  const textAbove = (cx > plotX + plotW - 44);
  const tx = textAbove ? cx - 6 : cx + 6;
  const ty = Math.max(plotY + 11, Math.min(plotY + plotH - 4, cy - 6));

  cur.txt.setAttribute('x', tx.toFixed(1));
  cur.txt.setAttribute('y', ty.toFixed(1));
  cur.txt.setAttribute('text-anchor', textAbove ? 'end' : 'start');
  cur.txt.textContent = valStr;
}