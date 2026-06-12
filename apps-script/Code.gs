/**
 * LTL Dashboard — secure data API
 *
 * Replaces the open "return everything" web app with one that:
 *   1. Verifies the username + password server-side (password stored as a salted SHA-256 hash).
 *   2. Returns ONLY the caller's rows (matched on the customerName column, case-insensitive).
 *   3. Strips internal financial fields (margin, franchiseCost) for customer logins.
 *   4. Admin login (DanM) receives all rows for all customers, unfiltered.
 *
 * Deployment: see SETUP.md in this folder.
 */

var SHEET_ID = '1kUJGSc2Yfl-WmUT6HFROhFmthfuXTnEcywKd3bAOYq8';
var SALT = 'GT-LTL-2026-SALT';
// SHA-256 of (password + '|' + SALT). To change the password, run
// hashFor('NewPassword') in the Apps Script editor and paste the result here
// (and update passHash in the dashboard HTML to match).
var PASS_HASH = 'f86a90912861a646741c72a9763a611a64425dc5f65d614b46ac6e44534d0daf';
var ADMIN_USER = 'danm';
var INTERNAL_FIELDS = ['margin', 'franchiseCost']; // never sent to customers

function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (err) {}
  return respond(handle(p.user, p.pass));
}

function doGet(e) {
  return respond(handle(e.parameter.user, e.parameter.pass));
}

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function handle(user, pass) {
  user = String(user || '').trim().toLowerCase();
  if (!user || !pass) return { ok: false, error: 'Missing credentials' };
  if (sha256Hex(pass + '|' + SALT) !== PASS_HASH) return { ok: false, error: 'Invalid credentials' };

  var rows = readRows();
  if (user === ADMIN_USER) return { ok: true, admin: true, rows: rows };

  var mine = rows.filter(function (r) {
    return String(r.customerName || '').trim().toLowerCase() === user;
  });
  if (!mine.length) return { ok: false, error: 'Invalid credentials' };

  mine.forEach(function (r) {
    INTERNAL_FIELDS.forEach(function (f) { delete r[f]; });
  });
  return { ok: true, admin: false, rows: mine };
}

function readRows() {
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  var values = sheet.getDataRange().getDisplayValues();
  var headers = values[0].map(camelKey);
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var row = {}, hasData = false;
    for (var j = 0; j < headers.length; j++) {
      row[headers[j]] = values[i][j];
      if (values[i][j] !== '') hasData = true;
    }
    if (hasData) out.push(row);
  }
  return out;
}

// "Actual Delivery Date" -> "actualDeliveryDate", "proNumber" -> "proNumber"
function camelKey(h) {
  var parts = String(h).trim().split(/\s+/);
  return parts.map(function (p, i) {
    return i === 0
      ? p.charAt(0).toLowerCase() + p.slice(1)
      : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
  }).join('');
}

function sha256Hex(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ((b & 0xFF) + 0x100).toString(16).slice(1); })
    .join('');
}

// Helper: run this from the editor to generate a new PASS_HASH.
function hashFor(password) {
  var h = sha256Hex(password + '|' + SALT);
  Logger.log(h);
  return h;
}
