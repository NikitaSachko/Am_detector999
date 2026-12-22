(function () {
  'use strict';

  // ---- Тема ----
  const savedTheme = localStorage.getItem('detector-theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  const themeBtn = document.getElementById('themeToggle');
  function updateThemeBtn() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    themeBtn.textContent = isDark ? '☀️ Светлая тема' : '🌙 Тёмная тема';
  }
  updateThemeBtn();

  themeBtn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('detector-theme', next);
    updateThemeBtn();
    if (plotOut && plotOut.data) plotOut.draw(plotOut.data);
  });

  // ---- Форматирование величин ----
  function fmtFreq(val) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    const abs = Math.abs(val);
    if (abs >= 1000) {
      const khz = val / 1000;
      return (Math.abs(khz) >= 10 ? khz.toFixed(1) : khz.toFixed(2)) + ' кГц';
    }
    return val.toFixed(abs >= 10 ? 1 : 2) + ' Гц';
  }

  function fmtTime(sec) {
    if (sec === null || sec === undefined || Number.isNaN(sec)) return '—';
    if (sec < 1e-3) return (sec * 1e6).toFixed(2) + ' мкс';
    return (sec * 1e3).toFixed(2) + ' мс';
  }

  // ---- Состояние (базовые единицы: fm/fc в Гц, c1 в нФ) ----
  window.__detectorState = { c1: 1.0, c2: 10, r1: 10, vd1: 0, fm: 8300, fc: 100000 };

  const unitState = { fm: 'khz', fc: 'khz', c: 'nf' };

  const controls = {
    fm:    { el: document.getElementById('fm'),    out: document.getElementById('fmOut') },
    fc:    { el: document.getElementById('fc'),    out: document.getElementById('fcOut') },
    am:    { el: document.getElementById('am'),    out: document.getElementById('amOut'),    fmt: v => Number(v).toFixed(2) },
    r:     { el: document.getElementById('r'),     out: document.getElementById('rOut'),     fmt: v => v + ' кОм' },
    c:     { el: document.getElementById('c'),     out: document.getElementById('cOut') },
    speed: { el: document.getElementById('speed'), out: document.getElementById('speedOut'), fmt: v => Number(v).toFixed(1) + '×' },
  };

  buildSchematic(document.getElementById('schematic'));
  const noteBox = document.getElementById('noteBox');

  // Базовые сглаженные значения: fm и fc в Гц, c в нФ
  const smooth = { fm: 8300, fc: 100000, am: 0.60, r: 10, c: 1.0, c2: 10, vd: 0, speed: 0.5 };
  const target = { ...smooth };
  const SMOOTH_RATE = 0.35;

  const WINDOW_SECONDS = 0.06;
  const SCROLL_UNIT    = WINDOW_SECONDS * 0.3;
  const FS_LOCAL       = 40000;
  const OFFSET_STEP    = 1 / FS_LOCAL;

  let tOffsetRaw = 0;
  let tOffsetSnap = 0;
  let lastTime = performance.now();
  let lastSpecUpdate = 0;

  let paused = false;
  const oscPause = document.getElementById('oscPause');
  oscPause.addEventListener('click', () => {
    paused = !paused;
    oscPause.textContent = paused ? '▶ Пуск' : '⏸ Пауза';
    oscPause.classList.toggle('active', paused);
  });

  const plotOut = new Plot(document.getElementById('plotOut'), '--accent4');
  plotOut.fs = FS_LOCAL;
  plotOut.durationSeconds = WINDOW_SECONDS;
  plotOut.enableMarkers(updateMeasurements);

  const btnTime  = document.getElementById('oscModeTime');
  const btnLevel = document.getElementById('oscModeLevel');
  const oscHint  = document.getElementById('oscHint');
  const measLbl1 = document.getElementById('measLbl1');
  const measLbl2 = document.getElementById('measLbl2');
  const measLbl3 = document.getElementById('measLbl3');
  const measVal1 = document.getElementById('measVal1');
  const measVal2 = document.getElementById('measVal2');
  const measVal3 = document.getElementById('measVal3');

  btnTime.addEventListener('click', () => {
    btnTime.classList.add('active');
    btnLevel.classList.remove('active');
    plotOut.setMode('time');
    oscHint.textContent = 'Режим «По времени»: кликните по графику, чтобы поставить метки M1 и M2. Масштаб: тяните за правую/нижнюю колонку или колесо мыши.';
    updateMeasurements(plotOut.computeMeasurements());
  });

  btnLevel.addEventListener('click', () => {
    btnLevel.classList.add('active');
    btnTime.classList.remove('active');
    plotOut.setMode('level');
    oscHint.textContent = 'Режим «По уровню»: кликните по графику, чтобы поставить две горизонтальные линии уровня U1 и U2.';
    updateMeasurements(plotOut.computeMeasurements());
  });

  document.getElementById('oscReset').addEventListener('click', () => plotOut.clearMarkers());
  document.getElementById('oscZoomReset').addEventListener('click', () => plotOut.resetZoom());

  function updateMeasurements(m) {
    if (m.mode === 'time') {
      measLbl1.textContent = 'Δt (между метками)';
      measLbl2.textContent = 'Частота f';
      measLbl3.textContent = 'ΔU (по вертикали)';
      measVal1.textContent = fmtTime(m.dt);
      measVal2.textContent = fmtFreq(m.f);
      measVal3.textContent = (m.du !== null && m.du !== undefined)
        ? m.du.toFixed(3) + ' В' : '—';
    } else {
      measLbl1.textContent = 'Уровень U₁';
      measLbl2.textContent = 'Уровень U₂';
      measLbl3.textContent = 'ΔU (между линиями)';
      measVal1.textContent = (m.u1 !== null && m.u1 !== undefined)
        ? m.u1.toFixed(3) + ' В' : '—';
      measVal2.textContent = (m.u2 !== null && m.u2 !== undefined)
        ? m.u2.toFixed(3) + ' В' : '—';
      measVal3.textContent = (m.du !== null && m.du !== undefined)
        ? m.du.toFixed(3) + ' В' : '—';
    }
  }

  // Переключение единиц частоты и ёмкости
  function applyUnitChange(targetKey, newUnit) {
    if (targetKey === 'fc') {
      const fcSlider = controls.fc.el;
      const fmSlider = controls.fm.el;
      if (newUnit === 'hz') {
        unitState.fc = 'hz';
        fcSlider.min = 10; fcSlider.max = 999; fcSlider.step = 5; fcSlider.value = 235;

        unitState.fm = 'hz';
        fmSlider.min = 1; fmSlider.max = 500; fmSlider.step = 1; fmSlider.value = 4;

        unitState.c = 'uf';
        controls.c.el.min = 0.1; controls.c.el.max = 20; controls.c.el.step = 0.1; controls.c.el.value = 1.0;
        window.__detectorState.c1 = 1000;
      } else {
        unitState.fc = 'khz';
        fcSlider.min = 1; fcSlider.max = 500; fcSlider.step = 1; fcSlider.value = 100;

        unitState.fm = 'khz';
        fmSlider.min = 0.1; fmSlider.max = 50; fmSlider.step = 0.1; fmSlider.value = 8.3;

        unitState.c = 'nf';
        controls.c.el.min = 0.1; controls.c.el.max = 100; controls.c.el.step = 0.1; controls.c.el.value = 1.0;
        window.__detectorState.c1 = 1.0;
      }
      updateUnitButtons();
    } else if (targetKey === 'fm') {
      unitState.fm = newUnit;
      const fmSlider = controls.fm.el;
      if (newUnit === 'hz') {
        fmSlider.min = 1; fmSlider.max = 500; fmSlider.step = 1; fmSlider.value = 4;
      } else {
        fmSlider.min = 0.1; fmSlider.max = 50; fmSlider.step = 0.1; fmSlider.value = 8.3;
      }
      updateUnitButtons();
    } else if (targetKey === 'c') {
      const curValNf = Number(controls.c.el.value) * (unitState.c === 'uf' ? 1000 : 1);
      unitState.c = newUnit;
      const cSlider = controls.c.el;
      if (newUnit === 'nf') {
        cSlider.min = 0.1; cSlider.max = 100; cSlider.step = 0.1;
        cSlider.value = Math.min(100, Math.max(0.1, curValNf));
      } else {
        cSlider.min = 0.1; cSlider.max = 20; cSlider.step = 0.1;
        cSlider.value = Math.min(20, Math.max(0.1, curValNf / 1000));
      }
      updateUnitButtons();
    }
    readTarget();
    updateLabels();
  }

  function updateUnitButtons() {
    document.querySelectorAll('.unit-toggle').forEach(toggle => {
      const target = toggle.getAttribute('data-target');
      const activeUnit = unitState[target];
      toggle.querySelectorAll('.unit-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-unit') === activeUnit);
      });
    });
  }

  document.querySelectorAll('.unit-toggle').forEach(toggle => {
    const target = toggle.getAttribute('data-target');
    toggle.querySelectorAll('.unit-btn').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const newUnit = btn.getAttribute('data-unit');
        if (unitState[target] === newUnit) return;
        applyUnitChange(target, newUnit);
      });
    });
  });

  function readTarget() {
    const fmVal = Number(controls.fm.el.value) * (unitState.fm === 'khz' ? 1000 : 1);
    const fcVal = Number(controls.fc.el.value) * (unitState.fc === 'khz' ? 1000 : 1);
    const cVal  = Number(controls.c.el.value) * (unitState.c === 'uf' ? 1000 : 1);

    target.fm    = fmVal;
    target.fc    = fcVal;
    target.am    = Number(controls.am.el.value);
    target.r     = window.__detectorState.r1;
    target.c     = cVal;
    window.__detectorState.c1 = cVal;
    target.c2    = window.__detectorState.c2;
    target.vd    = window.__detectorState.vd1;
    target.speed = Number(controls.speed.el.value);
    window.__detectorState.fm = fmVal;
    window.__detectorState.fc = fcVal;
  }

  function updateLabels() {
    // fm и fc выводятся в выбранных единицах
    controls.fm.out.textContent = Number(controls.fm.el.value).toFixed(unitState.fm === 'khz' ? 1 : 0) +
      (unitState.fm === 'khz' ? ' кГц' : ' Гц');
    controls.fc.out.textContent = Number(controls.fc.el.value).toFixed(unitState.fc === 'khz' ? 0 : 0) +
      (unitState.fc === 'khz' ? ' кГц' : ' Гц');

    controls.am.out.textContent = controls.am.fmt(controls.am.el.value);
    controls.r.out.textContent = controls.r.fmt(controls.r.el.value);
    controls.c.out.textContent = Number(controls.c.el.value).toFixed(1) +
      (unitState.c === 'uf' ? ' мкФ' : ' нФ');
    controls.speed.out.textContent = controls.speed.fmt(controls.speed.el.value);
  }

  window.__onParamChange = function (key, value) {
    window.__detectorState[key] = value;
    if (key === 'c1') {
      // value в нФ
      if (unitState.c === 'uf') {
        controls.c.el.value = value / 1000;
      } else {
        controls.c.el.value = value;
      }
      updateLabels();
    } else if (key === 'r1') {
      controls.r.el.value = value;
      updateLabels();
    }
    readTarget();
  };

  function frame(now) {
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;

    const k = 1 - Math.exp(-dt / SMOOTH_RATE);
    // Сглаживание частот в лог-пространстве, чтобы переход между 100 Гц и 100 кГц был плавным
    smooth.fm = Math.exp(Math.log(smooth.fm) + (Math.log(target.fm) - Math.log(smooth.fm)) * k);
    smooth.fc = Math.exp(Math.log(smooth.fc) + (Math.log(target.fc) - Math.log(smooth.fc)) * k);
    smooth.am    += (target.am    - smooth.am)    * k;
    smooth.r     += (target.r     - smooth.r)     * k;
    smooth.c     += (target.c     - smooth.c)     * k;
    smooth.c2    += (target.c2    - smooth.c2)    * k;
    smooth.vd    += (target.vd    - smooth.vd)    * k;
    smooth.speed += (target.speed - smooth.speed) * k;

    if (!paused) {
      tOffsetRaw += dt * smooth.speed * SCROLL_UNIT;
    }
    tOffsetSnap = Math.round(tOffsetRaw / OFFSET_STEP) * OFFSET_STEP;

    const params = {
      fmHz: smooth.fm,
      fcHz: smooth.fc,
      m: smooth.am,
      r: smooth.r,
      c: smooth.c,
      c2: smooth.c2,
      vdThreshold: smooth.vd,
      tOffset: tOffsetSnap,
    };

    const res = computePipeline(params);

    // Обновляем реальную длительность окна для осциллографа
    plotOut.durationSeconds = WINDOW_SECONDS * res.visScale;

    plotOut.draw(res.output);
    if (plotOut.markers.length || plotOut.levels.length) plotOut.emitMeasure();
    updateMinis(res);

    if (now - lastSpecUpdate > 200) {
      lastSpecUpdate = now;
      buildSpectra({ fm: smooth.fm, fc: smooth.fc, m: smooth.am });
    }

    const rcRealSec = smooth.r * 1000 * smooth.c * 1e-9;
    const rcStr = rcRealSec >= 1e-3
      ? (rcRealSec * 1e3).toFixed(2) + ' мс'
      : (rcRealSec * 1e6).toFixed(2) + ' мкс';

    noteBox.textContent =
      `Постоянная времени RC = ${rcStr}. ` +
      `Должна быть между 1/f₀ (${fmtTime(1 / smooth.fc)}) и 1/F (${fmtTime(1 / smooth.fm)}).`;

    requestAnimationFrame(frame);
  }

  for (const key in controls) {
    controls[key].el.addEventListener('input', () => {
      if (key === 'c') {
        window.__detectorState.c1 = Number(controls.c.el.value) * (unitState.c === 'uf' ? 1000 : 1);
      }
      if (key === 'r') window.__detectorState.r1 = Number(controls.r.el.value);
      if (key === 'fm') window.__detectorState.fm = Number(controls.fm.el.value) * (unitState.fm === 'khz' ? 1000 : 1);
      if (key === 'fc') window.__detectorState.fc = Number(controls.fc.el.value) * (unitState.fc === 'khz' ? 1000 : 1);
      readTarget();
      updateLabels();
    });
  }

  updateUnitButtons();
  readTarget();
  updateLabels();
  requestAnimationFrame(frame);
})();