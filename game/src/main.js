// STARFARER main: frame loop, screenshot scenes (?scene=) and boot.
var lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  var dt = Math.min(2.2, Math.max(0.4, (ts - lastTs) / 16.7 || 1)); lastTs = ts;
  if (!G.paused && G.mode !== 'over') G.t += dt;
  if (!G.paused) {
    if (G.mode === 'space') updateSpace(dt);
    else if (G.mode === 'surface') updateSurface(dt);
  }
  if (G.mode === 'surface') drawSurface(); else drawSpace();
  drawHUD();
}
function applyScene() {
  if (SCENE === 'flight') {
    hidePanel(); G.mode = 'space'; G.ship.x = 350; G.ship.y = 400; G.ship.ang = -0.5; G.ship.thrust = true;
    var tp = planetPos(curSys().planets[1] || curSys().planets[0]);
    G.course = { x: tp.x, y: tp.y };
    G.banner = { text: 'NEW SYSTEM CHARTED', sub: curSys().name + ' - follow the Ancient Signal', until: 1e9 };
    log('Course plotted. Ancient Signal ' + signalStrength() + '% - artifacts are out there.');
  }
  else if (SCENE === 'surface') { hidePanel(); landOn(curSys().planets[0]); G.surf.x = 500; G.surf.camX = 140; G.surf.got = 2; if (G.banner) G.banner.until = 1e9; }
  else if (SCENE === 'map') { G.mode = 'space'; showMap(); }
  else { showTitle(); }
}
newGame(SEED);
applyScene();
requestAnimationFrame(frame);
