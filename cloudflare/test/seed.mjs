// Nạp DỮ LIỆU MẪU (giả) vào một bản Worker và chạy các hàm cài đặt. Dùng: node test/seed.mjs <url> <adminToken> [xss]
const [url, token, xss] = process.argv.slice(2);
const X = xss ? '<img src=x onerror="window.__xss=1">' : '';
async function admin(action, body) {
  const r = await fetch(url + '/admin/' + action, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify(body || {}) });
  const d = await r.json(); if (d.err) throw new Error(action + ': ' + d.err); return d;
}
const people = [
  ['NV001', 'Nguyễn Văn An', '15/03/1990', 'Nam', 'PB01', 'CV02', 'an.nguyen@philong.example', '0901000001'],
  ['NV002', 'Trần Thị Bình', '02/07/1993', 'Nữ', 'PB01', 'CV01', 'binh.tran@philong.example', '0901000002'],
  ['NV003', 'Lê Hoàng Cường', '20/11/1988', 'Nam', 'PB02', 'CV01', 'cuong.le@philong.example', '0901000003'],
  ['NV004', 'Phạm Thu Dung', '09/01/1995', 'Nữ', 'PB03', 'CV01', 'dung.pham@philong.example', '0901000004'],
  ['NV005', 'Võ Minh Em', '28/05/1992', 'Nam', 'PB02', 'CV03', 'em.vo@philong.example', '0901000005']
];
const empHeaders = ['ID_NHAN_VIEN', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'NGAY_SINH', 'GIOI_TINH', 'MA_PHONG_BAN', 'MA_CHUC_VU', 'TRANG_THAI', 'EMAIL', 'SO_DIEN_THOAI', 'SO_CCCD', 'LUONG_CO_BAN', 'ANH_DAI_DIEN', 'NGAY_VAO_LAM', 'DIA_CHI', 'MA_BO_PHAN', 'MA_NHOM'];
const sheets = [
  { name: 'DM_PHONG_BAN', headers: ['MA_PHONG_BAN', 'TEN_PHONG_BAN', 'TRANG_THAI'], rows: [['PB01', 'Hành chính – Nhân sự', 'Đang hoạt động'], ['PB02', 'Kỹ thuật', 'Đang hoạt động'], ['PB03', 'Kinh doanh', 'Đang hoạt động']] },
  { name: 'DM_CHUC_VU', headers: ['MA_CHUC_VU', 'TEN_CHUC_VU', 'TRANG_THAI'], rows: [['CV01', 'Nhân viên', 'Đang hoạt động'], ['CV02', 'Trưởng phòng', 'Đang hoạt động'], ['CV03', 'Kỹ sư', 'Đang hoạt động']] },
  { name: 'DM_BO_PHAN', headers: ['MA_BO_PHAN', 'TEN_BO_PHAN', 'MA_PHONG_BAN', 'TRANG_THAI'], rows: [] },
  { name: 'DM_NHAN_VIEN', headers: empHeaders, rows: people.map((p, i) => ['ID' + (i + 1), p[0], p[1] + X, p[2], p[3], p[4], p[5], 'Đang hoạt động', p[6], p[7], '07909000000' + i, String(8000000 + i * 1500000), '', '01/0' + (i + 1) + '/2021', 'Đà Nẵng' + X, '', '']) }
];
console.log(JSON.stringify((await admin('import', { sheets })).ok));
for (const fn of ['setupLocalAuth', 'setupFormCatalog', 'setupAttendanceData']) {
  const r = await admin('run', { fn });
  if (fn === 'setupLocalAuth') console.log('ADMIN_TEMP_PASSWORD=' + (r.ok && r.ok.temporaryPassword || '(đã có tài khoản)'));
  else console.log(fn, 'ok');
}
console.log(JSON.stringify((await admin('stats')).ok.map(s => s.name + ':' + s.n)));
