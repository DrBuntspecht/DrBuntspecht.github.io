import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const STREAK = [2,3,4,5,10,15,25,50,100], COMMENTS = [1,5,10,20,30,50,100,200,300,400,500,1000], PHOTOS = [5,10,25,50,75,100,200,300,400,500,750,1000];

// Figuren: reine Optik, ohne Vorteil im Spiel. Vogelköpfe: [Kopf, Scheitel, Wangen, Schnabel, Extra]
const heads = [
  ['specht','Buntspecht',['#222','#c0392b','#f6f4ef','#666','stripe']],
  ['amsel','Amsel',['#222','#222','#333','#f2a12e']], ['blaumeise','Blaumeise',['#f2d34b','#3b7dc4','#fff','#444','stripe']],
  ['kohlmeise','Kohlmeise',['#222','#222','#fff','#444','stripe']], ['dompfaff','Dompfaff',['#d9534f','#222','#d9534f','#333']],
  ['eisvogel','Eisvogel',['#1788a8','#0f5f8c','#e8893a','#222']], ['uhu','Uhu',['#8a6a45','#6e5234','#c9ab80','#e0a030','tufts']],
  ['flamingo','Flamingo',['#f08aa8','#f08aa8','#f7b6c9','#222']], ['wiedehopf','Wiedehopf',['#dd9b5b','#c4763a','#efc395','#444','crest']],
  ['pinguin','Pinguin',['#1f2a33','#1f2a33','#fff','#f29b2e']], ['moewe','Möwe',['#f2f2f2','#cfd6dc','#fff','#f2b51d']]
];
const list = (prefix, entries) => entries.split(',').map((e, i) => { const [emoji, name] = e.split(' '); return { id:prefix + i, emoji, name }; });
export const FIGURES = [
  ...heads.map(([id, name, head]) => ({ id, name, head })),
  ...list('tier', '🦊 Fuchs,🐸 Frosch,🐼 Panda,🐯 Tiger,🐰 Hase'),
  ...list('mz', '🍷 Schoppen,🥨 Brezel,🎭 Fastnachtsmaske,🎡 Messerad,⛪ Dom,🚢 Rheinschiff,📖 Gutenberg-Bibel,🧀 Handkäs,🥁 Gardetrommel,🌭 Fleischwurst'),
  ...list('schach', '♚ König,♛ Dame,♜ Turm,♝ Läufer,♞ Springer,♟ Bauer')
];
const figure = id => FIGURES.find(f => f.id === id) || FIGURES[0];

export function drawFigure(c, id, x, y, r) {
  const f = figure(id);
  c.save(); c.translate(x, y); c.scale(r / 20, r / 20);
  const oval = (px, py, rx, ry, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, 7); c.fill(); };
  const poly = (color, pts) => { c.fillStyle = color; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.fill(); };
  if (f.head) {
    const [skin, cap, cheek, beak, extra] = f.head;
    if (extra === 'tufts') for (const s of [-1, 1]) poly(cap, [[s*6,-14],[s*18,-24],[s*16,-6]]);
    if (extra === 'crest') for (const a of [-10,-5,0,5,10]) poly(cap, [[a-3,-14],[a*1.6,-28],[a+3,-14]]);
    oval(0, 0, 18, 18, skin);
    c.save(); c.beginPath(); c.arc(0, 0, 18, 0, 7); c.clip(); oval(0, -17, 15, 10, cap); c.restore();
    for (const s of [-1, 1]) { oval(s*9, 3, 7, 8, cheek); oval(s*7, -2, 3.6, 3.6, '#fff'); oval(s*7, -2, 2.2, 2.2, '#111'); }
    if (extra === 'stripe') poly(skin === '#f2d34b' ? '#223' : '#222', [[-2,-8],[2,-8],[3,4],[-3,4]]);
    poly(beak, [[-5,4],[5,4],[0,19]]);
  } else {
    oval(0, 0, 19, 19, '#f6f4ef');
    c.fillStyle = '#222'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '28px serif';
    c.fillText(f.emoji + (f.id.startsWith('schach') ? '\uFE0E' : ''), 0, 2);
  }
  c.restore();
}
const icon = (id, size = 28) => { const cv = document.createElement('canvas'); cv.width = cv.height = size * 2; cv.style.width = cv.style.height = size + 'px'; drawFigure(cv.getContext('2d'), id, size, size, size * .75); return cv; };

const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('sv-SE'); };

export async function evaluateRewards(db, uid, userName, hint = null) {
  const ref = doc(db, 'users', uid), data = (await getDoc(ref)).data() || {};
  const stats = { streak:0, lastLoginDay:'', comments:0, photos:0, supermarketShared:false, claimedMilestones:[], ...data.stats };
  if (stats.lastLoginDay !== day()) { stats.streak = stats.lastLoginDay === day(1) ? stats.streak + 1 : 1; stats.lastLoginDay = day(); }
  if (hint === 'comment') stats.comments++;
  if (hint === 'photo') stats.photos++;
  if (hint === 'supermarket') stats.supermarketShared = true;

  const claimed = new Set(stats.claimedMilestones), fresh = [];
  const check = (key, reached, label) => { if (reached && !claimed.has(key)) { claimed.add(key); fresh.push(label); } };
  STREAK.forEach(m => check('streak:' + m, stats.streak >= m, `${m} Tage Login-Serie`));
  COMMENTS.forEach(m => check('comment:' + m, stats.comments >= m, `${m}. Kommentar`));
  PHOTOS.forEach(m => check('photo:' + m, stats.photos >= m, `${m}. Bild`));
  check('supermarket:share', stats.supermarketShared, 'Markt gespeichert');

  // Je erreichtem Meilenstein eine Figur (ersetzt auch die früheren Gefährte)
  const vehicles = (data.vehicles || []).filter(id => FIGURES.some(f => f.id === id));
  if (!vehicles.includes('specht')) vehicles.unshift('specht');
  const newlyUnlocked = [];
  while (vehicles.length < Math.min(FIGURES.length, claimed.size + 1)) {
    const open = FIGURES.filter(f => !vehicles.includes(f.id)), pick = open[Math.floor(Math.random() * open.length)];
    vehicles.push(pick.id);
    newlyUnlocked.push({ vehicle:pick, milestoneLabel:fresh[newlyUnlocked.length] || 'früherer Meilenstein' });
  }
  stats.claimedMilestones = [...claimed];
  const activeVehicle = vehicles.includes(data.activeVehicle) ? data.activeVehicle : 'specht';
  await setDoc(ref, { name:userName || data.name || 'Mitglied', stats, vehicles, activeVehicle, updatedAt:serverTimestamp() }, { merge:true });
  return { stats, vehicles, activeVehicle, newlyUnlocked };
}

async function saveScore(db, uid, name, emoji, score) {
  const ref = doc(db, 'leaderboard', uid);
  if (score <= ((await getDoc(ref)).data()?.jumpScore || 0)) return;
  await setDoc(ref, { uid, name, jumpScore:score, jumpEmoji:emoji, jumpDate:day(), updatedAt:serverTimestamp() }, { merge:true });
}

export async function renderBoard(db, el) {
  el.textContent = 'Wird geladen …';
  try {
    const snap = await getDocs(query(collection(db, 'leaderboard'), orderBy('jumpScore', 'desc'), limit(15)));
    const table = document.createElement('table');
    table.className = 'score-table';
    const row = (cells, tag = 'td') => { const tr = table.insertRow(); cells.forEach(v => { const td = document.createElement(tag); td.append(v); tr.append(td); }); };
    row(['#', 'Name', 'Datum', 'Score', 'Figur'], 'th');
    snap.docs.forEach((d, i) => { const r = d.data(); row([String(i + 1), r.name || 'Mitglied', String(r.jumpDate || '').split('-').reverse().join('.'), String(r.jumpScore), icon(r.jumpEmoji)]); });
    el.replaceChildren(snap.empty ? 'Noch keine Einträge. Der erste Platz ist frei.' : table);
  } catch { el.textContent = 'Die Rangliste ist gerade nicht verfügbar.'; }
}

export function mountSprintGame(box, { db, uid, userName, vehicles, activeVehicle, onSelectVehicle }) {
  const owned = new Set(['specht', ...(vehicles || [])]);
  let current = owned.has(activeVehicle) ? activeVehicle : 'specht';
  box.innerHTML = `<p class="race-sub">Neige dein Handy nach links und rechts. Am Computer: Pfeiltasten.</p>
    <div class="jump-stage"><canvas width="360" height="560"></canvas>
      <div class="race-overlay"><div class="jump-msg">Bereit zum Sprung?</div><button type="button">Los geht’s</button></div></div>
    <h3>Deine Figuren (${[...owned].filter(id => FIGURES.some(f => f.id === id)).length}/${FIGURES.length})</h3><div class="race-garage"></div>
    <h3>Ewige Rangliste</h3><div class="jump-board"></div>`;
  const $ = s => box.querySelector(s), canvas = $('canvas'), c = canvas.getContext('2d'), overlay = $('.race-overlay'), start = $('.race-overlay button');
  const figures = () => $('.race-garage').replaceChildren(...FIGURES.map(f => {
    const b = document.createElement('button'), has = owned.has(f.id);
    b.type = 'button'; b.className = `garage-item ${has ? '' : 'locked'} ${f.id === current ? 'active' : ''}`; b.disabled = !has;
    b.append(icon(f.id), has ? f.name : '?');
    b.onclick = () => { current = f.id; onSelectVehicle?.(f.id); figures(); draw(); };
    return b;
  }));

  let raf, last, p, plats, foes, score, height, tilt = 0, keys = 0, drunk = 0, note = '', noteTime = 0;
  const say = text => { note = text; noteTime = 110; };
  // Schwierigkeit wächst unbegrenzt: größere Abstände, schmalere und bewegte Plattformen
  const addPlat = y => {
    const level = score / 400, w = Math.max(42, 78 - level * 5);
    plats.push({ x:Math.random() * (360 - w), y, w, vx:Math.random() < Math.min(.7, level * .1) ? (1 + level * .15) * (Math.random() < .5 ? -1 : 1) : 0, spring:Math.random() < .06 });
    if (level > 1 && Math.random() < .2) plats.push({ x:Math.random() * 300, y:y - 30, w:56, vx:0, broken:true });
    if (level > .6 && Math.random() < Math.min(.25, level * .04)) {
      const kind = ['🦅', '🍷', '🎉'][Math.floor(Math.random() * 3)];
      foes.push({ kind, x:Math.random() * 320 + 20, y:y - 60, vx:kind === '🦅' ? 2 + level * .3 : .6 });
    }
  };
  const reset = () => {
    p = { x:180, y:470, vy:-11 }; plats = [{ x:140, y:510, w:80, vx:0 }]; foes = []; score = height = drunk = noteTime = 0;
    for (let y = 430; y > -20; y -= 75) addPlat(y);
  };
  function draw() {
    c.fillStyle = '#ebe8e1'; c.fillRect(0, 0, 360, 560);
    for (const q of plats) {
      c.fillStyle = q.broken ? '#b9a58c' : q.vx ? '#34465a' : '#6f7f69'; c.fillRect(q.x, q.y, q.w, 10);
      if (q.broken) { c.fillStyle = '#ebe8e1'; c.fillRect(q.x + q.w / 2 - 2, q.y, 4, 10); }
      if (q.spring) { c.font = '18px serif'; c.textAlign = 'center'; c.fillText('🌭', q.x + q.w / 2, q.y - 2); }
    }
    c.font = '30px serif'; c.textAlign = 'center'; foes.forEach(f => c.fillText(f.kind, f.x, f.y));
    drawFigure(c, current, p.x, p.y - 18, 20);
    c.fillStyle = '#292927'; c.font = '600 20px system-ui'; c.textAlign = 'left'; c.fillText(score, 12, 28);
    if (noteTime > 0) { c.textAlign = 'center'; c.fillText(note, 180, 70); }
  }
  function loop(now) {
    const dt = Math.min(2, (now - last) / 16.67); last = now;
    let move = keys || Math.max(-1, Math.min(1, tilt / 22));
    if (drunk > 0) { drunk -= dt; move = -move; }
    p.x = (p.x + move * 7 * dt + 360) % 360;
    const before = p.y;
    p.vy += .32 * dt; p.y += p.vy * dt; noteTime -= dt;
    for (const q of plats) {
      q.x += q.vx * dt; if (q.x < 0 || q.x > 360 - q.w) q.vx *= -1;
      if (p.vy > 0 && before <= q.y && p.y >= q.y && p.x > q.x - 12 && p.x < q.x + q.w + 12) {
        if (q.broken) { q.gone = true; say('Morsch!'); continue; }
        p.y = q.y; p.vy = q.spring ? -18 : -11; if (q.spring) say('Fleischworscht-Turbo!');
      }
    }
    for (const f of foes) {
      f.x += f.vx * dt; if (f.x < 15 || f.x > 345) f.vx *= -1;
      if (f.gone || Math.hypot(f.x - p.x, f.y - p.y + 24) > 30) continue;
      f.gone = true;
      if (f.kind === '🦅') { p.vy = 9; say('Habicht-Alarm!'); }
      else if (f.kind === '🍷') { drunk = 240; say('Ein Schoppen zu viel!'); }
      else { p.vy = -16; say('Helau!'); }
    }
    if (p.y < 260) {
      const up = 260 - p.y; p.y = 260; height += up; score = Math.floor(height / 5);
      plats.forEach(q => q.y += up); foes.forEach(f => f.y += up);
    }
    plats = plats.filter(q => q.y < 570 && !q.gone); foes = foes.filter(f => f.y < 590 && !f.gone);
    let top = Math.min(...plats.filter(q => !q.broken).map(q => q.y), 560);
    while (top > 0) { top -= Math.min(150, 70 + score / 25) * (.75 + Math.random() * .25); addPlat(top); }
    draw();
    if (p.y > 600) {
      overlay.hidden = false; $('.jump-msg').textContent = `Abgestürzt bei ${score} Punkten.`; start.textContent = 'Noch einmal';
      saveScore(db, uid, userName, current, score).then(() => renderBoard(db, $('.jump-board'))).catch(() => {});
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  const onTilt = e => { tilt = e.gamma || 0; };
  const onKey = e => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); keys = e.type === 'keydown' ? d : 0; } };
  start.onclick = async () => {
    // iPhone: Zugriff auf die Neigung muss per Tipp erlaubt werden
    try { if (await window.DeviceOrientationEvent?.requestPermission?.() === 'denied') $('.race-sub').textContent = 'Neigung nicht erlaubt: Halte links oder rechts auf das Spielfeld.'; } catch {}
    window.addEventListener('deviceorientation', onTilt);
    cancelAnimationFrame(raf); reset(); overlay.hidden = true; last = performance.now(); raf = requestAnimationFrame(loop);
  };
  canvas.onpointerdown = e => { keys = e.offsetX < canvas.clientWidth / 2 ? -1 : 1; };
  canvas.onpointerup = canvas.onpointercancel = canvas.onpointerleave = () => { keys = 0; };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  reset(); draw(); figures(); renderBoard(db, $('.jump-board'));
  return () => { cancelAnimationFrame(raf); window.removeEventListener('deviceorientation', onTilt); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); };
}
