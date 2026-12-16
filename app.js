'use strict';

// ---------- Einstellungen ----------
const FIELDS = {
  work:      { def: 40, min: 5, max: 900, step: 5,  time: true },
  rest:      { def: 20, min: 0, max: 600, step: 5,  time: true },
  exercises: { def: 8,  min: 1, max: 40,  step: 1 },
  rounds:    { def: 3,  min: 1, max: 30,  step: 1 },
  roundRest: { def: 60, min: 0, max: 900, step: 5,  time: true },
  prep:      { def: 10, min: 0, max: 60,  step: 5,  time: true },
};
const STORE_KEY = 'zirkel-timer-settings-v1';
const settings = loadSettings();

function loadSettings() {
  const s = {};
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { /* ignore */ }
  for (const [k, f] of Object.entries(FIELDS)) {
    const v = Number(saved[k]);
    s[k] = Number.isFinite(v) ? clamp(v, f.min, f.max) : f.def;
  }
  return s;
}
function saveSettings() { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); }
function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

function fmt(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + String(s).padStart(2, '0');
}
function fmtSetting(key) {
  const v = settings[key];
  if (!FIELDS[key].time) return String(v);
  if (v === 0) return 'aus';
  return v < 60 ? v + ' s' : fmt(v);
}

const $ = (id) => document.getElementById(id);

function renderSettings() {
  document.querySelectorAll('.row').forEach((row) => {
    row.querySelector('output').textContent = fmtSetting(row.dataset.key);
  });
  const total = buildPlan().reduce((a, seg) => a + seg.dur, 0);
  $('total').textContent = 'Gesamtdauer: ' + fmt(total) + ' min';
}

// Stepper mit Gedrückthalten zum schnellen Verstellen
document.querySelectorAll('.row').forEach((row) => {
  const key = row.dataset.key, f = FIELDS[key];
  const change = (dir) => {
    settings[key] = clamp(settings[key] + dir * f.step, f.min, f.max);
    saveSettings();
    renderSettings();
  };
  [['.minus', -1], ['.plus', 1]].forEach(([sel, dir]) => {
    const btn = row.querySelector(sel);
    let t1 = null, t2 = null;
    const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      change(dir);
      t1 = setTimeout(() => { t2 = setInterval(() => change(dir), 90); }, 400);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
  });
});

// ---------- Ablaufplan ----------
// Segment: { type: 'prep'|'work'|'rest'|'roundRest', dur, ex, round }
function buildPlan() {
  const s = settings, plan = [];
  if (s.prep > 0) plan.push({ type: 'prep', dur: s.prep, ex: 1, round: 1 });
  for (let r = 1; r <= s.rounds; r++) {
    for (let e = 1; e <= s.exercises; e++) {
      plan.push({ type: 'work', dur: s.work, ex: e, round: r });
      const lastEx = e === s.exercises, lastRound = r === s.rounds;
      if (!lastEx) {
        if (s.rest > 0) plan.push({ type: 'rest', dur: s.rest, ex: e + 1, round: r });
      } else if (!lastRound) {
        // Zwischen den Runden: Rundenpause, ersatzweise normale Pause
        if (s.roundRest > 0) plan.push({ type: 'roundRest', dur: s.roundRest, ex: 1, round: r + 1 });
        else if (s.rest > 0) plan.push({ type: 'rest', dur: s.rest, ex: 1, round: r + 1 });
      }
    }
  }
  return plan;
}

const LABEL = { prep: 'Bereit machen', work: 'Übung', rest: 'Pause', roundRest: 'Rundenpause', done: 'Geschafft!' };

// ---------- Audio ----------
let ctx = null;
function initAudio() {
  // Andere Audio-Apps (z. B. Musik) nur kurz leiser machen statt stoppen (Safari 17+)
  try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch (e) { /* ignore */ }
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  // stiller Puffer entsperrt Audio unter iOS
  const b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource();
  src.buffer = b; src.connect(ctx.destination); src.start(0);
}
function tone(freq, dur, when = 0, vol = 0.9) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.01);
  g.gain.setValueAtTime(vol * 0.35, t + dur - 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function vibrate(p) { if (navigator.vibrate) navigator.vibrate(p); }
const sound = {
  tick()     { tone(880, 0.12); vibrate(60); },
  work()     { tone(1320, 0.6); vibrate([200, 80, 200]); },
  rest()     { tone(660, 0.6); vibrate(400); },
  done()     { tone(1046, 0.18, 0); tone(1318, 0.18, 0.22); tone(1568, 0.5, 0.44); vibrate([150, 80, 150, 80, 400]); },
};

// ---------- Display anlassen ----------
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } } catch (e) { /* nicht unterstützt */ }
}
function releaseAwake() { if (wakeLock) { wakeLock.release(); wakeLock = null; } }

// ---------- Timer ----------
const state = { plan: [], idx: 0, segStart: 0, pausedAt: null, timer: null, lastShown: null };
const now = () => performance.now();

function start() {
  initAudio();
  keepAwake();
  state.plan = buildPlan();
  state.idx = 0;
  state.pausedAt = null;
  state.segStart = now();
  state.lastShown = null;
  $('setup').classList.add('hidden');
  $('run').classList.remove('hidden');
  $('pause').textContent = 'Pause';
  announce(state.plan[0]);
  clearInterval(state.timer);
  state.timer = setInterval(tick, 100);
  tick();
}

function announce(seg) {
  if (!seg) return;
  if (seg.type === 'work') sound.work(); else sound.rest();
}

function advance(silent) {
  const seg = state.plan[state.idx];
  state.segStart += seg.dur * 1000;
  state.idx++;
  state.lastShown = null;
  if (state.idx >= state.plan.length) { finish(); return false; }
  if (!silent) announce(state.plan[state.idx]);
  return true;
}

function tick() {
  if (state.pausedAt !== null || state.idx >= state.plan.length) return;
  // Falls die App im Hintergrund war: verpasste Abschnitte nachholen
  let seg = state.plan[state.idx];
  let remaining = seg.dur - (now() - state.segStart) / 1000;
  let skipped = 0;
  while (remaining <= 0) {
    const willOverflow = state.idx + 1 < state.plan.length &&
      remaining + state.plan[state.idx + 1].dur <= 0;
    if (!advance(willOverflow)) return;
    skipped++;
    seg = state.plan[state.idx];
    remaining = seg.dur - (now() - state.segStart) / 1000;
  }
  const shown = Math.ceil(remaining);
  if (shown !== state.lastShown) {
    if (state.lastShown !== null && shown <= 3 && shown >= 1 && !skipped) sound.tick();
    state.lastShown = shown;
  }
  render(seg, remaining);
}

function render(seg, remaining) {
  document.body.className = 'p-' + seg.type;
  $('phase').textContent = LABEL[seg.type];
  $('time').textContent = fmt(Math.ceil(remaining));
  const s = settings;
  $('info').textContent = 'Übung ' + seg.ex + ' / ' + s.exercises + '  ·  Runde ' + seg.round + ' / ' + s.rounds;
  $('barFill').style.width = (100 * (1 - remaining / seg.dur)) + '%';
  const nx = state.plan[state.idx + 1];
  $('next').textContent = nx
    ? 'Danach: ' + (nx.type === 'work' ? 'Übung ' + nx.ex : LABEL[nx.type]) + ' (' + fmt(nx.dur) + ')'
    : 'Danach: Ende';
  let left = remaining;
  for (let i = state.idx + 1; i < state.plan.length; i++) left += state.plan[i].dur;
  $('remaining').textContent = 'Restzeit gesamt: ' + fmt(left);
}

function finish() {
  clearInterval(state.timer);
  sound.done();
  document.body.className = 'p-done';
  $('phase').textContent = LABEL.done;
  $('time').textContent = '0:00';
  $('barFill').style.width = '100%';
  $('next').textContent = '';
  $('remaining').textContent = '';
  $('pause').textContent = 'Fertig';
  releaseAwake();
}

function togglePause() {
  if (state.idx >= state.plan.length) { stop(); return; }
  if (state.pausedAt === null) {
    state.pausedAt = now();
    $('pause').textContent = 'Weiter';
    $('phase').textContent = 'Pausiert';
  } else {
    initAudio();
    state.segStart += now() - state.pausedAt;
    state.pausedAt = null;
    $('pause').textContent = 'Pause';
    tick();
  }
}

function skip() {
  if (state.idx >= state.plan.length) return;
  const seg = state.plan[state.idx];
  const t = state.pausedAt !== null ? state.pausedAt : now();
  state.segStart = t - seg.dur * 1000; // aktuellen Abschnitt als beendet markieren
  if (state.pausedAt !== null) {
    if (advance(false)) render(state.plan[state.idx], state.plan[state.idx].dur);
  } else {
    tick();
  }
}

function stop() {
  const running = state.idx < state.plan.length;
  if (running && !confirm('Training beenden?')) return;
  clearInterval(state.timer);
  state.plan = [];
  state.idx = 0;
  releaseAwake();
  document.body.className = '';
  $('run').classList.add('hidden');
  $('setup').classList.remove('hidden');
}

$('start').addEventListener('click', start);
$('pause').addEventListener('click', togglePause);
$('skip').addEventListener('click', skip);
$('stop').addEventListener('click', stop);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.plan.length && state.idx < state.plan.length) {
    keepAwake();
    if (ctx && ctx.state !== 'running') ctx.resume();
    tick();
  }
});

renderSettings();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
