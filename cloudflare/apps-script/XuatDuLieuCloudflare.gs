/**
 * PHI LONG HR – XUẤT DỮ LIỆU ĐỂ CHUYỂN SANG CLOUDFLARE
 *
 * Tệp này ĐỘC LẬP: dán thành một tệp mới (XuatDuLieuCloudflare.gs) trong dự án Apps Script hiện tại.
 * Không sửa Code.gs, không cần "Triển khai" lại: ứng dụng đang chạy không thay đổi gì.
 *
 * Cách dùng (chạy trong trình soạn thảo Apps Script, nút ▶ Chạy):
 *   1. xuatDuLieuCloudflare      → 1 tệp JSON: mọi sheet (giá trị hiển thị), không có phiên đăng nhập.
 *   2. xuatTepBieuMauCloudflare  → văn bản soạn tự do + PDF đã lưu (chạy lại tới khi nhật ký ghi "ĐÃ XONG").
 * Tệp xuất nằm trong thư mục Drive "PHI LONG HR - Chuyen Cloudflare" (KHÔNG chia sẻ).
 * Tệp chứa dữ liệu nhân sự và mã băm mật khẩu: xóa thư mục này sau khi đã chuyển xong.
 */

/** Chỉ chủ dự án chạy được (trong trình soạn thảo), không gọi được từ trình duyệt của người dùng. */
function cfxGuard_() {
  var active = '', owner = '';
  try { active = Session.getActiveUser().getEmail(); owner = Session.getEffectiveUser().getEmail(); } catch (error) {}
  if (!active || !owner || String(active).toLowerCase() !== String(owner).toLowerCase()) throw new Error('Chỉ chạy hàm này trong trình soạn thảo Apps Script (nút Chạy).');
  if (typeof SPREADSHEET_ID === 'undefined' || !SPREADSHEET_ID) throw new Error('Không thấy SPREADSHEET_ID: hãy dán tệp này vào CÙNG dự án Apps Script với Code.gs.');
}

function cfxFolder_() {
  var name = 'PHI LONG HR - Chuyen Cloudflare', it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

function cfxDriveId_(value) {
  var raw = String(value == null ? '' : value).trim(), m = raw.match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{25,}$/.test(raw) ? raw : '';
}

function cfxStamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH-mm-ss');
}

/** Bước 1: xuất toàn bộ sheet (giá trị như đang hiển thị) + thuộc tính hệ thống (trừ phiên đăng nhập). */
function xuatDuLieuCloudflare() {
  cfxGuard_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), sheets = [], files = {}, summary = [];
  ss.getSheets().forEach(function (sheet) {
    var values = sheet.getLastRow() ? sheet.getDataRange().getDisplayValues() : [];
    var headers = values.length ? values[0] : [], rows = values.slice(1);
    sheets.push({ name: sheet.getName(), headers: headers, rows: rows });
    summary.push(sheet.getName() + ': ' + rows.filter(function (r) { return r.some(function (v) { return String(v).trim() !== ''; }); }).length);
    headers.forEach(function (header, index) {
      if (['ANH_DAI_DIEN', 'LINK_PDF', 'LINK_CV', 'TEP_DINH_KEM'].indexOf(String(header).trim()) === -1) return;
      rows.forEach(function (row) { var id = cfxDriveId_(row[index]); if (id) files[id] = sheet.getName() + '.' + header; });
    });
  });
  var props = PropertiesService.getScriptProperties().getProperties(), keep = {};
  Object.keys(props).forEach(function (key) { if (key.indexOf('PHI_LONG_LOCAL_SESSION_') !== 0) keep[key] = props[key]; });
  var payload = JSON.stringify({ exportedAt: new Date().toISOString(), spreadsheet: ss.getName(), sheets: sheets, props: keep, driveFiles: files });
  var file = cfxFolder_().createFile(Utilities.newBlob(payload, 'application/json', 'PHI LONG HR - du lieu ' + cfxStamp_() + '.json'));
  Logger.log('ĐÃ XONG. Xuất ' + sheets.length + ' sheet (' + Math.round(payload.length / 1024) + ' KB):\n' + summary.join('\n') + '\nTệp: ' + file.getName());
  return { success: true, sheets: sheets.length, sizeKB: Math.round(payload.length / 1024), file: file.getName() };
}

/**
 * Bước 2: nội dung tệp Drive của biểu mẫu (văn bản soạn tự do, PDF đã lưu) dạng base64.
 * Mỗi lần chạy tối đa ~20 MB / 4 phút; nhật ký ghi "CHẠY LẠI" khi còn tệp. Chạy lamLaiXuatTepBieuMau() để làm lại từ đầu.
 */
function xuatTepBieuMauCloudflare() {
  cfxGuard_();
  var started = Date.now(), store = PropertiesService.getScriptProperties(), cursor = Number(store.getProperty('CFX_FORM_FILES_CURSOR') || 0);
  var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('PHIEU_BIEU_MAU'), refs = [];
  if (sheet && sheet.getLastRow() > 1) {
    var values = sheet.getDataRange().getDisplayValues(), h = values[0], iId = h.indexOf('ID_PHIEU'), iJson = h.indexOf('DU_LIEU_MAU_JSON'), iPdf = h.indexOf('LINK_PDF');
    values.slice(1).forEach(function (row) {
      var detail = {};
      try { detail = JSON.parse(String(iJson >= 0 && row[iJson] || '{}')) || {}; } catch (error) { detail = {}; }
      if (detail.free && detail.free.file) refs.push({ id: String(detail.free.file), phieu: row[iId], kind: 'free' });
      var pdf = iPdf >= 0 ? cfxDriveId_(row[iPdf]) : '';
      if (pdf) refs.push({ id: pdf, phieu: row[iId], kind: 'pdf' });
    });
  }
  var out = [], size = 0, errors = [];
  while (cursor < refs.length && size < 20 * 1024 * 1024 && Date.now() - started < 240000) {
    var ref = refs[cursor++];
    try {
      var file = DriveApp.getFileById(ref.id), blob = file.getBlob(), data = Utilities.base64Encode(blob.getBytes());
      out.push({ driveId: ref.id, phieu: ref.phieu, kind: ref.kind, name: file.getName(), mime: blob.getContentType() || file.getMimeType(), base64: data });
      size += data.length;
    } catch (error) { errors.push(ref.phieu + ' (' + ref.kind + '): ' + (error && error.message || error)); }
  }
  store.setProperty('CFX_FORM_FILES_CURSOR', String(cursor));
  var name = '';
  if (out.length) name = cfxFolder_().createFile(Utilities.newBlob(JSON.stringify({ files: out }), 'application/json', 'PHI LONG HR - tep bieu mau ' + cfxStamp_() + '.json')).getName();
  var done = cursor >= refs.length;
  Logger.log((done ? 'ĐÃ XONG. ' : 'CHẠY LẠI xuatTepBieuMauCloudflare để xuất tiếp. ') + 'Đã xuất ' + out.length + ' tệp, tiến độ ' + cursor + '/' + refs.length + (name ? '. Tệp: ' + name : '') + (errors.length ? '\nLỗi (' + errors.length + '): ' + errors.join('; ') : ''));
  return { success: true, exported: out.length, progress: cursor + '/' + refs.length, done: done, errors: errors };
}

function lamLaiXuatTepBieuMau() {
  cfxGuard_();
  PropertiesService.getScriptProperties().deleteProperty('CFX_FORM_FILES_CURSOR');
  Logger.log('Đã đặt lại. Chạy xuatTepBieuMauCloudflare để xuất từ đầu.');
}
