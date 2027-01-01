/**
 * @OnlyCurrentDoc
 *
 * Receives RSVPs and blessings from kishuandanshul.com and writes them into
 * this spreadsheet: RSVPs from Anshul's pages (/rsvp, /a, /a-h) in the tab
 * "anshul", from Kishika's pages (/k) in the tab "kishika"; blessings in "Blessings".
 *
 * Lives in the sheet under Extensions → Apps Script, deployed as a web app
 * (Execute as: me, Who has access: Anyone). Its /exec URL is SHEET_URL in
 * rsvp/index.html. After changing this code: Deploy → Manage deployments →
 * edit → Version: New version, so the same URL keeps working.
 */

const TABS = {
  rsvp: {
    name: 'RSVPs',
    headers: ['Submitted', 'Name', 'Phone / Email', 'Attending', 'Guests',
              'Haldi', 'Engagement & Cocktail', 'Wedding (Baraat & Varmala)',
              'Song request', 'Message', 'Invited by'],
    row: d => [new Date(), d.name, d.contact, d.attending === 'yes' ? 'Yes' : 'No',
               d.attending === 'yes' ? d.guests : 0,
               has(d, 'Haldi'), has(d, 'Engagement & Cocktail'), has(d, 'Wedding'),
               d.song, d.note, d.invitedBy],
  },
  wish: {
    name: 'Blessings',
    headers: ['Submitted', 'Name', 'Relation', 'Blessing'],
    row: d => [new Date(), d.name, d.relation, d.message],
  },
};

function has(d, ev) {
  return d.attending === 'yes' && (d.events || []).indexOf(ev) !== -1 ? 'Yes' : '';
}

// A guest typing "=..." must not become a formula in the sheet.
function clean(v) {
  if (v instanceof Date || typeof v === 'number') return v;
  const s = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    const tab = TABS[d.type];
    if (!tab) throw new Error('unknown type');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    // RSVPs from Anshul's pages (and /rsvp) go to the "anshul" tab, Kishika's pages to "kishika"
    const name = d.type === 'rsvp' ? ({ a: 'anshul', k: 'kishika' }[d.side] || tab.name) : tab.name;
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.appendRow(tab.headers);
      sh.getRange(1, 1, 1, tab.headers.length).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    // a tab made before a column was added gets the missing header cells
    const have = sh.getLastColumn();
    if (have < tab.headers.length) {
      sh.getRange(1, have + 1, 1, tab.headers.length - have)
        .setValues([tab.headers.slice(have)]).setFontWeight('bold');
    }
    sh.appendRow(tab.row(d).map(clean));
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json({ ok: true, service: 'kishuandanshul rsvp' });
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
