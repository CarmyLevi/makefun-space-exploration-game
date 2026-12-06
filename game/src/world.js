// STARFARER world: landing/launch, space + surface simulation, prompts, win/lose.
function interact() {
  if (G.mode === 'space') {
    if (G.nearStation) { showStation(); return; }
    if (G.near) { landOn(G.near); return; }
  } else if (G.mode === 'map') { closeMap(); }
  else if (G.mode === 'shop') { closeShop(); }
}
function landOn(p) {
  if (G.fuel < 4) { log('Too little fuel to land safely. Find a station!'); return; }
  G.fuel -= 4;
  var rnd = mulberry32(G.seed + G.sys * 131 + p.orbit * 7 + p.stock);
  var deps = [];
  var n = Math.min(p.stock, 10);
  for (var i = 0; i < n; i++) deps.push({ x: 80 + rnd() * 1600, taken: false, v: 1 + Math.floor(rnd() * 2) });
  var rocks = [];
  for (var j = 0; j < 7; j++) rocks.push({ x: 120 + rnd() * 1560, s: 12 + rnd() * 20 });
  G.surf = { planet: p, x: 120, vx: 0, deps: deps, rocks: rocks, camX: 0, got: 0, hitCd: 0 };
  G.mode = 'surface';
  sfx('land');
  if (!p.visited) { p.visited = true; G.visitedPlanets++; G.surveyed++; addScore(60, 'First landing on ' + p.name); setBanner('SURVEYED ' + p.name.toUpperCase(), p.type.name + ' world - ' + p.type.res + ' - stock ' + p.stock); sfx('scan'); }
  log('Landed on ' + p.name + ' (' + p.type.name + '). Drive with A/D, collect ' + p.type.res + '. Press L to launch.');
  if (p.hasArtifact) log('Your scanner pings: something ancient is buried on this world...');
}
function launch() {
  var p = G.surf.planet;
  p.stock = Math.max(0, p.stock - G.surf.got);
  if (p.hasArtifact && G.surf.got > 0 && !p.artifactTaken) {
    p.artifactTaken = true; G.artifacts++;
    addScore(1000, 'ANCIENT ARTIFACT recovered (' + G.artifacts + '/3)');
    burst(G.ship.x, G.ship.y, '#ffe9a8', 40);
    setBanner('ANCIENT ARTIFACT ' + G.artifacts + ' / 3', 'Recovered from ' + p.name);
    sfx('artifact');
    if (G.artifacts >= 3) { winGame(); return; }
  }
  sfx('launch');
  G.mode = 'space'; G.surf = null;
  var pos = planetPos(p);
  G.ship.x = pos.x; G.ship.y = pos.y - p.size - 26; G.ship.vx = 0; G.ship.vy = -0.6; G.ship.ang = -Math.PI / 2;
  log('Launched from ' + p.name + '. Cargo: ' + G.cargo + '/' + G.cargoMax + '.');
  checkStranded();
}
function checkStranded() {
  if (G.mode === 'space' && G.fuel <= 0.5 && !G.over) endGame('Your ship drifts silent in the void, out of fuel. The stars keep their secrets... this time.');
}
function endGame(reason) {
  G.over = true; G.mode = 'over'; saveBest(); sfx('lose');
  showPanel('<h2>VOYAGE ENDED</h2><p>' + reason + '</p>' +
    '<p>Final score: <b>' + fmt(G.score) + '</b> &middot; Best: <b>' + fmt(bestScore()) + '</b><br>' +
    'Systems discovered: ' + G.systemsFound + '/26 &middot; Planets visited: ' + G.visitedPlanets + ' &middot; Artifacts: ' + G.artifacts + '/3 &middot; Credits: ' + fmt(G.credits) + '</p>' +
    '<div class="btnrow"><button class="gold" onclick="restartSame()">FLY AGAIN (same galaxy)</button><button onclick="newSeed()">NEW GALAXY</button></div>');
}
function winGame() {
  G.won = true; G.mode = 'over'; addScore(500, 'All artifacts recovered'); saveBest(); sfx('win');
  showPanel('<h2>GALACTIC CARTOGRAPHER</h2><p>All <b>3 Ancient Artifacts</b> are aboard. The galaxy is charted, the star-lanes are yours, and your name will be written on every map from here to the rim. You win!</p>' +
    '<p>Final score: <b>' + fmt(G.score) + '</b> &middot; Best: <b>' + fmt(bestScore()) + '</b><br>' +
    'Systems discovered: ' + G.systemsFound + '/26 &middot; Planets visited: ' + G.visitedPlanets + ' &middot; Credits: ' + fmt(G.credits) + '</p>' +
    '<div class="btnrow"><button class="gold" onclick="restartSame()">FLY AGAIN (same galaxy)</button><button onclick="newSeed()">NEW GALAXY</button></div>');
}
function restartSame() { var s = G.seed; newGame(s); hidePanel(); G.mode = 'space'; log('New voyage in the same galaxy. Good luck, Captain.'); }

function updateSpace(dt) {
  var sh = G.ship;
  var turn = 0.055 + G.up.engine * 0.008;
  if (input('left')) sh.ang -= turn;
  if (input('right')) sh.ang += turn;
  // Course assist: with a click-set marker and no manual turn, trim toward it.
  if (G.course && !input('left') && !input('right')) {
    var want = Math.atan2(G.course.y - sh.y, G.course.x - sh.x);
    var diff = want - sh.ang;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    sh.ang += clamp(diff, -turn, turn);
    if (dist(sh.x, sh.y, G.course.x, G.course.y) < 26) { G.course = null; setBanner('COURSE COMPLETE', ''); sfx('scan'); }
  }
  sh.thrust = false;
  if (input('up') && G.fuel > 0) {
    var power = 0.11 + G.up.engine * 0.03;
    sh.vx += Math.cos(sh.ang) * power; sh.vy += Math.sin(sh.ang) * power;
    sh.thrust = true; G.fuel = Math.max(0, G.fuel - 0.055 * dt);
    if (Math.random() < 0.6) G.particles.push({ x: sh.x - Math.cos(sh.ang) * 12, y: sh.y - Math.sin(sh.ang) * 12, vx: -Math.cos(sh.ang) * 1.4 + (Math.random() - 0.5), vy: -Math.sin(sh.ang) * 1.4 + (Math.random() - 0.5), life: 16, color: '#ffb347' });
  }
  if (input('down')) { sh.vx *= 0.94; sh.vy *= 0.94; }
  sh.vx *= 0.995; sh.vy *= 0.995;
  sh.x += sh.vx * dt; sh.y += sh.vy * dt;
  sh.x = clamp(sh.x, 16, W - 16); sh.y = clamp(sh.y, 16, H - 16);
  var s = curSys();
  var dStar = dist(sh.x, sh.y, 480, 300);
  if (dStar < s.starSize + 14) {
    G.hull -= 0.35 * dt; burst(sh.x, sh.y, '#ff9e6b', 2);
    if (G.hull <= 0) { G.hull = 0; endGame('Your hull melted in the corona of ' + s.name + '. A bright, brief star of your own.'); return; }
  }
  G.near = null; G.nearStation = false;
  s.planets.forEach(function (p) {
    var pos = planetPos(p);
    if (dist(sh.x, sh.y, pos.x, pos.y) < p.size + 30) G.near = p;
  });
  if (s.station) {
    var sp = planetPos(s.planets[0]);
    var stx = sp.x + 52, sty = sp.y - 40;
    if (dist(sh.x, sh.y, stx, sty) < 38) G.nearStation = true;
  }
  if (G.nearStation) showPrompt('Press E to dock at the station - sell cargo, refuel, upgrade');
  else if (G.near) showPrompt('Press E to land on ' + G.near.name + ' (' + G.near.type.name + ') - ' + G.near.type.res);
  else hidePrompt();
  checkStranded();
}
function updateSurface(dt) {
  var sf = G.surf;
  if (input('left')) sf.vx -= 0.22 * dt;
  if (input('right')) sf.vx += 0.22 * dt;
  sf.vx *= 0.92;
  sf.x = clamp(sf.x + sf.vx * dt, 24, 1776);
  sf.camX = clamp(sf.x - 380, 0, 840);
  if (sf.hitCd > 0) sf.hitCd -= dt;
  sf.deps.forEach(function (d) {
    if (!d.taken && Math.abs(sf.x - d.x) < 26) {
      if (G.cargo + d.v > G.cargoMax) { log('Cargo bay full! Launch (L) and sell at a station.'); d.taken = true; return; }
      d.taken = true; sf.got += d.v; G.cargo += d.v;
      var res = sf.planet.type.res;
      G.cargoLoad[res] = (G.cargoLoad[res] || 0) + d.v;
      addScore(15 * d.v, 'Collected ' + d.v + 'x ' + res);
      burst(sf.x - sf.camX, 470, '#aee1ff', 10);
    }
  });
  sf.rocks.forEach(function (r) {
    if (sf.hitCd <= 0 && Math.abs(sf.x - r.x) < r.s + 10 && Math.abs(sf.vx) > 2.2) {
      G.hull -= 4; sf.hitCd = 50; sf.vx = -sf.vx * 0.5;
      log('Hull scrape on alien rock! (-4 hull) Slow down near boulders.');
      if (G.hull <= 0) { G.hull = 0; endGame('Your lander broke apart on the surface of ' + sf.planet.name + '.'); }
    }
  });
  showPrompt('Surface of ' + sf.planet.name + ' - collect deposits, press L to launch (' + sf.got + ' collected)');
}
function showPrompt(t) { promptEl.textContent = t; promptEl.style.display = 'block'; }
function hidePrompt() { promptEl.style.display = 'none'; }

