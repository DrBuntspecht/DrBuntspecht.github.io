// Dr. Buntspecht: 40 stilisierte Vögel und die Freischalt-Feier
(() => {
// Form, Körper, Kopf, Bauch, Akzent, Schnabel, Schnabelfarbe, Schwanz, Extra
// Formen: s Singvogel, g Greif/groß, h Hühnervogel, w Wasser, b Stelzvogel, e Eule, p Pinguin, k Kolibri
const DATEN = `
Adler g 5a3a22 f4f1e8 5a3a22 3d2817 haken f2b323 faecher -
Amsel s 1d1d1f 1d1d1f 2b2b2e 000000 kurz f29a1f lang ring
Bachstelze s 8d949c f4f4f0 f4f4f0 222222 spitz 222222 wippe latz
Blaumeise s 6f9a4a f4f4f0 f1d23c 2f74c0 kurz 333333 kurz kappe
Buchfink s 7a5a3c 7d93a8 c97b5a ffffff kegel 8a8f99 gabel binde
Buntspecht s 1e1e1c f4f1e8 f4f1e8 c0392b meissel 555555 stuetz specht
Dompfaff s 7d8791 1c1c1e e0533d 1c1c1e kegel 222222 kurz kappe
Eichelhäher s b08670 b08670 c9a48e 2f86d1 spitz 333333 lang haube
Eisvogel s 1386a8 1386a8 e8862e 35c4dc dolch 222222 stummel kappe
Elster s 161618 161618 f8f8f5 1f5f78 spitz 222222 sehrlang -
Eule e 8a6a48 a98761 e4d3b4 5a422c haken d99a2b kurz ohren
Falke g 5f6b7a 3f4752 e9dcc6 22262c haken e8b52c lang bart
Fasan h 9c4f25 14634f b96a2c d23b2f kurz d9c9a0 sehrlang wange
Flamingo b f28ca8 f28ca8 f7b0c3 e0557f flamingo 2b2b2b kurz -
Gans w c9c6bf a9a49a e8e6e0 7d786f flach f08a24 kurz -
Grünfink s 7f9e33 93ad3a b9c94a f2d21f kegel d8b59a gabel binde
Habicht g 6a5f55 564c44 e6e1d8 ffffff haken 444444 lang streifen
Kibitz h 1f4d42 f4f4f0 f4f4f0 101012 kurz 333333 kurz federn
Kleiber s 5f86a8 5f86a8 e6a15c 1c1c1e dolch 444444 stummel maske
Kohlmeise s 6d8a3a 161618 f0d12e ffffff kurz 222222 kurz latz
Kolibri k 1d9a6c 1d9a6c dfe8e0 c2246a nadel 222222 gabel kehle
Kranich b 9aa0a6 2a2d31 b9bec4 d23b2f spitz 9a8a5a busch kappe
Krähe g 222428 222428 2d3036 000000 dick 111111 faecher -
Kuckuck s 78828e 8a949f ece9e2 444b55 spitz e0b030 sehrlang streifen
Lerche s a8875c b8976a e6d6b4 6d5234 spitz 8a6a45 lang haube
Möwe w a8b4bf f8f8f6 f8f8f6 2b2f34 haken f2c31e kurz spitzen
Nachtigall s 8a5a38 8f5f3c cbb59a a8552e spitz 5a4030 lang -
Pelikan w f3efe6 f3efe6 ffffff 3a3a3a sack f0a832 kurz -
Pinguin p 1f252d 1f252d f7f7f3 f5a623 spitz f08a24 kurz wange
Rabe g 121316 121316 1c1e23 3a3f55 dick 0a0a0a keil bart
Reiher b 7f8b99 eeeeea dfe2e4 1f2226 dolch e0a830 kurz federn
Rotkehlchen s 7d6446 7d6446 d9d2c4 e8651f spitz 3a3030 kurz brust
Schwalbe s 1e3566 1e3566 f3eee4 b5382a kurz 222222 gabellang kehle
Schwan w fbfbf8 fbfbf8 ffffff 111111 flach f07c1c spitz stirn
Specht s 6f8f35 6f8f35 c3cf8a c9342a meissel 555555 stuetz kappe
Star s 24283a 24343a 2d2b45 e8e4c8 spitz f0c52b kurz punkte
Stieglitz s a57c4e f4f1e8 efe6d6 f2cc1d kegel e8d3c0 gabel gesicht
Storch b f7f7f3 f7f7f3 ffffff 17181a dolch e0392b kurz schwinge
Taube s 8f9bab 7b8798 b3bccb 4f8a7a kurz e8d8cc faecher binde
Uhu e 7a5528 96713f d9b56f 3b2712 haken 333333 kurz grossohren`;

const schluessel = n => n.replace(/[^A-Za-z]/g, '');
const VOEGEL = Object.fromEntries(DATEN.trim().split('\n').map(z => { const [n, ...d] = z.split(' '); return [schluessel(n), d]; }));

window.vogelSvg = name => {
  const [form, k, kopf, bauch, a, schnabel, sf, schwanz, extra] = VOEGEL[schluessel(name)] || VOEGEL.Amsel;
  const P = (d, f, mehr = '') => `<path d="${d}" fill="#${f}" ${mehr}/>`;
  const L = (d, f, w = 2) => `<path d="${d}" stroke="#${f}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  const E = (x, y, rx, ry, f, mehr = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#${f}" ${mehr}/>`;
  // Körpermitte x/y, Radien, Kopf x/y/Radius
  const [x, y, rx, ry, hx, hy, r] = {
    s:[30,38,16,12,43,27,9], g:[29,37,14,17,40,18,9], h:[30,40,17,12,46,24,7], w:[28,43,20,11,48,18,7],
    b:[27,30,15,9,47,11,6], e:[32,40,18,19,32,21,15], p:[32,39,15,21,34,17,11], k:[28,34,11,8,39,26,7]
  }[form];
  let s = '';

  if (form !== 'e' && form !== 'p') {
    const t = x - rx + 4;
    const S = {
      kurz:`M${t} ${y-4}L${t-11} ${y-2}L${t} ${y+5}Z`, stummel:`M${t} ${y-3}L${t-7} ${y}L${t} ${y+4}Z`,
      lang:`M${t} ${y-3}L${t-18} ${y+7}L${t-14} ${y+11}L${t+2} ${y+5}Z`, wippe:`M${t} ${y-2}L${t-19} ${y-13}L${t-17} ${y-7}L${t+2} ${y+5}Z`,
      sehrlang:`M${t+2} ${y-3}L1 ${y+19}L6 ${y+20}L${t+4} ${y+5}Z`, gabel:`M${t} ${y-3}L${t-14} ${y-3}L${t-6} ${y+2}L${t-13} ${y+8}L${t+1} ${y+5}Z`,
      gabellang:`M${t} ${y-2}L1 ${y-9}L${t-7} ${y+3}L2 ${y+20}L${t+2} ${y+5}Z`, faecher:`M${t} ${y-3}L${t-13} ${y-2}Q${t-16} ${y+7} ${t-9} ${y+13}L${t+3} ${y+6}Z`,
      keil:`M${t} ${y-3}L${t-13} ${y+8}L${t-9} ${y+15}L${t+4} ${y+7}Z`, stuetz:`M${t} ${y}L${t-7} ${y+19}L${t+1} ${y+17}L${t+8} ${y+7}Z`,
      busch:`M${t+3} ${y-6}Q${t-16} ${y-6} ${t-10} ${y+13}Q${t-2} ${y+8} ${t+3} ${y+4}Z`, spitz:`M${t} ${y-3}L${t-10} ${y-11}L${t+5} ${y+3}Z`
    };
    s += P(S[schwanz], schwanz === 'busch' ? a : k);
  }
  // Beine
  const bein = form === 'b' ? sf : '8a6a50';
  if (form === 'b') s += L(`M25 37L23 49L25 61h5M31 37L33 49L32 61h5`, bein);
  else if (form !== 'w' && form !== 'k') s += L(`M${x-4} ${y+ry-2}v7h4M${x+5} ${y+ry-2}v7h4`, bein);
  // Hals
  if (form === 'w') s += L(`M${x+12} ${y-2}C${x+30} ${y-8} ${hx-14} ${hy+6} ${hx} ${hy}`, kopf, 7);
  if (form === 'b') s += L(`M${x+10} ${y-2}C${x+26} ${y-6} ${hx-16} ${hy+8} ${hx} ${hy}`, kopf, 4.5);
  // Körper und Bauch
  s += E(x, y, rx, ry, k, 'stroke="#88888866" stroke-width=".7"');
  s += form === 'p' || form === 'e' ? E(x, y+4, rx*.68, ry*.72, bauch) : E(x+3, y+ry*.3, rx*.72, ry*.62, bauch);
  // Flügel
  const fl = form === 'b' && extra === 'schwinge' ? a : form === 'b' || form === 'w' ? kopf === '2a2d31' ? '80868c' : k : k;
  if (form === 'p' || form === 'e') s += `<g class="fluegel">${P(`M${x-rx+3} ${y-8}Q${x-rx-6} ${y+8} ${x-rx+4} ${y+14}Z`, k)}</g>` + P(`M${x+rx-3} ${y-8}Q${x+rx+6} ${y+8} ${x+rx-4} ${y+14}Z`, k);
  else {
    const spitze = form === 'k' ? `M${x+5} ${y-2}Q${x-4} ${y-28} ${x-17} ${y-26}Q${x-12} ${y-6} ${x-3} ${y+3}Z`
      : `M${x+8} ${y-5}Q${x-6} ${y-13} ${x-rx-2} ${y+2}Q${x-6} ${y+11} ${x+8} ${y-5}Z`;
    s += `<g class="fluegel">${P(spitze, fl, 'stroke="#00000055" stroke-width=".8"')}${
      extra === 'binde' ? L(`M${x-9} ${y}L${x+3} ${y-4}`, a === '4f8a7a' ? '3c4452' : a, 2.4) : ''}${
      extra === 'spitzen' || extra === 'schwinge' ? P(`M${x-rx-2} ${y+2}l9 -5l1 8Z`, a) : ''}</g>`;
  }
  if (extra === 'streifen') for (let i = 0; i < 4; i++) s += L(`M${x+2+i*3} ${y+1+(i%2)}v7`, '6b6259', 1);
  if (extra === 'punkte') for (let i = 0; i < 12; i++) s += E(x-9+(i%4)*6, y-2+Math.floor(i/4)*4, .9, .9, a);
  if (extra === 'brust') s += E(x+9, y, 7, 8, a);
  // Kopf
  s += E(hx, hy, r, r, kopf, 'stroke="#88888855" stroke-width=".6"');
  const kappe = P(`M${hx-r} ${hy-1}Q${hx} ${hy-r*1.7} ${hx+r} ${hy-1}Q${hx} ${hy-r*.5} ${hx-r} ${hy-1}Z`, a);
  const X = {
    kappe, haube:P(`M${hx-6} ${hy-5}L${hx-9} ${hy-17}L${hx+4} ${hy-8}Z`, kopf) + L(`M${hx-6} ${hy-9}l5 2`, a),
    specht:kappe + L(`M${hx-6} ${hy+3}h11`, k, 2.5) + E(x-2, y-3, 5, 3, 'f4f1e8') + E(x-5, y+ry-3, 6, 4, a),
    ring:L(`M${hx+1} ${hy-2}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`, 'f29a1f', 1), maske:L(`M${hx+r} ${hy-2}L${hx-r-3} ${hy+1}`, a, 3),
    latz:L(`M${hx+3} ${hy+r-2}Q${hx+4} ${hy+14} ${hx-3} ${hy+19}`, '161618', 4) + E(hx-1, hy+2, 4, 3, 'ffffff'),
    kehle:E(hx+3, hy+5, 5, 4, a), wange:E(hx+1, hy+1, 3.5, 3, a), bart:L(`M${hx+4} ${hy}q0 7 -4 10`, a, 3),
    gesicht:E(hx+4, hy, 5, 6, 'd0322a') + kappe.replace(a, '161618') + P(`M${x-11} ${y+1}h15l-5 5Z`, a),
    stirn:E(hx+6, hy-2, 2.5, 2.5, a), federn:L(`M${hx-3} ${hy-5}q-9 -3 -15 -11M${hx-4} ${hy-3}q-8 0 -14 -4`, a, 1.5),
    ohren:P(`M${hx-13} ${hy-7}l1 -10l8 5ZM${hx+13} ${hy-7}l-1 -10l-8 5Z`, k),
    grossohren:P(`M${hx-12} ${hy-7}l-5 -17l14 10ZM${hx+12} ${hy-7}l5 -17l-14 10Z`, a)
  };
  s += X[extra] || '';
  // Schnabel und Augen
  const b = hx + r - 1.5;
  const B = {
    kurz:`M${b} ${hy-2}l7 3l-7 2Z`, kegel:`M${b-1} ${hy-4}l9 5l-9 4Z`, spitz:`M${b} ${hy-2}l10 2.5l-10 2Z`, dolch:`M${b} ${hy-3}L63 ${hy+1}L${b} ${hy+3}Z`,
    meissel:`M${b} ${hy-3}l13 2v2l-13 2Z`, nadel:`M${b} ${hy-1}L63 ${hy+3}L${b} ${hy+1}Z`, dick:`M${b-1} ${hy-4}q12 0 12 7l-12 0Z`,
    haken:`M${b} ${hy-3}q10 0 8 9q-2 -5 -8 -3Z`, flach:`M${b} ${hy-2}h9q3 3 -1 4h-8Z`, sack:`M${b} ${hy-3}L63 ${hy+9}Q${b+2} ${hy+22} ${b-5} ${hy+5}Z`,
    flamingo:`M${b} ${hy-2}q10 0 7 12q-3 0 -3 -6l-5 -1Z`
  };
  if (form === 'e') {
    s += [-6, 6].map(d => E(hx+d, hy, 6, 6, bauch) + E(hx+d, hy, 3.6, 3.6, 'f0a51e') + E(hx+d, hy, 1.8, 1.8, '111111')).join('');
    s += P(`M${hx-3} ${hy+4}h6l-3 7Z`, sf);
  } else {
    s += P(B[schnabel], sf) + E(hx+2, hy-2, 2.1, 2.1, 'ffffff') + E(hx+2.4, hy-2, 1.3, 1.3, '111111');
  }
  return `<svg data-v viewBox="0 0 64 64" aria-hidden="true">${s}</svg>`;
};

const css = document.createElement('style');
css.textContent = `
.bird-badge svg { width:26px !important; height:26px !important; }
.bird-card svg { width:58px !important; height:58px !important; }
.feier { position:fixed; inset:0; z-index:9999; overflow:hidden; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; text-align:center; cursor:pointer; color:#fff8e6; background:rgba(20,18,14,.86); }
.feier .flug { width:min(75vw,340px); filter:drop-shadow(0 0 22px #ffd66e) drop-shadow(0 0 55px #ffb938); animation:vorbei 7s ease-in-out both; }
.feier .flug svg { width:100%; animation:wippen .6s ease-in-out infinite alternate; }
.feier .fluegel { transform-box:fill-box; transform-origin:80% 80%; animation:schlag .25s ease-in-out infinite alternate; }
.feier h2 { font-size:clamp(30px,9vw,52px); text-shadow:0 0 18px #ffc34d; }
.feier i { position:absolute; top:-20px; width:9px; height:15px; }
@keyframes vorbei { 0% { transform:translateX(-100vw) rotate(-12deg); } 25%, 75% { transform:none; } 100% { transform:translateX(100vw) translateY(-18vh) rotate(-12deg); } }
@keyframes wippen { to { transform:translateY(-16px); } }
@keyframes schlag { from { transform:rotate(-18deg); } to { transform:rotate(30deg) scaleY(.6); } }
@media (prefers-reduced-motion:reduce) { .feier * { animation:none !important; } }`;
document.head.append(css);

function feiern(name) {
  const box = document.createElement('div');
  box.className = 'feier';
  box.setAttribute('role', 'alert');
  box.innerHTML = `<div class="flug">${vogelSvg(name)}</div><p>Neuer Vogel freigeschaltet</p><h2></h2>`;
  box.querySelector('h2').textContent = name;
  document.body.append(box);
  const ende = setTimeout(() => box.remove(), 7000);
  box.onclick = () => { clearTimeout(ende); box.remove(); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 120; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = ['#ffd66e', '#b83b2a', '#f6f4ef', '#7c9ab8', '#8fae7e'][i % 5];
    box.append(c);
    c.animate([{ transform:'none' }, { transform:`translate(${Math.random()*200-100}px,110vh) rotate(${Math.random()*1440}deg)` }],
      { duration:2500 + Math.random()*2500, delay:Math.random()*2000, fill:'forwards' });
  }
}

// Startseite: alte Einheitssymbole in Profil und Sammelkarten automatisch ersetzen
const NAMEN = DATEN.trim().split('\n').map(z => z.split(' ')[0]).sort((a, b) => a.localeCompare(b, 'de'));
const ersetzen = () => {
  document.querySelectorAll('.bird-badge').forEach(el => {
    const alt = el.querySelector('svg:not([data-v])');
    if (alt) alt.outerHTML = vogelSvg(el.textContent.trim());
  });
  document.querySelectorAll('#cards-grid .bird-card').forEach((el, i) => {
    const alt = el.querySelector('svg:not([data-v])');
    if (alt) alt.outerHTML = vogelSvg(NAMEN[i]);
  });
};
document.addEventListener('DOMContentLoaded', () => {
  new MutationObserver(ersetzen).observe(document.body, { childList:true, subtree:true });
});

// Im Blog: nach dem Hochladen feiern
document.addEventListener('DOMContentLoaded', () => {
  const status = document.getElementById('post-status');
  if (!status) return;
  new MutationObserver(() => {
    const treffer = status.textContent.match(/Vogel erhalten: (.+)\.$/);
    if (treffer) feiern(treffer[1]);
  }).observe(status, { childList:true });
});
})();
