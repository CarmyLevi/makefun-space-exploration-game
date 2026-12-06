// STARFARER ui: keyboard/touch input, title/map/station panels and the upgrade shop.
var keys = {};
document.addEventListener('keydown', function (e) {
  var k = e.key.toLowerCase();
  keys[k] = true; keys[e.key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
  if (k === 'p' && (G.mode === 'space' || G.mode === 'surface')) { G.paused = !G.paused; log(G.paused ? 'Paused.' : 'Resumed.'); }
  if (k === 'm' && (G.mode === 'space')) showMap();
  if (k === 'e') interact();
  if (k === 'l' && G.mode === 'surface') launch();
  if (k === 'enter' && G.mode === 'title') startRun();
  if (k === 'v') toggleSound();
  if (k === 'c' && G.mode === 'space') { G.course = null; log('Course cleared.'); }
});
cv.addEventListener('click', function (e) {
  audioInit();
  if (G.mode !== 'space') return;
  var r = cv.getBoundingClientRect();
  var x = (e.clientX - r.left) * W / r.width;
  var y = (e.clientY - r.top) * H / r.height;
  G.course = { x: clamp(x, 16, W - 16), y: clamp(y, 16, H - 16) };
  sfx('click');
  log('Course set. Hold W to thrust - the ship trims toward the marker (C clears).');
});
document.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; keys[e.key] = false; });
var touchKeys = {};
Array.prototype.forEach.call(document.querySelectorAll('#touch button'), function (b) {
  var k = b.getAttribute('data-k');
  function on(e) { e.preventDefault(); touchKeys[k] = true; if (k === 'act') interact(); if (k === 'map' && G.mode === 'space') showMap(); }
  function off(e) { e.preventDefault(); touchKeys[k] = false; }
  b.addEventListener('touchstart', on); b.addEventListener('touchend', off);
  b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off);
});
function input(name) {
  if (name === 'up') return keys['w'] || keys['ArrowUp'] || touchKeys['up'];
  if (name === 'down') return keys['s'] || keys['ArrowDown'] || touchKeys['down'];
  if (name === 'left') return keys['a'] || keys['ArrowLeft'] || touchKeys['left'];
  if (name === 'right') return keys['d'] || keys['ArrowRight'] || touchKeys['right'];
  return false;
}

function showPanel(html) { cardEl.innerHTML = html; panelEl.style.display = 'flex'; }
function hidePanel() { panelEl.style.display = 'none'; }
function showTitle() {
  G.mode = 'title';
  showPanel(
    '<h2>STARFARER</h2>' +
    '<p><b>Deep space exploration.</b> You are the captain of a lone survey ship in a procedurally generated galaxy: ' +
    '<b>26 star systems</b> &middot; <b>8 world types</b> &middot; <b>8 trade resources</b> &middot; <b>5 ship upgrades</b> &middot; <b>3 Ancient Artifacts</b> hidden on distant planets.</p>' +
    '<p class="keys"><b>1 FLY</b> - W A S D / arrows thrust + turn; click to set a course marker &middot; <b>2 LAND</b> - E on a planet, drive A/D over glowing deposits &middot; <b>3 SELL + UPGRADE</b> - dock at gold-ring stations &middot; <b>4 RECOVER</b> - follow the Ancient Signal meter to the artifacts<br>' +
    '<b>M</b> galaxy map &amp; warp &middot; <b>L</b> launch &middot; <b>P</b> pause &middot; <b>V</b> sound &middot; <b>C</b> clear course<br>' +
    '<b>WIN:</b> recover all 3 artifacts. <b>LOSE:</b> hull hits 0, or fuel runs out in deep space. Same seed = same galaxy.</p>' +
    '<p>Galaxy seed: <b>' + G.seed + '</b> &middot; Best score: <b>' + fmt(bestScore()) + '</b></p>' +
    '<div class="btnrow"><button class="gold" onclick="startRun()">LAUNCH MISSION</button>' +
    '<button onclick="newSeed()">NEW GALAXY (random seed)</button></div>'
  );
}
function bestScore() { try { return parseInt(localStorage.getItem('starfarer_best') || '0', 10) || 0; } catch (e) { return 0; } }
function saveBest() { try { if (G.score > bestScore()) localStorage.setItem('starfarer_best', String(G.score)); } catch (e) {} }
function newSeed() { var s = Math.floor(Math.random() * 90000000) + 10000000; newGame(s); showTitle(); }
function startRun() { hidePanel(); G.mode = 'space'; sfx('launch'); setBanner('SURVEY BEGINS', curSys().name + ' - recover 3 Ancient Artifacts'); log('Engines hot. Explore ' + curSys().name + ' - fly to a planet and press E to land.'); }

function showMap() {
  G.mode = 'map';
  var rows = '';
  G.systems.forEach(function (s) {
    var d = Math.round(dist(curSys().x, curSys().y, s.x, s.y));
    var cost = warpCost(s);
    var label = s.discovered ? s.name : 'Unknown system';
    var extra = s.station ? ' &middot; STATION' : '';
    var can = s.id !== G.sys && G.fuel >= cost;
    rows += '<div class="shoprow"><span>' + (s.id === G.sys ? '<b>' + label + ' (you are here)</b>' : label + extra) +
      '<small>' + s.planets.length + ' planets &middot; distance ' + d + ' &middot; warp fuel ' + cost + '</small></span>' +
      (s.id === G.sys ? '' : '<button ' + (can ? '' : 'disabled') + ' onclick="warpTo(' + s.id + ')">WARP</button>') + '</div>';
  });
  showPanel('<h2>GALAXY MAP</h2><p>Warping burns fuel. Distant systems hide richer worlds - and the artifacts. Fuel: <b>' + Math.floor(G.fuel) + ' / ' + G.fuelMax + '</b></p>' + rows +
    '<div class="btnrow"><button onclick="closeMap()">BACK TO FLIGHT (M)</button></div>');
}
function warpCost(s) { var d = dist(curSys().x, curSys().y, s.x, s.y); var base = 6 + d * 0.09; return Math.max(4, Math.round(base * (1 - G.up.engine * 0.08))); }
function warpTo(id) {
  var s = G.systems[id]; var cost = warpCost(s);
  if (G.fuel < cost) { log('Not enough fuel to warp to ' + s.name + '.'); return; }
  G.fuel -= cost; G.sys = id;
  G.ship.x = 480; G.ship.y = 470; G.ship.vx = 0; G.ship.vy = 0; G.ship.ang = -Math.PI / 2;
  if (!s.discovered) { s.discovered = true; G.systemsFound++; addScore(150, 'Discovered ' + s.name); setBanner('NEW SYSTEM CHARTED', s.name + ' - ' + s.planets.length + ' worlds' + (s.station ? ' - station in orbit' : '')); }
  sfx('warp'); G.course = null;
  hidePanel(); G.mode = 'space';
  burst(480, 470, '#7cc4ff', 26);
  log('Warp complete: ' + s.name + (s.station ? ' - a station orbits here (gold ring).' : '.'));
  checkStranded();
}
function closeMap() { hidePanel(); G.mode = 'space'; }

var UPGRADES = [
  { key: 'engine', name: 'Ion Engine', desc: 'Faster thrust, cheaper warps', costs: [80, 160, 300] },
  { key: 'tank', name: 'Fuel Tank', desc: '+40 max fuel per level', costs: [70, 150, 280] },
  { key: 'cargo', name: 'Cargo Bay', desc: '+15 cargo capacity per level', costs: [60, 130, 240] },
  { key: 'hull', name: 'Hull Plating', desc: '+35 max hull per level, repairs 35', costs: [90, 180, 320] },
  { key: 'scanner', name: 'Deep Scanner', desc: 'Reveals artifact worlds on the map', costs: [120, 260, 450] }
];
function showStation() {
  G.mode = 'shop';
  var sellValue = 0, lines = '';
  Object.keys(G.cargoLoad).forEach(function (res) {
    var n = G.cargoLoad[res]; if (!n) return;
    var price = 10;
    PTYPES.forEach(function (t) { if (t.res === res) price = t.price; });
    sellValue += n * price;
    lines += '<div class="shoprow"><span>' + res + '<small>' + n + ' units x ' + price + ' cr</small></span><span>' + (n * price) + ' cr</span></div>';
  });
  if (!lines) lines = '<p>Your cargo bay is empty. Land on planets and collect glowing deposits.</p>';
  var ups = '';
  UPGRADES.forEach(function (u) {
    var lv = G.up[u.key]; var cost = lv < 3 ? u.costs[lv] : null;
    ups += '<div class="shoprow"><span>' + u.name + ' <b>Lv ' + lv + '</b><small>' + u.desc + '</small></span>' +
      (cost === null ? '<span>MAX</span>' : '<button ' + (G.credits >= cost ? '' : 'disabled') + ' onclick="buyUpgrade(\'' + u.key + '\')">' + cost + ' cr</button>') + '</div>';
  });
  showPanel('<h2>STATION - ' + curSys().name + '</h2>' +
    '<p>Credits: <b>' + fmt(G.credits) + '</b> &middot; Fuel ' + Math.floor(G.fuel) + '/' + G.fuelMax + ' &middot; Hull ' + Math.floor(G.hull) + '/' + G.hullMax + '</p>' +
    '<p><b>Sell cargo</b></p>' + lines +
    '<div class="btnrow"><button class="gold" ' + (sellValue > 0 ? '' : 'disabled') + ' onclick="sellAll()">SELL ALL (+' + sellValue + ' cr)</button>' +
    '<button onclick="refuel()">REFUEL (1 cr / unit)</button><button onclick="repair()">REPAIR (2 cr / hull)</button></div>' +
    '<p style="margin-top:10px"><b>Upgrades</b></p>' + ups +
    '<div class="btnrow"><button onclick="closeShop()">UNDOCK</button></div>');
}
function sellAll() {
  var total = 0;
  Object.keys(G.cargoLoad).forEach(function (res) {
    var price = 10; PTYPES.forEach(function (t) { if (t.res === res) price = t.price; });
    total += (G.cargoLoad[res] || 0) * price;
  });
  G.credits += total; G.cargoLoad = {}; G.cargo = 0;
  addScore(Math.floor(total / 2), 'Sold cargo for ' + total + ' cr');
  showStation();
}
function refuel() { var need = Math.floor(G.fuelMax - G.fuel); var buy = Math.min(need, G.credits); G.fuel += buy; G.credits -= buy; log('Refuelled +' + buy + ' fuel.'); showStation(); }
function repair() { var need = Math.floor(G.hullMax - G.hull); var buy = Math.min(need, Math.floor(G.credits / 2)); G.hull += buy; G.credits -= buy * 2; log('Repaired +' + buy + ' hull.'); showStation(); }
function buyUpgrade(key) {
  var u = null; UPGRADES.forEach(function (x) { if (x.key === key) u = x; });
  var lv = G.up[key]; var cost = u.costs[lv];
  if (G.credits < cost) return;
  G.credits -= cost; G.up[key]++;
  if (key === 'tank') { G.fuelMax += 40; G.fuel += 40; }
  if (key === 'cargo') { G.cargoMax += 15; }
  if (key === 'hull') { G.hullMax += 35; G.hull = Math.min(G.hullMax, G.hull + 35); }
  log(u.name + ' upgraded to level ' + G.up[key] + '.');
  showStation();
}
function closeShop() { hidePanel(); G.mode = 'space'; log('Undocked. Safe travels, Captain.'); }

