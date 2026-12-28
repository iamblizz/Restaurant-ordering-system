function fail_(code, message) { const e = new Error(message); e.code = code; throw e; }
function yes_(v) { return String(v).toLowerCase() === 'true'; }
function id_(prefix) { return prefix + '_' + Utilities.getUuid(); }
function text_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max); }
function naira_(n) { return '₦' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function settings_() {
  return readAll_('SETTINGS').reduce((o, r) => { o[r.key] = String(r.value); return o; }, {});
}
