// Dữ liệu mẫu + tài khoản theo vai trò.
const {makeEnv}=require('./gasmock');
function seed(env){
 const ss=env.ss;
 const put=(name,headers,rows)=>{const sh=ss.getSheetByName(name)||ss.insertSheet(name);sh.getRange(1,1,1,headers.length).setValues([headers]);rows.forEach((r,i)=>sh.getRange(i+2,1,1,headers.length).setValues([headers.map(h=>r[h]==null?'':r[h])]));};
 put('DM_PHONG_BAN',['MA_PHONG_BAN','TEN_PHONG_BAN','TRANG_THAI'],[{MA_PHONG_BAN:'PB01',TEN_PHONG_BAN:'Hành chính',TRANG_THAI:'Đang hoạt động'},{MA_PHONG_BAN:'PB02',TEN_PHONG_BAN:'Kỹ thuật',TRANG_THAI:'Đang hoạt động'}]);
 put('DM_CHUC_VU',['MA_CHUC_VU','TEN_CHUC_VU','TRANG_THAI'],[{MA_CHUC_VU:'CV01',TEN_CHUC_VU:'Nhân viên',TRANG_THAI:'Đang hoạt động'}]);
 put('DM_BO_PHAN',['MA_BO_PHAN','TEN_BO_PHAN','MA_PHONG_BAN','TRANG_THAI'],[]);
 const X=env.xss||'';
 put('DM_NHAN_VIEN',['ID_NHAN_VIEN','MA_NHAN_VIEN','HO_VA_TEN','NGAY_SINH','GIOI_TINH','MA_PHONG_BAN','MA_CHUC_VU','TRANG_THAI','EMAIL','DIEN_THOAI','SO_CCCD','LUONG_CO_BAN','ANH_DAI_DIEN','NGAY_VAO_LAM','DIA_CHI'],
  [1,2,3].map(i=>({ID_NHAN_VIEN:'ID'+i,MA_NHAN_VIEN:'NV00'+i,HO_VA_TEN:'Nguyễn Văn '+i+X,NGAY_SINH:'0'+i+'/12/1990',GIOI_TINH:'Nam',MA_PHONG_BAN:i<3?'PB01':'PB02',MA_CHUC_VU:'CV01',TRANG_THAI:'Đang hoạt động',EMAIL:'nv'+i+'@x.vn',DIEN_THOAI:'090000000'+i+X,SO_CCCD:'0790000000'+i,LUONG_CO_BAN:'1000000'+i,NGAY_VAO_LAM:'01/01/2020',DIA_CHI:'Địa chỉ '+i+X})));
 env.setActive('owner@x');
 const setup=env.run('setupLocalAuth');
 ['setupAttendanceData','setupFormCatalog'].forEach(f=>{try{env.run(f);}catch(e){console.log('setup fail',f,e.message);}});
 env.setActive('');
 return setup;
}
function login(env,u,p){return env.run('loginLocal',{username:u,password:p});}
function makeUsers(env,adminTok){
 const out={};
 [['user1','ROLE-USER','NV001'],['manager1','ROLE-MANAGER','NV002'],['view1','ROLE-VIEW','NV003'],['it1','ROLE-IT','NV002']].forEach(([u,role,emp])=>{
  const r=env.run('saveSystemAccount',{_sessionToken:adminTok,TEN_DANG_NHAP:u,TEN_HIEN_THI:u,EMAIL:u+'@x.vn',MA_NHAN_VIEN:emp,MA_VAI_TRO:role,TRANG_THAI:'Đang hoạt động'});
  out[u]=r;});
 return out;
}
module.exports={makeEnv,seed,login,makeUsers};
