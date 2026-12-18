// Đợt 4 – Nghỉ phép + Tuyển dụng trên Worker. Dùng: node test/leave-recruit.mjs <url> <adminToken>
const [url, token] = process.argv.slice(2);
let pass = 0, fail = 0; const t = (ok, msg, ev) => { ok ? pass++ : fail++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg + (ev !== undefined && ev !== '' ? ' → ' + String(ev).slice(0, 170) : '')); };
const admin = async (a, b) => (await fetch(url + '/admin/' + a, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(b || {}) })).json();
const api = async (fn, ...args) => (await fetch(url + '/api/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args }) })).json();
const rowsOf = async name => { const s = (await admin('export')).ok.sheets.find(x => x.name === name); return s ? s.rows.map(r => Object.fromEntries(s.headers.map((h, i) => [h, r[i] || '']))) : []; };
const day = d => new Date(Date.now() + d * 86400000 + 7 * 3600000).toISOString().slice(0, 10);
const temp = (await admin('run', { fn: 'resetLocalAdminPassword' })).ok.temporaryPassword;
const A = (await api('loginLocal', { username: 'admin', password: temp })).ok.token;
const mk = async (u, role, emp) => {
  let r = await api('saveSystemAccount', { _sessionToken: A, TEN_DANG_NHAP: u + (Date.now() % 100000), MA_NHAN_VIEN: emp, MA_VAI_TRO: role }), name, pw;
  const dup = /tài khoản "([^"]+)"/.exec(r.err || '');
  if (dup) { const x = await api('resetSystemAccountPassword', { _sessionToken: A, ID_NGUOI_DUNG: dup[1] }); name = dup[1]; pw = x.ok.temporaryPassword; } else if (r.err) throw new Error(r.err); else { name = r.ok.username; pw = r.ok.temporaryPassword; }
  return (await api('loginLocal', { username: name, password: pw })).ok.token;
};
const U = await mk('nv', 'ROLE-USER', 'NV001'), M = await mk('ql', 'ROLE-MANAGER', 'NV002'), M2 = await mk('ql2', 'ROLE-MANAGER', 'NV003');

// ---------- Nghỉ phép ----------
const leave = (tok, emp, extra) => api('saveLeaveRequest', Object.assign({ _sessionToken: tok, MA_NHAN_VIEN: emp, LOAI_NGHI: 'Nghỉ phép năm', TU_NGAY: day(10), DEN_NGAY: day(11), LY_DO: 'Việc gia đình' }, extra));
const l1 = await leave(U, 'NV001', { LY_DO: '=IMPORTXML("https://example.com","//a")', TEP_DINH_KEM: '+84 nội dung' });
t(l1.ok, 'Người sử dụng gửi đơn nghỉ cho mình', l1.err);
t(/chính mình/.test((await leave(U, 'NV003')).err || ''), 'SEC-08: không gửi đơn đứng tên người khác');
t(/Loại nghỉ không hợp lệ/.test((await leave(M, 'NV002', { LOAI_NGHI: 'Nghỉ tùy thích', TU_NGAY: day(20), DEN_NGAY: day(20) })).err || ''), 'BIZ-03: loại nghỉ ngoài danh mục bị từ chối');
t(/Buổi nghỉ không hợp lệ/.test((await leave(M, 'NV002', { BUOI_NGHI: 'Ban đêm', TU_NGAY: day(21), DEN_NGAY: day(21) })).err || ''), 'buổi nghỉ ngoài danh mục bị từ chối');
t(/đã có đơn nghỉ/.test((await leave(U, 'NV001', { TU_NGAY: day(11), DEN_NGAY: day(12) })).err || ''), 'chặn đơn trùng thời gian');
const half = await leave(U, 'NV001', { BUOI_NGHI: 'Buổi sáng', TU_NGAY: day(30), DEN_NGAY: day(30) });
const lr = await rowsOf('CC_NGHI_PHEP'); const r1 = lr.find(r => r.ID_DON_NGHI === l1.ok.id), rh = lr.find(r => r.ID_DON_NGHI === (half.ok || {}).id) || {};
t(r1 && r1.LY_DO.startsWith('=IMPORTXML') && r1.TEP_DINH_KEM === '+84 nội dung' && r1.SO_NGAY_NGHI === '2' && rh.SO_NGAY_NGHI === '0.5', 'lý do/tệp đính kèm lưu dạng chữ; số ngày 2 và 0,5', r1 && [r1.LY_DO.slice(0, 12), r1.SO_NGAY_NGHI, rh.SO_NGAY_NGHI].join(' · '));
const own = await leave(M, 'NV002', { TU_NGAY: day(40), DEN_NGAY: day(41) });
t(/tự xử lý/.test((await api('updateLeaveRequestStatus', { _sessionToken: M, ID_DON_NGHI: own.ok.id, TRANG_THAI: 'Đã duyệt' })).err || ''), 'BIZ-01: Quản lý không tự duyệt đơn của mình');
t((await api('updateLeaveRequestStatus', { _sessionToken: M2, ID_DON_NGHI: own.ok.id, TRANG_THAI: 'Đã duyệt', GHI_CHU_DUYET: 'Đồng ý' })).ok, 'Quản lý khác duyệt đơn');
t(/không thể chuyển/.test((await api('updateLeaveRequestStatus', { _sessionToken: M2, ID_DON_NGHI: own.ok.id, TRANG_THAI: 'Từ chối' })).err || ''), 'BIZ-02: đơn đã duyệt không đổi sang Từ chối được');
t((await api('updateLeaveRequestStatus', { _sessionToken: M, ID_DON_NGHI: l1.ok.id, TRANG_THAI: 'Từ chối', GHI_CHU_DUYET: '=1+1' })).ok, 'Quản lý từ chối đơn của nhân viên');
t(/không thể chuyển/.test((await api('updateLeaveRequestStatus', { _sessionToken: A, ID_DON_NGHI: l1.ok.id, TRANG_THAI: 'Đã duyệt' })).err || ''), 'BIZ-02: đơn đã từ chối không duyệt lại được');
t((await api('updateLeaveRequestStatus', { _sessionToken: U, ID_DON_NGHI: half.ok.id, TRANG_THAI: 'Đã duyệt' })).err, 'Người sử dụng không có quyền duyệt');
const ul = (await api('getAppData', { _sessionToken: U, sheets: ['CC_NGHI_PHEP'] })).ok.CC_NGHI_PHEP.rows;
t(ul.length && ul.every(r => r.MA_NHAN_VIEN === 'NV001'), 'Người sử dụng chỉ thấy đơn nghỉ của mình', ul.length + ' đơn');
const both = await Promise.all([1, 2].map(i => leave(M, 'NV004', { TU_NGAY: day(60 + i), DEN_NGAY: day(60 + i) })));
t(both.every(r => r.ok), 'hai đơn nghỉ khác ngày gửi đồng thời đều được lưu', both.map(r => r.err).filter(Boolean).join(' | '));

// ---------- Tuyển dụng ----------
// Vai trò Quản lý mặc định chưa có quyền Thêm/Sửa ở Tuyển dụng: Quản trị cấp qua trang phân quyền.
const perm = await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: 'ROLE-MANAGER', MA_CHUC_NANG: 'TUYEN_DUNG', XEM: 'Có', THEM: 'Có', SUA: 'Có' }] });
t(perm.ok, 'Quản trị cấp quyền Thêm/Sửa Tuyển dụng cho vai trò Quản lý', perm.err);
const need = await api('saveRecruitmentNeed', { _sessionToken: M, submit: true, record: { MA_PHONG_BAN: 'PB01', MA_CHUC_VU: 'CV01', HINH_THUC: 'Toàn thời gian', SO_LUONG: 2, HAN_TUYEN: day(30), LY_DO: 'Mở rộng', YEU_CAU: '=cmd|"/c calc"!A0', LUONG_TU: '9000000', LUONG_DEN: '12000000' } });
t(need.ok && need.ok.id, 'Quản lý lập đề nghị tuyển dụng và gửi duyệt', need.err || need.ok.id);
const nid = need.ok.id;
const nr = (await rowsOf('TUYEN_DUNG_NHU_CAU')).find(r => r.ID_NHU_CAU === nid);
t(nr && nr.TRANG_THAI === 'Chờ duyệt' && nr.YEU_CAU.startsWith('=cmd'), 'đề nghị ở trạng thái Chờ duyệt; nội dung "=…" lưu dạng chữ', nr && nr.TRANG_THAI);
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: 'ROLE-MANAGER', MA_CHUC_NANG: 'TUYEN_DUNG', DUYET: 'Có' }] });
t(/tự duyệt/.test((await api('decideRecruitmentNeed', { _sessionToken: M, id: nid, decision: 'approve' })).err || ''), 'không tự duyệt đề nghị tuyển dụng của mình (dù có quyền Duyệt)');
const ap = await api('decideRecruitmentNeed', { _sessionToken: M2, id: nid, decision: 'approve', note: 'Đồng ý' });
t(ap.ok, 'Quản lý khác (có quyền Duyệt) duyệt → Đang tuyển', ap.err);
await api('saveSystemPermissions', { _sessionToken: A, items: [{ MA_VAI_TRO: 'ROLE-MANAGER', MA_CHUC_NANG: 'TUYEN_DUNG', DUYET: 'Không' }] });
const cand = await api('saveCandidate', { _sessionToken: M, record: { ID_NHU_CAU: nid, HO_VA_TEN: 'Hồ Thị Lan', DIEN_THOAI: '0912 345 678', EMAIL: 'lan@example.com', NGUON: 'Website', DONG_Y_DU_LIEU: true, LUONG_MONG_MUON: '11000000' } });
t(cand.ok && cand.ok.id, 'thêm ứng viên', cand.err);
const dup = await api('saveCandidate', { _sessionToken: M, record: { ID_NHU_CAU: nid, HO_VA_TEN: 'Người khác', DIEN_THOAI: '0912345678', DONG_Y_DU_LIEU: true } });
t(dup.ok && dup.ok.duplicate, 'cảnh báo trùng số điện thoại ứng viên', JSON.stringify(dup.ok || dup.err).slice(0, 80));
t(/đồng ý/.test((await api('saveCandidate', { _sessionToken: M, record: { ID_NHU_CAU: nid, HO_VA_TEN: 'Không đồng ý', DIEN_THOAI: '0988000111' } })).err || ''), 'bắt buộc có sự đồng ý xử lý dữ liệu cá nhân');
const cid = cand.ok.id;
t((await api('moveCandidateStage', { _sessionToken: M, id: cid, stage: 'Sàng lọc' })).ok, 'chuyển vòng Sàng lọc');
const iv = await api('saveInterview', { _sessionToken: M, record: { ID_UNG_VIEN: cid, NGAY: day(3), GIO: '09:30', HINH_THUC: 'Trực tiếp', DIA_DIEM: 'Phòng họp 1', NGUOI_PHONG_VAN: 'Trần Thị Bình' } });
t(iv.ok && iv.ok.id, 'đặt lịch phỏng vấn', iv.err);
const iv2 = await api('saveInterview', { _sessionToken: M, record: { ID_UNG_VIEN: cid, NGAY: day(4), GIO: '14:00', HINH_THUC: 'Trực tuyến', NGUOI_PHONG_VAN: 'Bình' } });
t((await api('cancelInterview', { _sessionToken: M, id: iv2.ok.id, note: 'Trùng lịch' })).ok, 'hủy một lịch phỏng vấn');
const ev = await api('evaluateInterview', { _sessionToken: M, id: iv.ok.id, DIEM_CHUYEN_MON: 4, DIEM_KY_NANG: 5, DIEM_THAI_DO: 4, KET_LUAN: 'Đạt', NHAN_XET: 'Tốt', moveTo: 'Đề nghị nhận việc' });
t(ev.ok && Math.abs(ev.ok.average - 4.3) < 0.01, 'chấm điểm phỏng vấn (trung bình 4,3) và chuyển Đề nghị nhận việc', ev.err || ev.ok.average);
const off = await api('saveOffer', { _sessionToken: A, id: cid, record: { LUONG_DE_NGHI: '11500000', THU_VIEC_NGAY: 60, LUONG_THU_VIEC_PT: 85, NGAY_DI_LAM: day(20), HAN_PHAN_HOI: day(10), DIA_DIEM_LAM_VIEC: 'Đà Nẵng' } });
t(off.ok && off.ok.number, 'lập thư mời nhận việc (lương thử việc 85%)', off.err || off.ok.number);
t(/85%/.test((await api('saveOffer', { _sessionToken: A, id: cid, record: { LUONG_DE_NGHI: '11500000', THU_VIEC_NGAY: 60, LUONG_THU_VIEC_PT: 70, NGAY_DI_LAM: day(20), HAN_PHAN_HOI: day(10) } })).err || ''), 'chặn lương thử việc dưới 85% (Điều 26 BLLĐ)');
t((await api('respondOffer', { _sessionToken: M, id: cid, response: 'Đồng ý' })).ok, 'ghi nhận ứng viên đồng ý');
const hire = await api('hireCandidate', { _sessionToken: A, id: cid, record: { NGAY_VAO_LAM: day(20), THU_VIEC_NGAY: 60, SO_CCCD: '048199000123', DIA_CHI: 'Hải Châu, Đà Nẵng' } });
t(hire.ok && /^NV\d+$/.test(hire.ok.code || hire.ok.employeeCode || ''), 'tiếp nhận: tạo hồ sơ nhân viên mới', hire.err || JSON.stringify(hire.ok).slice(0, 120));
const code = hire.ok && (hire.ok.code || hire.ok.employeeCode);
const emp = (await rowsOf('DM_NHAN_VIEN')).find(r => r.MA_NHAN_VIEN === code) || {};
const hist = (await rowsOf('LICH_SU_CONG_VIEC')).find(r => r.MA_NHAN_VIEN === code) || {};
const needAfter = (await rowsOf('TUYEN_DUNG_NHU_CAU')).find(r => r.ID_NHU_CAU === nid) || {};
t(emp.HO_VA_TEN === 'Hồ Thị Lan' && emp.MA_PHONG_BAN === 'PB01' && hist.LOAI_BIEN_DONG && needAfter.DA_TUYEN === '1', 'hồ sơ đúng phòng ban, có lịch sử "Tiếp nhận", vị trí đã tuyển 1/2', [emp.TRANG_THAI, hist.LOAI_BIEN_DONG, needAfter.DA_TUYEN].join(' · '));
const uv = (await api('getAppData', { _sessionToken: M2, sheets: ['TUYEN_DUNG_UNG_VIEN'] })).ok.TUYEN_DUNG_UNG_VIEN.rows;
t(!uv.some(r => r.ID_UNG_VIEN === cid), 'Quản lý phòng khác không thấy ứng viên của phòng PB01', uv.length + ' ứng viên');
t(!('LUONG_MONG_MUON' in ((await api('getAppData', { _sessionToken: M, sheets: ['TUYEN_DUNG_UNG_VIEN'] })).ok.TUYEN_DUNG_UNG_VIEN.rows[0] || {})), 'Quản lý (mức 1) không thấy cột lương ứng viên');
console.log('Kết quả: ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);
