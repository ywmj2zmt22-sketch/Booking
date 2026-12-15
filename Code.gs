/**
 * Group meal booking – Google Apps Script backend
 * Paste this into Extensions > Apps Script in a new Google Sheet.
 * Run setup() once, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Copy the /exec URL into index.html.
 */
const BOOKINGS = 'Bookings';
const SETTINGS = 'Settings';
const HEAD = ['ID', 'Created', 'Name', 'Starter', 'Main', 'Dessert', 'Dietary', 'Notes', 'Edit token', 'Updated'];

function setup() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(SETTINGS) || ss.insertSheet(SETTINGS);
  if (s.getLastRow() === 0) {
    const rows = [
      ['Setting', 'Value'],
      ['Title', 'Christmas staff dinner'],
      ['When', 'Friday 18 December, 7pm'],
      ['Venue', 'The function room'],
      ['Book by', 'Wednesday 16 December'],
      ['Places', 50],
      ['Bookings open', true],
      ['Starters', 'Roasted tomato soup', 'Chicken liver pâté with toast', 'Goat’s cheese and beetroot salad'],
      ['Mains', 'Roast turkey with all the trimmings', 'Braised beef in red wine', 'Mushroom and chestnut wellington'],
      ['Desserts', 'Christmas pudding with brandy sauce', 'Chocolate torte', 'Fruit salad'],
    ];
    rows.forEach((r, i) => s.getRange(i + 1, 1, 1, r.length).setValues([r]));
    s.getRange('A1:B1').setFontWeight('bold');
    s.getRange('A8').setNote('Put one menu option in each cell along the row (B, C, D …).');
  }
  let b = ss.getSheetByName(BOOKINGS) || ss.insertSheet(BOOKINGS);
  if (b.getLastRow() === 0) {
    b.appendRow(HEAD);
    b.getRange(1, 1, 1, HEAD.length).setFontWeight('bold');
    b.setFrozenRows(1);
    b.hideColumns(9); // edit tokens
  }
}

function readSettings_() {
  const v = SpreadsheetApp.getActive().getSheetByName(SETTINGS).getDataRange().getValues();
  const m = {};
  v.forEach(r => { m[String(r[0]).trim().toLowerCase()] = r.slice(1).filter(x => x !== '' && x !== null); });
  const one = k => (m[k] && m[k].length ? String(m[k][0]) : '');
  const openVal = m['bookings open'] ? m['bookings open'][0] : true;
  return {
    title: one('title'), when: one('when'), venue: one('venue'), closes: one('book by'),
    capacity: Math.max(1, parseInt(one('places'), 10) || 50),
    open: !(openVal === false || String(openVal).toLowerCase() === 'false' || String(openVal).toLowerCase() === 'no'),
    starter: (m['starters'] || []).map(String),
    main: (m['mains'] || []).map(String),
    dessert: (m['desserts'] || []).map(String),
  };
}

function rows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(BOOKINGS);
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, HEAD.length).getValues() : [];
}

function doGet() {
  const s = readSettings_();
  const all = rows_().filter(r => r[0]);
  // Public view: names and dish choices only. Dietary details and notes stay in the sheet.
  const bookings = all.map(r => ({ id: r[0], name: r[2], starter: r[3], main: r[4], dessert: r[5] }));
  const diet = {};
  all.slice(0, s.capacity).forEach(r => String(r[6]).split(',').map(x => x.trim()).filter(Boolean)
    .forEach(d => { diet[d] = (diet[d] || 0) + 1; }));
  return json_({ ok: true, settings: s, bookings, dietCounts: diet });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const req = JSON.parse(e.postData.contents || '{}');
    const sh = SpreadsheetApp.getActive().getSheetByName(BOOKINGS);
    const s = readSettings_();
    const clean = (x, max) => {
      let t = String(x == null ? '' : x).replace(/[\r\n]+/g, ' ').trim().slice(0, max);
      if (/^[=+\-@]/.test(t)) t = "'" + t; // stop spreadsheet formula injection
      return t;
    };
    const d = req.data || {};
    const pick = (list, val) => (list.indexOf(String(val)) >= 0 ? String(val) : '');
    const rec = () => {
      const name = clean(d.name, 80);
      if (!name) throw new Error('Please enter your name.');
      return [name, pick(s.starter, d.starter), pick(s.main, d.main), pick(s.dessert, d.dessert),
        clean((d.diet || []).slice(0, 10).join(', '), 200), clean(d.notes, 300)];
    };

    if (req.action === 'book') {
      if (!s.open) throw new Error('Bookings are closed.');
      const id = Utilities.getUuid().slice(0, 8);
      const token = Utilities.getUuid();
      sh.appendRow([id, new Date()].concat(rec(), [token, '']));
      const position = sh.getLastRow() - 1;
      return json_({ ok: true, id, token, position, waiting: position > s.capacity });
    }

    if (req.action === 'edit' || req.action === 'remove') {
      const ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(r => String(r[0]));
      const i = ids.indexOf(String(req.id));
      if (i < 0) throw new Error('That booking no longer exists.');
      const row = i + 2;
      if (String(sh.getRange(row, 9).getValue()) !== String(req.token)) throw new Error('You can only change your own booking.');
      if (req.action === 'remove') { sh.deleteRow(row); return json_({ ok: true }); }
      sh.getRange(row, 3, 1, 6).setValues([rec()]);
      sh.getRange(row, 10).setValue(new Date());
      return json_({ ok: true });
    }
    throw new Error('Unknown request.');
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
