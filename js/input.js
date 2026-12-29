// ============================================================
// Input: keyboard, gamepad (PS4/DualShock + Xbox), touch
// ============================================================
(function () {
  var U = G.U;
  var I = { keys: {}, actions: [], state: { throttle: 0, brake: 0, steer: 0, hand: false, lookX: 0, lookY: 0, winchIn: false }, touch: { gas: 0, brake: 0, left: 0, right: 0, wheel: 0, wheelActive: false }, padName: '', padConnected: false, tilt: 0, steerMode: 'buttons', sens: 1, lastDevice: 'keyboard' };
  G.Input = I;
  var KEYMAP = {
    KeyE: 'engine', KeyL: 'lights', KeyK: 'highbeam', KeyZ: 'indL', KeyX: 'indR', KeyC: 'camera', KeyH: 'horn', KeyT: 'trailer', KeyF: 'interact',
    KeyM: 'map', KeyB: 'difflock', KeyV: 'awd', KeyJ: 'winch', KeyR: 'radio', Comma: 'stPrev', Period: 'stNext', KeyO: 'cruise', Tab: 'phone', KeyP: 'pause', Escape: 'pause',
    KeyN: 'automan', ShiftLeft: 'gearUp', ShiftRight: 'gearUp', ControlLeft: 'gearDown', ControlRight: 'gearDown', KeyQ: 'ebrake', KeyG: 'hazard', KeyI: 'wipers', KeyY: 'beacon',
    Digit1: 'cam1', Digit2: 'cam2', Digit3: 'cam3', Digit4: 'cam4', KeyU: 'limiter', Enter: 'confirm', Backspace: 'back', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Space: 'space'
  };
  I.KEYMAP = KEYMAP;
  I.push = function (a) { I.actions.push(a); };
  I.consume = function () { var a = I.actions; I.actions = []; return a; };
  window.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (!I.keys[e.code]) { var a = KEYMAP[e.code]; if (a) I.push(a); if (e.code === 'KeyH') I.hornHeld = true; }
    I.keys[e.code] = true; I.lastDevice = 'keyboard';
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { I.keys[e.code] = false; if (e.code === 'KeyH') I.hornHeld = false; });
  window.addEventListener('blur', function () { I.keys = {}; I.hornHeld = false; });
  var prevBtn = [];
  var PADMAP = { 0: 'interact', 1: 'hornBtn', 3: 'camera', 4: 'gearDown', 5: 'gearUp', 8: 'map', 9: 'pause', 10: 'difflock', 11: 'trailer', 12: 'lights', 13: 'engine', 14: 'indL', 15: 'indR', 16: 'phone', 17: 'radio' };
  I.menuPad = function () {};
  function pollPad() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var p = null; for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
    I.padConnected = !!p; if (!p) return null;
    I.padName = p.id;
    var b = p.buttons.map(function (x) { return x.value !== undefined ? x.value : (x.pressed ? 1 : 0); });
    for (var k in PADMAP) { var idx = +k; if (b[idx] > 0.5 && !(prevBtn[idx] > 0.5)) { I.push(PADMAP[k]); I.lastDevice = 'pad'; if (PADMAP[k] === 'interact') I.push('confirm'); if (idx === 1) I.push('back'); if (idx >= 12 && idx <= 15) I.push(['up', 'down', 'left', 'right'][idx - 12]); } }
    I.padHorn = b[1] > 0.5; I.padHand = b[2] > 0.5; prevBtn = b;
    var ax = p.axes, dz = function (v, d) { return Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d); };
    var st = { throttle: b[7] || 0, brake: b[6] || 0, steer: -dz(ax[0] || 0, 0.12), lookX: dz(ax[2] || 0, 0.15), lookY: dz(ax[3] || 0, 0.15) };
    if (Math.abs(st.steer) > 0.05 || st.throttle > 0.05) I.lastDevice = 'pad';
    I._pad = p; return st;
  }
  I.rumble = function (strong, weak, ms) { var p = I._pad; if (!p || !p.vibrationActuator) return; try { p.vibrationActuator.playEffect('dual-rumble', { duration: ms || 200, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) {} };
  window.addEventListener('gamepadconnected', function (e) { I.padConnected = true; I.padName = e.gamepad.id; if (G.UI) G.UI.toast('Controller connected: ' + e.gamepad.id.split('(')[0]); });
  window.addEventListener('deviceorientation', function (e) {
    if (e.beta === null) return;
    var landscape = (window.orientation === 90 || window.orientation === -90) || (screen.orientation && screen.orientation.type.indexOf('landscape') === 0);
    var ang = landscape ? e.beta * (window.orientation === -90 ? -1 : 1) : e.gamma;
    I.tilt = U.clamp(-(ang || 0) / 35, -1, 1);
  });
  var kSteer = 0;
  I.update = function (dt) {
    var s = I.state, k = I.keys;
    var thr = (k.KeyW || k.ArrowUp) ? 1 : 0, brk = (k.KeyS || k.ArrowDown) ? 1 : 0;
    var left = (k.KeyA || k.ArrowLeft) ? 1 : 0, right = (k.KeyD || k.ArrowRight) ? 1 : 0, tch = I.touch;
    thr = Math.max(thr, tch.gas); brk = Math.max(brk, tch.brake); left = Math.max(left, tch.left); right = Math.max(right, tch.right);
    var target = left - right, rate = (target === 0 ? 3.2 : 1.9) * I.sens;
    if (target !== 0 && Math.sign(target) !== Math.sign(kSteer) && kSteer !== 0) rate = 4.5;
    kSteer += U.clamp(target - kSteer, -rate * dt, rate * dt);
    var steer = kSteer;
    if (tch.wheelActive) steer = tch.wheel;
    else if (I.steerMode === 'tilt' && G.UI && G.UI.touchOn) steer = U.clamp(I.tilt * I.sens, -1, 1);
    var pad = pollPad();
    if (pad) {
      if (pad.throttle > 0.02) thr = Math.max(thr, pad.throttle);
      if (pad.brake > 0.02) brk = Math.max(brk, pad.brake);
      if (Math.abs(pad.steer) > 0.01) steer = U.clamp(pad.steer * Math.abs(pad.steer) * 0.5 + pad.steer * 0.5, -1, 1) * Math.min(1.4, I.sens);
      s.lookX = pad.lookX; s.lookY = pad.lookY;
    } else { s.lookX = 0; s.lookY = 0; }
    s.throttle = thr; s.brake = brk; s.steer = U.clamp(steer, -1, 1);
    s.hand = !!(k.Space || I.padHand || tch.hand); s.horn = !!(I.hornHeld || I.padHorn || tch.horn); s.winchIn = !!(k.KeyJ || tch.winch);
  };
})();