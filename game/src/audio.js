// STARFARER audio: tiny WebAudio synth (no audio files). Sounds start on the first
// key/click (browser autoplay rules); V toggles mute. Every call is guarded, so
// headless renders and browsers without WebAudio simply stay silent.
var AC = null;
var SOUND_ON = true;
function audioInit() {
  if (AC !== null) return;
  try {
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    AC = new Ctor();
  } catch (e) { AC = null; }
}
function tone(freq, dur, type, vol, slideTo) {
  if (!SOUND_ON || AC === null) return;
  try {
    var t = AC.currentTime;
    var o = AC.createOscillator();
    var g = AC.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
function sfx(name) {
  audioInit();
  if (AC !== null && AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }
  if (name === 'click') tone(660, 0.07, 'triangle', 0.06);
  else if (name === 'scan') { tone(880, 0.12, 'sine', 0.07, 1320); }
  else if (name === 'land') { tone(220, 0.22, 'triangle', 0.09, 110); }
  else if (name === 'launch') { tone(180, 0.3, 'sawtooth', 0.05, 520); }
  else if (name === 'warp') { tone(160, 0.45, 'sawtooth', 0.06, 980); }
  else if (name === 'coin') { tone(990, 0.09, 'square', 0.05); setTimeout(function () { tone(1320, 0.12, 'square', 0.05); }, 70); }
  else if (name === 'artifact') { tone(523, 0.18, 'triangle', 0.09); setTimeout(function () { tone(659, 0.18, 'triangle', 0.09); }, 130); setTimeout(function () { tone(784, 0.3, 'triangle', 0.1); }, 260); }
  else if (name === 'hurt') { tone(140, 0.16, 'sawtooth', 0.09, 70); }
  else if (name === 'win') { tone(523, 0.2, 'triangle', 0.1); setTimeout(function () { tone(659, 0.2, 'triangle', 0.1); }, 160); setTimeout(function () { tone(784, 0.2, 'triangle', 0.1); }, 320); setTimeout(function () { tone(1046, 0.45, 'triangle', 0.11); }, 480); }
  else if (name === 'lose') { tone(320, 0.4, 'triangle', 0.09, 90); }
}
function toggleSound() {
  SOUND_ON = !SOUND_ON;
  log(SOUND_ON ? 'Sound on.' : 'Sound muted (V).');
  if (SOUND_ON) sfx('click');
}
