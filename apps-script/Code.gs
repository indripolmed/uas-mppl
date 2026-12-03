/**
 * Backend UAS di Google Sheet (Apps Script).
 * Pasang pada spreadsheet: Extensions > Apps Script, tempel berkas ini, jalankan setup() sekali,
 * isi sheet "Kunci", lalu Deploy > New deployment > Web app (Execute as: Me, Access: Anyone).
 */
var DURASI_MENIT = 45;        // harus sama dengan durasiMenit pada soal.js
var TOLERANSI_DETIK = 90;     // toleransi keterlambatan pengiriman (jaringan)
var JUMLAH_PG = 15;
var JUMLAH_ESSAY = 5;
var POIN_PG = 2;

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var i;
  var head = ['Waktu kirim', 'Nama', 'NIM', 'Kelas', 'Durasi (detik)', 'Status', 'Pelanggaran', 'Skor PG', 'Benar'];
  for (i = 1; i <= JUMLAH_PG; i++) head.push('PG' + i);
  for (i = 1; i <= JUMLAH_ESSAY; i++) head.push('Essay' + i);
  for (i = 1; i <= JUMLAH_ESSAY; i++) head.push('Nilai E' + i);
  head.push('Total');
  var j = ss.getSheetByName('Jawaban') || ss.insertSheet('Jawaban');
  if (j.getLastRow() === 0) { j.appendRow(head); j.setFrozenRows(1); j.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#6D609E').setFontColor('#ffffff'); }
  var s = ss.getSheetByName('Sesi') || ss.insertSheet('Sesi');
  if (s.getLastRow() === 0) { s.appendRow(['NIM', 'Nama', 'Kelas', 'Mulai (ms)', 'Mulai', 'Sudah kumpul']); s.setFrozenRows(1); }
  var k = ss.getSheetByName('Kunci') || ss.insertSheet('Kunci');
  if (k.getLastRow() === 0) {
    k.appendRow(['No', 'Kunci (A/B/C/D)']);
    for (i = 1; i <= JUMLAH_PG; i++) k.appendRow([i, '']);
  }
  SpreadsheetApp.getUi && SpreadsheetApp.getActive().toast('Setup selesai. Isi sheet Kunci (B2:B16).');
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out({ ok: true, info: 'UAS API aktif' }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    var d = JSON.parse(e.postData.contents);
    if (d.action === 'start') return out(mulai(d));
    if (d.action === 'submit') return out(kumpul(d));
    return out({ ok: false, pesan: 'Aksi tidak dikenal.' });
  } catch (err) {
    return out({ ok: false, pesan: 'Kesalahan server: ' + err });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function cari(sheet, nim) {
  var v = sheet.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (String(v[i][0]) === String(nim)) return i + 1;
  return 0;
}

function mulai(d) {
  var nim = String(d.nim || '').trim();
  if (!/^\d{6,15}$/.test(nim)) return { ok: false, pesan: 'NIM tidak valid.' };
  var s = SpreadsheetApp.getActive().getSheetByName('Sesi');
  var r = cari(s, nim), now = Date.now();
  if (r) {
    var row = s.getRange(r, 1, 1, 6).getValues()[0];
    if (row[5] === true || row[5] === 'TRUE') return { ok: true, sudahKumpul: true };
    return { ok: true, startMs: Number(row[3]), serverNow: now };   // lanjut sesi (refresh / pindah perangkat)
  }
  s.appendRow([nim, d.nama, d.kelas, now, new Date(now), false]);
  return { ok: true, startMs: now, serverNow: now };
}

function kumpul(d) {
  var ss = SpreadsheetApp.getActive();
  var nim = String(d.nim || '').trim();
  var s = ss.getSheetByName('Sesi'), r = cari(s, nim);
  if (!r) return { ok: false, pesan: 'Sesi ujian tidak ditemukan. Muat ulang halaman dan mulai kembali.' };
  var row = s.getRange(r, 1, 1, 6).getValues()[0];
  if (row[5] === true || row[5] === 'TRUE') return { ok: true, sudahKumpul: true };

  var now = Date.now(), mulaiMs = Number(row[3]);
  var durasi = Math.round((now - mulaiMs) / 1000);
  var batas = DURASI_MENIT * 60 + TOLERANSI_DETIK;
  var terlambat = durasi > batas;
  var status = terlambat ? 'TERLAMBAT' : (d.otomatis ? 'Otomatis (waktu habis)' : 'Tepat waktu');

  // koreksi PG di server (kunci tidak pernah dikirim ke browser)
  var kv = ss.getSheetByName('Kunci').getRange(2, 2, JUMLAH_PG, 1).getValues();
  var pg = d.pg || [], benar = 0, i;
  for (i = 0; i < JUMLAH_PG; i++) {
    var kunci = String(kv[i][0]).trim().toUpperCase();
    if (kunci && String(pg[i] || '').toUpperCase() === kunci) benar++;
  }
  var skorPG = benar * POIN_PG;

  var baris = [new Date(now), d.nama, nim, d.kelas, durasi, status, d.pelanggaran || 0, skorPG, benar];
  for (i = 0; i < JUMLAH_PG; i++) baris.push(String(pg[i] || ''));
  var es = d.es || [];
  for (i = 0; i < JUMLAH_ESSAY; i++) baris.push(String(es[i] || '').slice(0, 20000));
  for (i = 0; i < JUMLAH_ESSAY; i++) baris.push('');
  var j = ss.getSheetByName('Jawaban');
  j.appendRow(baris);
  var last = j.getLastRow();
  var cE = 10 + JUMLAH_PG + JUMLAH_ESSAY;       // kolom awal Nilai E1
  var a1 = j.getRange(last, cE).getA1Notation(), a2 = j.getRange(last, cE + JUMLAH_ESSAY - 1).getA1Notation();
  j.getRange(last, cE + JUMLAH_ESSAY).setFormula('=H' + last + '+SUM(' + a1 + ':' + a2 + ')');

  s.getRange(r, 6).setValue(true);
  return { ok: true, terlambat: terlambat };
}
