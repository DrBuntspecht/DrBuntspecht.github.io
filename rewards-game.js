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
    plats.push({ x:Math.random() * (360 - w), y, w:fx.wide > 0 ? Math.min(120, w * 1.6) : w, vx:Math.random() < Math.min(.7, level * .1) ? (1 + level * .15) * (Math.random() < .5 ? -1 : 1) : 0, spring:Math.random() < .06 });
    if (level > 1 && Math.random() < .2) plats.push({ x:Math.random() * 300, y:y - 30, w:56, vx:0, broken:true });
    if (level > .6 && Math.random() < Math.min(.25, level * .04)) {
      const kind = ['🦅', '🍷', '🎉'][Math.floor(Math.random() * 3)];
      foes.push({ kind, x:Math.random() * 320 + 20, y:y - 60, vx:kind === '🦅' ? 2 + level * .3 : .6 });
    }
  };
  // Sondereinlagen: eine nach der anderen, nie zweimal direkt hintereinander
  let fx, next, lastEvent, bonus, ride, rescue;
  const badge = (text, color, x, y) => { c.fillStyle = color; c.beginPath(); c.arc(x, y - 8, 15, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '600 14px system-ui'; c.textAlign = 'center'; c.fillText(text, x, y - 3); };
  const add = o => foes.push({ x:Math.random() * 280 + 40, y:90, vx:0, vy:.9, ...o });
  const EVENTS = {
    soto: () => add({ draw:f => badge('19', '#c3141e', f.x, f.y), name:'ElkinSoto19', hit:() => { bonus += 19; fx.wide = 480; plats.forEach(q => { if (!q.kind) q.w = Math.min(120, q.w * 1.6); }); say('Soto 19: +19 und breite Bretter!'); } }),
    hafner: () => add({ icon:'🎤', name:'Klaus Hafner', hit:() => { fx.boost = 360; say('Die Mewa Arena tobt!'); } }),
    pekovic: () => { say('Achtung, Peković grätscht!'); add({ x:-150, y:p.y - 20, vx:5, vy:0, icon:'🦵', name:'Peković', hit:() => { p.vy = 10; say('Abgegrätscht!'); } }); },
    thurk: () => add({ icon:'↔️', name:'Michael Thurk', vx:2.5, hit:() => { drunk = 180; say('Thurks Finte!'); } }),
    amiri: () => { say('Freistoß Amiri!'); add({ x:10, y:260, vx:3.4, vy:-4, g:.07, icon:'⚽', name:'Amiri', hit:() => { p.vy = -21; say('TOOOR!'); } }); },
    klopp: () => { plats.push({ x:110, y:p.y - 110, w:140, vx:1, kind:'klopp' }); say('Kloppos Zahnleiste!'); },
    zug: () => { say('Der Zug kommt: Helau!'); for (let i = 0; i < 7; i++) add({ y:40 - i * 45, vy:2.2, icon:'🍬', hit:() => { bonus += 10; say('Kamelle! +10'); } }); },
    druck: () => { fx.mirror = 240; say('Gutenbergs Druckfehler!'); },
    handkaes: () => add({ icon:'🧀', name:'mit Musik', hit:() => { fx.wind = 240; say('Handkäs-Rückenwind!'); } }),
    schach: () => add({ icon:'♞', name:'Schach!', hop:0, vy:0, hit:() => { p.x = (p.x + 130) % 360; say('Schachmatt!'); } }),
    maennchen: () => { rescue = true; fx.wave = 200; say('„Gude!“ Trampolin gespannt.'); },
    wagen: () => { plats.push({ x:0, y:p.y - 90, w:64, vx:2.2, kind:'wagen' }); say('Wagen ohne Pfand!'); }
  };
  // Eigene kleine Zwergenfigur am Rand
  const gnome = (x, y) => { c.fillStyle = '#c3141e'; c.beginPath(); c.moveTo(x - 12, y - 14); c.lineTo(x, y - 38); c.lineTo(x + 12, y - 14); c.fill(); c.fillStyle = '#e8c9a8'; c.beginPath(); c.arc(x, y - 8, 10, 0, 7); c.fill(); c.fillStyle = '#34465a'; c.fillRect(x - 9, y + 2, 18, 18); c.fillStyle = '#222'; c.fillRect(x - 5, y - 11, 3, 3); c.fillRect(x + 2, y - 11, 3, 3); };
  const reset = () => {
    fx = { wide:0, boost:0, mirror:0, wind:0, wave:0 }; next = 40; lastEvent = ''; bonus = 0; ride = null; rescue = false;
    p = { x:180, y:470, vy:-11 }; plats = [{ x:140, y:510, w:80, vx:0 }]; foes = []; score = height = drunk = noteTime = 0;
    for (let y = 430; y > -20; y -= 75) addPlat(y);
  };
  function draw() {
    c.save(); if (fx.mirror > 0) { c.translate(360, 0); c.scale(-1, 1); }
    c.fillStyle = '#ebe8e1'; c.fillRect(0, 0, 360, 560);
    for (const q of plats) {
      if (q.kind === 'wagen') { c.font = '40px serif'; c.textAlign = 'center'; c.fillText('🛒', q.x + q.w / 2, q.y + 24); continue; }
      if (q.kind === 'klopp') { c.fillStyle = '#a33'; c.fillRect(q.x - 4, q.y - 4, q.w + 8, 24); c.fillStyle = '#fff'; for (let i = 0; i < 10; i++) c.fillRect(q.x + i * 14 + 1, q.y, 12, 16); continue; }
      c.fillStyle = q.broken ? '#b9a58c' : q.vx ? '#34465a' : '#6f7f69'; c.fillRect(q.x, q.y, q.w, 10);
      if (q.broken) { c.fillStyle = '#ebe8e1'; c.fillRect(q.x + q.w / 2 - 2, q.y, 4, 10); }
      if (q.spring) { c.font = '18px serif'; c.textAlign = 'center'; c.fillText('🌭', q.x + q.w / 2, q.y - 2); }
    }
    c.textAlign = 'center';
    for (const f of foes) {
      if (f.draw) f.draw(f); else { c.font = '30px serif'; c.fillStyle = '#222'; c.fillText(f.icon || f.kind, f.x, f.y); }
      if (f.name) { c.font = '600 11px system-ui'; c.fillStyle = '#292927'; c.fillText(f.name, f.x, f.y + 20); }
    }
    if (fx.wave > 0) gnome(22, 300);
    if (rescue) { c.fillStyle = '#c3141e'; c.fillRect(0, 552, 360, 8); }
    drawFigure(c, current, p.x, p.y - 18, 20);
    c.fillStyle = '#292927'; c.font = '600 20px system-ui'; c.textAlign = 'left'; c.fillText(score, 12, 28);
    if (noteTime > 0) { c.font = '600 18px system-ui'; c.textAlign = 'center'; c.fillText(note, 180, 70); }
    c.restore();
  }
  function loop(now) {
    const dt = Math.min(2, (now - last) / 16.67); last = now;
    let move = keys || Math.max(-1, Math.min(1, tilt / 22));
    if (drunk > 0) { drunk -= dt; move = -move; }
    p.x = (p.x + move * 7 * dt + 360) % 360;
    const before = p.y;
    for (const k in fx) fx[k] -= dt;
    if (fx.wind > 0) p.x = (p.x + 2.4 * dt) % 360;
    p.vy += .32 * dt; p.y += p.vy * dt; noteTime -= dt;
    if (score >= next) {
      const keys2 = Object.keys(EVENTS).filter(k => k !== lastEvent);
      lastEvent = keys2[Math.floor(Math.random() * keys2.length)]; EVENTS[lastEvent]();
      next = score + 60 + Math.random() * 60;
    }
    for (const q of plats) {
      q.x += q.vx * dt; if (q.x < 0 || q.x > 360 - q.w) q.vx *= -1;
      if (p.vy > 0 && before <= q.y && p.y >= q.y && p.x > q.x - 12 && p.x < q.x + q.w + 12) {
        if (q.broken) { q.gone = true; say('Morsch!'); continue; }
        p.y = q.y; p.vy = q.spring ? -18 : fx.boost > 0 ? -14 : -11; if (q.spring) say('Fleischworscht-Turbo!');
        if (q.kind === 'klopp') { p.vy = -17; q.gone = true; say('Zahnpasta-Lächeln!'); }
        if (q.kind === 'wagen') { ride = q; q.time = 90; }
      }
    }
    if (ride) {
      p.y = ride.y; p.vy = 0; p.x = (p.x + ride.vx * dt + 360) % 360;
      if ((ride.time -= dt) <= 0) { p.vy = -13; ride.gone = true; ride = null; }
    }
    for (const f of foes) {
      f.x += f.vx * dt;
      if (f.vy) { f.y += f.vy * dt; if (f.g) f.vy += f.g * dt; }
      if (f.hop !== undefined && (f.hop += dt) > 40) { f.hop = 0; f.x = (f.x + (Math.random() < .5 ? -80 : 80) + 360) % 360; f.y += 40; }
      if (f.kind && (f.x < 15 || f.x > 345)) f.vx *= -1;
      if (f.gone || Math.hypot(f.x - p.x, f.y - p.y + 24) > 30) continue;
      f.gone = true;
      if (f.hit) f.hit();
      else if (f.kind === '🦅') { p.vy = 9; say('Habicht-Alarm!'); }
      else if (f.kind === '🍷') { drunk = 240; say('Ein Schoppen zu viel!'); }
      else { p.vy = -16; say('Helau!'); }
    }
    if (p.y < 260) {
      const up = 260 - p.y; p.y = 260; height += up;
      plats.forEach(q => q.y += up); foes.forEach(f => f.y += up);
    }
    score = Math.floor(height / 5) + bonus;
    plats = plats.filter(q => q.y < 570 && !q.gone); foes = foes.filter(f => f.y < 590 && f.x < 400 && !f.gone);
    if (ride && !plats.includes(ride)) ride = null;
    if (p.y > 555 && rescue) { p.y = 550; p.vy = -19; rescue = false; say('Gerettet!'); }
    let top = Math.min(...plats.filter(q => !q.broken && !q.kind).map(q => q.y), 560);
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
