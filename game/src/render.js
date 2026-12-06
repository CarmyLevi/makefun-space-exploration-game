// STARFARER render: canvas drawing for space, surface, minimap and HUD.
function drawBackground() {
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#05081c'); g.addColorStop(0.55, '#04060f'); g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  var neb = [['rgba(70,40,160,0.16)', 220, 140, 320], ['rgba(20,110,180,0.13)', 760, 420, 380], ['rgba(200,60,120,0.08)', 640, 120, 260]];
  neb.forEach(function (n) {
    var rg = ctx.createRadialGradient(n[1], n[2], 10, n[1], n[2], n[3]);
    rg.addColorStop(0, n[0]); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  });
  var px = G.mode === 'surface' ? G.surf.camX * 0.15 : (G.ship.x - 480) * 0.08;
  var py = G.mode === 'surface' ? 0 : (G.ship.y - 300) * 0.08;
  G.stars.forEach(function (st) {
    var x = st.x - px, y = st.y - py;
    if (x < -4 || x > W + 4 || y < -4 || y > H + 4) return;
    var tw = 0.55 + 0.45 * Math.sin(G.t * 0.05 + st.tw);
    ctx.globalAlpha = tw; ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(x, y, st.s, st.s);
  });
  ctx.globalAlpha = 1;
}
function drawShip(x, y, ang, thrust) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  if (thrust) {
    ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-22 - Math.random() * 8, 0); ctx.lineTo(-11, 4); ctx.closePath();
    ctx.fillStyle = '#ffb347'; ctx.fill();
  }
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -8); ctx.lineTo(-6, 0); ctx.lineTo(-10, 8); ctx.closePath();
  ctx.fillStyle = '#dbeafe'; ctx.fill(); ctx.strokeStyle = '#5b8def'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(5, 0, 3.4, 0, 6.283); ctx.fillStyle = '#38bdf8'; ctx.fill();
  ctx.restore();
}
function drawSpace() {
  drawBackground();
  var s = curSys();
  var sg = ctx.createRadialGradient(480, 300, 4, 480, 300, s.starSize * 3.2);
  sg.addColorStop(0, s.star); sg.addColorStop(0.35, 'rgba(255,210,120,0.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(480, 300, s.starSize * 3.2, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(480, 300, s.starSize, 0, 6.283); ctx.fillStyle = s.star; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 12px Segoe UI, Arial'; ctx.textAlign = 'center';
  ctx.fillText(s.name, 480, 300 - s.starSize - 10);
  s.planets.forEach(function (p) {
    ctx.beginPath(); ctx.ellipse(480, 300, p.orbit * 1.15, p.orbit * 0.72, 0, 0, 6.283);
    ctx.strokeStyle = 'rgba(110,160,255,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  });
  s.planets.forEach(function (p) {
    var pos = planetPos(p);
    var pg = ctx.createRadialGradient(pos.x - p.size * 0.4, pos.y - p.size * 0.4, 2, pos.x, pos.y, p.size);
    pg.addColorStop(0, p.type.c1); pg.addColorStop(1, p.type.c2);
    ctx.beginPath(); ctx.arc(pos.x, pos.y, p.size, 0, 6.283); ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = 'rgba(200,230,255,0.35)'; ctx.stroke();
    if (p.type.name === 'Gas Giant') { ctx.beginPath(); ctx.ellipse(pos.x, pos.y, p.size * 1.7, p.size * 0.45, -0.3, 0, 6.283); ctx.strokeStyle = 'rgba(255,220,180,0.7)'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1; }
    if (p.hasArtifact && !p.artifactTaken && G.up.scanner > 0) {
      ctx.beginPath(); ctx.arc(pos.x, pos.y, p.size + 7 + Math.sin(G.t * 0.12) * 2, 0, 6.283);
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;
    }
    ctx.fillStyle = '#dbeafe'; ctx.font = '11px Segoe UI, Arial';
    ctx.fillText(p.name, pos.x, pos.y - p.size - 6);
    ctx.fillStyle = '#8ea3c8'; ctx.font = '10px Segoe UI, Arial';
    ctx.fillText(p.type.name + (p.visited ? ' - visited' : ''), pos.x, pos.y + p.size + 14);
  });
  if (s.station) {
    var sp = planetPos(s.planets[0]); var stx = sp.x + 52, sty = sp.y - 40;
    ctx.save(); ctx.translate(stx, sty); ctx.rotate(G.t * 0.01);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
    ctx.restore(); ctx.lineWidth = 1;
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px Segoe UI, Arial'; ctx.fillText('STATION', stx, sty - 24);
  }
  drawCourse();
  drawParticles();
  drawShip(G.ship.x, G.ship.y, G.ship.ang, G.ship.thrust);
  drawInspector();
  drawMinimap();
  drawBanner();
}
function drawCourse() {
  if (!G.course) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(140,220,255,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(G.ship.x, G.ship.y); ctx.lineTo(G.course.x, G.course.y); ctx.stroke();
  ctx.setLineDash([]);
  var pulse = 7 + Math.sin(G.t * 0.15) * 2;
  ctx.beginPath(); ctx.arc(G.course.x, G.course.y, pulse, 0, 6.283); ctx.strokeStyle = '#8cdcff'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(G.course.x - 12, G.course.y); ctx.lineTo(G.course.x + 12, G.course.y); ctx.moveTo(G.course.x, G.course.y - 12); ctx.lineTo(G.course.x, G.course.y + 12); ctx.stroke();
  ctx.restore();
}
// Planet inspector: details of the nearest world within scan range.
function drawInspector() {
  var near = nearestPlanet(280);
  if (!near) return;
  var p = near.p;
  var lines = [
    p.name + ' - ' + p.type.name,
    p.type.res + ' - ' + p.type.price + ' cr/unit',
    'Stock ' + p.stock + ' - Hazard ' + Math.round(p.type.haz * 100) + '%',
    'Range ' + Math.round(near.d) + (p.visited ? ' - surveyed' : ' - uncharted')
  ];
  if (p.hasArtifact && !p.artifactTaken && G.up.scanner > 0) lines.push('ANCIENT SIGNAL SOURCE');
  var w = 196, h = 22 + lines.length * 15;
  var x = clamp(near.pos.x + 18, 8, W - w - 8), y = clamp(near.pos.y - h - 14, 8, H - h - 8);
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,32,0.88)'; ctx.strokeStyle = 'rgba(140,200,255,0.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'left';
  lines.forEach(function (ln, i) {
    ctx.font = (i === 0 ? 'bold 12px' : '11px') + ' Segoe UI, Arial';
    ctx.fillStyle = i === 0 ? '#aee1ff' : (ln.indexOf('ANCIENT') === 0 ? '#ffe9a8' : '#c4d6f5');
    ctx.fillText(ln, x + 9, y + 19 + i * 15);
  });
  ctx.restore();
}
// Center-screen discovery banner with fade-out.
function drawBanner() {
  if (!G.banner || G.t > G.banner.until) return;
  var left = G.banner.until - G.t;
  var alpha = Math.min(1, left / 40);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Segoe UI, Arial';
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = 'rgba(255,200,80,0.7)'; ctx.shadowBlur = 18;
  ctx.fillText(G.banner.text, W / 2, 120);
  ctx.shadowBlur = 0;
  if (G.banner.sub) { ctx.font = '14px Segoe UI, Arial'; ctx.fillStyle = '#dbeafe'; ctx.fillText(G.banner.sub, W / 2, 146); }
  ctx.restore();
}
function drawParticles() {
  G.particles = G.particles.filter(function (p) { return p.life > 0; });
  G.particles.forEach(function (p) {
    p.x += p.vx; p.y += p.vy; p.life--;
    ctx.globalAlpha = Math.max(0, p.life / 40); ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  });
  ctx.globalAlpha = 1;
}
function drawMinimap() {
  var mx = W - 168, my = 10, mw = 158, mh = 112;
  ctx.fillStyle = 'rgba(4,10,28,0.78)'; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(120,180,255,0.4)'; ctx.strokeRect(mx, my, mw, mh);
  ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 10px Segoe UI, Arial'; ctx.textAlign = 'left';
  ctx.fillText('GALAXY - M for map', mx + 8, my + 14);
  G.systems.forEach(function (s) {
    var x = mx + 8 + (s.x / 960) * (mw - 16), y = my + 20 + (s.y / 600) * (mh - 28);
    ctx.beginPath(); ctx.arc(x, y, s.id === G.sys ? 4 : 2.4, 0, 6.283);
    ctx.fillStyle = s.id === G.sys ? '#ffe9a8' : (s.discovered ? '#7cc4ff' : 'rgba(140,170,220,0.4)');
    ctx.fill();
    if (s.station && s.discovered) { ctx.strokeStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.283); ctx.stroke(); }
  });
}
function drawSurface() {
  drawBackground();
  var p = G.surf.planet, sf = G.surf;
  var horizon = 470;
  var sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, 'rgba(10,10,40,0)'); sky.addColorStop(1, p.type.c2);
  ctx.globalAlpha = 0.5; ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(830 - sf.camX * 0.1, 90, 34, 0, 6.283); ctx.fillStyle = curSys().star; ctx.fill();
  ctx.fillStyle = p.type.c2; ctx.fillRect(0, horizon, W, H - horizon);
  ctx.fillStyle = p.type.c1; ctx.fillRect(0, horizon, W, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (var i = 0; i < 40; i++) { var gx = ((i * 173) % 1800) - sf.camX; if (gx > -20 && gx < W + 20) ctx.fillRect(gx, horizon + 14 + (i * 37) % 90, 22, 4); }
  sf.rocks.forEach(function (r) {
    var x = r.x - sf.camX; if (x < -40 || x > W + 40) return;
    ctx.beginPath(); ctx.moveTo(x - r.s, horizon); ctx.lineTo(x - r.s * 0.4, horizon - r.s); ctx.lineTo(x + r.s * 0.5, horizon - r.s * 0.7); ctx.lineTo(x + r.s, horizon); ctx.closePath();
    ctx.fillStyle = '#3a3f52'; ctx.fill(); ctx.strokeStyle = '#6b7396'; ctx.stroke();
  });
  sf.deps.forEach(function (d) {
    if (d.taken) return;
    var x = d.x - sf.camX; if (x < -30 || x > W + 30) return;
    var pulse = 1 + Math.sin(G.t * 0.15 + d.x) * 0.15;
    ctx.save(); ctx.translate(x, horizon - 10); ctx.scale(pulse, pulse);
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 0); ctx.lineTo(0, 11); ctx.lineTo(-8, 0); ctx.closePath();
    ctx.fillStyle = '#aee1ff'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#eaf4ff'; ctx.font = '10px Segoe UI, Arial'; ctx.textAlign = 'center';
    ctx.fillText(p.type.res, x, horizon - 30);
  });
  var lx = sf.x - sf.camX;
  ctx.save(); ctx.translate(lx, horizon - 12);
  ctx.fillStyle = '#dbeafe'; ctx.fillRect(-16, -14, 32, 12);
  ctx.strokeStyle = '#5b8def'; ctx.strokeRect(-16, -14, 32, 12);
  ctx.beginPath(); ctx.arc(0, -8, 5, 0, 6.283); ctx.fillStyle = '#38bdf8'; ctx.fill();
  ctx.beginPath(); ctx.arc(-11, 2, 6, 0, 6.283); ctx.arc(11, 2, 6, 0, 6.283); ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px Segoe UI, Arial'; ctx.textAlign = 'left';
  ctx.fillText(p.name + ' - ' + p.type.name + ' world', 12, 24);
  drawParticles();
  drawBanner();
}
function drawHUD() {
  var s = curSys();
  hudEl.innerHTML =
    '<div class="row"><b>' + s.name + '</b><span>Seed ' + G.seed + '</span></div>' +
    '<div class="row"><span>Fuel</span><span>' + Math.floor(G.fuel) + ' / ' + G.fuelMax + '</span></div><div class="bar"><i id="fuelFill" style="width:' + clamp(G.fuel / G.fuelMax * 100, 0, 100) + '%"></i></div>' +
    '<div class="row"><span>Hull</span><span>' + Math.floor(G.hull) + ' / ' + G.hullMax + '</span></div><div class="bar"><i id="hullFill" style="width:' + clamp(G.hull / G.hullMax * 100, 0, 100) + '%"></i></div>' +
    '<div class="row"><span>Cargo</span><span>' + G.cargo + ' / ' + G.cargoMax + '</span></div><div class="bar"><i id="cargoFill" style="width:' + clamp(G.cargo / G.cargoMax * 100, 0, 100) + '%"></i></div>' +
    '<div class="row"><span>Credits</span><b>' + fmt(G.credits) + ' cr</b></div>' +
    '<div class="row"><span>Artifacts</span><b>' + G.artifacts + ' / 3</b></div>' +
    '<div class="row"><span>Ancient Signal</span><b>' + signalStrength() + '%</b></div><div class="bar"><i style="width:' + signalStrength() + '%;background:linear-gradient(90deg,#ffe9a8,#ffb347)"></i></div>' +
    '<div class="row"><span>Score</span><b>' + fmt(G.score) + '</b></div>' +
    '<div class="row"><span>Systems</span><span>' + G.systemsFound + ' / 26</span></div>' +
    '<div class="row"><span>Surveyed</span><span>' + G.surveyed + ' worlds</span></div>' +
    (G.course ? '<div class="row"><span>Course</span><span>' + Math.round(dist(G.ship.x, G.ship.y, G.course.x, G.course.y)) + ' units</span></div>' : '') +
    (G.paused ? '<div style="color:#ffe9a8"><b>PAUSED - press P</b></div>' : '');
}
