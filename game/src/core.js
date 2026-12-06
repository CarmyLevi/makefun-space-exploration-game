// STARFARER core: DOM refs, seed/scene params, RNG + helpers, procedural galaxy generation and game state.
'use strict';
var W = 960, H = 600;
var cv = document.getElementById('game');
var ctx = cv.getContext('2d');
var hudEl = document.getElementById('hud');
var logEl = document.getElementById('log');
var promptEl = document.getElementById('prompt');
var panelEl = document.getElementById('panel');
var cardEl = document.getElementById('card');

function qs(name) { var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : null; }
var SEED = parseInt(qs('seed') || '20261204', 10);
if (!isFinite(SEED)) SEED = 20261204;
var SCENE = (qs('scene') || '').toLowerCase();

function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }

var SYL_A = ['Ke', 'Ve', 'Ta', 'Or', 'Ly', 'Ze', 'An', 'Dr', 'Mi', 'So', 'Ha', 'Ur', 'Ny', 'Py', 'Ca', 'El'];
var SYL_B = ['pler', 'ga', 'rus', 'ion', 'ara', 'oth', 'una', 'ix', 'ega', 'os', 'aris', 'ume', 'yon', 'eth', 'ora', 'in'];
var PTYPES = [
  { name: 'Rocky', c1: '#c98a5a', c2: '#7a4a2b', res: 'Iron Ore', price: 6, haz: 0.15 },
  { name: 'Ocean', c1: '#4fb3e8', c2: '#14507e', res: 'Pure Water', price: 8, haz: 0.10 },
  { name: 'Ice', c1: '#dff6ff', c2: '#7fb6d9', res: 'Cryo Crystals', price: 14, haz: 0.22 },
  { name: 'Volcanic', c1: '#ff9a3d', c2: '#8f1f0a', res: 'Magma Gems', price: 22, haz: 0.38 },
  { name: 'Crystal', c1: '#e6b3ff', c2: '#6d2fa0', res: 'Void Shards', price: 30, haz: 0.30 },
  { name: 'Desert', c1: '#f2d38a', c2: '#a8792c', res: 'Solar Salt', price: 9, haz: 0.18 },
  { name: 'Jungle', c1: '#7be495', c2: '#1d6b3a', res: 'Bio Resin', price: 12, haz: 0.20 },
  { name: 'Gas Giant', c1: '#ffc7a1', c2: '#9c5a8f', res: 'Helium-3', price: 16, haz: 0.12 }
];
var STAR_COLORS = ['#fff3b0', '#ffd166', '#ff9e6b', '#a8d8ff', '#ffffff', '#ffb3c1'];

function makeGalaxy(seed) {
  var rnd = mulberry32(seed);
  var systems = [];
  var n = 26;
  for (var i = 0; i < n; i++) {
    var ang = i * 2.39996 + rnd() * 0.5;
    var rad = 60 + i * 34 + rnd() * 40;
    var sx = 480 + Math.cos(ang) * rad * 0.82;
    var sy = 300 + Math.sin(ang) * rad * 0.55;
    sx = clamp(sx, 50, 910); sy = clamp(sy, 50, 550);
    var name = SYL_A[Math.floor(rnd() * SYL_A.length)] + SYL_B[Math.floor(rnd() * SYL_B.length)] + '-' + (100 + Math.floor(rnd() * 900));
    var planets = [];
    var np = 2 + Math.floor(rnd() * 4);
    for (var j = 0; j < np; j++) {
      var t = PTYPES[Math.floor(rnd() * PTYPES.length)];
      planets.push({
        name: name.split('-')[0] + ' ' + ['I', 'II', 'III', 'IV', 'V'][j],
        type: t, orbit: 90 + j * 62 + rnd() * 24, phase: rnd() * Math.PI * 2,
        speed: 0.02 + rnd() * 0.03, size: 13 + rnd() * 15,
        stock: 6 + Math.floor(rnd() * 14), visited: false, hasArtifact: false
      });
    }
    systems.push({ id: i, name: name, x: sx, y: sy, star: STAR_COLORS[Math.floor(rnd() * STAR_COLORS.length)], starSize: 16 + rnd() * 12, planets: planets, station: (i % 4 === 0), discovered: i === 0 });
  }
  var placed = 0, guard = 0;
  while (placed < 3 && guard < 500) {
    guard++;
    var s = systems[3 + Math.floor(rnd() * (systems.length - 3))];
    var pl = s.planets[Math.floor(rnd() * s.planets.length)];
    if (!pl.hasArtifact) { pl.hasArtifact = true; placed++; }
  }
  return systems;
}

var G = null;
function newGame(seed) {
  var systems = makeGalaxy(seed);
  G = {
    seed: seed, systems: systems, sys: 0, mode: 'title', paused: false, t: 0,
    ship: { x: 480, y: 470, vx: 0, vy: 0, ang: -Math.PI / 2, thrust: false },
    fuel: 100, fuelMax: 100, hull: 100, hullMax: 100, cargo: 0, cargoMax: 20,
    credits: 120, score: 0, artifacts: 0, visitedPlanets: 0, systemsFound: 1,
    up: { engine: 0, tank: 0, cargo: 0, hull: 0, scanner: 0 },
    cargoLoad: {}, near: null, nearStation: false, surf: null, particles: [],
    cam: { x: 480, y: 300 }, over: false, won: false, log: [],
    banner: null, course: null, surveyed: 0
  };
  var stars = [];
  var r2 = mulberry32(seed * 7 + 13);
  for (var i = 0; i < 220; i++) stars.push({ x: r2() * 2400 - 720, y: r2() * 1600 - 500, s: r2() * 1.8 + 0.4, tw: r2() * 6.28 });
  G.stars = stars;
  log('Welcome aboard, Captain. Chart the galaxy and recover 3 Ancient Artifacts.');
  log('Tip: land on planets to collect cargo, then sell it at a station (gold ring).');
}
function log(msg) {
  G.log.push(msg); if (G.log.length > 5) G.log.shift();
  logEl.innerHTML = G.log.map(function (m) { return '<div>' + m + '</div>'; }).join('');
}
function addScore(n, why) { G.score += n; if (why) log('+' + n + ' pts - ' + why); }
function burst(x, y, color, n) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, sp = 0.4 + Math.random() * 2.2;
    G.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 30 + Math.random() * 30, color: color });
  }
}
function curSys() { return G.systems[G.sys]; }
// Big center-screen feedback banner (discoveries, artifacts, course complete).
function setBanner(text, sub) { G.banner = { text: text, sub: sub || '', until: G.t + 210 }; }
// Ancient Signal: 0-100 strength of the nearest unrecovered artifact, by galaxy
// distance from the current system. 100 = an artifact world is in this system.
// The scanner upgrade sharpens the reading (less distance falloff).
function signalStrength() {
  var best = Infinity;
  var here = curSys();
  G.systems.forEach(function (s) {
    var has = s.planets.some(function (p) { return p.hasArtifact && !p.artifactTaken; });
    if (!has) return;
    var d = dist(here.x, here.y, s.x, s.y);
    if (d < best) best = d;
  });
  if (!isFinite(best)) return 0;
  if (best === 0) return 100;
  var falloff = 5.2 - G.up.scanner * 0.7;
  return Math.max(2, Math.round(100 * Math.exp(-best / (falloff * 55))));
}
function nearestPlanet(maxD) {
  var s = curSys(); var best = null; var bd = maxD;
  s.planets.forEach(function (p) {
    var pos = planetPos(p);
    var d = dist(G.ship.x, G.ship.y, pos.x, pos.y);
    if (d < bd) { bd = d; best = { p: p, pos: pos, d: d }; }
  });
  return best;
}
function planetPos(p) { var s = curSys(); var a = p.phase + G.t * p.speed; return { x: 480 + Math.cos(a) * p.orbit * 1.15, y: 300 + Math.sin(a) * p.orbit * 0.72 }; }

