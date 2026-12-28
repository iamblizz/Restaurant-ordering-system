/** The only file that touches SpreadsheetApp. */
function sheet_(tab) {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return SpreadsheetApp.openById(id).getSheetByName(tab);
}
function readAll_(tab) {
  const values = sheet_(tab).getDataRange().getValues();
  const head = values.shift();
  return values.map(r => head.reduce((o, k, i) => { o[k] = r[i]; return o; }, {}));
}
/** Leading apostrophe keeps text as text: blocks formulas, keeps phone zeros. */
function safeCell_(v) {
  return typeof v === 'string' && /^[=+\-@0-9\t\r]/.test(v) ? "'" + v : v;
}
function append_(tab, objects) {
  if (!objects.length) return;
  const cols = SCHEMA[tab].split(',');
  const sh = sheet_(tab);
  const rows = objects.map(o => cols.map(c => safeCell_(o[c] === undefined ? '' : o[c])));
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, cols.length).setValues(rows);
}
