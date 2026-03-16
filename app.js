/* ============================================================
   NutriTrack PWA — app.js
   Full logic: meals, streaks, chart, calendar, achievements,
   notifications, PWA install, localStorage
   ============================================================ */
'use strict';

// ── Config ──────────────────────────────────────────────────
const SK = 'nutritrack_v2';

const MEALS = ['desayuno', 'almuerzo', 'merienda', 'cena'];
const MEAL_LABELS = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', merienda: 'Merienda', cena: 'Cena' };
const MEAL_NOTIF = {
  desayuno: { h: 8,  m: 0,  msg: 'Recordá registrar tu desayuno ☀️' },
  almuerzo: { h: 13, m: 0,  msg: 'Recordá registrar tu almuerzo 🍽️' },
  merienda: { h: 17, m: 0,  msg: 'Recordá registrar tu merienda ☕' },
  cena:     { h: 21, m: 0,  msg: 'Recordá registrar tu cena 🌙' },
};

const PHRASES = [
  'Cada día cuenta 💪',
  'La constancia construye resultados.',
  'Tu yo del futuro te lo va a agradecer.',
  'Hoy elegiste mejorar.',
  'El cambio se construye día a día.',
  'Pequeñas decisiones, grandes resultados.',
  'Confía en el proceso.',
  'Lo que hoy cuesta, mañana se agradece.',
  'Estás más cerca de tu objetivo que ayer.',
  'Un paso más, cada día.',
  'La disciplina es libertad.',
  'Tu cuerpo refleja lo que haces todos los días.',
  'No necesitás ser perfecto, solo consistente.',
  'El sacrificio de hoy es el resultado de mañana.',
  'Cada comida es una decisión.',
  'Vos podés más de lo que creés.',
  'La motivación arranca, el hábito sostiene.',
  'Elige hoy la versión que querés ser mañana.',
  'Cada semana es una nueva oportunidad.',
  'Estás construyendo algo grande.',
  'El proceso es la meta.',
  'No te rindas, los resultados llegan.',
  'Hoy es un gran día para mejorar.',
  'Tu meta más cercana que nunca.',
  'La salud es la mejor inversión.',
  'Sé la razón de tu propio orgullo.',
  'Cada "no" a lo que te aleja, es un "sí" a tu objetivo.',
  'Un cuerpo sano es el primer lujo.',
  'Progresa, no te paralices.',
  'Eres capaz. Ya lo estás demostrando.',
  'Cuida tu cuerpo, es el único lugar donde tenés que vivir.',
  'La fuerza viene de seguir cuando querés parar.',
  'Celebrá cada pequeña victoria.',
  'El éxito está en los hábitos diarios.',
  'Eres tu mejor proyecto.',
  'Nada cambia si nada cambia.',
  'Hazlo aunque no tengas ganas.',
  'El que no arriesga no gana. Ya arrancaste.',
  'Tu racha habla de tu carácter.',
  'Confía en quien estás devolviendo.',
  'Más cerca. Siempre más cerca.',
  'Un día a la vez.',
  'No mires cuánto falta, mirá cuánto avanzaste.',
  'Eres la suma de tus decisiones diarias.',
  'Hoy, bien. Mañana, mejor.',
  'El camino se hace caminando.',
  'Tu mejor versión ya empezó.',
  'Cada registro es un acto de cuidado propio.',
  'Brilla con lo que tenés hoy.',
  'Este es tu momento.',
];

const ACHIEVEMENTS = [
  { id: 'first_meal',    icon: '🍽️', name: 'Primera comida',      desc: 'Registraste tu primera comida.',      check: (s) => totalMeals(s) >= 1 },
  { id: 'first_day',    icon: '📅', name: 'Primer día completo',  desc: 'Registraste al menos una comida.',    check: (s) => Object.keys(s.dias).length >= 1 },
  { id: 'week_1',       icon: '🔥', name: 'Una semana',           desc: 'Alcanzaste 7 días de racha.',         check: (s) => s.racha >= 7 },
  { id: 'streak_10',    icon: '💯', name: 'Racha de 10 días',     desc: '10 días seguidos dentro del objetivo.',check: (s) => s.racha >= 10 },
  { id: 'streak_30',    icon: '🏆', name: 'Mes completo',         desc: '30 días de racha consecutiva.',       check: (s) => s.racha >= 30 },
  { id: 'meals_30',     icon: '🥗', name: '30 comidas',           desc: 'Registraste 30 comidas.',             check: (s) => totalMeals(s) >= 30 },
  { id: 'meals_100',    icon: '🍱', name: '100 comidas',          desc: 'Registraste 100 comidas.',            check: (s) => totalMeals(s) >= 100 },
  { id: 'weight_log_1', icon: '⚖️', name: 'Primera pesada',       desc: 'Registraste tu primer peso.',         check: (s) => (s.pesoHistorial || []).length >= 1 },
  { id: 'kg_lost_5',    icon: '📉', name: '5 kg menos',           desc: 'Perdiste 5 kg desde el inicio.',      check: (s) => kgLost(s) >= 5 },
  { id: 'kg_lost_10',   icon: '🎯', name: '10 kg menos',          desc: 'Perdiste 10 kg desde el inicio.',     check: (s) => kgLost(s) >= 10 },
  { id: 'goal_reached', icon: '🌟', name: '¡Objetivo logrado!',   desc: 'Alcanzaste tu peso objetivo.',        check: (s) => s.peso <= s.objetivo },
];

// ── Storage ──────────────────────────────────────────────────
function load() { try { return JSON.parse(localStorage.getItem(SK)) || null; } catch { return null; } }
function save(s) { localStorage.setItem(SK, JSON.stringify(s)); }

function defaultState(peso, objetivo, calorias) {
  return {
    peso, objetivo, calorias,
    pesoInicial: peso,
    racha: 0,
    mejorRacha: 0,
    logros: 0,
    logrosDesbloqueados: [],
    lastStreakDate: null,
    dias: {},
    notifGranted: false,
    pesoHistorial: [{ fecha: todayKey(), valor: peso }],
  };
}

// ── Date helpers ─────────────────────────────────────────────
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}
function pad(n) { return String(n).padStart(2,'0'); }

function todayData(s) {
  const k = todayKey();
  if (!s.dias[k]) s.dias[k] = { calorias: 0, meals: { desayuno:false, almuerzo:false, merienda:false, cena:false }, mealCals: { desayuno:0, almuerzo:0, merienda:0, cena:0 } };
  return s.dias[k];
}

function parseW(v) { return parseFloat(String(v).replace(',','.')); }
function fmtW(v) { return String(v).replace('.',','); }

// ── Stat helpers ─────────────────────────────────────────────
function totalMeals(s) {
  let n = 0;
  for (const d of Object.values(s.dias)) for (const m of MEALS) if (d.meals[m]) n++;
  return n;
}
function kgLost(s) {
  const diff = (s.pesoInicial || s.peso) - s.peso;
  return Math.max(0, diff);
}

// ── Streak ───────────────────────────────────────────────────
function updateStreak(s) {
  const today = todayKey();
  if (s.lastStreakDate === today) return;

  const yd = new Date(); yd.setDate(yd.getDate()-1);
  const ykey = `${yd.getFullYear()}-${pad(yd.getMonth()+1)}-${pad(yd.getDate())}`;
  const yday = s.dias[ykey];

  if (yday) {
    if (yday.calorias > 0 && yday.calorias <= s.calorias) {
      s.racha++;
    } else if (yday.calorias > s.calorias) {
      s.racha = 0;
    }
  }

  if (s.racha > (s.mejorRacha || 0)) s.mejorRacha = s.racha;
  s.lastStreakDate = today;
  save(s);
}

// ── Achievements ─────────────────────────────────────────────
function checkAchievements(s) {
  const prev = new Set(s.logrosDesbloqueados || []);
  let newUnlock = false;
  for (const a of ACHIEVEMENTS) {
    if (!prev.has(a.id) && a.check(s)) {
      s.logrosDesbloqueados.push(a.id);
      newUnlock = true;
      showToast(`🏆 ¡Logro desbloqueado! ${a.name}`);
    }
  }
  if (newUnlock) save(s);
}

// ── Modal ─────────────────────────────────────────────────────
let modalResolve = null;
const modalEl      = document.getElementById('modal');
const modalTitleEl = document.getElementById('modal-title');
const modalInputEl = document.getElementById('modal-input');
const modalHintEl  = document.getElementById('modal-hint');
const modalCancel  = document.getElementById('modal-cancel');
const modalConfirm = document.getElementById('modal-confirm');

function openModal(title, placeholder, hint='') {
  return new Promise(res => {
    modalResolve = res;
    modalTitleEl.textContent = title;
    modalInputEl.placeholder = placeholder;
    modalInputEl.value = '';
    modalHintEl.textContent = hint;
    modalEl.classList.remove('hidden');
    setTimeout(() => modalInputEl.focus(), 80);
  });
}
function closeModal(v) {
  modalEl.classList.add('hidden');
  if (modalResolve) { modalResolve(v); modalResolve = null; }
}
modalCancel.addEventListener('click', () => closeModal(null));
modalConfirm.addEventListener('click', () => closeModal(modalInputEl.value));
modalEl.addEventListener('click', e => { if (e.target === modalEl) closeModal(null); });
modalInputEl.addEventListener('keydown', e => { if (e.key === 'Enter') closeModal(modalInputEl.value); });

// ── Toast ─────────────────────────────────────────────────────
let toastT = null;
const toastEl = document.getElementById('toast');
function showToast(msg, ms=3000) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  requestAnimationFrame(() => requestAnimationFrame(() => toastEl.classList.add('show')));
  clearTimeout(toastT);
  toastT = setTimeout(() => {
    toastEl.classList.remove('show');
    setTimeout(() => toastEl.classList.add('hidden'), 260);
  }, ms);
}

// ── Chart ─────────────────────────────────────────────────────
let weightChart = null;

function renderChart(s) {
  const hist = s.pesoHistorial || [];
  const chartEmpty = document.getElementById('chart-empty');
  const canvas = document.getElementById('weight-chart');

  if (hist.length < 2) {
    chartEmpty.classList.remove('hidden');
    canvas.style.display = 'none';
    return;
  }
  chartEmpty.classList.add('hidden');
  canvas.style.display = 'block';

  const labels = hist.map(h => {
    const parts = h.fecha.split('-');
    return `${parts[2]}/${parts[1]}`;
  });
  const data = hist.map(h => h.valor);

  if (weightChart) weightChart.destroy();

  weightChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Peso (kg)',
        data,
        borderColor: '#34C759',
        backgroundColor: 'rgba(52,199,89,0.08)',
        borderWidth: 2,
        pointBackgroundColor: '#34C759',
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4,
      }],
    },
    options: {
      responsive: true,
      animation: { duration: 600 },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: ctx => `${fmtW(ctx.parsed.y)} kg` },
          backgroundColor: '#1a1a1a',
          titleColor: '#fff',
          bodyColor: '#34C759',
          borderColor: 'rgba(255,255,255,0.07)',
          borderWidth: 1,
        },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 10 } } },
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.4)', font: { size: 10 }, callback: v => fmtW(v)+' kg' } },
      },
    },
  });
}

// ── Consistency Calendar ──────────────────────────────────────
function renderCalendar(s) {
  const grid = document.getElementById('consistency-grid');
  grid.innerHTML = '';

  const today = todayKey();
  const cells = 84; // 12 weeks

  for (let i = cells-1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const day = s.dias[key];
    const cell = document.createElement('div');
    cell.className = 'c-cell';
    if (key === today) cell.classList.add('today');
    if (day && day.calorias > 0) {
      if (day.calorias <= s.calorias) cell.classList.add('good');
      else cell.classList.add('over');
    }
    cell.title = key;
    grid.appendChild(cell);
  }
}

// ── Awards ────────────────────────────────────────────────────
function renderAwards(s) {
  const list = document.getElementById('awards-list');
  list.innerHTML = '';
  const unlocked = new Set(s.logrosDesbloqueados || []);
  for (const a of ACHIEVEMENTS) {
    const isUnlocked = unlocked.has(a.id);
    const el = document.createElement('div');
    el.className = `award-item ${isUnlocked ? 'unlocked' : 'locked'}`;
    el.innerHTML = `
      <span class="award-icon">${a.icon}</span>
      <div class="award-info">
        <div class="award-name">${a.name}</div>
        <div class="award-desc">${a.desc}</div>
      </div>
      <span class="award-badge">${isUnlocked ? 'Desbloqueado' : 'Bloqueado'}</span>
    `;
    list.appendChild(el);
  }
}

// ── Stats ─────────────────────────────────────────────────────
function renderStats(s) {
  document.getElementById('stat-days').textContent = Object.keys(s.dias).filter(k => s.dias[k].calorias > 0).length;
  document.getElementById('stat-meals').textContent = totalMeals(s);
  document.getElementById('stat-best-streak').textContent = s.mejorRacha || s.racha || 0;
  const diff = ((s.pesoInicial || s.peso) - s.peso);
  document.getElementById('stat-kg-lost').textContent = diff > 0 ? '-' + fmtW(Math.round(diff*10)/10) : '0';
}

// ── Dashboard render ──────────────────────────────────────────
function renderDash(s) {
  const day = todayData(s);

  // Weight
  document.getElementById('cur-weight-disp').textContent = fmtW(s.peso) + ' kg';
  document.getElementById('tgt-weight-disp').textContent = 'Objetivo: ' + fmtW(s.objetivo) + ' kg';
  const diff = s.peso - s.objetivo;
  const diffEl = document.getElementById('weight-diff');
  if (Math.abs(diff) < 0.1) {
    diffEl.textContent = '¡Objetivo alcanzado! 🎉'; diffEl.className = 'weight-diff positive';
  } else if (diff > 0) {
    diffEl.textContent = `Faltan ${fmtW(Math.round(diff*10)/10)} kg`; diffEl.className = 'weight-diff';
  } else {
    diffEl.textContent = `${fmtW(Math.round(Math.abs(diff)*10)/10)} kg por encima del objetivo`; diffEl.className = 'weight-diff negative';
  }

  // Streak
  document.getElementById('streak-disp').textContent = s.racha;

  // Calories
  const consumed = day.calorias;
  const goal = s.calorias;
  const pct = Math.min(100, Math.round((consumed/goal)*100));
  document.getElementById('cals-consumed').textContent = consumed;
  document.getElementById('cals-goal-disp').textContent = goal;
  document.getElementById('cals-pct').textContent = pct + '%';
  document.getElementById('prog-fill').style.width = pct + '%';

  const badge = document.getElementById('cals-pct');
  const fill  = document.getElementById('prog-fill');
  const warn  = document.getElementById('cals-warn');
  if (consumed > goal) {
    fill.classList.add('over'); badge.classList.add('warn'); warn.classList.remove('hidden');
  } else {
    fill.classList.remove('over'); badge.classList.remove('warn'); warn.classList.add('hidden');
  }

  // Meals
  MEALS.forEach(meal => {
    const btn = document.getElementById('mc-' + meal);
    const kcalEl = document.getElementById('mk-' + meal);
    const macEl = document.getElementById('mac-' + meal);
    if (day.meals[meal]) {
      btn.classList.add('done'); btn.disabled = true;
      kcalEl.textContent = day.mealCals[meal] + ' kcal';
      macEl.classList.add('logged');
      macEl.querySelector('span:last-child').textContent = day.mealCals[meal] + ' kcal';
    } else {
      btn.classList.remove('done'); btn.disabled = false;
      kcalEl.textContent = '—';
      macEl.classList.remove('logged');
      macEl.querySelector('span:last-child').textContent = '—';
    }
  });

  // Date
  const now = new Date();
  document.getElementById('today-date').textContent =
    now.toLocaleDateString('es-AR', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  // Notif btn
  if (s.notifGranted || Notification.permission === 'granted') {
    document.getElementById('notif-btn').textContent = '🔔✓';
  }
}

// ── Meals ─────────────────────────────────────────────────────
function bindMeals(s) {
  MEALS.forEach(meal => {
    document.getElementById('mc-' + meal).addEventListener('click', async () => {
      const day = todayData(s);
      if (day.meals[meal]) { showToast(`⚠️ Ya registraste ${MEAL_LABELS[meal]} hoy`); return; }
      const val = await openModal(`Calorías — ${MEAL_LABELS[meal]}`, '350', 'Ingresá las kilocalorías');
      if (val === null) return;
      const n = parseInt(val, 10);
      if (isNaN(n) || n < 0) { showToast('Valor inválido'); return; }
      day.meals[meal] = true; day.mealCals[meal] = n; day.calorias += n;
      save(s); renderDash(s); checkAchievements(s);
      showToast(`✅ ${MEAL_LABELS[meal]} — ${n} kcal`);
    });
  });
}

// ── Weight log ────────────────────────────────────────────────
function bindWeight(s) {
  document.getElementById('log-weight-btn').addEventListener('click', async () => {
    const val = await openModal('Nuevo peso', fmtW(s.peso), 'kilogramos (ej: 91,5)');
    if (val === null) return;
    const n = parseW(val);
    if (isNaN(n) || n <= 0) { showToast('Peso inválido'); return; }
    s.peso = n;
    const hoy = todayKey();
    const hist = s.pesoHistorial || [];
    const last = hist[hist.length-1];
    if (!last || last.fecha !== hoy) hist.push({ fecha: hoy, valor: n });
    else hist[hist.length-1].valor = n;
    s.pesoHistorial = hist;
    save(s); renderDash(s); renderChart(s); renderStats(s); checkAchievements(s);
    showToast(`⚖️ Peso actualizado — ${fmtW(n)} kg`);
  });
}

// ── Notifications ─────────────────────────────────────────────
function scheduleNotif(meal) {
  if (Notification.permission !== 'granted') return;
  const { h, m, msg } = MEAL_NOTIF[meal];
  const now = new Date();
  const target = new Date(); target.setHours(h, m, 0, 0);
  let delay = target - now;
  if (delay <= 0) delay += 86400000;
  setTimeout(() => {
    new Notification('NutriTrack', { body: msg });
    setInterval(() => new Notification('NutriTrack', { body: msg }), 86400000);
  }, delay);
}

function bindNotif(s) {
  document.getElementById('notif-btn').addEventListener('click', async () => {
    if (!('Notification' in window)) { showToast('Tu navegador no soporta notificaciones'); return; }
    if (Notification.permission === 'granted') { showToast('Las notificaciones ya están activas ✓'); return; }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      s.notifGranted = true; save(s); renderDash(s);
      MEALS.forEach(scheduleNotif);
      showToast('🔔 Notificaciones activadas');
    } else { showToast('Permiso denegado'); }
  });
  if (s.notifGranted && Notification.permission === 'granted') MEALS.forEach(scheduleNotif);
}

// ── Tabs ─────────────────────────────────────────────────────
function bindTabs(s) {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.tab;
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      tab.classList.add('active');
      document.getElementById('panel-' + id).classList.remove('hidden');
      if (id === 'progress') { renderChart(s); renderStats(s); }
      if (id === 'calendar') renderCalendar(s);
      if (id === 'awards')   { checkAchievements(s); renderAwards(s); }
    });
  });
}

// ── Reset ─────────────────────────────────────────────────────
function bindReset() {
  const menu  = document.getElementById('side-menu');
  const rmod  = document.getElementById('reset-modal');
  document.getElementById('menu-btn').addEventListener('click', () => menu.classList.remove('hidden'));
  document.getElementById('menu-close').addEventListener('click', () => menu.classList.add('hidden'));
  menu.addEventListener('click', e => { if (e.target === menu) menu.classList.add('hidden'); });
  document.getElementById('menu-reset').addEventListener('click', () => { menu.classList.add('hidden'); rmod.classList.remove('hidden'); });
  document.getElementById('reset-cancel').addEventListener('click', () => rmod.classList.add('hidden'));
  rmod.addEventListener('click', e => { if (e.target === rmod) rmod.classList.add('hidden'); });
  document.getElementById('reset-confirm').addEventListener('click', () => { localStorage.removeItem(SK); location.reload(); });
}

// ── PWA install ───────────────────────────────────────────────
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredInstall = e;
});

// ── Service Worker ────────────────────────────────────────────
function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').catch(console.warn);
  }
}

// ── Setup screen ──────────────────────────────────────────────
function showSetup() {
  document.getElementById('setup-screen').classList.remove('hidden');

  const steps = [1,2,3];
  function goTo(n) {
    steps.forEach(i => {
      document.getElementById('step-'+i).classList.toggle('hidden', i !== n);
      document.getElementById('dot-'+i).classList.toggle('active', i === n);
    });
  }
  goTo(1);

  document.getElementById('btn-step1').addEventListener('click', () => {
    const v = parseW(document.getElementById('s-cur-weight').value);
    if (isNaN(v)||v<=0) { showToast('Ingresá un peso válido'); return; }
    goTo(2); setTimeout(() => document.getElementById('s-tgt-weight').focus(), 80);
  });
  document.getElementById('btn-step2').addEventListener('click', () => {
    const v = parseW(document.getElementById('s-tgt-weight').value);
    if (isNaN(v)||v<=0) { showToast('Ingresá un peso objetivo válido'); return; }
    goTo(3); setTimeout(() => document.getElementById('s-cal-goal').focus(), 80);
  });
  document.getElementById('btn-start').addEventListener('click', () => {
    const cw = parseW(document.getElementById('s-cur-weight').value);
    const tw = parseW(document.getElementById('s-tgt-weight').value);
    const cg = parseInt(document.getElementById('s-cal-goal').value, 10);
    if (isNaN(cw)||cw<=0||isNaN(tw)||tw<=0||isNaN(cg)||cg<=0) { showToast('Completá todos los campos'); return; }
    const s = defaultState(cw, tw, cg);
    save(s); initApp(s);
  });

  // Enter key flow
  ['s-cur-weight','s-tgt-weight'].forEach((id, idx) => {
    document.getElementById(id).addEventListener('keydown', e => {
      if (e.key==='Enter') document.getElementById(['btn-step1','btn-step2'][idx]).click();
    });
  });
  document.getElementById('s-cal-goal').addEventListener('keydown', e => {
    if (e.key==='Enter') document.getElementById('btn-start').click();
  });
}

// ── Init app ──────────────────────────────────────────────────
function initApp(s) {
  document.getElementById('setup-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');

  // Phrase
  document.getElementById('motive-text').textContent = PHRASES[Math.floor(Math.random()*PHRASES.length)];

  updateStreak(s);
  renderDash(s);
  bindMeals(s);
  bindWeight(s);
  bindNotif(s);
  bindTabs(s);
  bindReset();
}

// ── Bootstrap ─────────────────────────────────────────────────
(function boot() {
  registerSW();
  const s = load();
  if (s && s.peso) initApp(s);
  else showSetup();
})();