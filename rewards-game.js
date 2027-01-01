import {
  doc, getDoc, setDoc, collection, getDocs, query, orderBy, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

export const STREAK_MILESTONES = [2, 3, 4, 5, 10, 15, 25, 50, 100];
export const COMMENT_MILESTONES = [1, 5, 10, 20, 30, 50, 100, 200, 300, 400, 500, 1000];
export const PHOTO_MILESTONES = [5, 10, 25, 50, 75, 100, 200, 300, 400, 500, 750, 1000];

export const VEHICLES = [
  { id: 'rostlaube', name: 'Mainzer Rostlaube', kind: 'auto', bonus: 0.01, color: '#8c6d46', tag: '+1% Grip' },
  { id: 'einkaufswagen', name: 'Turbo-Einkaufswagen', kind: 'gimmick', bonus: 0.015, color: '#5c768d', tag: '+1,5% Kurve' },
  { id: 'seifenkiste', name: 'Eichen-Seifenkiste', kind: 'auto', bonus: 0.02, color: '#a98760', tag: '+2% Start' },
  { id: 'doppeldecker', name: 'Washi-Doppeldecker', kind: 'flugzeug', bonus: 0.025, color: '#b83b2a', tag: '+2,5% Gleit' },
  { id: 'schachmobil', name: 'Springer-Mobil', kind: 'gimmick', bonus: 0.025, color: '#34465a', tag: '+2,5% Sprung' },
  { id: 'zeitungsente', name: 'Rhein-Ente', kind: 'auto', bonus: 0.03, color: '#4c7c66', tag: '+3% Stabilität' },
  { id: 'rasenmaeher', name: 'V8-Rasenmäher', kind: 'gimmick', bonus: 0.03, color: '#6b8e23', tag: '+3% Schub' },
  { 'id': 'zephyr', name: 'Sumi-Gleiter', kind: 'flugzeug', bonus: 0.035, color: '#292927', tag: '+3,5% Tempo' },
  { id: 'pizza-roller', name: 'Vespa „ Margherita“', kind: 'auto', bonus: 0.035, color: '#c45b3b', tag: '+3,5% Handling' },
  { id: 'heissluft', name: 'Buntspecht-Ballon', kind: 'flugzeug', bonus: 0.04, color: '#d48c46', tag: '+4% Aufwind' },
  { id: 'traktor', name: 'Keller-Trecker', kind: 'auto', bonus: 0.04, color: '#556b2f', tag: '+4% Panzer' },
  { id: 'raketen-sofa', name: 'Raketen-Sofa', kind: 'gimmick', bonus: 0.045, color: '#9e4770', tag: '+4,5% Nitro' },
  { id: 'concorde-pappe', name: 'Papp-Concorde', kind: 'flugzeug', bonus: 0.05, color: '#7c9ab8', tag: '+5% Endspeed' },
  { id: 'specht-jet', name: 'Dr.-Specht-Interceptor', kind: 'flugzeug', bonus: 0.05, color: '#b83b2a', tag: '+5% Siegchance' }
];

export function vehicleSvg(v) {
  if (v.kind === 'flugzeug') {
    return `<svg viewBox="0 0 64 36" aria-hidden="true">
      <path d="M6 20 L24 18 L36 7 L43 7 L38 18 L54 17 L60 12 L62 19 L55 23 L38 24 L45 31 L38 31 L27 24 L10 25 Z" fill="${v.color}"/>
      <circle cx="44" cy="19" r="2.2" fill="#f6f4ef"/>
    </svg>`;
  }
  if (v.kind === 'gimmick') {
    return `<svg viewBox="0 0 64 36" aria-hidden="true">
      <rect x="10" y="13" width="38" height="12" rx="4" fill="${v.color}"/>
      <path d="M48 16 L60 19 L48 23 Z" fill="#b83b2a"/>
      <circle cx="19" cy="28" r="5" fill="#292927"/><circle cx="19" cy="28" r="2" fill="#f6f4ef"/>
      <circle cx="43" cy="28" r="5" fill="#292927"/><circle cx="43" cy="28" r="2" fill="#f6f4ef"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 64 36" aria-hidden="true">
    <path d="M8 23 L14 14 L38 14 L46 20 L57 21 L57 27 L8 27 Z" fill="${v.color}"/>
    <rect x="18" y="16" width="16" height="5" rx="1" fill="#f6f4ef" opacity=".85"/>
    <circle cx="18" cy="27" r="5.5" fill="#292927"/><circle cx="18" cy="27" r="2.2" fill="#f6f4ef"/>
    <circle cx="47" cy="27" r="5.5" fill="#292927"/><circle cx="47" cy="27" r="2.2" fill="#f6f4ef"/>
  </svg>`;
}

function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

export async function evaluateRewards(db, uid, userName, eventHint = null) {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  const data = snap.exists() ? snap.data() : {};

  const stats = {
    streak: 0,
    lastLoginDay: '',
    comments: 0,
    photos: 0,
    supermarketShared: false,
    claimedMilestones: [],
    ...(data.stats || {})
  };
  const vehicles = Array.isArray(data.vehicles) ? [...data.vehicles] : ['rostlaube'];
  const today = dayKey();
  const yday = yesterdayKey();

  // Login-Streak aktualisieren
  if (stats.lastLoginDay !== today) {
    if (stats.lastLoginDay === yday) stats.streak += 1;
    else stats.streak = 1;
    stats.lastLoginDay = today;
  }

  if (eventHint === 'comment') stats.comments += 1;
  if (eventHint === 'photo') stats.photos += 1;
  if (eventHint === 'supermarket') stats.supermarketShared = true;

  const claimed = new Set(stats.claimedMilestones);
  const newlyUnlocked = [];

  const checkList = (prefix, value, list) => {
    for (const m of list) {
      const key = `${prefix}:${m}`;
      if (value >= m && !claimed.has(key)) {
        claimed.add(key);
        const pool = VEHICLES.filter(v => !vehicles.includes(v.id));
        const pickPool = pool.length ? pool : VEHICLES;
        const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
        if (!vehicles.includes(chosen.id)) vehicles.push(chosen.id);
        newlyUnlocked.push({ milestoneLabel: `${m}er ${prefix === 'streak' ? 'Login-Serie' : prefix === 'comment' ? 'Kommentar' : 'Bild'}`, vehicle: chosen });
      }
    }
  };

  checkList('streak', stats.streak, STREAK_MILESTONES);
  checkList('comment', stats.comments, COMMENT_MILESTONES);
  checkList('photo', stats.photos, PHOTO_MILESTONES);

  if (stats.supermarketShared && !claimed.has('supermarket:share')) {
    claimed.add('supermarket:share');
    const pool = VEHICLES.filter(v => !vehicles.includes(v.id));
    const pickPool = pool.length ? pool : VEHICLES;
    const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
    if (!vehicles.includes(chosen.id)) vehicles.push(chosen.id);
    newlyUnlocked.push({ milestoneLabel: 'Supermarkt geteilt', vehicle: chosen });
  }

  stats.claimedMilestones = [...claimed];
  const activeVehicle = VEHICLES.find(v => v.id === data.activeVehicle)
    ? data.activeVehicle
    : vehicles[vehicles.length - 1] || 'rostlaube';

  await setDoc(userRef, {
    name: userName || data.name || 'Mitglied',
    stats,
    vehicles,
    activeVehicle,
    updatedAt: serverTimestamp()
  }, { merge: true });

  return { stats, vehicles, activeVehicle, newlyUnlocked };
}

export async function saveRaceScore(db, uid, userName, vehicleId, score, wins) {
  const ref = doc(db, 'leaderboard', uid);
  const snap = await getDoc(ref);
  const prev = snap.exists() ? snap.data() : { bestScore: 0, wins: 0 };
  const bestScore = Math.max(prev.bestScore || 0, Math.round(score));
  const totalWins = (prev.wins || 0) + (wins ? 1 : 0);

  await setDoc(ref, {
    uid,
    name: userName || 'Mitglied',
    vehicleId,
    bestScore,
    wins: totalWins,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export async function fetchLeaderboard(db) {
  const snap = await getDocs(query(collection(db, 'leaderboard'), orderBy('bestScore', 'desc'), limit(10)));
  return snap.docs.map((d, i) => ({ rank: i + 1, ...d.data() }));
}
export function mountSprintGame(container, { db, uid, userName, vehicles, activeVehicle, onSelectVehicle, onFinish }) {
  const owned = new Set(vehicles?.length ? vehicles : ['rostlaube']);
  let selectedId = owned.has(activeVehicle) ? activeVehicle : [...owned][0];

  container.innerHTML = `
    <div class="race-top">
      <div>
        <strong>Buntspecht-Sprint</strong>
        <p class="race-sub"><span id="race-bonus"></span></p>
      </div>
      <div class="race-hud">
        <span>Punkte: <b id="race-score">0</b></span>
        <span>Siegchance: <b id="race-winchance">50%</b></span>
      </div>
    </div>
    <div id="race-garage" class="race-garage" aria-label="Garage"></div>
    <div class="race-stage">
      <canvas id="race-canvas" width="680" height="240"></canvas>
      <div id="race-overlay" class="race-overlay">
        <div id="race-msg">Bereit für den Start?</div>
        <button type="button" id="race-start">Rennen starten</button>
      </div>
    </div>
    <div class="race-controls" aria-label="Touch-Steuerung">
      <button type="button" id="race-up" class="quiet race-pad-btn">↑ Spur hoch</button>
      <button type="button" id="race-jump" class="race-pad-btn">✦ Sprung</button>
      <button type="button" id="race-down" class="quiet race-pad-btn">↓ Spur runter</button>
    </div>
    <div class="race-board-wrap">
      <h3>Leaderboard</h3>
      <ol id="race-board" class="race-board"></ol>
    </div>
  `;

  const garage = container.querySelector('#race-garage');
  const canvas = container.querySelector('#race-canvas');
  const ctx = canvas.getContext('2d');
  const overlay = container.querySelector('#race-overlay');
  const msgEl = container.querySelector('#race-msg');
  const startBtn = container.querySelector('#race-start');
  const upBtn = container.querySelector('#race-up');
  const downBtn = container.querySelector('#race-down');
  const jumpBtn = container.querySelector('#race-jump');
  const scoreEl = container.querySelector('#race-score');
  const bonusEl = container.querySelector('#race-bonus');
  const winEl = container.querySelector('#race-winchance');
  const boardEl = container.querySelector('#race-board');

  const getVehicle = id => VEHICLES.find(v => v.id === id) || VEHICLES[0];

  const renderGarage = () => {
    const v = getVehicle(selectedId);
    const totalBonus = [...owned].reduce((sum, id) => sum + getVehicle(id).bonus, 0);
    const winChance = Math.min(92, Math.round((0.5 + totalBonus * 1.4 + v.bonus) * 100));
    bonusEl.textContent = `Aktiv: ${v.name} (${v.tag})`;
    winEl.textContent = `${winChance}%`;

    garage.replaceChildren(...VEHICLES.map(item => {
      const unlocked = owned.has(item.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `garage-item ${unlocked ? '' : 'locked'} ${item.id === selectedId ? 'active' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `${vehicleSvg(item)}<span>${unlocked ? item.name : 'Gesperrt'}</span><small>${unlocked ? item.tag : 'Bonus'}</small>`;
      btn.onclick = () => {
        selectedId = item.id;
        onSelectVehicle?.(item.id);
        renderGarage();
      };
      return btn;
    }));
    return { v, winChance };
  };

  const refreshBoard = async () => {
    if (!db) return;
    try {
      const rows = await fetchLeaderboard(db);
      boardEl.replaceChildren(...rows.map(r => {
        const li = document.createElement('li');
        const rv = getVehicle(r.vehicleId);
        li.textContent = `#${r.rank} ${r.name} – ${r.bestScore} Pkt (${rv.name}, ${r.wins || 0} Siege)`;
        return li;
      }));
    } catch {
      boardEl.innerHTML = '<li>Leaderboard aktuell nicht verfügbar.</li>';
    }
  };

  let raf = null;
  let running = false;
  let lane = 1; // 0 = oben, 1 = mitte, 2 = unten
  let jump = 0;
  let score = 0;
  let speed = 5.2;
  let obstacles = [];
  let rivalX = 80;
  let frameCount = 0;

  const moveLane = delta => {
    if (!running) return;
    lane = Math.max(0, Math.min(2, lane + delta));
  };

  const triggerJump = () => {
    if (!running || jump > 1) return;
    jump = 16;
  };

  const onCanvasPointer = e => {
    if (!running) return;
    const rect = canvas.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    if (relY < 0.35) moveLane(-1);
    else if (relY > 0.65) moveLane(1);
    else triggerJump();
  };

  const onKey = e => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); moveLane(-1); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); moveLane(1); }
    else if (e.code === 'Space') { e.preventDefault(); triggerJump(); }
  };

  upBtn.addEventListener('pointerdown', e => { e.preventDefault(); moveLane(-1); });
  downBtn.addEventListener('pointerdown', e => { e.preventDefault(); moveLane(1); });
  jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); triggerJump(); });
  canvas.addEventListener('pointerdown', onCanvasPointer);
  window.addEventListener('keydown', onKey);

  const startRace = () => {
    const { v, winChance } = renderGarage();
    running = true;
    lane = 1;
    jump = 0;
    score = 0;
    speed = 5.4 + v.bonus * 35;
    obstacles = [];
    rivalX = 95;
    frameCount = 0;
    overlay.hidden = true;

    const loop = () => {
      if (!running) return;
      frameCount += 1;
      speed += 0.0028;
      score += 0.22 * (1 + v.bonus * 4);
      scoreEl.textContent = Math.floor(score);

      const rivalPush = (Math.random() - (winChance / 100) * 0.54) * 1.4;
      rivalX = Math.max(40, Math.min(canvas.width - 130, rivalX + rivalPush));

      if (frameCount % 46 === 0) {
        obstacles.push({
          x: canvas.width + 20,
          lane: Math.floor(Math.random() * 3),
          type: Math.random() < 0.25 ? 'coin' : 'rock'
        });
      }

      ctx.fillStyle = '#26282b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const laneH = canvas.height / 3;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#2f3237' : '#2a2c31';
        ctx.fillRect(0, i * laneH, canvas.width, laneH);
        ctx.strokeStyle = 'rgba(231,228,220,.14)';
        ctx.setLineDash([16, 14]);
        ctx.beginPath();
        ctx.moveTo(0, (i + 1) * laneH);
        ctx.lineTo(canvas.width, (i + 1) * laneH);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const playerX = 120;
      const playerY = lane * laneH + laneH / 2 - jump;
      let crashed = false;

      obstacles = obstacles.filter(o => {
        o.x -= speed;
        const oy = o.lane * laneH + laneH / 2;
        if (o.type === 'coin') {
          ctx.fillStyle = '#e5b54a';
          ctx.beginPath();
          ctx.arc(o.x, oy, 10, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#b83b2a';
          ctx.fillRect(o.x - 16, oy - 14, 32, 28);
        }

        if (Math.abs(o.x - playerX) < 30 && o.lane === lane && jump < 10) {
          if (o.type === 'coin') {
            score += 35;
            return false;
          }
          crashed = true;
        }
        return o.x > -40;
      });

      ctx.fillStyle = '#7c9ab8';
      ctx.fillRect(rivalX, 0 * laneH + laneH / 2 - 11, 44, 22);

      ctx.fillStyle = v.color;
      ctx.fillRect(playerX - 24, playerY - 12, 48, 24);
      ctx.fillStyle = '#f6f4ef';
      ctx.fillRect(playerX + 6, playerY - 6, 12, 6);

      if (jump > 0) jump -= 0.85;

      if (crashed || score >= 600) {
        running = false;
        const won = !crashed || Math.random() * 100 < winChance;
        const finalScore = Math.floor(score + (won ? 120 : 0));
        scoreEl.textContent = finalScore;
        msgEl.textContent = won
          ? `Sieg! ${finalScore} Punkte mit ${v.name}.`
          : `Crash bei ${finalScore} Punkten – nächster Lauf!`;
        startBtn.textContent = 'Nochmal fahren';
        overlay.hidden = false;

        if (db && uid) {
          saveRaceScore(db, uid, userName, selectedId, finalScore, won).then(refreshBoard);
        }
        onFinish?.({ score: finalScore, won, vehicle: v });
        return;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };

  startBtn.addEventListener('click', startRace);
  renderGarage();
  refreshBoard();

  return () => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    upBtn.removeEventListener('pointerdown', moveLane);
    downBtn.removeEventListener('pointerdown', moveLane);
    jumpBtn.removeEventListener('pointerdown', triggerJump);
    canvas.removeEventListener('pointerdown', onCanvasPointer);
    window.removeEventListener('keydown', onKey);
  };
}
  container.innerHTML = `
    <div class="race-top">
      <div>
        <strong>Buntspecht-Sprint</strong>
        <p class="race-sub">Leertaste / Tippen = Spurwechsel &amp; Sprung · <span id="race-bonus"></span></p>
      </div>
      <div class="race-hud">
        <span>Punkte: <b id="race-score">0</b></span>
        <span>Siegchance: <b id="race-winchance">50%</b></span>
      </div>
    </div>
    <div id="race-garage" class="race-garage"></div>
    <div class="race-stage">
      <canvas id="race-canvas" width="680" height="240"></canvas>
      <div id="race-overlay" class="race-overlay">
        <div id="race-msg">Bereit für den Start?</div>
        <button type="button" id="race-start">Rennen starten</button>
      </div>
    </div>
    <div class="race-board-wrap">
      <h3>Leaderboard</h3>
      <ol id="race-board" class="race-board"></ol>
    </div>
  `;

  const garage = container.querySelector('#race-garage');
  const canvas = container.querySelector('#race-canvas');
  const ctx = canvas.getContext('2d');
  const overlay = container.querySelector('#race-overlay');
  const msgEl = container.querySelector('#race-msg');
  const startBtn = container.querySelector('#race-start');
  const scoreEl = container.querySelector('#race-score');
  const bonusEl = container.querySelector('#race-bonus');
  const winEl = container.querySelector('#race-winchance');
  const boardEl = container.querySelector('#race-board');

  const getVehicle = id => VEHICLES.find(v => v.id === id) || VEHICLES[0];

  const renderGarage = () => {
    const v = getVehicle(selectedId);
    const totalBonus = [...owned].reduce((sum, id) => sum + getVehicle(id).bonus, 0);
    const winChance = Math.min(92, Math.round((0.5 + totalBonus * 1.4 + v.bonus) * 100));
    bonusEl.textContent = `Aktives Gefährt: ${v.name} (${v.tag})`;
    winEl.textContent = `${winChance}%`;

    garage.replaceChildren(...VEHICLES.map(item => {
      const unlocked = owned.has(item.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `garage-item ${unlocked ? '' : 'locked'} ${item.id === selectedId ? 'active' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `${vehicleSvg(item)}<span>${unlocked ? item.name : 'Gesperrt'}</span><small>${unlocked ? item.tag : 'Meilenstein'}</small>`;
      btn.onclick = () => {
        selectedId = item.id;
        onSelectVehicle?.(item.id);
        renderGarage();
      };
      return btn;
    }));
    return { v, winChance };
  };

  const refreshBoard = async () => {
    if (!db) return;
    try {
      const rows = await fetchLeaderboard(db);
      boardEl.replaceChildren(...rows.map(r => {
        const li = document.createElement('li');
        const rv = getVehicle(r.vehicleId);
        li.textContent = `#${r.rank} ${r.name} – ${r.bestScore} Pkt (${rv.name}, ${r.wins || 0} Siege)`;
        return li;
      }));
    } catch {
      boardEl.innerHTML = '<li>Leaderboard aktuell nicht verfügbar.</li>';
    }
  };

  let raf = null;
  let running = false;
  let lane = 1; // 0, 1, 2
  let jump = 0;
  let score = 0;
  let speed = 5.2;
  let obstacles = [];
  let rivalX = 80;
  let frameCount = 0;

  const switchLane = () => {
    if (!running) return;
    lane = (lane + 1) % 3;
    jump = 14;
  };

  const onKey = e => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      switchLane();
    }
  };
  canvas.addEventListener('pointerdown', switchLane);
  window.addEventListener('keydown', onKey);

  const startRace = () => {
    const { v, winChance } = renderGarage();
    running = true;
    lane = 1;
    jump = 0;
    score = 0;
    speed = 5.4 + v.bonus * 35;
    obstacles = [];
    rivalX = 95;
    frameCount = 0;
    overlay.hidden = true;

    const loop = () => {
      if (!running) return;
      frameCount += 1;
      speed += 0.0028;
      score += 0.22 * (1 + v.bonus * 4);
      scoreEl.textContent = Math.floor(score);

      // Rivalen-KI profitiert leicht von der Gewinnchance
      const rivalPush = (Math.random() - (winChance / 100) * 0.54) * 1.4;
      rivalX = Math.max(40, Math.min(canvas.width - 130, rivalX + rivalPush));

      if (frameCount % 46 === 0) {
        obstacles.push({
          x: canvas.width + 20,
          lane: Math.floor(Math.random() * 3),
          type: Math.random() < 0.25 ? 'coin' : 'rock'
        });
      }

      // Hintergrund & Fahrbahnen
      ctx.fillStyle = '#26282b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const laneH = canvas.height / 3;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#2f3237' : '#2a2c31';
        ctx.fillRect(0, i * laneH, canvas.width, laneH);
        ctx.strokeStyle = 'rgba(231,228,220,.14)';
        ctx.setLineDash([16, 14]);
        ctx.beginPath();
        ctx.moveTo(0, (i + 1) * laneH);
        ctx.lineTo(canvas.width, (i + 1) * laneH);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Hindernisse & Turbo-Münzen
      const playerX = 120;
      const playerY = lane * laneH + laneH / 2 - jump;
      let crashed = false;

      obstacles = obstacles.filter(o => {
        o.x -= speed;
        const oy = o.lane * laneH + laneH / 2;
        if (o.type === 'coin') {
          ctx.fillStyle = '#e5b54a';
          ctx.beginPath();
          ctx.arc(o.x, oy, 10, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#b83b2a';
          ctx.fillRect(o.x - 16, oy - 14, 32, 28);
        }

        if (Math.abs(o.x - playerX) < 30 && o.lane === lane && jump < 10) {
          if (o.type === 'coin') {
            score += 35;
            return false;
          }
          crashed = true;
        }
        return o.x > -40;
      });

      // Rivale
      ctx.fillStyle = '#7c9ab8';
      ctx.fillRect(rivalX, 0 * laneH + laneH / 2 - 11, 44, 22);

      // Spieler-Gefährt
      ctx.fillStyle = v.color;
      ctx.fillRect(playerX - 24, playerY - 12, 48, 24);
      ctx.fillStyle = '#f6f4ef';
      ctx.fillRect(playerX + 6, playerY - 6, 12, 6);

      if (jump > 0) jump -= 0.7;

      if (crashed || score >= 600) {
        running = false;
        const won = !crashed || Math.random() * 100 < winChance;
        const finalScore = Math.floor(score + (won ? 120 : 0));
        scoreEl.textContent = finalScore;
        msgEl.textContent = won
          ? `Sieg! ${finalScore} Punkte mit ${v.name}.`
          : `Crash bei ${finalScore} Punkten – nächster Lauf!`;
        startBtn.textContent = 'Nochmal fahren';
        overlay.hidden = false;

        if (db && uid) {
          saveRaceScore(db, uid, userName, selectedId, finalScore, won).then(refreshBoard);
        }
        onFinish?.({ score: finalScore, won, vehicle: v });
        return;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };

  startBtn.addEventListener('click', startRace);
  renderGarage();
  refreshBoard();

  return () => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', switchLane);
    window.removeEventListener('keydown', onKey);
  };
}
