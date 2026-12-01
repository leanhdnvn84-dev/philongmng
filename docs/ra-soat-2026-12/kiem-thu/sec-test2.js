const {makeEnv,seed,login,makeUsers}=require('./boot');
const env=makeEnv();const s=seed(env);const A=login(env,'admin',s.temporaryPassword).token;
env.run('saveLeaveRequest',{_sessionToken:A,MA_NHAN_VIEN:'NV001',LOAI_NGHI:'Nghỉ ốm',TU_NGAY:'2026-12-02',DEN_NGAY:'2026-12-03',LY_DO:'Bệnh riêng tư'});
const role=env.run('saveSystemRole',{_sessionToken:A,isNew:true,TEN_VAI_TRO:'Nhân viên văn phòng',CAP_BAO_MAT:0,TRANG_THAI:'Đang hoạt động'});
env.run('saveSystemPermissions',{_sessionToken:A,items:[{MA_VAI_TRO:role.code,MA_CHUC_NANG:'NGHI_PHEP',XEM:'Có',THEM:'Có'}]});
const acc=env.run('saveSystemAccount',{_sessionToken:A,TEN_DANG_NHAP:'nvvp',MA_NHAN_VIEN:'NV003',MA_VAI_TRO:role.code});
const t=login(env,'nvvp',acc.temporaryPassword).token;
const d=env.run('getAppData',{_sessionToken:t,sheets:['CC_NGHI_PHEP','DM_NHAN_VIEN']});
console.log('Vai trò tự tạo',role.code,'(NV003) thấy đơn nghỉ:',d.CC_NGHI_PHEP.rows.map(r=>r.MA_NHAN_VIEN+' '+r.LY_DO).join(' | '),'; thấy NV:',d.DM_NHAN_VIEN.rows.length);
// tài khoản ROLE-USER không gắn nhân viên (dữ liệu cũ) → sửa tay trên sheet
const sh=env.ss.getSheetByName('NGUOI_DUNG'),m=env.ctx.headers_(sh);
const u=env.run('saveSystemAccount',{_sessionToken:A,TEN_DANG_NHAP:'olduser',MA_NHAN_VIEN:'NV002',MA_VAI_TRO:'ROLE-USER'});
const row=sh.getLastRow();sh.getRange(row,m.columns.MA_NHAN_VIEN).setValue('');
const t2=login(env,'olduser',u.temporaryPassword).token;
const d2=env.run('getAppData',{_sessionToken:t2,sheets:['DM_NHAN_VIEN','CC_NGHI_PHEP']});
console.log('ROLE-USER không gắn mã NV thấy',d2.DM_NHAN_VIEN.rows.length,'nhân viên,',d2.CC_NGHI_PHEP.rows.length,'đơn nghỉ');
