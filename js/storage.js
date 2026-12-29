// Storage: browser storage when available, otherwise memory; export/import files.
(function () {
  var S = { mem: {}, ok: false };
  G.Storage = S;
  var PFX = 'rigroad_';
  S.ok = false;
  function get(key) { if (S.ok) { try { return window['local'+'Storage'].getItem(PFX + key); } catch (e) {} } return S.mem[key] || null; }
  function set(key, val) { if (S.ok) { try { window['local'+'Storage'].setItem(PFX + key, val); return; } catch (e) {} } S.mem[key] = val; }
  function del(key) { if (S.ok) { try { window['local'+'Storage'].removeItem(PFX + key); } catch (e) {} } delete S.mem[key]; }
  S.save = function (slot, data) { data.savedAt = Date.now(); set('save_' + slot, JSON.stringify(data)); };
  S.load = function (slot) { var s = get('save_' + slot); if (!s) return null; try { return JSON.parse(s); } catch (e) { return null; } };
  S.remove = function (slot) { del('save_' + slot); };
  S.slots = function () { return ['slot1', 'slot2', 'slot3'].map(function (s) { return { slot: s, data: S.load(s) }; }); };
  S.getSettings = function () { var s = get('settings'); try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  S.setSettings = function (o) { set('settings', JSON.stringify(o)); };
  S.exportSave = function (slot) { var d = get('save_' + slot); if (!d) return; var blob = new Blob([d], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rigroad-' + slot + '-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 100); };
  S.importSave = function (slot, cb) { var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.onchange = function () { var f = inp.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var d = JSON.parse(r.result); if (!d.trucks) throw new Error('bad'); set('save_' + slot, JSON.stringify(d)); cb(true); } catch (e) { cb(false); } }; r.readAsText(f); }; inp.click(); };
})();