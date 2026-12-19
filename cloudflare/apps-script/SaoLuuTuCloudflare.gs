/**
 * PHI LONG HR – Sao lưu tự động từ Cloudflare (hcns.philong.cloud) về Google.
 * Dán tệp này vào Apps Script của bảng tính QL_HC_NS (Tiện ích mở rộng → Apps Script → + Tập lệnh).
 *
 *  Kênh 2 – Google Sheets: ghi đè từng sheet của QL_HC_NS bằng dữ liệu mới nhất (bỏ mã băm mật khẩu).
 *  Kênh 3 – Google Drive : tệp nén dữ liệu đầy đủ mỗi ngày (giữ 30 ngày + bản ngày 01 của 12 tháng gần nhất)
 *                           và ảnh / PDF (chép thêm tệp mới mỗi Chủ nhật) vào thư mục riêng, không chia sẻ.
 *
 * Cài đặt (một lần):
 *  1. Trên hcns.philong.cloud: Hệ thống → Cấu hình hệ thống → "Tạo khóa sao lưu cho Apps Script" → Sao chép.
 *  2. Dán khóa vào CFB_KHOA bên dưới (giữa hai dấu nháy), bấm Lưu.
 *  3. Chọn hàm caiDatSaoLuu → Chạy → cấp quyền. Hàm cất khóa vào Thuộc tính tập lệnh, cài lịch 02:30 hằng đêm
 *     và chạy thử một lần.
 *  4. Xóa khóa khỏi dòng CFB_KHOA (để lại '') rồi Lưu – khóa đã được cất an toàn.
 * Chạy tay: saoLuuHangDem (dữ liệu + Sheets + Drive), saoLuuTepNgay (ảnh/PDF).
 * Mọi tên trong tệp có tiền tố CFB để không trùng với Code.gs của ứng dụng cũ trong cùng dự án.
 */
var CFB_KHOA = '';
var CFB_URL = 'https://hcns.philong.cloud';
var CFB_SHEET_ID = '11yGGO-mutg1y_0AE2Yyw_K6OglZdCWaiwsnYZoU-JKk';
var CFB_FOLDER = 'PHI LONG HR - Sao lưu (không chia sẻ)';
var CFB_FILES_FOLDER = 'Ảnh và PDF';
var CFB_KEEP_DAYS = 30, CFB_KEEP_MONTHS = 12;
var CFB_SKIP_SHEETS = { SYS_USERS: 1, SYS_ROLES: 1, SYS_PERMISSIONS: 1, SYS_USER_ROLES: 1, SYS_ROLE_PERMISSIONS: 1, SYS_AUDIT_LOG: 1 };
var CFB_SECRET_COLUMNS = { NGUOI_DUNG: ['MAT_KHAU'] };

function caiDatSaoLuu() {
  var props = PropertiesService.getScriptProperties(), key = String(CFB_KHOA || '').trim() || props.getProperty('CFB_TOKEN') || '';
  if (key.length < 32) throw new Error('Chưa có khóa: dán khóa vào CFB_KHOA (Hệ thống → Cấu hình hệ thống → Tạo khóa sao lưu) rồi chạy lại.');
  props.setProperty('CFB_TOKEN', key);
  var test = cfbFetch_('files?since=9999');
  if (test.getResponseCode() !== 200) throw new Error('Không kết nối được hoặc khóa không đúng: HTTP ' + test.getResponseCode() + ' ' + test.getContentText().slice(0, 200));
  if (Session.getScriptTimeZone() !== 'Asia/Ho_Chi_Minh') Logger.log('LƯU Ý: múi giờ dự án là ' + Session.getScriptTimeZone() + ' – nên đổi sang (GMT+07:00) Hà Nội trong Cài đặt dự án để lịch chạy đúng 02:30.');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'saoLuuHangDem') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('saoLuuHangDem').timeBased().everyDays(1).atHour(2).nearMinute(30).create();
  Logger.log('Đã cất khóa và cài lịch 02:30 hằng đêm. Chạy thử lần đầu…');
  saoLuuHangDem();
  Logger.log('XONG. Nhớ xóa khóa khỏi dòng CFB_KHOA (để lại \'\') rồi Lưu.');
}

/** Chạy theo lịch mỗi đêm: tải dữ liệu đầy đủ → ghi Google Sheets + lưu tệp vào Drive; Chủ nhật chép thêm ảnh/PDF mới. */
function saoLuuHangDem() {
  var started = Date.now(), res = cfbFetch_('full');
  if (res.getResponseCode() !== 200) { var msg = 'HTTP ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 150); cfbReport_('sheets', false, msg); cfbReport_('drive', false, msg); throw new Error(msg); }
  var text = res.getContentText(), data = JSON.parse(text).ok;
  try { var s = cfbToSheets_(data); cfbReport_('sheets', true, s); Logger.log('Google Sheets: ' + s); }
  catch (e) { cfbReport_('sheets', false, e.message); Logger.log('LỖI Google Sheets: ' + e.message); }
  try { var d = cfbToDrive_(text, data); cfbReport_('drive', true, d); Logger.log('Google Drive: ' + d); }
  catch (e2) { cfbReport_('drive', false, e2.message); Logger.log('LỖI Google Drive: ' + e2.message); }
  var props = PropertiesService.getScriptProperties();
  if (new Date().getDay() === 0 || !props.getProperty('CFB_FILES_SINCE')) {
    try { saoLuuTepNgay(started); } catch (e3) { Logger.log('LỖI ảnh/PDF: ' + e3.message); }
  }
}

/** Chép ảnh / PDF mới (theo thời điểm tạo) vào Drive; dừng an toàn trước giới hạn 6 phút, lần sau chạy tiếp. */
function saoLuuTepNgay(startedAt) {
  var started = startedAt || Date.now(), props = PropertiesService.getScriptProperties(), since = props.getProperty('CFB_FILES_SINCE') || '', copied = 0, bytes = 0, more = false;
  try {
    var folder = cfbSubFolder_(cfbFolder_(), CFB_FILES_FOLDER);
    while (true) {
      var res = cfbFetch_('files?since=' + encodeURIComponent(since));
      if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
      var list = JSON.parse(res.getContentText()).ok || [];
      if (!list.length) break;
      for (var i = 0; i < list.length; i++) {
        if (Date.now() - started > 300000) { more = true; break; }
        var f = list[i], name = f.id + ' - ' + String(f.name || 'tep').replace(/[\\/:*?"<>|]/g, '_');
        if (!folder.getFilesByName(name).hasNext()) {
          var got = cfbFetch_('file/' + f.id);
          if (got.getResponseCode() === 200) { folder.createFile(got.getBlob().setName(name)); copied++; bytes += Number(f.size || 0); }
        }
        since = f.created; props.setProperty('CFB_FILES_SINCE', since);
      }
      if (more || list.length < 500) break;
    }
    var detail = 'Chép thêm ' + copied + ' tệp (' + Math.round(bytes / 1048576) + ' MB)' + (more ? ' – còn tệp, lần sau chạy tiếp' : '');
    cfbReport_('files', true, detail); Logger.log('Ảnh/PDF: ' + detail);
  } catch (e) { cfbReport_('files', false, e.message); throw e; }
}

function cfbToSheets_(data) {
  var ss = SpreadsheetApp.openById(CFB_SHEET_ID), bySheet = {}, count = 0, cells = 0;
  (data.tables.rows || []).forEach(function (r) { (bySheet[r.sheet] = bySheet[r.sheet] || []).push(r); });
  (data.tables.sheets || []).forEach(function (meta) {
    if (CFB_SKIP_SHEETS[meta.name]) return;
    var headers = JSON.parse(meta.headers || '[]'), rows = (bySheet[meta.name] || []).sort(function (a, b) { return a.pos - b.pos; }).map(function (r) { return JSON.parse(r.data || '[]'); });
    var width = Math.max(1, headers.length, rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0)), hide = (CFB_SECRET_COLUMNS[meta.name] || []).map(function (h) { return headers.indexOf(h); }).filter(function (i) { return i >= 0; });
    var values = [headers].concat(rows).map(function (r) { var out = []; for (var i = 0; i < width; i++) out.push(i < r.length && r[i] != null ? String(r[i]) : ''); return out; });
    hide.forEach(function (i) { for (var k = 1; k < values.length; k++) values[k][i] = ''; });
    var sh = ss.getSheetByName(meta.name) || ss.insertSheet(meta.name);
    if (sh.getMaxRows() < values.length) sh.insertRowsAfter(sh.getMaxRows(), values.length - sh.getMaxRows());
    if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
    sh.clearContents();
    var range = sh.getRange(1, 1, values.length, width);
    range.setNumberFormat('@'); range.setValues(values);
    if (!sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).length) sh.protect().setDescription('Bản sao từ hcns.philong.cloud – sửa ở đây sẽ bị ghi đè lúc 02:30').setWarningOnly(true);
    count++; cells += values.length * width;
  });
  var log = ss.getSheetByName('_SAO_LUU') || ss.insertSheet('_SAO_LUU');
  if (log.getLastRow() === 0) log.appendRow(['Thời điểm', 'Số sheet', 'Số dòng dữ liệu', 'Nguồn']);
  log.appendRow([new Date(), count, (data.tables.rows || []).length, CFB_URL + ' · bản tạo lúc ' + data.created]);
  return count + ' sheet · ' + (data.tables.rows || []).length + ' dòng';
}

function cfbToDrive_(text, data) {
  var folder = cfbFolder_(), tz = Session.getScriptTimeZone(), day = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), name = 'phi-long-hr-' + day + '.json.gz';
  var old = folder.getFilesByName(name); while (old.hasNext()) old.next().setTrashed(true);
  var blob = Utilities.gzip(Utilities.newBlob(text, 'application/json', 'phi-long-hr-' + day + '.json'), name);
  folder.createFile(blob);
  // Giữ 30 bản gần nhất + bản ngày 01 của 12 tháng gần nhất; còn lại chuyển vào Thùng rác.
  var all = [], it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(), m = f.getName().match(/^phi-long-hr-(\d{4}-\d{2}-\d{2})\.json\.gz$/); if (m) all.push({ f: f, d: m[1] }); }
  all.sort(function (a, b) { return b.d.localeCompare(a.d); });
  var months = 0, removed = 0;
  all.forEach(function (x, i) { if (i < CFB_KEEP_DAYS) return; if (/-01$/.test(x.d) && months < CFB_KEEP_MONTHS) { months++; return; } x.f.setTrashed(true); removed++; });
  return name + ' · ' + Math.round(blob.getBytes().length / 1024) + ' KB · giữ ' + (all.length - removed) + ' bản';
}

function cfbFolder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('CFB_FOLDER_ID');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  var folder = DriveApp.createFolder(CFB_FOLDER);
  folder.setDescription('Sao lưu tự động PHI LONG HR từ hcns.philong.cloud. Có dữ liệu nhân sự, lương – KHÔNG chia sẻ.');
  props.setProperty('CFB_FOLDER_ID', folder.getId());
  return folder;
}
function cfbSubFolder_(parent, name) { var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function cfbFetch_(path, payload) {
  var token = PropertiesService.getScriptProperties().getProperty('CFB_TOKEN');
  if (!token) throw new Error('Chưa cài đặt: chạy caiDatSaoLuu trước.');
  var opt = { headers: { 'x-backup-token': token }, muteHttpExceptions: true, followRedirects: true };
  if (payload) { opt.method = 'post'; opt.contentType = 'application/json'; opt.payload = JSON.stringify(payload); }
  return UrlFetchApp.fetch(CFB_URL + '/backup/' + path, opt);
}
function cfbReport_(channel, ok, detail) { try { cfbFetch_('report', { channel: channel, ok: ok, detail: String(detail || '').slice(0, 280) }); } catch (e) { Logger.log('Không báo được trạng thái: ' + e.message); } }
