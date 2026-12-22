// signal.js — модель амплитудного детектора.
// Поддерживает произвольные частоты (от Гц до сотен кГц) за счёт масштабирования времени.

const FS       = 40000;
const DURATION = 0.06;
const FC_SIM   = 235; // базовая несущая в окне симуляции, Гц

function computePipeline(params) {
  const { fmHz, fcHz, m, r, c, c2 } = params;
  const tOffset = params.tOffset || 0;
  const vdThreshold = params.vdThreshold ?? 0;

  const n = Math.round(FS * DURATION);

  // Масштаб времени: t_real = t_sim * visScale
  const visScale = FC_SIM / Math.max(fcHz, 1);
  const fmSim = fmHz * visScale;
  const fcSim = FC_SIM;

  // Реальные постоянные времени (R в кОм, C1 в нФ, C2 в мкФ)
  const rcReal  = (r * 1000) * (c * 1e-9);
  const rc2Real = (r * 1000) * ((c2 || 10) * 1e-6);

  // Для сохранения отношения ω·RC: RC_sim = RC_real / visScale
  const rcSim  = rcReal / visScale;
  const rc2Sim = rc2Real / visScale;

  const cutoffSim  = 1 / (2 * Math.PI * Math.max(rcSim, 1e-12));
  const cutoff2Sim = 1 / (2 * Math.PI * Math.max(rc2Sim, 1e-12));

  const alpha1 = 1 - Math.exp(-2 * Math.PI * cutoffSim / FS);
  const alpha2 = 1 - Math.exp(-2 * Math.PI * cutoff2Sim / FS);

  const T_warm = Math.min(0.25, Math.max(5 * rcSim, 0.02));
  const warmN  = Math.round(T_warm * FS);

  const input      = new Float32Array(n);
  const envelope   = new Float32Array(n);
  const ud         = new Float32Array(n);
  const envelopeUd = new Float32Array(n);
  const rcOut      = new Float32Array(n);
  const output     = new Float32Array(n);

  let acc1 = 0;
  let acc2 = null; // инициализируем равным acc1 после прогрева (идеальная DC-блокировка)

  const total  = warmN + n;
  const tStart = tOffset - warmN / FS;
  const wm = 2 * Math.PI * fmSim;
  const wc = 2 * Math.PI * fcSim;

  for (let i = 0; i < total; i++) {
    const t   = tStart + i / FS;
    const env = 1 + m * Math.cos(wm * t);
    const raw = env * Math.cos(wc * t);

    const u = raw - vdThreshold;
    const d = u > 0 ? (u + 0.35 * u * u) : 0;

    const envU = Math.max(0, env - vdThreshold);
    const envD = envU > 0 ? (envU + 0.35 * envU * envU) : 0;

    acc1 = acc1 + alpha1 * (d - acc1);
    if (acc2 === null) acc2 = acc1;
    acc2 = acc2 + alpha2 * (acc1 - acc2);

    const outVal = acc1 - acc2;

    if (i >= warmN) {
      const k = i - warmN;
      input[k]      = raw;
      envelope[k]   = env;
      ud[k]         = d;
      envelopeUd[k] = envD;

      const rippleAmp = 0.025 * (1 + 0.3 * m * Math.cos(wm * t));
      const ripple = rippleAmp * Math.cos(wc * t);

      rcOut[k]  = acc1 + ripple * 0.5;
      output[k] = outVal + ripple;
    }
  }

  return { input, envelope, ud, envelopeUd, rcOut, output, cutoff: cutoffSim, rcSec: rcSim, visScale };
}