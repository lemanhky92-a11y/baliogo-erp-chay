// ERP Nhà máy Khoái Châu - phần máy chủ (đọc/ghi Google Sheet). Được nạp bởi Code.gs.
var SS_ID = 'X';
// Bảng thuộc phân hệ nào (để phân quyền). luong = Lương & hợp đồng (nhạy cảm, tách khỏi Nhân sự)
var MOD_OF = {
  DM_KHO:'kho', DM_HANG:'kho', DM_LOAI_NV:'kho', TON_DAU:'kho', PHIEU:'kho', DONG_PHIEU:'kho', LOI_DU_LIEU:'kho',
  DM_DOI_TAC:'mua', DON_MUA:'mua', DON_MUA_GIAO:'mua', DM_HANG_MUA:'mua',
  DON_BAN:'kd', DM_KENH:'kd', ZALO_NHAN:'admin',
  KE_HOACH_SX:'sx', LENH_SX:'sx', DINH_MUC:'sx',
  KY_KHOA_SO:'kt', KT_TON_KHO:'kt', KT_CHUNG_TU:'kt', KT_DOANH_THU:'kt', KT_DONG_TIEN:'kt', KT_NGAN_SACH:'kt', DM_KHOAN_MUC:'kt', DM_TAI_KHOAN_TIEN:'kt', KT_SO_TAI:'kt', KT_NKC:'kt', KT_NXT:'kt',
  DM_PHONG_BAN:'ns', NHAN_VIEN:'ns', HO_SO_GIAY_TO:'ns', CHAM_CONG:'ns', NGHI_PHEP:'ns', TUYEN_DUNG:'ns', UNG_VIEN:'ns', DM_KY_HIEU_CONG:'ns', VIEC_DINH_KY:'ns',
  TANG_CA:'ns',
  HOP_DONG:'luong', CO_CAU_LUONG:'luong', BANG_LUONG:'luong', THAM_SO_LUONG:'luong',
  NGUOI_DUNG:'admin', PHAN_QUYEN:'admin', CAU_HINH:'admin', BAO_CAO:'chung', DUYET:'chung', NHIEM_VU:'chung',
  QC_KIEM:'qc', QC_CHI_TIEU:'qc'
};
// Bảng lớn không tải sẵn xuống máy (app hỏi khi cần)
var LAZY = ['KT_NKC','KT_NXT'];
var TABLES = Object.keys(MOD_OF).filter(function(n){ return LAZY.indexOf(n) < 0; });
// Bảng nhạy cảm: không có quyền Xem phân hệ thì không gửi xuống máy
var NHAY_CAM = ['KT_DOANH_THU','KT_DONG_TIEN','KT_NGAN_SACH','HOP_DONG','CO_CAU_LUONG','BANG_LUONG','HO_SO_GIAY_TO','UNG_VIEN','PHAN_QUYEN'];
var MODS = ['kd','kt','mua','kho','sx','ns','luong','qc'];
var CAP = {'Không':0, 'Xem':1, 'Sửa':2, 'Xoá':3};
// Xem giá mua / giá bán theo vai trò (đặt riêng từng người ở bảng PHAN_QUYEN)
var GIA_MD = {'Quản lý':{mua:true, ban:true}, 'Kế toán':{mua:true, ban:true}, 'Mua hàng':{mua:true, ban:false}, 'Kinh doanh':{mua:false, ban:true}};
// Cột giá bị che khi không có quyền
var COT_GIA = {mua:{DON_MUA:['DON_GIA','THANH_TIEN'], DM_HANG_MUA:['DON_GIA_HT'], DONG_PHIEU:['DON_GIA','THANH_TIEN']}, ban:{DON_BAN:['DON_GIA','CK_PT','THANH_TIEN']}};
function cotAn_(me, table){ var a = []; if(!me || !me.gia) return a; ['mua','ban'].forEach(function(k){ if(!me.gia[k] && COT_GIA[k][table]) a = a.concat(COT_GIA[k][table]); }); return a; }
// Quyền mặc định theo vai trò (Quản lý chỉnh riêng từng người ở bảng PHAN_QUYEN)
var MAC_DINH = {
  'Quản lý':   {kd:'Xoá', kt:'Xoá', mua:'Xoá', kho:'Xoá', sx:'Xoá', ns:'Xoá', luong:'Xoá', qc:'Xoá'},
  'Nhân sự':   {kd:'Không', kt:'Không', mua:'Xem', kho:'Xem', sx:'Xem', ns:'Sửa', luong:'Sửa', qc:'Không'},
  'Kế toán':   {kd:'Sửa', kt:'Sửa', mua:'Sửa', kho:'Sửa', sx:'Xem', ns:'Xem', luong:'Xem', qc:'Xem'},
  'Kinh doanh':{kd:'Xoá', kt:'Không', mua:'Không', kho:'Xem', sx:'Xem', ns:'Không', luong:'Không', qc:'Xem'},
  'Thủ kho':   {kd:'Xem', kt:'Không', mua:'Xem', kho:'Sửa', sx:'Xem', ns:'Không', luong:'Không', qc:'Xem'},
  'Mua hàng':  {kd:'Xem', kt:'Không', mua:'Sửa', kho:'Xem', sx:'Xem', ns:'Không', luong:'Không', qc:'Xem'},
  'Sản xuất':  {kd:'Xem', kt:'Không', mua:'Xem', kho:'Sửa', sx:'Sửa', ns:'Không', luong:'Không', qc:'Xem'},
  'Xem':       {kd:'Xem', kt:'Không', mua:'Xem', kho:'Xem', sx:'Xem', ns:'Không', luong:'Không', qc:'Xem'},
  'QC':        {kd:'Xem', kt:'Không', mua:'Xem', kho:'Xem', sx:'Xem', ns:'Không', luong:'Không', qc:'Xoá'},
  'Nhân viên': {kd:'Không', kt:'Không', mua:'Không', kho:'Không', sx:'Không', ns:'Không', luong:'Không', qc:'Không'}
};
var SRV = {};
var _ss = null;
function ss_(){ return _ss || (_ss = SpreadsheetApp.openById(SS_ID)); }
function tz_(){ return 'Asia/Ho_Chi_Minh'; }
function gioCell_(x, tz){ var z = function(d){ var m = /([+-])(\d\d)(\d\d)/.exec(Utilities.formatDate(d, tz, 'Z')); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0; }; return Utilities.formatDate(new Date(x.getTime() - (z(new Date()) - z(x)) * 60000), tz, 'HH:mm'); }
function cell_(x, tz){ return (x instanceof Date) ? (x.getFullYear() < 1950 ? gioCell_(x, tz) : Utilities.formatDate(x, tz, 'yyyy-MM-dd')) : x; }
function read_(name, tz){
  var sh = ss_().getSheetByName(name); if(!sh) return {h:[], v:[]};
  var lr = sh.getLastRow(), lc = sh.getLastColumn(); if(lr < 1 || lc < 1) return {h:[], v:[]};
  var v = sh.getRange(1, 1, lr, lc).getValues(); var h = v.shift() || [];
  while(h.length && h[h.length-1] === ''){ h.pop(); }
  if(name === 'NGHI_PHEP' && v.length){ gioNghiSua_(sh, h, [h].concat(v)); }
  if(name === 'ZALO_NHAN' && v.length){ // giờ tự gửi và lần gửi: lấy chữ hiển thị (getValues làm lệch 8h48 hoặc thành ngày 1899)
    ['GIO_GUI','LAN_GUI'].forEach(function(c){ var k = h.indexOf(c); if(k < 0) return; var d = sh.getRange(2, k + 1, v.length, 1).getDisplayValues();
      for(var i = 0; i < v.length; i++){ var t = d[i][0]; v[i][k] = c === 'GIO_GUI' && t !== '' ? (/\d{1,2}:\d{2}/.test(t) ? gioChuan_(t) : '') : t; } });
  }
  var kyC = []; h.forEach(function(c, j){ if(c === 'KY' || c === 'LUONG_TU_KY') kyC.push(j); });
  v = v.filter(function(r){ return r.some(function(c){ return c !== '' && c !== null; }); })
       .map(function(r){ var o = r.slice(0, h.length).map(function(c){ return cell_(c, tz); });
         kyC.forEach(function(j){ if(/^\d{4}-\d{2}-01$/.test(String(o[j]))) o[j] = String(o[j]).slice(0, 7); }); return o; });
  return {h:h, v:v};
}
// ---------- bộ nhớ đệm: nén toàn bộ dữ liệu, giữ 5 phút, xoá khi có ghi ----------
function cache_(){ return CacheService.getScriptCache(); }
function bust_(){ cache_().removeAll(['erp_ver', 'rd_NGUOI_DUNG', 'rd_PHAN_QUYEN', 'rd_NHAN_VIEN']); }
// Đọc nhanh 3 bảng nhỏ dùng để xác định quyền (mỗi lệnh ghi đều cần): nhớ đệm 5 phút, xoá khi có ghi
function readC_(name, tz){ var c = cache_(), k = 'rd_' + name, s = null; try{ s = c.get(k); }catch(e){} if(s){ try{ return JSON.parse(s); }catch(e){} } var t = read_(name, tz); try{ c.put(k, JSON.stringify(t), 300); }catch(e){} return t; }
function loadAll_(force){
  var c = cache_(), ver = force ? null : c.get('erp_ver');
  if(ver){
    var n = Number(ver.split(':')[1]), keys = []; for(var i=0;i<n;i++) keys.push('erp_' + ver + '_' + i);
    var got = c.getAll(keys), parts = [];
    for(var j=0;j<n;j++){ if(!got[keys[j]]){ parts = null; break; } parts.push(got[keys[j]]); }
    if(parts) return {b64: parts.join(''), raw: null};
  }
  var tz = tz_(), t = {};
  TABLES.forEach(function(n){ t[n] = read_(n, tz); });
  var b64 = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(t), 'application/json')).getBytes());
  var size = 90000, cnt = Math.ceil(b64.length / size), stamp = String(new Date().getTime()) + ':' + cnt, put = {};
  for(var k=0;k<cnt;k++) put['erp_' + stamp + '_' + k] = b64.slice(k*size, (k+1)*size);
  try{ c.putAll(put, 300); c.put('erp_ver', stamp, 300); }catch(e){}
  return {b64: b64, raw: t};
}
function unzip_(b64){ return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(b64), 'application/x-gzip')).getDataAsString('UTF-8')); }
// ---------- đăng nhập: chủ app theo Gmail, nhân viên theo mã NV + mã PIN ----------
var _TOK = '';
SRV._t = function(tok, name, args){
  if(!name || name.charAt(0) === '_' || typeof SRV[name] !== 'function') throw new Error('Lệnh không hợp lệ.');
  _TOK = String(tok || ''); return SRV[name].apply(null, args || []);
};
function hethong_(){
  var ss = ss_(), sh = ss.getSheetByName('HE_THONG');
  if(!sh){ sh = ss.insertSheet('HE_THONG'); sh.getRange(1,1,1,2).setValues([['KHOA','GIA_TRI']]); sh.hideSheet(); }
  var v = sh.getDataRange().getValues(), o = {}; v.slice(1).forEach(function(r){ o[r[0]] = r[1]; });
  if(!o.BI_MAT){ o.BI_MAT = Utilities.getUuid() + Utilities.getUuid(); sh.appendRow(['BI_MAT', o.BI_MAT]); }
  return o;
}
function taiKhoan_(){
  var ss = ss_(), sh = ss.getSheetByName('TAI_KHOAN');
  if(!sh){ sh = ss.insertSheet('TAI_KHOAN'); sh.getRange(1,1,1,5).setValues([['MA_NV','PIN_HASH','CAP_LUC','NGUOI_CAP','TRANG_THAI']]); sh.getRange('A:A').setNumberFormat('@'); sh.hideSheet(); }
  return sh;
}
function hEq_(a, b){ return String(a || '').replace(/=+$/, '') === String(b || '').replace(/=+$/, ''); }
function hash_(s){ return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function sig_(p){ return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(p, hethong_().BI_MAT)); }
function tokNV_(){
  if(!_TOK) return null;
  var p = _TOK.split('|'); if(p.length !== 4) return null;
  var pay = p[0] + '|' + p[1] + '|' + p[2];
  if(sig_(pay) !== p[3] || Number(p[2]) < Date.now()) return null;
  var tk = taiKhoan_().getDataRange().getValues().filter(function(r){ return String(r[0]) === p[0]; })[0];
  if(!tk || tk[4] === 'Khoá' || Number(new Date(tk[2]).getTime()) > Number(p[1])) return null;
  return p[0];
}
SRV.dangNhap = function(maNV, pin){
  maNV = String(maNV || '').trim(); pin = String(pin || '').trim();
  var c = cache_(), k = 'sai_' + maNV.toUpperCase(), sai = Number(c.get(k) || 0);
  if(sai >= 5) throw new Error('Sai PIN quá 5 lần. Thử lại sau 15 phút hoặc nhờ HCNS cấp PIN mới.');
  var tk = taiKhoan_().getDataRange().getValues().filter(function(r){ return String(r[0]).toUpperCase() === maNV.toUpperCase(); })[0];
  if(!tk || tk[4] === 'Khoá' || !hEq_(tk[1], hash_(String(tk[0]) + '|' + pin))){ c.put(k, String(sai + 1), 900); throw new Error('Mã nhân viên hoặc mã PIN không đúng.'); }
  c.remove(k);
  var pay = String(tk[0]) + '|' + Date.now() + '|' + (Date.now() + 30*24*3600*1000);
  return {tok: pay + '|' + sig_(pay)};
};
function datPin_(maNV, pin, ai){
  var sh = taiKhoan_(), v = sh.getDataRange().getValues(), now = new Date();
  for(var i=1;i<v.length;i++) if(String(v[i][0]) === maNV){ sh.getRange(i+1, 2, 1, 4).setValues([[hash_(maNV + '|' + pin), now, ai, 'Mở']]); return; }
  sh.appendRow([maNV, hash_(maNV + '|' + pin), now, ai, 'Mở']);
}
SRV.capPin = function(maNV){
  var me = meNow_(); if(!(me.admin || CAP[me.quyen.ns] >= 2)) throw new Error('Chỉ Quản lý hoặc HCNS được cấp mã PIN.');
  maNV = String(maNV || '').trim(); if(!maNV) throw new Error('Thiếu mã nhân viên.');
  var pin = String(Math.floor(100000 + Math.random() * 900000));
  var lock = lock_(); try{ datPin_(maNV, pin, me.ten); } finally { lock.releaseLock(); }
  try{ cache_().remove('sai_' + maNV.toUpperCase()); }catch(e){}
  return {ok:true, ma:maNV, pin:pin};
};
SRV.khoaPin = function(maNV){
  var me = meNow_(); if(!(me.admin || CAP[me.quyen.ns] >= 2)) throw new Error('Chỉ Quản lý hoặc HCNS được khoá tài khoản.');
  var sh = taiKhoan_(), v = sh.getDataRange().getValues();
  for(var i=1;i<v.length;i++) if(String(v[i][0]) === String(maNV)){ sh.getRange(i+1, 5).setValue('Khoá'); return {ok:true}; }
  return {ok:true};
};
SRV.doiPin = function(cu, moi){
  var me = meNow_(); if(!me.manv || me.chu) throw new Error('Tài khoản này đăng nhập bằng Gmail, không dùng PIN.');
  moi = String(moi || ''); if(!/^\d{6}$/.test(moi)) throw new Error('PIN mới phải gồm đúng 6 chữ số.');
  var tk = taiKhoan_().getDataRange().getValues().filter(function(r){ return String(r[0]) === me.manv; })[0];
  if(!tk || !hEq_(tk[1], hash_(me.manv + '|' + String(cu || '')))) throw new Error('PIN hiện tại không đúng.');
  var lock = lock_(); try{ datPin_(me.manv, moi, me.ten); } finally { lock.releaseLock(); }
  return SRV.dangNhap(me.manv, moi);
};
// ---------- người dùng & quyền ----------
function col_(t, name){ return t && t.h ? t.h.indexOf(name) : -1; }
function me_(t){
  var nd = t.NGUOI_DUNG || {h:[],v:[]}, pq = t.PHAN_QUYEN || {h:[],v:[]}, nvt = t.NHAN_VIEN || {h:[],v:[]};
  var email = (Session.getActiveUser().getEmail() || '').toLowerCase(), manv = '', chu = false, r = null;
  var iE = col_(nd,'EMAIL'), iM = col_(nd,'MA_NV');
  if(email){ r = nd.v.filter(function(x){ return String(x[iE]||'').toLowerCase() === email; })[0]; chu = !!r; }
  if(!r){ manv = tokNV_() || ''; email = '';
    if(!manv) return {khach:true, quyen:{}, admin:false};
    var nvEmail = '', nvTen = manv, nvRow = nvt.v.filter(function(x){ return String(x[0]) === manv; })[0];
    if(nvRow){ nvEmail = String(nvRow[col_(nvt,'EMAIL')]||'').toLowerCase(); nvTen = nvRow[col_(nvt,'HO_TEN')]; }
    r = nd.v.filter(function(x){ return (iM >= 0 && String(x[iM]) === manv) || String(x[iE]||'') === manv || (nvEmail && String(x[iE]||'').toLowerCase() === nvEmail); })[0];
    if(!r) return finish_({email:nvEmail, manv:manv, ten:nvTen, vaitro:'Nhân viên', kho:'Tất cả'}, pq);
    email = String(r[iE]||'').toLowerCase();
  } else if(iM >= 0) manv = String(r[iM]||'');
  return finish_({email:email, manv:manv, chu:chu, ten:r[col_(nd,'HO_TEN')], vaitro:r[col_(nd,'VAI_TRO')] || 'Nhân viên', kho:r[col_(nd,'KHO')] || 'Tất cả', nm:String(r[col_(nd,'NHA_MAY')]||'').trim()}, pq);
}
function finish_(me, pq){
  var q = {}, md = MAC_DINH[me.vaitro] || MAC_DINH['Nhân viên'];
  MODS.forEach(function(m){ q[m] = md[m]; });
  var row = null;
  if(pq && pq.h && pq.h.length && me.vaitro !== 'Quản lý'){
    var iE = col_(pq,'EMAIL'), iM = col_(pq,'MA_NV');
    row = pq.v.filter(function(x){ var k = String(x[iE]||'').toLowerCase(); return (me.email && k === me.email) || (me.manv && (k === me.manv.toLowerCase() || (iM >= 0 && String(x[iM]) === me.manv))); })[0];
    if(row) MODS.forEach(function(m){ var i = pq.h.indexOf(m.toUpperCase()); if(i >= 0 && CAP[row[i]] != null) q[m] = row[i]; });
  }
  me.quyen = q; me.admin = me.vaitro === 'Quản lý'; _ME_LAST = me;
  // Quyền xem giá (cấp cột): mặc định theo vai trò, Quản lý đặt riêng ở PHAN_QUYEN.GIA_MUA / GIA_BAN = Xem | Ẩn
  var gm = GIA_MD[me.vaitro] || {mua:false, ban:false}; me.gia = {mua:gm.mua, ban:gm.ban};
  if(row && pq.h){ ['MUA','BAN'].forEach(function(k){ var i = pq.h.indexOf('GIA_' + k), x = i >= 0 ? String(row[i]||'') : ''; if(x === 'Xem') me.gia[k.toLowerCase()] = true; if(x === 'Ẩn') me.gia[k.toLowerCase()] = false; }); }
  if(me.admin) me.gia = {mua:true, ban:true};
  return me;
}
function meNow_(){ var tz = tz_(); return me_({NGUOI_DUNG:readC_('NGUOI_DUNG', tz), PHAN_QUYEN:readC_('PHAN_QUYEN', tz), NHAN_VIEN:readC_('NHAN_VIEN', tz)}); }
function cap_(me, table){ var m = MOD_OF[table]; if(m === 'admin') return me.admin ? 3 : 0;
  // Đối tác dùng chung: phòng Kinh doanh cần chọn/thêm khách hàng như phòng Mua cần chọn NCC (quyền cao hơn của Mua hoặc Kinh doanh)
  if(table === 'DM_DOI_TAC') return Math.max(CAP[me.quyen.mua] || 0, CAP[me.quyen.kd] || 0, Math.min(CAP[me.quyen.kho] || 0, 1));
  // Danh mục hàng: Kinh doanh được thêm/sửa mã hàng khi lập đơn, phụ lục (tối đa quyền Sửa, không xoá mã)
  if(table === 'DM_HANG') return Math.max(CAP[me.quyen.kho] || 0, Math.min(CAP[me.quyen.kd] || 0, 2));
  // Kho chỉ xem đơn mua (PO) và NCC để biết hàng nào chưa về; không sửa được
  if(table === 'DON_MUA' || table === 'DON_MUA_GIAO') return Math.max(CAP[me.quyen.mua] || 0, Math.min(CAP[me.quyen.kho] || 0, 1));
  return CAP[me.quyen[m]] || 0; }
function can_(table, need){
  var me = meNow_();
  if(me.khach) throw new Error('Chưa đăng nhập. Tải lại trang để đăng nhập.');
  var have = cap_(me, table), want = (need === 'Xoá' && ORG_XOA_ && (table === 'VI_TRI' || table === 'DM_PHONG_BAN')) ? CAP['Sửa'] : CAP[need || 'Sửa'];
  if(have < want) throw new Error((me.ten||'Tài khoản này') + ' chưa có quyền ' + (need || 'Sửa').toLowerCase() + ' ở bảng ' + table + '. Nhờ Quản lý cấp ở Nhân sự > Phân quyền.');
  return me;
}
// Nâng cấp cột cho sheet cũ (chỉ thêm cột cuối, không đổi cột có sẵn)
var SCHEMA = 14;
var COT_THEM = {
  DUYET: ['TRA_LAI_CHO','TRA_LAI_BUOC'],
  LENH_SX: ['NHA_MAY'],
  NGHI_PHEP: ['NGUOI_GUI','BAN_GIAO','TP_DUYET','TP_LUC','NS_DUYET','NS_LUC','GD_DUYET','GD_LUC','Y_KIEN','LOAI_DON','TU_GIO','DEN_GIO','SO_GIO','NOI_DEN','BAO_BLD'],
  NHAN_VIEN: ['SO_TK','NGAN_HANG'],
  NGUOI_DUNG: ['MA_NV'], PHAN_QUYEN: ['MA_NV','KD','GIA_MUA','GIA_BAN','QC'], DM_PHONG_BAN: ['CAP_TREN','TRUONG_BAWIN'], DM_DOI_TAC: ['KENH','DIEN_THOAI','DIA_CHI','MA_NCC_MUA','NGUOI_LIEN_HE','MST','VIET_TAT'],
  DON_MUA: ['NHA_MAY','NHOM_HANG','DUNG_SAI','PHU_LUC','NHAN_HANG','VAN_DE','SO_PO_GOC','NGUON','HAN_TT','DK_GIAO','CHUNG_TU','YC_CL','DK_VP'],
  BANG_LUONG: ['THUONG_HTSX','TN_TINH_THUE','NGUOI_PT'],
  CO_CAU_LUONG: ['CACH_TINH','GIA_OT_THUONG','GIA_OT_CN','GIA_OT_LE','GIA_OT_DEM','TY_LE_BH','CC_KIEU']
};
// Cách tính lương từng người, lấy từ công thức bảng lương Excel T05-T07/2026 (chỉ ghi vào ô còn trống)
var SEED_CACH_TINH = {"1170":["Văn phòng","","","","",""],"1009":["Công nhân",35000,46000,65000,45000,""],"1077":["Công nhân",35000,46000,65000,45000,""],"1091":["Công nhân",35000,46000,65000,45000,""],"2000":["Công nhân",35000,46000,65000,45000,""],"2002":["Công nhân",35000,46000,65000,45000,""],"1151":["Văn phòng","","","","",""],"1216":["Văn phòng","","","","",""],"1032":["Văn phòng","","","","",""],"1173":["Văn phòng","","","","",""],"1102":["Văn phòng","","","","",""],"1088":["Văn phòng","","","","",""],"1993":["Văn phòng","","","","",""],"1158":["Văn phòng","","","","",""],"1071":["Văn phòng","","","","",""],"1087":["Văn phòng","","","","",""],"1085":["Văn phòng","","","","",""],"1005":["Văn phòng","","","","",""],"1116":["Công nhân",35000,46000,65000,45000,""],"1007":["Công nhân",40000,50000,65000,45000,""],"1023":["Công nhân",35000,46000,65000,45000,""],"1024":["Công nhân",35000,46000,65000,45000,""],"1054":["Công nhân",35000,46000,65000,45000,""],"1036":["Công nhân",35000,46000,65000,45000,""],"1128":["Công nhân",40000,50000,65000,45000,""],"1162":["Công nhân",35000,46000,65000,45000,""],"1163":["Công nhân",35000,46000,65000,45000,""],"1165":["Công nhân",35000,46000,65000,45000,""],"1168":["Công nhân",35000,46000,65000,45000,""],"1042":["Công nhân",35000,46000,65000,45000,""],"1207":["Công nhân",35000,46000,65000,45000,""],"1004":["Văn phòng","","","","",""],"1073":["Văn phòng","","","","",""],"1178":["Công nhân",35000,46000,65000,45000,""],"1008":["Văn phòng","","","","",""],"1127":["Công nhân",35000,46000,65000,45000,""],"1204":["Văn phòng","","","","",""],"1208":["Công nhân",35000,46000,65000,45000,""],"1086":["Văn phòng","","","","",""],"1045":["Công nhân",35000,46000,65000,45000,""],"1060":["Công nhân",35000,46000,65000,45000,""],"1067":["Công nhân",40000,50000,65000,45000,""],"2008":["Công nhân",40000,50000,65000,45000,""],"1205":["Công nhân",40000,50000,65000,45000,""],"1211":["Công nhân",40000,50000,65000,45000,""],"1046":["Công nhân",40000,50000,65000,45000,""],"1138":["Công nhân",40000,50000,65000,45000,""],"2001":["Công nhân",40000,50000,65000,45000,""],"1212":["Công nhân",40000,50000,65000,45000,""],"1014":["Công nhân",35000,46000,65000,45000,""],"1015":["Công nhân",35000,46000,65000,45000,""],"1013":["Công nhân",35000,46000,65000,45000,""],"1098":["Công nhân",35000,46000,65000,45000,""],"1105":["Công nhân",35000,46000,65000,45000,""],"1121":["Công nhân",35000,46000,65000,45000,""],"1119":["Công nhân",35000,46000,65000,45000,""],"1120":["Công nhân",35000,46000,65000,45000,""],"1126":["Công nhân",35000,46000,65000,45000,""],"1124":["Công nhân",35000,46000,65000,45000,""],"1030":["Công nhân",35000,46000,65000,45000,""],"1053":["Công nhân",35000,46000,65000,45000,""],"1104":["Công nhân",35000,46000,65000,45000,""],"1109":["Công nhân",35000,46000,65000,45000,""],"1142":["Công nhân",35000,46000,65000,45000,""],"2011":["Công nhân",35000,46000,65000,45000,""],"1038":["Công nhân",35000,46000,65000,45000,""],"1074":["Công nhân",35000,46000,65000,45000,""],"1096":["Công nhân",35000,46000,65000,45000,""],"1059":["Công nhân",35000,46000,65000,45000,""],"1125":["Công nhân",35000,46000,65000,45000,""],"2010":["Công nhân",35000,46000,65000,45000,""],"1199":["Công nhân",35000,46000,65000,45000,""],"2009":["Công nhân",35000,46000,65000,45000,""],"2012":["Công nhân",35000,46000,65000,45000,""],"1117":["Công nhân",35000,46000,65000,45000,""],"1122":["Công nhân",35000,46000,65000,45000,""],"1114":["Công nhân",35000,46000,65000,45000,""],"1156":["Công nhân",35000,46000,65000,45000,0.045],"1052":["Công nhân",35000,46000,65000,45000,""],"1050":["Công nhân",35000,46000,65000,45000,""],"2013":["Văn phòng","","","","",""],"2016":["Văn phòng","","","","",""],"2014":["Công nhân",35000,46000,65000,45000,""],"2015":["Công nhân",35000,46000,65000,45000,""],"2017":["Công nhân",35000,46000,65000,45000,0.045],"2018":["Công nhân",35000,46000,65000,45000,""],"2019":["Công nhân",35000,46000,65000,45000,0.045],"2024":["Văn phòng","","","","",""],"2027":["Văn phòng","","","","",""],"2020":["Công nhân",35000,46000,65000,45000,""],"2021":["Công nhân",35000,46000,65000,45000,""],"2022":["Công nhân",35000,46000,65000,45000,""],"2023":["Công nhân",35000,46000,65000,45000,""],"2025":["Công nhân",35000,46000,65000,45000,""],"2026":["Công nhân",35000,46000,65000,45000,""]};
var BANG_MOI = {
  TANG_CA: ['ID','KY','MA_NV'].concat(Array.apply(null, Array(31)).map(function(_, i){ return 'D' + ('0' + (i+1)).slice(-2); })),
  THAM_SO_LUONG: ['KHOA','GIA_TRI','GHI_CHU'],
  DON_BAN: ['ID','SO_DON','NGAY','MA_KH','KENH','MA_HANG','SL','DON_GIA','CK_PT','NGAY_GIAO_HEN','TRANG_THAI','NGAY_GIAO','NV_KD','DIA_CHI','GHI_CHU'],
  DM_KENH: ['MA_KENH','TEN_KENH','GHI_CHU'],
  CAU_HINH: ['KHOA','GIA_TRI','GHI_CHU'],
  ZALO_NHAN: ['CHAT_ID','TEN','LOAI','BAO_CAO','GIO_GUI','TRANG_THAI','NGAY_DK','LAN_GUI','GHI_CHU'],
  DON_MUA_GIAO: ['ID','SO_DON','ID_DONG','MA_HANG','LAN','NGAY','SL','NGUON','GHI_CHU'],
  DM_HANG_MUA: ['MA_HANG','NHOM_HANG','TEN_MUA','DVT_MUA','QUY_CACH_DG','CHAT_LIEU','DUNG_TICH','TRONG_LUONG','KICH_THUOC','DINH_LUONG','SONG','DO_NEN','DO_BUC','DUNG_SAI','MA_NCC_CHINH','DON_GIA_HT','NGAY_GIA'],
  BAO_CAO: ['ID','PHAN_HE','TEN','CAU_HINH','NGUOI_TAO','LUC','CHIA_SE'],
  QC_KIEM: ['ID','NGAY','SO_PO','MA_HANG','MA_DOI_TAC','NHOM','SL_GIAO','SL_MAU','SL_LOI','KET_QUA','XU_LY','CHI_TIET','NGUOI_KIEM','ID_PHIEU','GHI_CHU'],
  QC_CHI_TIEU: ['ID','NHOM','TEN_CHI_TIEU','YEU_CAU','KIEU','MIN','MAX','DON_VI','THU_TU','GHI_CHU'],
  DUYET: ['ID','LOAI','DOI_TUONG','TIEU_DE','TRANG_THAI','NGUOI_GUI','MA_NV_GUI','MA_PB','LUC_GUI','TP_DUYET','TP_LUC','GD_DUYET','GD_LUC','Y_KIEN','TRA_LAI_CHO','TRA_LAI_BUOC','NOI_DUNG'],
  NHIEM_VU: ['ID','TIEU_DE','NOI_DUNG','NGUOI_GIAO','MA_NV_GIAO','MA_NV_NHAN','TEN_NHAN','HAN','MUC_DO','TRANG_THAI','NGAY_GIAO','NGAY_XONG','Y_KIEN','GHI_CHU','CHA','THEO_DOI'],
  KT_SO_TAI: ['ID','LOAI','KY','TU_NGAY','DEN_NGAY','TEN_FILE','SO_DONG','TONG_TIEN','NGUOI_TAI','LUC','GHI_CHU'],
  KT_NKC: ['ID','KY','NGAY_HT','NGAY_CT','SO_CT','DIEN_GIAI','TK_NO','TK_CO','SO_TIEN','MA_DOI_TUONG','TEN_DOI_TUONG','MA_HANG','SL','MA_KHO','LAN_TAI'],
  KT_NXT: ['ID','KY','MA_KHO','MA_HANG','TEN_HANG','DVT','SL_DAU','GT_DAU','SL_NHAP','GT_NHAP','SL_XUAT','GT_XUAT','SL_CUOI','GT_CUOI','LAN_TAI']
};
var KENH_MAC_DINH = [['DL','Đại lý / NPP',''],['ST','Siêu thị / chuỗi',''],['TMDT','Online / sàn TMĐT',''],['ADS','Online / quảng cáo',''],['KOL','KOL / Livestream',''],['LE','Bán lẻ / CTV',''],['DA','Dự án / B2B',''],['XK','Xuất khẩu',''],['NB','Nội bộ tập đoàn',''],['GC','Gia công','']];
var CAU_HINH_MAC_DINH = [['TEN_CONG_TY','CÔNG TY CỔ PHẦN CÔNG NGHỆ XANH BALIOGO','Tên in trên đầu phiếu'],['TEN_NHA_MAY','Nhà máy Khoái Châu',''],['DIA_CHI','Thôn An Dân, xã Triệu Việt Vương, tỉnh Hưng Yên','Địa chỉ in trên phiếu'],['MA_SO_THUE','',''],['DIEN_THOAI','',''],['TIEN_TO_DON_BAN','DB','Số đơn bán: DB-yymm-###'],['TIEN_TO_DON_MUA','PO','Số đơn mua: PO-yymm-###'],['GIAM_DOC','','Tên in ở ô ký Giám đốc'],['KE_TOAN_TRUONG','','Tên in ở ô ký Kế toán trưởng'],['NGAY_CHOT_SO','5','Ngày chốt số liệu tháng trước'],['HAN_GIAO_MAC_DINH','3','Số ngày hẹn giao mặc định cho đơn bán'],['CANH_BAO_HSD_NGAY','90','Cảnh báo hoá chất sắp hết hạn (ngày)']];
var KENH_KH = {BALIOGO:'Nội bộ tập đoàn', NM:'Nội bộ tập đoàn', PHAMHOAN:'KOL / Livestream', VUTHAM:'KOL / Livestream', ADS:'Online / quảng cáo', XIKA:'Xuất khẩu', LIENTAY:'Đại lý / NPP'};
function nangCap_(){
  var c = cache_(); if(c.get('schema') === String(SCHEMA)) return;
  var ht = hethong_(); if(String(ht.SCHEMA) === String(SCHEMA)){ c.put('schema', String(SCHEMA), 21600); return; }
  var ss = ss_();
  Object.keys(BANG_MOI).forEach(function(n){ if(!ss.getSheetByName(n)){ var sh = ss.insertSheet(n); sh.getRange(1, 1, 1, BANG_MOI[n].length).setValues([BANG_MOI[n]]).setFontWeight('bold').setBackground('#FDE7C2'); sh.setFrozenRows(1); sh.getRange(2, 1, sh.getMaxRows()-1, BANG_MOI[n].length).setNumberFormat('@'); } });
  Object.keys(COT_THEM).forEach(function(n){
    var sh = ss.getSheetByName(n); if(!sh || sh.getLastColumn() < 1) return;
    var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    COT_THEM[n].forEach(function(cn){ if(h.indexOf(cn) < 0){ var j = sh.getLastColumn() + 1; sh.getRange(1, j).setValue(cn).setFontWeight('bold').setBackground('#FDE7C2'); if(/^MA_|CAP_TREN|^MST$/.test(cn)) sh.getRange(2, j, Math.max(sh.getMaxRows()-1,1), 1).setNumberFormat('@'); h.push(cn); } });
  });
  napKinhDoanh_(ss);
  qcSeed_(ss);
  daSeed_(ss);
  ngSeed_(ss);
  try{ sxLanGoc_(); }catch(e){} // 24/12: ghi lịch sử KHSX 14 (sx_srv.js)
  try{ sxSua12B044_(); }catch(e){} // 26/12: sửa một lần bồn 12B044 (sx_srv.js, anh Kỳ duyệt)
  try{ npSuaNuaNgay_(); }catch(e){}
  try{ sxSuaCanKH_(); }catch(e){} // 30/12: sửa số can kế hoạch bồn cũ (11B083...)
  try{ sxSuaSoKhBw_(); }catch(e){} // 31/12: KHSX Bawin 02/01/2027 đánh nhầm số 10, đổi về 01
  try{ sxYcNmPl_(); }catch(e){} // 30/12: yêu cầu SX của phụ lục Bawin từng ghi nhầm Bali, dựng lại đúng nhà máy
  try{ npBawinChuyen_(); }catch(e){} // 28/12: đơn Bawin kẹt ở bước trưởng BP (trưởng phòng là người Bali) chuyển sang HCNS theo quy trình mới // 26/12: 22 đơn nghỉ nửa ngày đã duyệt bị tính 1 ngày (anh Kỳ duyệt sửa về 0,5)
  var cc = ss.getSheetByName('CO_CAU_LUONG');
  if(cc && cc.getLastRow() > 1){
    var cv = cc.getDataRange().getValues(), ch = cv[0], iM = ch.indexOf('MA_NV'), K = ['CACH_TINH','GIA_OT_THUONG','GIA_OT_CN','GIA_OT_LE','GIA_OT_DEM','TY_LE_BH'].map(function(k){ return ch.indexOf(k); }), doi = false;
    for(var r=1;r<cv.length;r++){ var sd = SEED_CACH_TINH[String(cv[r][iM]).trim()]; if(!sd) continue; K.forEach(function(j, q){ if(j >= 0 && cv[r][j] === '' && sd[q] !== ''){ cv[r][j] = sd[q]; doi = true; } }); }
    if(doi) cc.getRange(1, 1, cv.length, ch.length).setValues(cv);
  }
  var hs = ss.getSheetByName('HE_THONG'), v = hs.getDataRange().getValues(), done = false;
  for(var i=1;i<v.length;i++) if(v[i][0] === 'SCHEMA'){ hs.getRange(i+1, 2).setValue(SCHEMA); done = true; }
  if(!done) hs.appendRow(['SCHEMA', SCHEMA]);
  c.put('schema', String(SCHEMA), 21600); bust_();
}
// Lần đầu: danh mục kênh, cấu hình chung, đơn bán dựng lại từ phiếu xuất bán đã có (gắn số đơn vào phiếu)
function napKinhDoanh_(ss){
  var kn = ss.getSheetByName('DM_KENH'); if(kn && kn.getLastRow() < 2) kn.getRange(2, 1, KENH_MAC_DINH.length, 3).setValues(KENH_MAC_DINH);
  var ch = ss.getSheetByName('CAU_HINH'); if(ch && ch.getLastRow() < 2) ch.getRange(2, 1, CAU_HINH_MAC_DINH.length, 3).setValues(CAU_HINH_MAC_DINH);
  var dts = ss.getSheetByName('DM_DOI_TAC'), dv = dts.getDataRange().getValues(), dh = dv[0], iK = dh.indexOf('KENH'), iL = dh.indexOf('LOAI'), kenh = {}, doiDT = false;
  for(var i=1;i<dv.length;i++){ var m = String(dv[i][0]).trim(); if(iK >= 0 && dv[i][iK] === ''){ var g = KENH_KH[m] || (iL >= 0 && dv[i][iL] === 'Nội bộ' ? 'Nội bộ tập đoàn' : ''); if(g){ dv[i][iK] = g; doiDT = true; } } kenh[m] = iK >= 0 ? dv[i][iK] : ''; }
  if(doiDT) dts.getRange(1, 1, dv.length, dh.length).setValues(dv);
  var db = ss.getSheetByName('DON_BAN'); if(!db || db.getLastRow() > 1) return;
  var tz = tz_(), ph = ss.getSheetByName('PHIEU'), pv = ph.getDataRange().getValues(), P = pv[0], dp = ss.getSheetByName('DONG_PHIEU').getDataRange().getValues(), D = dp[0];
  var iL2 = P.indexOf('MA_LOAI_NV'), iN = P.indexOf('NGAY'), iD = P.indexOf('MA_DOI_TAC'), iC = P.indexOf('MA_CT_GOC'), iS = P.indexOf('SO_PHIEU');
  var lines = {}; for(var j=1;j<dp.length;j++){ var id = String(dp[j][D.indexOf('ID_PHIEU')]); (lines[id] = lines[id] || []).push(dp[j]); }
  var ds = []; for(var r=1;r<pv.length;r++) if(pv[r][iL2] === 'XUAT_BAN' && !pv[r][iC]) ds.push(r);
  ds.sort(function(a, b){ var x = cell_(pv[a][iN], tz), y = cell_(pv[b][iN], tz); return x < y ? -1 : x > y ? 1 : (parseInt(String(pv[a][iS]).replace(/\D/g,''))||0) - (parseInt(String(pv[b][iS]).replace(/\D/g,''))||0); });
  var dem = {}, out = [], H = BANG_MOI.DON_BAN;
  ds.forEach(function(r){
    var ngay = String(cell_(pv[r][iN], tz)).slice(0,10), pre = 'DB-' + ngay.slice(2,4) + ngay.slice(5,7) + '-', n = dem[pre] = (dem[pre]||0) + 1, so = pre + ('00' + n).slice(-3), kh = String(pv[r][iD]||'');
    pv[r][iC] = so;
    (lines[String(pv[r][0])] || []).forEach(function(l, k){
      var o = {ID:so + '-' + ('0' + (k+1)).slice(-2), SO_DON:so, NGAY:ngay, MA_KH:kh, KENH:kenh[kh] || '', MA_HANG:l[D.indexOf('MA_HANG')], SL:Number(l[D.indexOf('SL_XUAT')])||0, DON_GIA:l[D.indexOf('DON_GIA')]||'', CK_PT:'', NGAY_GIAO_HEN:ngay, TRANG_THAI:'Đã giao', NGAY_GIAO:ngay, NV_KD:'', DIA_CHI:'', GHI_CHU:'Dựng lại từ phiếu xuất bán ' + pv[r][iS]};
      out.push(H.map(function(c){ return o[c]; }));
    });
  });
  if(out.length){ db.getRange(2, 1, out.length, H.length).setNumberFormat('@').setValues(out.map(function(x){ return x.map(String); })); ph.getRange(1, iC+1, pv.length, 1).setValues(pv.map(function(x){ return [x[iC]]; })); }
}
// Bảng luôn gửi (danh mục nhỏ, không nhạy cảm)
var LUON_GUI = ['DM_KHO','DM_PHONG_BAN','DM_KY_HIEU_CONG','CAU_HINH','DM_KENH','BAO_CAO','DUYET','NHIEM_VU'];
SRV.boot = function(force){
  nangCap_();
  var a = loadAll_(force), t = a.raw || unzip_(a.b64);
  var me = me_(t), now = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
  if(me.khach) return {login:true, now:now};
  var an = [];
  TABLES.forEach(function(n){ if(LUON_GUI.indexOf(n) < 0 && cap_(me, n) < 1) an.push(n); });
  var out = a.b64, che = false;
  Object.keys(t).forEach(function(n){ var cs = cotAn_(me, n); if(!cs.length || !t[n] || !t[n].h) return; var js = cs.map(function(c){ return t[n].h.indexOf(c); }).filter(function(j){ return j >= 0; }); if(!js.length) return;
    t[n] = {h:t[n].h, v:t[n].v.map(function(r){ var x = r.slice(); js.forEach(function(j){ x[j] = ''; }); return x; })}; che = true; });
  if(che && !an.length) out = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(t), 'application/json')).getBytes());
  if(an.length){
    var np = t.NGHI_PHEP, nvt = t.NHAN_VIEN, pbt = t.DM_PHONG_BAN, pbs = {}, iPB = col_(nvt,'MA_PB');
    // trưởng bộ phận thấy đơn của người trong phòng mình
    pbt.v.forEach(function(p){ if(String(p[col_(pbt,'TRUONG_PB')]) === me.manv && me.manv) pbs[p[0]] = 1; else if(String(p[col_(pbt,'TRUONG_BAWIN')] || '') === me.manv && me.manv) pbs[p[0]] = 'bw'; }); // trưởng BP tại Bawin chỉ thấy người Bawin của phòng
    var nguoi = {}, iNM = col_(nvt,'NHA_MAY'); nvt.v.forEach(function(x){ var b = pbs[x[iPB]]; if(String(x[0]) === me.manv || b === 1 || (b === 'bw' && String(x[iNM] || '') === 'Bawin')) nguoi[String(x[0])] = 1; });
    var giu = {};
    if(an.indexOf('NGHI_PHEP') >= 0) giu.NGHI_PHEP = {h:np.h, v:np.v.filter(function(x){ return nguoi[String(x[col_(np,'MA_NV')])]; })};
    if(an.indexOf('NHAN_VIEN') >= 0){ var keep = ['MA_NV','HO_TEN','MA_PB','CHUC_VU','TRANG_THAI','NHA_MAY'].map(function(c){ return col_(nvt,c); }).filter(function(i){ return i >= 0; });
      giu.NHAN_VIEN = {h:keep.map(function(i){ return nvt.h[i]; }), v:nvt.v.filter(function(x){ return nguoi[String(x[0])] || isTruong_(pbt, String(x[0])); }).map(function(x){ return keep.map(function(i){ return x[i]; }); })}; }
    an.forEach(function(n){ t[n] = giu[n] || {h:[], v:[], an:true}; });
    out = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(t), 'application/json')).getBytes());
  }
  if(me.admin || CAP[me.quyen.ns] >= 2) me.coPin = taiKhoan_().getDataRange().getValues().slice(1).map(function(r){ return [String(r[0]), r[4] || 'Mở']; });
  // Duyệt phiếu: phòng mà tôi làm trưởng, và tôi có thuộc Ban giám đốc không
  var _pb = t.DM_PHONG_BAN; var iTr = _pb ? col_(_pb,'TRUONG_PB') : -1;
  me.truongPB = (_pb && _pb.v && iTr >= 0 && me.manv) ? _pb.v.filter(function(p){ return String(p[iTr]) === String(me.manv); }).map(function(p){ return String(p[0]); }) : [];
  me.laBGD = !!(me.admin || /giám đốc|ban giám đốc|ban lãnh đạo|sếp|bgđ|bgd/i.test(String(me.vaitro||'')));
  try{ me.blBuoc = blBuocCua_(me, t.NHAN_VIEN, t.DM_PHONG_BAN, t.CAU_HINH); }catch(e){ me.blBuoc = []; }
  try{ me.moChot = !!(me.admin || moChotOk_(me, t.CAU_HINH)); }catch(e){ me.moChot = !!me.admin; }
  return {me: me, z: out, now: now, cap: MOD_OF, url: zUrlApp_()};
};
function isTruong_(pbt, ma){ var i = col_(pbt,'TRUONG_PB'); return pbt.v.some(function(p){ return String(p[i]) === ma; }); }

// ---------- ghi cả tháng: chấm công, tăng ca, bảng lương (khoá theo ID = KY-MA_NV) ----------
// Người được giao quyền mở chốt bảng lương (ngoài quản trị): mã NV hoặc email cách nhau dấu phẩy, ở Thiết lập chung khoá MO_CHOT_LUONG; mặc định HCNS Nam (1170)
function moChotOk_(me, chT){ var ds = '';
  try{ var T = chT || read_('CAU_HINH', tz_()), iK = T.h.indexOf('KHOA'), iG = T.h.indexOf('GIA_TRI'); T.v.forEach(function(r){ if(String(r[iK]) === 'MO_CHOT_LUONG') ds = String(r[iG] || '').trim(); }); }catch(e){}
  if(!ds) ds = '1170';
  return String(ds).split(/[,;\s]+/).filter(String).some(function(x){ x = x.toLowerCase(); return (me.manv && String(me.manv).toLowerCase() === x) || (me.email && String(me.email).toLowerCase() === x); }); }
SRV.luuThang = function(table, ky, objs, cheDo){
  if(['CHAM_CONG','TANG_CA','BANG_LUONG'].indexOf(table) < 0) throw new Error('Bảng không hợp lệ.');
  var me = can_(table, 'Sửa'), lock = lock_();
  try{
    var sh = ss_().getSheetByName(table), v = sh.getDataRange().getValues(), h = v[0], iK = h.indexOf('KY'), iT = h.indexOf('TRANG_THAI'), tz = tz_();
    if(table === 'BANG_LUONG'){
      var daChot = v.slice(1).some(function(r){ return String(cell_(r[iK], tz)).slice(0,7) === ky && r[iT] === 'Đã chốt'; });
      if(daChot && !(me.admin || moChotOk_(me))) throw new Error('Bảng lương ' + ky + ' đã chốt. Nhờ Quản lý mở chốt.');
      if(cheDo === 'mo' && !(me.admin || moChotOk_(me))) throw new Error('Chỉ Quản lý hoặc người được giao quyền mở chốt bảng lương.');
    }
    var idx = {}; for(var i=1;i<v.length;i++) idx[String(v[i][0])] = i;
    var out = [];
    objs.forEach(function(o){
      var id = String(o.ID || (ky + '-' + o.MA_NV)); o.ID = id; o.KY = ky;
      var i = idx[id], row = rowOut_(h, o, i != null ? v[i] : null);
      if(i != null) v[i] = row; else { v.push(row); idx[id] = v.length - 1; }
      out.push(row);
    });
    sh.getRange(1, 1, v.length, h.length).setValues(v);
    bust_();
    return {ok:true, table:table, h:h, rows:out.map(function(r){ return r.map(function(c){ return cell_(c, tz); }); })};
  } finally { lock.releaseLock(); }
};
SRV.luuThamSo = function(objs){
  var me = can_('THAM_SO_LUONG', 'Sửa'), lock = lock_();
  try{
    var sh = ss_().getSheetByName('THAM_SO_LUONG'), v = sh.getDataRange().getValues(), h = v[0], idx = {};
    for(var i=1;i<v.length;i++) idx[String(v[i][0])] = i;
    var out = [];
    objs.forEach(function(o){ var i = idx[o.KHOA], row = rowOut_(h, o, i != null ? v[i] : null); if(i != null) v[i] = row; else { v.push(row); idx[o.KHOA] = v.length - 1; } out.push(row); });
    sh.getRange(1, 1, v.length, h.length).setNumberFormat('@').setValues(v.map(function(r){ return r.map(String); }));
    bust_();
    return {ok:true, h:h, rows:out.map(function(r){ return r.map(String); })};
  } finally { lock.releaseLock(); }
};
// Lưu nguyên 1 chứng từ nhiều dòng (đơn mua): thay toàn bộ dòng cùng số chứng từ
// Ghi đè cả bảng một cách an toàn: ghi dòng mới TRƯỚC, xoá phần thừa SAU (không để bảng trống giữa chừng), kiểm lại số dòng,
// nếu lỗi thì trả bản cũ về chỗ cũ rồi báo lỗi. cu = các dòng dữ liệu cũ (không gồm dòng tiêu đề), all = toàn bộ dòng mới.
function ghiThay_(sh, h, cu, all){
  var w = h.length, nCu = cu.length;
  try{
    if(all.length) sh.getRange(2, 1, all.length, w).setValues(all);
    if(nCu > all.length) sh.getRange(2 + all.length, 1, nCu - all.length, w).clearContent();
    SpreadsheetApp.flush();
    var lr = sh.getLastRow();
    if(all.length ? lr !== all.length + 1 : lr > 1) throw new Error('ghi xong nhưng số dòng không khớp (' + Math.max(lr - 1, 0) + ' thay vì ' + all.length + ')');
  }catch(e){
    try{
      if(nCu) sh.getRange(2, 1, nCu, w).setValues(cu);
      var thua = sh.getLastRow() - 1 - nCu; if(thua > 0) sh.getRange(2 + nCu, 1, thua, w).clearContent();
      SpreadsheetApp.flush();
    }catch(e2){}
    throw new Error('Không lưu được nên đã giữ nguyên dữ liệu cũ (' + e.message + '). Anh/chị thử lại sau ít phút.');
  }
}
var NHOM = {DON_MUA:'SO_DON', DON_BAN:'SO_DON', DON_MUA_GIAO:'SO_DON'};
SRV.luuNhom = function(table, so, objs){
  var col = NHOM[table]; if(!col) throw new Error('Bảng không hợp lệ.');
  var meN = can_(table, objs && objs.length ? 'Sửa' : 'Xoá'), anG = cotAn_(meN, table);
  var lock = lock_(), tz = tz_();
  try{
    var sh = ss_().getSheetByName(table), v = sh.getDataRange().getValues(), h = v[0], j = h.indexOf(col);
    var keep = v.slice(1).filter(function(r){ return r.join('') !== '' && String(r[j]) !== String(so); });
    if(table === 'DON_MUA'){ // giữ các cột app không gửi lên (nhà máy, dung sai, phụ lục…) theo dòng cũ cùng mã hàng
      var cu = {}; v.slice(1).forEach(function(r){ if(String(r[j]) === String(so)) cu[String(r[h.indexOf('MA_HANG')])] = r; });
      (objs || []).forEach(function(o){ var r = cu[String(o.MA_HANG)] || v.slice(1).filter(function(x){ return String(x[j]) === String(so); })[0]; if(!r) return; h.forEach(function(c, k){ if(o[c] === undefined && ['NHA_MAY','NHOM_HANG','DUNG_SAI','PHU_LUC','NHAN_HANG','VAN_DE','SO_PO_GOC','NGUON'].indexOf(c) >= 0) o[c] = cell_(r[k], tz); }); });
    }
    if(anG.length){ // người không được xem giá: lấy lại giá cũ theo ID / mã hàng
      var cuG = {}, iID = h.indexOf('ID'), iMH = h.indexOf('MA_HANG'); v.slice(1).forEach(function(r){ if(String(r[j]) !== String(so)) return; if(iID >= 0) cuG['i' + r[iID]] = r; if(iMH >= 0) cuG['m' + r[iMH]] = r; });
      (objs || []).forEach(function(o){ var r = cuG['i' + o.ID] || cuG['m' + o.MA_HANG]; anG.forEach(function(c){ var k = h.indexOf(c); if(k >= 0) o[c] = r ? r[k] : ''; }); });
    }
    var add = (objs || []).map(function(o){ return rowOut_(h, o, null); });
    var all = keep.concat(add);
    ghiThay_(sh, h, v.slice(1), all);
    bust_();
    return {ok:true, table:table, h:h, rows:add.map(function(r){ return r.map(function(c){ return cell_(c, tz); }); })};
  } finally { lock.releaseLock(); }
};
// ---------- đơn nghỉ phép: nhân viên gửi -> trưởng bộ phận -> HCNS -> Giám đốc (nghỉ trên 3 ngày) ----------
var NP_GD_TREN = 3, PHEP_NAM = 12;
var NP_TT = {TP:'Chờ trưởng BP duyệt', NS:'Chờ HCNS xác nhận', GD:'Chờ Giám đốc duyệt', OK:'Đã duyệt', KO:'Từ chối', HUY:'Đã huỷ'};
function soNgay_(loai, tu, den){
  if(loai === 'Phép nửa ngày' || /nửa ngày/i.test(String(loai||''))) return 0.5;
  var a = new Date(tu + 'T00:00:00'), b = new Date(den + 'T00:00:00'), n = 0;
  if(isNaN(a) || isNaN(b) || b < a) throw new Error('Ngày nghỉ không hợp lệ: đến ngày phải sau hoặc bằng từ ngày.');
  for(var d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) if(d.getDay() !== 0) n++;
  return n;
}
var NP_LOAI_DON = {'Nghỉ phép':1, 'Đi muộn về sớm':1, 'Công tác':1, 'Làm việc tại nhà':1, 'Tăng ca':1, 'Nghỉ bù':1, 'Nghỉ không lương':1, 'Thôi việc':1};
var NP_GIO_ = {'Đi muộn về sớm':1, 'Tăng ca':1}, NP_MOT_ = {'Đi muộn về sớm':1, 'Tăng ca':1, 'Thôi việc':1};
// 26/12/2026 anh Kỳ duyệt: sửa một lần 22 đơn Phép năm đã duyệt, nghỉ trong ngày ≤ 4,5 giờ làm nhưng ERP cũ tính 1 ngày → 0,5; chỉ sửa đơn còn ghi 1 ngày, ghi nhật ký từng đơn
var NP_SUA_NUA_ = ['NP0172','NP0186','NP0187','NP0191','NP0195','NP0211','NP0212','NP0216','NP0224','NP0238','NP0239','NP0241','NP0242','NP0246','NP0247','NP0262','NP0264','NP0269','NP0284','NP0287','NP0288','NP0289'];
function npSuaNuaNgay_(){ var S = npSheet_(), h = S.h, iS = h.indexOf('SO_DON'), iN = h.indexOf('SO_NGAY'), iT = h.indexOf('TRANG_THAI'), nk = [];
  if(iS < 0 || iN < 0) return;
  for(var r = 1; r < S.v.length; r++){ var so = String(S.v[r][iS]);
    if(NP_SUA_NUA_.indexOf(so) < 0 || Number(S.v[r][iN]) !== 1 || String(S.v[r][iT]) !== 'Đã duyệt') continue;
    S.sh.getRange(r + 1, iN + 1).setValue(0.5);
    nk.push({nguoi:'Trợ lý ERP (anh Kỳ duyệt 26/12)', tk:'he-thong', vt:'Hệ thống', hd:'Sửa', ph:'ns', bang:'Đơn từ', dt:so, mt:'SO_NGAY: 1 → 0.5 (nghỉ trong ngày ≤ 4,5 giờ làm, ERP cũ tính sai 1 ngày)'}); }
  if(nk.length) try{ nkGhi_(nk); }catch(e){}
}
function npNuaNgay_(a, b){ var m = /^(\d{1,2}):(\d{2})/, x = m.exec(a || ''), y = m.exec(b || ''); if(!x || !y) return false; var p = +x[1]*60 + +x[2], q = +y[1]*60 + +y[2]; if(q <= p) return false; var g = q - p - Math.max(0, Math.min(q, 780) - Math.max(p, 720)); return g > 0 && g <= 270; }
function npGio_(a, b){ var m = /^(\d{1,2}):(\d{2})/, x = m.exec(a), y = m.exec(b); if(!x || !y) return 0; var p = (+y[1]*60 + +y[2]) - (+x[1]*60 + +x[2]); return p > 0 ? Math.round(p / 6) / 10 : 0; }
function npNgayCT_(tu, den){ var a = new Date(tu + 'T00:00:00'), b = new Date(den + 'T00:00:00'); if(isNaN(a) || isNaN(b) || b < a) throw new Error('Ngày không hợp lệ: đến ngày phải sau hoặc bằng từ ngày.'); return Math.round((b - a) / 864e5) + 1; }
// Nội dung tin báo Ban lãnh đạo khi đơn duyệt xong
function npTinBld_(h, r, x, nowS, nowFull){
  var o = {}; h.forEach(function(c, j){ o[c] = r[j]; });
  var n = x.nv.v.filter(function(v){ return String(v[0]) === String(o.MA_NV); })[0], ten = n ? n[col_(x.nv,'HO_TEN')] : o.MA_NV;
  var pbMa = n ? n[col_(x.nv,'MA_PB')] : '', pbR = x.pb.v.filter(function(v){ return v[0] === pbMa; })[0], pbTen = pbR ? (pbR[col_(x.pb,'TEN_PB')] || pbMa) : (pbMa || '');
  var ld = o.LOAI_DON || 'Nghỉ phép';
  var dmy = function(d){ if(Object.prototype.toString.call(d) === '[object Date]' && !isNaN(d)) d = Utilities.formatDate(d, tz_(), 'yyyy-MM-dd'); d = String(d||''); return /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(8,10) + '/' + d.slice(5,7) + '/' + d.slice(0,4) : d; };
  var tg = function(d, g){ return (g ? gioChuan_(g) + ' ' : '') + dmy(d); };
  var gio1 = gioChuan_(o.TU_GIO), gio2 = gioChuan_(o.DEN_GIO);
  var nd = NP_GIO_[ld] ? ld + ' (' + o.LOAI_NGHI + '): ngày ' + dmy(o.TU_NGAY) + ', từ ' + gio1 + ' đến ' + gio2 + (o.SO_GIO ? ' (' + o.SO_GIO + ' giờ)' : '')
    : ld === 'Thôi việc' ? ld + ': làm việc đến hết ngày ' + dmy(o.TU_NGAY)
    : ld === 'Công tác' ? 'Công tác tại ' + o.NOI_DEN + ': từ ' + tg(o.TU_NGAY, o.TU_GIO) + ' đến ' + tg(o.DEN_NGAY, o.DEN_GIO) + ' (' + o.SO_NGAY + ' ngày)'
    : ld + ' (' + o.LOAI_NGHI + '): từ ' + tg(o.TU_NGAY, o.TU_GIO) + ' đến ' + tg(o.DEN_NGAY, o.DEN_GIO) + ' (' + o.SO_NGAY + ' ngày)' + (ld === 'Nghỉ bù' && o.NOI_DEN ? ', bù cho ' + o.NOI_DEN : '');
  var L = ['✅ ĐƠN ĐÃ DUYỆT · ' + o.SO_DON,
    'Nhân viên: ' + ten + ' · Mã NV: ' + o.MA_NV,
    'Phòng ban: ' + (pbTen || '(chưa xếp phòng)'),
    'Nội dung: ' + nd,
    'Lý do: ' + (o.LY_DO || '(không ghi)')];
  if(o.BAN_GIAO) L.push('Bàn giao: ' + o.BAN_GIAO);
  var nguoi = [o.TP_DUYET, o.NS_DUYET, o.GD_DUYET].filter(String).map(function(v){ return String(v).replace(/^[✓✗] /,''); });
  L.push('Người duyệt: ' + (nguoi.join(', ') || o.NGUOI_DUYET || ''));
  L.push('Thời gian duyệt: ' + (nowFull || nowS));
  return L.join('\n');
}
// Đơn duyệt xong: đánh dấu chờ gửi; máy chủ Node (v2/duyet-bao.js) gửi tin vào nhóm chat Quản lý Baliago rồi ghi lại kết quả
function npBaoBld_(h, r, x, nowS, nowFull){ return 'Chờ gửi nhóm ' + (laBawin_(x, String(r[h.indexOf('MA_NV')])) ? 'TRUYỀN THÔNG - BAWIN' : 'Quản lý Baliago') + ' · ' + (nowFull || nowS); }
function npChoGuiNhom_(){
  var S = npSheet_(), h = S.h, j = h.indexOf('BAO_BLD'), t = h.indexOf('TRANG_THAI'), out = [], x = null;
  for(var i = 1; i < S.v.length; i++){
    var bao = String(S.v[i][j] || ''); if(S.v[i][t] !== NP_TT.OK || bao.indexOf('Chờ gửi nhóm') !== 0) continue;
    x = x || {nv:read_('NHAN_VIEN', tz_()), pb:read_('DM_PHONG_BAN', tz_())};
    out.push({so:String(S.v[i][0]), nm:laBawin_(x, String(S.v[i][h.indexOf('MA_NV')])) ? 'Bawin' : 'Bali', text:npTinBld_(h, S.v[i], x, '', bao.split(' · ').pop())});
  }
  return out;
}
function npDaGuiNhom_(so, kq){ var S = npSheet_(), j = S.h.indexOf('BAO_BLD'); for(var i = 1; i < S.v.length; i++) if(String(S.v[i][0]) === String(so)){ S.sh.getRange(i+1, j+1).setValue(kq); bust_(); return; } }
// Đơn mua duyệt xong: bắn thông tin vào nhóm Mua hàng (người nhận Zalo có mã POD)
function poBaoMua_(doiTuong, nguoiGui, ykien, nowS){
  try{
    if(!zTok_()) return 'Chưa báo: bot Zalo chưa có token · ' + nowS;
    var tz = tz_(), D = read_('DON_MUA', tz), c = function(n){ return D.h.indexOf(n); };
    var rs = D.v.filter(function(r){ return String(r[c('SO_DON')]) === String(doiTuong); });
    var ncc = rs.length ? String(rs[0][c('MA_DOI_TAC')] || '') : '', T = read_('DM_DOI_TAC', tz), tn = T.h.indexOf('TEN_DOI_TAC');
    var dt = T.v.filter(function(r){ return String(r[0]) === ncc; })[0], tong = 0;
    rs.forEach(function(r){ tong += (+r[c('SL_DAT')] || 0) * (+r[c('DON_GIA')] || 0); });
    var L = ['✅ ĐƠN MUA ĐÃ ĐƯỢC DUYỆT · ' + doiTuong, 'NCC: ' + (dt && tn >= 0 ? dt[tn] : ncc) + (rs.length ? ' · ' + rs.length + ' dòng hàng' : ''),
      'Giá trị: ' + Math.round(tong).toLocaleString('en-US') + ' đ' + (rs.length && c('NGAY_GIAO') >= 0 && rs[0][c('NGAY_GIAO')] ? ' · Giao: ' + String(cell_(rs[0][c('NGAY_GIAO')], tz)).slice(0,10) : ''),
      'Người gửi duyệt: ' + (nguoiGui || '')];
    if(ykien) L.push('Ý kiến: ' + ykien);
    L.push('Mua hàng tiến hành đặt hàng với NCC.');
    var ds = zNhanDs_().v.filter(function(v){ return v.TRANG_THAI === 'Đang nhận' && /(^|[,; ])POD([,; ]|$)/i.test(String(v.BAO_CAO||'')); });
    if(!ds.length) return 'Chưa báo: chưa chọn nhóm nhận thông báo đơn mua ở Bot Zalo · ' + nowS;
    var ok = ds.filter(function(v){ return zGui_(String(v.CHAT_ID), L.join('\n')); }).map(function(v){ return v.TEN || v.CHAT_ID; });
    zLog_('Báo đơn mua ' + doiTuong + ' cho ' + ok.join(', '));
    return ok.length ? 'Đã báo Zalo: ' + ok.join(', ') + ' · ' + nowS : 'Gửi Zalo lỗi · ' + nowS;
  }catch(e){ return 'Gửi Zalo lỗi: ' + e.message + ' · ' + nowS; }
}
function npCtx_(){
  var tz = tz_(), me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.');
  return {me:me, tz:tz, nv:read_('NHAN_VIEN', tz), pb:read_('DM_PHONG_BAN', tz)};
}
// 28/12/2026 quy trình đơn từ nhà máy Bawin (Phương HCNS Bawin đề xuất): khối sản xuất Công nhân → Trưởng BP tại Bawin → HCNS → Ban lãnh đạo;
// khối văn phòng và trưởng BP: Nhân viên → HCNS → Ban lãnh đạo. Trưởng BP tại Bawin ghi ở cột TRUONG_BAWIN của danh mục phòng ban (trống = bỏ qua bước trưởng BP).
function laBawin_(x, maNV){ var n = x.nv.v.filter(function(r){ return String(r[0]) === String(maNV); })[0]; return !!n && String(n[col_(x.nv,'NHA_MAY')] || '') === 'Bawin'; }
function npTruong_(x, maNV){
  if(!laBawin_(x, maNV)) return truongCua_(x, maNV);
  var n = x.nv.v.filter(function(r){ return String(r[0]) === String(maNV); })[0], p = x.pb.v.filter(function(r){ return r[0] === n[col_(x.nv,'MA_PB')]; })[0];
  if(!p || String(p[col_(x.pb,'KHOI')] || 'Văn phòng') === 'Văn phòng') return '';
  return String(p[col_(x.pb,'TRUONG_BAWIN')] || '');
}
var NP_BAWIN_TB_ = {CHIET_1:'00018', TEM_DATE:'00010', CO_DIEN_KI_THUAT_CHUYEN:'00104'}; // tổ trưởng Bawin theo chức vụ trong hồ sơ, chỉ ghi vào ô còn trống
function npBawinChuyen_(){
  var ss = ss_(), sp = ss.getSheetByName('DM_PHONG_BAN');
  if(sp){ var pv = sp.getDataRange().getValues(), j = pv[0].indexOf('TRUONG_BAWIN'); if(j >= 0) for(var i = 1; i < pv.length; i++) if(NP_BAWIN_TB_[pv[i][0]] && !String(pv[i][j] || '')) sp.getRange(i + 1, j + 1).setValue(NP_BAWIN_TB_[pv[i][0]]); }
  bust_();
  var tz = tz_(), x = {nv:read_('NHAN_VIEN', tz), pb:read_('DM_PHONG_BAN', tz)}, S = npSheet_(), h = S.h, iT = h.indexOf('TRANG_THAI'), iM = h.indexOf('MA_NV'), nk = [];
  for(var r = 1; r < S.v.length; r++){ var m = String(S.v[r][iM]);
    if(S.v[r][iT] !== NP_TT.TP || !laBawin_(x, m) || npTruong_(x, m)) continue;
    S.sh.getRange(r + 1, iT + 1).setValue(NP_TT.NS);
    nk.push({nguoi:'Trợ lý ERP', tk:'he-thong', vt:'Hệ thống', hd:'Sửa', ph:'ns', bang:'Đơn từ', dt:String(S.v[r][0]), mt:'TRANG_THAI: Chờ trưởng BP duyệt → Chờ HCNS xác nhận (quy trình đơn từ Bawin: văn phòng không qua trưởng BP)'}); }
  if(nk.length){ bust_(); try{ nkGhi_(nk); }catch(e){} }
}
function truongCua_(x, maNV){
  var n = x.nv.v.filter(function(r){ return String(r[0]) === maNV; })[0]; if(!n) return '';
  var p = x.pb.v.filter(function(r){ return r[0] === n[col_(x.nv,'MA_PB')]; })[0];
  return p ? String(p[col_(x.pb,'TRUONG_PB')] || '') : '';
}
// Giờ trong đơn (TU_GIO, DEN_GIO) luôn lấy theo chữ hiển thị trên ô (HH:MM), không dùng giá trị Date của Sheets vì lệch múi giờ (13:00 thành 04:12)
function gioChuan_(t){ var m = /(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?/.exec(String(t == null ? '' : t)); if(!m) return String(t == null ? '' : t); var g = +m[1]; if(m[3]){ var pm = /p/i.test(m[3]); if(pm && g < 12) g += 12; if(!pm && g === 12) g = 0; } return ('0' + g).slice(-2) + ':' + m[2]; }
function gioNghiSua_(sh, h, v){
  ['TU_GIO','DEN_GIO'].forEach(function(c){
    var k = h.indexOf(c); if(k < 0 || v.length < 2) return;
    var d = sh.getRange(2, k + 1, v.length - 1, 1).getDisplayValues();
    for(var i = 1; i < v.length; i++){ v[i][k] = d[i-1][0] === '' ? '' : gioChuan_(d[i-1][0]); }
  });
}
function npSheet_(){ var sh = ss_().getSheetByName('NGHI_PHEP'), v = sh.getDataRange().getValues(); gioNghiSua_(sh, v[0], v); return {sh:sh, h:v[0], v:v}; }
function npOut_(S, i){ var tz = tz_(); return {ok:true, table:'NGHI_PHEP', h:S.h, row:S.v[i].map(function(c){ return cell_(c, tz); })}; }
SRV.guiDonNghi = function(o){
  var x = npCtx_(), me = x.me, maNV = String(o.MA_NV || me.manv || '');
  if(!maNV) throw new Error('Tài khoản chưa gắn mã nhân viên.');
  var tp = npTruong_(x, maNV);
  var hoNguoiKhac = maNV !== me.manv;
  if(hoNguoiKhac && !(me.admin || CAP[me.quyen.ns] >= 2 || (tp && tp === me.manv))) throw new Error('Anh/chị chỉ lập hộ đơn cho người trong phòng mình.');
  var ld = NP_LOAI_DON[o.LOAI_DON] ? o.LOAI_DON : 'Nghỉ phép';
  if(!o.LOAI_NGHI) throw new Error(ld === 'Nghỉ phép' ? 'Chọn loại nghỉ.' : 'Chọn hình thức.');
  var tu = String(o.TU_NGAY || ''), den = (o.LOAI_NGHI === 'Phép nửa ngày' || /nửa ngày/i.test(String(o.LOAI_NGHI)) || NP_MOT_[ld]) ? tu : String(o.DEN_NGAY || tu);
  var tg = String(o.TU_GIO || ''), dg = String(o.DEN_GIO || ''), sg = npGio_(tg, dg);
  if(NP_GIO_[ld] && !sg) throw new Error('Nhập giờ: đến giờ phải sau từ giờ.');
  if(ld === 'Thôi việc' && !String(o.BAN_GIAO||'').trim()) throw new Error('Đơn thôi việc phải ghi người nhận bàn giao.');
  if(ld === 'Công tác' && !String(o.NOI_DEN||'').trim()) throw new Error('Nhập nơi đi công tác.');
  var n = NP_MOT_[ld] ? 0 : ld === 'Công tác' ? npNgayCT_(tu, den) : soNgay_(o.LOAI_NGHI, tu, den);
  if(!NP_MOT_[ld] && ld !== 'Công tác' && !n) throw new Error('Khoảng ngày chọn chỉ có Chủ nhật.');
  if(n === 1 && tu === den && ld !== 'Công tác' && npNuaNgay_(tg, dg)) n = 0.5; // nghỉ trong 1 ngày có giờ, tối đa 4,5 giờ làm (trừ nghỉ trưa 12:00–13:00) = nửa ngày
  var tt = (!tp || tp === maNV || (hoNguoiKhac && tp === me.manv)) ? NP_TT.NS : NP_TT.TP;
  var lock = lock_();
  try{
    var S = npSheet_(), h = S.h, max = 0;
    S.v.slice(1).forEach(function(r){ var m = /^NP(\d+)$/.exec(String(r[0])); if(m) max = Math.max(max, Number(m[1])); });
    var so = 'NP' + ('0000' + (max + 1)).slice(-4), nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    var obj = {SO_DON:so, NGAY_TAO:nowS.slice(0,10), MA_NV:maNV, LOAI_NGHI:o.LOAI_NGHI, TU_NGAY:tu, DEN_NGAY:den, SO_NGAY:n, LY_DO:String(o.LY_DO||''), NGUON:'App', TRANG_THAI:tt, NGUOI_DUYET:'', NGUOI_GUI:me.ten + ' · ' + nowS, BAN_GIAO:String(o.BAN_GIAO||''), LOAI_DON:ld, TU_GIO:tg, DEN_GIO:dg, SO_GIO:sg || '', NOI_DEN:String(o.NOI_DEN||'')};
    if(tt === NP_TT.NS && tp && hoNguoiKhac && tp === me.manv){ obj.TP_DUYET = me.ten + ' (lập hộ)'; obj.TP_LUC = nowS; }
    var row = rowOut_(h, obj, null);
    var rn = S.sh.getLastRow() + 1;
    ['TU_GIO','DEN_GIO'].forEach(function(c){ var k = h.indexOf(c); if(k >= 0) S.sh.getRange(rn, k + 1).setNumberFormat('@'); });
    S.sh.getRange(rn, 1, 1, h.length).setValues([row]); S.v.push(row);
    bust_();
    return npOut_(S, S.v.length - 1);
  } finally { lock.releaseLock(); }
};
SRV.duyetDon = function(so, dongY, yKien){
  var x = npCtx_(), me = x.me, lock = lock_();
  try{
    var S = npSheet_(), h = S.h, i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === String(so)){ i = k; break; }
    if(i < 0) throw new Error('Không thấy đơn ' + so);
    var r = S.v[i], C = function(n){ return h.indexOf(n); }, tt = r[C('TRANG_THAI')], maNV = String(r[C('MA_NV')]);
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm'), nowFull = Utilities.formatDate(new Date(), x.tz, 'dd/MM/yyyy HH:mm:ss'), tp = npTruong_(x, maNV), ns = CAP[me.quyen.ns] >= 2;
    var buoc = tt === NP_TT.TP ? 'TP' : (tt === NP_TT.NS || tt === 'Chờ duyệt') ? 'NS' : tt === NP_TT.GD ? 'GD' : '';
    if(!buoc) throw new Error('Đơn ' + so + ' đã xử lý xong (' + tt + ').');
    var duoc = buoc === 'TP' ? (me.admin || (tp && tp === me.manv)) : buoc === 'NS' ? (me.admin || ns) : me.admin;
    if(!duoc) throw new Error('Bước này không phải của anh/chị.');
    var set = function(n, v){ var j = C(n); if(j >= 0) r[j] = v; };
    set(buoc + '_DUYET', (dongY ? '✓ ' : '✗ ') + me.ten); set(buoc + '_LUC', nowS);
    if(yKien) set('Y_KIEN', (r[C('Y_KIEN')] ? r[C('Y_KIEN')] + ' | ' : '') + me.ten + ': ' + yKien);
    var sn = Number(r[C('SO_NGAY')]) || 0, laTP = isTruong_(x.pb, maNV);
    var moi = !dongY ? NP_TT.KO : buoc === 'TP' ? NP_TT.NS : buoc === 'NS' ? ((sn > NP_GD_TREN || laTP || String(r[C('LOAI_DON')]) === 'Thôi việc' || laBawin_(x, maNV)) && !me.admin ? NP_TT.GD : NP_TT.OK) : NP_TT.OK;
    set('TRANG_THAI', moi); if(moi === NP_TT.OK || moi === NP_TT.KO) set('NGUOI_DUYET', me.ten);
    if(moi === NP_TT.OK) set('BAO_BLD', npBaoBld_(h, r, x, nowS, nowFull));
    ['TU_GIO','DEN_GIO'].forEach(function(c){ var k = C(c); if(k >= 0) S.sh.getRange(i+1, k+1).setNumberFormat('@'); });
    S.sh.getRange(i+1, 1, 1, h.length).setValues([r]);
    bust_();
    return npOut_(S, i);
  } finally { lock.releaseLock(); }
};
SRV.huyDon = function(so){
  var x = npCtx_(), me = x.me, lock = lock_();
  try{
    var S = npSheet_(), h = S.h, i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === String(so)){ i = k; break; }
    if(i < 0) throw new Error('Không thấy đơn ' + so);
    var r = S.v[i], ns = CAP[me.quyen.ns] >= 2; if(String(r[h.indexOf('MA_NV')]) !== me.manv && !me.admin && !ns) throw new Error('Chỉ người xin nghỉ được huỷ đơn.');
    if(r[h.indexOf('TRANG_THAI')] === NP_TT.OK && !me.admin && !ns) throw new Error('Đơn đã duyệt xong, nhờ HCNS huỷ.');
    if(String(r[h.indexOf('MA_NV')]) !== me.manv && h.indexOf('Y_KIEN') >= 0) r[h.indexOf('Y_KIEN')] = (r[h.indexOf('Y_KIEN')] ? r[h.indexOf('Y_KIEN')] + ' | ' : '') + me.ten + ': thu hồi (huỷ) đơn lúc ' + Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    r[h.indexOf('TRANG_THAI')] = NP_TT.HUY; S.sh.getRange(i+1, 1, 1, h.length).setValues([r]);
    bust_();
    return npOut_(S, i);
  } finally { lock.releaseLock(); }
};
// Rút lại duyệt: người vừa duyệt một bước được rút lại khi bước sau chưa ai duyệt (duyệt nhầm), đơn quay về bước của mình để duyệt hoặc từ chối lại.
SRV.rutDuyetDon = function(so){
  var x = npCtx_(), me = x.me, lock = lock_();
  try{
    var S = npSheet_(), h = S.h, i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === String(so)){ i = k; break; }
    if(i < 0) throw new Error('Không thấy đơn ' + so);
    var r = S.v[i], C = function(n){ return h.indexOf(n); }, g = function(n){ return String(r[C(n)] || ''); }, tt = r[C('TRANG_THAI')];
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    if(tt === NP_TT.OK || tt === NP_TT.KO){
      // Đơn đã xong (duyệt hoặc từ chối nhầm): chỉ HCNS (quyền Nhân sự từ Sửa) hoặc admin sửa lại; đơn quay về bước HCNS (từ chối ở bước trưởng BP thì về bước trưởng BP).
      if(!me.admin && !(CAP[me.quyen.ns] >= 2)) throw new Error('Đơn đã xong, chỉ HCNS sửa lại được.');
      var ve = tt === NP_TT.KO && g('TP_DUYET').indexOf('✗ ') === 0 ? 'TP' : 'NS';
      (ve === 'TP' ? ['TP','NS','GD'] : ['NS','GD']).forEach(function(b){ if(C(b + '_DUYET') >= 0) r[C(b + '_DUYET')] = ''; if(C(b + '_LUC') >= 0) r[C(b + '_LUC')] = ''; });
      r[C('TRANG_THAI')] = NP_TT[ve]; if(C('NGUOI_DUYET') >= 0) r[C('NGUOI_DUYET')] = ''; if(C('BAO_BLD') >= 0) r[C('BAO_BLD')] = '';
      if(C('Y_KIEN') >= 0) r[C('Y_KIEN')] = (r[C('Y_KIEN')] ? r[C('Y_KIEN')] + ' | ' : '') + me.ten + ': sửa lại đơn đã ' + (tt === NP_TT.OK ? 'duyệt' : 'từ chối') + ' lúc ' + nowS;
      ['TU_GIO','DEN_GIO'].forEach(function(c){ var k = C(c); if(k >= 0) S.sh.getRange(i+1, k+1).setNumberFormat('@'); });
      S.sh.getRange(i+1, 1, 1, h.length).setValues([r]);
      bust_();
      return npOut_(S, i);
    }
    var cu = tt === NP_TT.NS ? 'TP' : tt === NP_TT.GD ? 'NS' : '', sau = cu === 'TP' ? 'NS' : 'GD';
    if(!cu || g(cu + '_DUYET').indexOf('✓ ') !== 0 || g(sau + '_DUYET')) throw new Error('Đơn ' + so + ' không rút lại được: chỉ rút lại khi bước sau chưa duyệt.');
    var duoc = me.admin || (cu === 'TP' ? npTruong_(x, String(r[C('MA_NV')])) === me.manv : CAP[me.quyen.ns] >= 2);
    if(!duoc) throw new Error('Chỉ người đã duyệt bước này mới rút lại được.');
    r[C(cu + '_DUYET')] = ''; r[C(cu + '_LUC')] = ''; r[C('TRANG_THAI')] = NP_TT[cu];
    if(C('Y_KIEN') >= 0) r[C('Y_KIEN')] = (r[C('Y_KIEN')] ? r[C('Y_KIEN')] + ' | ' : '') + me.ten + ': rút lại duyệt lúc ' + nowS;
    ['TU_GIO','DEN_GIO'].forEach(function(c){ var k = C(c); if(k >= 0) S.sh.getRange(i+1, k+1).setNumberFormat('@'); });
    S.sh.getRange(i+1, 1, 1, h.length).setValues([r]);
    bust_();
    return npOut_(S, i);
  } finally { lock.releaseLock(); }
};
// ---------- DUYỆT PHIẾU: đơn mua, đơn bán, phiếu xuất kho (gửi -> Trưởng phòng -> Ban giám đốc) ----------
var DUYET_TT = {TP:'Chờ TP duyệt', GD:'Chờ BGĐ duyệt', OK:'Đã duyệt', KO:'Từ chối', XL:'Chờ xem lại'};
var DUYET_LOAI = {po:'Đơn mua', db:'Đơn bán', px:'Phiếu xuất kho', sp:'Sửa phiếu kho', hp:'Huỷ phiếu kho'};
var DUYET_BANG = {po:'DON_MUA', db:'DON_BAN', px:'PHIEU', sp:'PHIEU', hp:'PHIEU'};
function duyetCtx_(){
  var tz = tz_(), me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.');
  return {me:me, tz:tz, nv:read_('NHAN_VIEN', tz), pb:read_('DM_PHONG_BAN', tz)};
}
function laBGD_(me){ return !!(me.admin || /giám đốc|ban giám đốc|ban lãnh đạo|sếp|bgđ|bgd/i.test(String(me.vaitro||''))); }
function maPbCua_(x, maNV){ var n = x.nv.v.filter(function(r){ return String(r[0]) === String(maNV); })[0]; return n ? String(n[col_(x.nv,'MA_PB')] || '') : ''; }
function duyetSheet_(){ var ss = ss_(), sh = ss.getSheetByName('DUYET'); if(!sh){ sh = ss.insertSheet('DUYET'); sh.getRange(1, 1, 1, BANG_MOI.DUYET.length).setValues([BANG_MOI.DUYET]).setFontWeight('bold').setBackground('#FDE7C2'); sh.setFrozenRows(1); } var v = sh.getDataRange().getValues(); return {sh:sh, h:v[0], v:v}; }
function duyetOut_(S, i){ var tz = tz_(); return {ok:true, table:'DUYET', h:S.h, row:S.v[i].map(function(c){ return cell_(c, tz); })}; }
SRV.guiDuyet = function(loai, doiTuong, tieuDe){
  if(!DUYET_LOAI[loai]) throw new Error('Loại phiếu không hợp lệ.');
  var me = can_(DUYET_BANG[loai], 'Sửa'); // phải có quyền sửa phân hệ tương ứng
  var x = duyetCtx_(); me = x.me;
  if(!doiTuong) throw new Error('Thiếu số phiếu.');
  var maNV = String(me.manv || ''), maPB = maNV ? maPbCua_(x, maNV) : '';
  var tp = maNV ? npTruong_(x, maNV) : ''; // Bawin: trưởng BP tại Bawin, không có thì lên thẳng BGĐ
  var lock = lock_();
  try{
    var S = duyetSheet_(), h = S.h, key = loai + ':' + doiTuong, C = function(n){ return h.indexOf(n); };
    var i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === key){ i = k; break; }
    if(i >= 0){ var tt0 = S.v[i][C('TRANG_THAI')]; if(tt0 === DUYET_TT.TP || tt0 === DUYET_TT.GD) throw new Error('Phiếu đang chờ duyệt (' + tt0 + ').'); if(tt0 === DUYET_TT.OK) throw new Error('Phiếu đã được duyệt.'); }
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    // Người gửi là trưởng phòng / BGĐ hoặc không xác định được trưởng phòng -> bỏ qua cấp TP, lên thẳng BGĐ
    var boQuaTP = (!tp || tp === maNV || laBGD_(me));
    var o = {ID:key, LOAI:loai, DOI_TUONG:String(doiTuong), TIEU_DE:String(tieuDe||DUYET_LOAI[loai]+' '+doiTuong), TRANG_THAI:(boQuaTP?DUYET_TT.GD:DUYET_TT.TP),
      NGUOI_GUI:me.ten + ' · ' + nowS, MA_NV_GUI:maNV, MA_PB:maPB, LUC_GUI:nowS,
      TP_DUYET:(boQuaTP && tp === maNV ? '✓ ' + me.ten + ' (trưởng phòng gửi)' : ''), TP_LUC:(boQuaTP && tp === maNV ? nowS : ''), GD_DUYET:'', GD_LUC:'', Y_KIEN:''};
    var row = rowOut_(h, o, i >= 0 ? S.v[i] : null);
    if(i >= 0) S.sh.getRange(i+1, 1, 1, h.length).setValues([row]); else { S.sh.appendRow(row); i = S.v.length; }
    S.v[i] = row; bust_();
    return duyetOut_(S, i);
  } finally { lock.releaseLock(); }
};
SRV.duyetDoc = function(loai, doiTuong, dongY, yKien){
  if(!DUYET_LOAI[loai]) throw new Error('Loại phiếu không hợp lệ.');
  var x = duyetCtx_(), me = x.me, lock = lock_();
  try{
    var S = duyetSheet_(), h = S.h, key = loai + ':' + doiTuong, C = function(n){ return h.indexOf(n); };
    var i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === key){ i = k; break; }
    if(i < 0) throw new Error('Phiếu chưa được gửi duyệt.');
    var r = S.v[i], tt = r[C('TRANG_THAI')], maNVgui = String(r[C('MA_NV_GUI')]||''), maPB = String(r[C('MA_PB')]||'');
    var buoc = tt === DUYET_TT.TP ? 'TP' : tt === DUYET_TT.GD ? 'GD' : '';
    if(!buoc) throw new Error('Phiếu đã xử lý xong (' + tt + ').');
    var tp = maNVgui ? npTruong_(x, maNVgui) : ''; // Bawin: trưởng BP tại Bawin (TRUONG_BAWIN), không có thì lên thẳng BGĐ
    var laTP = !!(me.manv && ((tp && tp === me.manv) || (!laBawin_(x, maNVgui) && maPB && x.pb.v.some(function(p){ return String(p[0]) === maPB && String(p[col_(x.pb,'TRUONG_PB')]) === String(me.manv); }))));
    var duoc = buoc === 'TP' ? (me.admin || laBGD_(me) || laTP) : (me.admin || laBGD_(me));
    if(!duoc) throw new Error('Bước này không phải của anh/chị duyệt.');
    var phKq = null; if(dongY && buoc === 'GD' && (loai === 'sp' || loai === 'hp')) phKq = phApDung_(me, x.tz, loai, doiTuong, r[C('NOI_DUNG')], r[C('NGUOI_GUI')]);
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm'), set = function(n, v){ var j = C(n); if(j >= 0) r[j] = v; };
    set(buoc + '_DUYET', (dongY ? '✓ ' : '✗ ') + me.ten); set(buoc + '_LUC', nowS);
    if(yKien) set('Y_KIEN', (r[C('Y_KIEN')] ? r[C('Y_KIEN')] + ' | ' : '') + me.ten + ': ' + yKien);
    set('TRANG_THAI', !dongY ? DUYET_TT.KO : buoc === 'TP' ? DUYET_TT.GD : DUYET_TT.OK);
    S.sh.getRange(i+1, 1, 1, h.length).setValues([r]); bust_();
    var out = duyetOut_(S, i); if(phKq) out.t = phKq.t;
    if(dongY && buoc === 'GD' && loai === 'po'){ try{ var bao = poBaoMua_(doiTuong, String(r[C('NGUOI_GUI')]||''), yKien, nowS); out.zalo = bao; }catch(e){} }
    return out;
  } finally { lock.releaseLock(); }
};
SRV.huyDuyet = function(loai, doiTuong){
  var x = duyetCtx_(), me = x.me, lock = lock_();
  try{
    var S = duyetSheet_(), h = S.h, key = loai + ':' + doiTuong, C = function(n){ return h.indexOf(n); };
    var i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === key){ i = k; break; }
    if(i < 0) throw new Error('Không thấy phiếu.');
    var r = S.v[i], tt = r[C('TRANG_THAI')];
    if(tt === DUYET_TT.OK) throw new Error('Phiếu đã duyệt xong, không thu hồi được.');
    if(String(r[C('MA_NV_GUI')]) !== String(me.manv) && !me.admin && !laBGD_(me)) throw new Error('Chỉ người gửi hoặc BGĐ thu hồi được.');
    S.sh.deleteRow(i+1); bust_();
    return {ok:true, table:'DUYET', xoa:key};
  } finally { lock.releaseLock(); }
};
// Ai được xem/duyệt/trả lại phiếu ở bước hiện tại
function duyetQuyen_(x, r, C){
  var me = x.me, tt = r[C('TRANG_THAI')], maNVgui = String(r[C('MA_NV_GUI')]||''), maPB = String(r[C('MA_PB')]||''), traCho = String(r[C('TRA_LAI_CHO')]||'');
  var tp = maNVgui ? npTruong_(x, maNVgui) : ''; // Bawin: trưởng BP tại Bawin (TRUONG_BAWIN), không có thì lên thẳng BGĐ
  var laTP = !!(me.manv && ((tp && tp === me.manv) || (!laBawin_(x, maNVgui) && maPB && x.pb.v.some(function(p){ return String(p[0]) === maPB && String(p[col_(x.pb,'TRUONG_PB')]) === String(me.manv); }))));
  var laNguoiXL = !!(me.manv && traCho && traCho === String(me.manv));
  var duyet = tt === DUYET_TT.TP ? (me.admin || laBGD_(me) || laTP) : tt === DUYET_TT.GD ? (me.admin || laBGD_(me)) : false;
  return {duyet:duyet, xemLai:(tt===DUYET_TT.XL && (laNguoiXL || me.admin)), lanh:(duyet||laNguoiXL||me.admin||laBGD_(me) || String(me.manv)===maNVgui)};
}
// Ghi ý kiến / giải trình trước khi duyệt, không đổi trạng thái
SRV.duyetComment = function(loai, doiTuong, text){
  if(!DUYET_LOAI[loai]) throw new Error('Loại phiếu không hợp lệ.');
  text = String(text||'').trim(); if(!text) throw new Error('Chưa nhập nội dung.');
  var x = duyetCtx_(), me = x.me, lock = lock_();
  try{
    var S = duyetSheet_(), h = S.h, key = loai + ':' + doiTuong, C = function(n){ return h.indexOf(n); };
    var i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === key){ i = k; break; }
    if(i < 0) throw new Error('Phiếu chưa được gửi duyệt.');
    var r = S.v[i], j = C('Y_KIEN');
    r[j] = (r[j] ? r[j] + ' | ' : '') + me.ten + ': ' + text;
    S.sh.getRange(i+1, 1, 1, h.length).setValues([r]); bust_();
    return duyetOut_(S, i);
  } finally { lock.releaseLock(); }
};
// Gửi trả lại cho người gửi hoặc một người bất kỳ để kiểm/duyệt lại trước khi lên cấp trên
SRV.traLai = function(loai, doiTuong, maNVnhan, ghiChu){
  if(!DUYET_LOAI[loai]) throw new Error('Loại phiếu không hợp lệ.');
  var x = duyetCtx_(), me = x.me, lock = lock_();
  try{
    var S = duyetSheet_(), h = S.h, key = loai + ':' + doiTuong, C = function(n){ return h.indexOf(n); }, set = function(n,v){ var j=C(n); if(j>=0) r[j]=v; };
    var i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === key){ i = k; break; }
    if(i < 0) throw new Error('Phiếu chưa được gửi duyệt.');
    var r = S.v[i], tt = r[C('TRANG_THAI')];
    var buoc = tt === DUYET_TT.TP ? 'TP' : tt === DUYET_TT.GD ? 'GD' : '';
    if(!buoc) throw new Error('Phiếu không ở bước đang chờ duyệt (' + tt + ').');
    if(!duyetQuyen_(x, r, C).duyet) throw new Error('Bước này không phải của anh/chị xử lý.');
    var nhan = String(maNVnhan || r[C('MA_NV_GUI')] || '').trim();
    if(!nhan) throw new Error('Chưa chọn người nhận lại phiếu.');
    var nv = x.nv.v.filter(function(z){ return String(z[0]) === nhan; })[0];
    if(!nv) throw new Error('Không thấy nhân viên nhận lại.');
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    set('TRANG_THAI', DUYET_TT.XL); set('TRA_LAI_CHO', nhan); set('TRA_LAI_BUOC', buoc);
    var note = me.ten + ' gửi trả lại cho ' + String(nv[col_(x.nv,'HO_TEN')]||nhan) + (ghiChu ? ': ' + ghiChu : '');
    set('Y_KIEN', (r[C('Y_KIEN')] ? r[C('Y_KIEN')] + ' | ' : '') + note);
    S.sh.getRange(i+1, 1, 1, h.length).setValues([r]); bust_();
    return duyetOut_(S, i);
  } finally { lock.releaseLock(); }
};
// Người nhận lại gửi lại lên đúng bước đang dở
SRV.guiLaiDuyet = function(loai, doiTuong, ghiChu){
  if(!DUYET_LOAI[loai]) throw new Error('Loại phiếu không hợp lệ.');
  var x = duyetCtx_(), me = x.me, lock = lock_();
  try{
    var S = duyetSheet_(), h = S.h, key = loai + ':' + doiTuong, C = function(n){ return h.indexOf(n); }, set = function(n,v){ var j=C(n); if(j>=0) r[j]=v; };
    var i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === key){ i = k; break; }
    if(i < 0) throw new Error('Không thấy phiếu.');
    var r = S.v[i], tt = r[C('TRANG_THAI')], traCho = String(r[C('TRA_LAI_CHO')]||'');
    if(tt !== DUYET_TT.XL) throw new Error('Phiếu không ở trạng thái chờ xem lại.');
    if(!me.admin && !laBGD_(me) && traCho && traCho !== String(me.manv)) throw new Error('Phiếu này được trả cho người khác xem lại.');
    var buoc = String(r[C('TRA_LAI_BUOC')]||'') || 'TP';
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    set('TRANG_THAI', buoc === 'GD' ? DUYET_TT.GD : DUYET_TT.TP); set('TRA_LAI_CHO', ''); set('TRA_LAI_BUOC', '');
    set('Y_KIEN', (r[C('Y_KIEN')] ? r[C('Y_KIEN')] + ' | ' : '') + me.ten + ' gửi lại' + (ghiChu ? ': ' + ghiChu : ''));
    S.sh.getRange(i+1, 1, 1, h.length).setValues([r]); bust_();
    return duyetOut_(S, i);
  } finally { lock.releaseLock(); }
};
// ---------- Báo người phê duyệt: máy chủ Node (v2/duyet-bao.js) gọi mỗi phút để biết việc nào đang chờ ai duyệt ----------
function choDuyetDs_(){
  var tz = tz_(), x = {nv:read_('NHAN_VIEN', tz), pb:read_('DM_PHONG_BAN', tz)}, nd = read_('NGUOI_DUNG', tz), pq = read_('PHAN_QUYEN', tz), giu = _ME_LAST;
  var ng = nd.v.map(function(r){ var m = String(r[col_(nd,'MA_NV')] || ''); return m ? finish_({email:String(r[col_(nd,'EMAIL')] || '').toLowerCase(), manv:m, ten:r[col_(nd,'HO_TEN')], vaitro:r[col_(nd,'VAI_TRO')] || 'Nhân viên'}, pq) : null; }).filter(Boolean);
  _ME_LAST = giu;
  var ma = function(f){ return ng.filter(f).map(function(m){ return m.manv; }); };
  var nmND = {}; nd.v.forEach(function(r){ var k = String(r[col_(nd,'MA_NV')] || ''); if(k) nmND[k] = String(r[col_(nd,'NHA_MAY')] || ''); });
  var bgd = ma(laBGD_), ql = ma(function(m){ return m.admin; }), hcns = ma(function(m){ return !m.admin && CAP[m.quyen.ns] >= 2; });
  var tpPB = function(pb){ var p = x.pb.v.filter(function(r){ return String(r[0]) === pb; })[0]; return p ? String(p[col_(x.pb,'TRUONG_PB')] || '') : ''; };
  var ten = function(m){ var n = x.nv.v.filter(function(r){ return String(r[0]) === String(m); })[0]; return n ? String(n[col_(x.nv,'HO_TEN')] || m) : String(m); };
  var out = [], D = read_('DUYET', tz), c = function(n){ return D.h.indexOf(n); };
  D.v.forEach(function(r){
    var tt = String(r[c('TRANG_THAI')] || ''), gui = String(r[c('MA_NV_GUI')] || ''), nhan;
    if(tt === DUYET_TT.TP){ var tp = gui && laBawin_(x, gui) ? npTruong_(x, gui) : ((gui && truongCua_(x, gui)) || tpPB(String(r[c('MA_PB')] || ''))); nhan = tp ? [tp] : bgd; }
    else if(tt === DUYET_TT.GD) nhan = bgd;
    else if(tt === DUYET_TT.XL) nhan = [String(r[c('TRA_LAI_CHO')] || '')];
    else return;
    out.push({k:r[0] + ':' + tt, pk:'dt:' + r[0], tieu:String(r[c('TIEU_DE')] || r[0]), gui:String(r[c('NGUOI_GUI')] || '').split(' · ')[0], buoc:tt, nhan:nhan});
  });
  var N = read_('NGHI_PHEP', tz), n = function(k){ return N.h.indexOf(k); };
  N.v.forEach(function(r){
    var tt = String(r[n('TRANG_THAI')] || ''), m = String(r[n('MA_NV')] || ''), nhan;
    if(tt === NP_TT.TP){ var tp = npTruong_(x, m); nhan = tp ? [tp] : ql; }
    else if(tt === NP_TT.NS || tt === 'Chờ duyệt'){ var nm = laBawin_(x, m) ? 'Bawin' : 'Bali', hc = hcns.filter(function(k){ return !nmND[k] || nmND[k] === nm; }); nhan = hc.length ? hc : ql; }
    else if(tt === NP_TT.GD) nhan = ql;
    else return;
    out.push({k:'np:' + r[0] + ':' + tt, pk:'np:' + r[0], tieu:(r[n('LOAI_DON')] || 'Nghỉ phép') + ' ' + r[0] + ' · ' + ten(m), gui:String(r[n('NGUOI_GUI')] || '').split(' · ')[0], buoc:tt, nhan:nhan});
  });
  return out;
}
// Tên người đang phải duyệt từng phiếu (cùng danh sách người được báo), để màn Phê duyệt ghi rõ ai duyệt bước hiện tại
SRV.choDuyetTen = function(){
  var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.');
  var nv = read_('NHAN_VIEN', tz_()), t = {}; nv.v.forEach(function(r){ t[String(r[0])] = String(r[col_(nv,'HO_TEN')] || r[0]); });
  var out = {}; choDuyetDs_().forEach(function(x){ out[x.pk] = x.nhan.filter(String).map(function(m){ return t[m] || m; }); });
  return out;
};
// ---------- NHIỆM VỤ: giao đi / nhận từ cấp trên ----------
// Định danh: mã NV nếu có, nếu không (tài khoản Gmail chưa gắn mã, như Ban giám đốc) thì dùng @email
function nvId_(me){ return String(me.manv || (me.email ? '@' + me.email : '')); }
function nhiemVuSheet_(){ var ss = ss_(), sh = ss.getSheetByName('NHIEM_VU'); if(!sh){ sh = ss.insertSheet('NHIEM_VU'); sh.getRange(1, 1, 1, BANG_MOI.NHIEM_VU.length).setValues([BANG_MOI.NHIEM_VU]).setFontWeight('bold').setBackground('#FDE7C2'); sh.setFrozenRows(1); } var v = sh.getDataRange().getValues(); return {sh:sh, h:v[0], v:v}; }
function nvOut_(S, i){ var tz = tz_(); return {ok:true, table:'NHIEM_VU', h:S.h, row:S.v[i].map(function(c){ return cell_(c, tz); })}; }
SRV.giaoNhiemVu = function(o){
  o = o || {}; var x = duyetCtx_(), me = x.me, lock = lock_();
  var tieu = String(o.TIEU_DE||'').trim(); if(!tieu) throw new Error('Chưa nhập tên nhiệm vụ.');
  var nhan = String(o.MA_NV_NHAN||'').trim(); if(!nhan) throw new Error('Chưa chọn người nhận.');
  var nv = x.nv.v.filter(function(z){ return String(z[0]) === nhan; })[0]; if(!nv) throw new Error('Không thấy người nhận.');
  try{
    var S = nhiemVuSheet_(), h = S.h, C = function(n){ return h.indexOf(n); };
    var cha = String(o.CHA||'').trim();
    if(cha){
      var pr = S.v.slice(1).filter(function(z){ return String(z[0]) === cha; })[0]; if(!pr) throw new Error('Không thấy nhiệm vụ cha.');
      var idm = nvId_(me); if(!me.admin && !laBGD_(me) && idm !== String(pr[C('MA_NV_GIAO')]) && idm !== String(pr[C('MA_NV_NHAN')])) throw new Error('Chỉ người giao hoặc người nhận nhiệm vụ cha mới chia việc con được.');
      if(String(pr[C('CHA')]||'')) throw new Error('Việc con không chia tiếp được (chỉ 2 cấp).');
    }
    var td = String(o.THEO_DOI||'').split(/[,; ]+/).filter(Boolean).filter(function(m, k, a){ return a.indexOf(m) === k; }).join(',');
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    var id = 'NV' + Utilities.formatDate(new Date(), x.tz, 'yyMMddHHmmss') + Math.floor(Math.random()*90+10);
    var rec = {ID:id, TIEU_DE:tieu, NOI_DUNG:String(o.NOI_DUNG||''), NGUOI_GIAO:me.ten, MA_NV_GIAO:nvId_(me),
      MA_NV_NHAN:nhan, TEN_NHAN:String(nv[col_(x.nv,'HO_TEN')]||nhan), HAN:String(o.HAN||''), MUC_DO:String(o.MUC_DO||'Thường'),
      TRANG_THAI:'Mới giao', NGAY_GIAO:nowS, NGAY_XONG:'', Y_KIEN:'', GHI_CHU:String(o.GHI_CHU||''), CHA:cha, THEO_DOI:td};
    S.sh.appendRow(rowOut_(h, rec, null)); S.v.push(rowOut_(h, rec, null)); bust_();
    return nvOut_(S, S.v.length-1);
  } finally { lock.releaseLock(); }
};
SRV.suaNhiemVu = function(id, fields){
  id = String(id||''); fields = fields || {}; var x = duyetCtx_(), me = x.me, lock = lock_();
  try{
    var S = nhiemVuSheet_(), h = S.h, C = function(n){ return h.indexOf(n); }, set = function(n,v){ var j=C(n); if(j>=0) r[j]=v; };
    var i = -1; for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === id){ i = k; break; }
    if(i < 0) throw new Error('Không thấy nhiệm vụ.');
    var r = S.v[i], giao = String(r[C('MA_NV_GIAO')]||''), nhan = String(r[C('MA_NV_NHAN')]||''), id0 = nvId_(me);
    var laGiao = !!id0 && id0 === giao, laNhan = !!id0 && id0 === nhan;
    var laTD = !!id0 && String(r[C('THEO_DOI')]||'').split(/[,; ]+/).indexOf(id0) >= 0, laSep = laBGD_(me);
    if(!laGiao && !laNhan && !me.admin){
      var chiYK = Object.keys(fields).every(function(k){ return k === 'Y_KIEN'; });
      if(!((laTD || laSep) && chiYK)) throw new Error('Nhiệm vụ này không thuộc về anh/chị.');
    }
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm');
    if('TRANG_THAI' in fields){ var tt = String(fields.TRANG_THAI); set('TRANG_THAI', tt); if(tt === 'Hoàn thành') set('NGAY_XONG', nowS); else set('NGAY_XONG', ''); }
    if('Y_KIEN' in fields && String(fields.Y_KIEN).trim()) set('Y_KIEN', (r[C('Y_KIEN')] ? r[C('Y_KIEN')] + ' | ' : '') + me.ten + ': ' + String(fields.Y_KIEN).trim());
    if(laGiao || me.admin){ ['TIEU_DE','NOI_DUNG','HAN','MUC_DO','GHI_CHU','THEO_DOI'].forEach(function(n){ if(n in fields) set(n, String(fields[n])); }); }
    S.sh.getRange(i+1, 1, 1, h.length).setValues([r]); bust_();
    return nvOut_(S, i);
  } finally { lock.releaseLock(); }
};
// ---------- ghi dữ liệu ----------
function lock_(){ var l = LockService.getScriptLock(); l.waitLock(60000); return l; }
function rowOut_(h, obj, old){ return h.map(function(c, j){ return (c in obj) ? obj[c] : (old ? old[j] : ''); }); }
// Thêm hoặc sửa 1 dòng theo khoá ở cột đầu
SRV.saveRow = function(table, obj, isNew){
  var meS = can_(table, 'Sửa'); cotAn_(meS, table).forEach(function(c){ delete obj[c]; });
  var lock = lock_();
  try{
    var sh = ss_().getSheetByName(table), lr = sh.getLastRow(), lc = sh.getLastColumn(), h = sh.getRange(1, 1, 1, lc).getValues()[0];
    var key = String(obj[h[0]]||'').trim(); if(!key) throw new Error('Thiếu ' + h[0] + '.');
    // chỉ đọc cột khoá để tìm dòng (bảng lớn như DM_HANG 8.000 dòng không phải đọc hết)
    var ks = lr > 1 ? sh.getRange(2, 1, lr - 1, 1).getValues() : [], idx = -1; for(var i=0;i<ks.length;i++){ if(String(ks[i][0]).trim() === key){ idx = i + 1; break; } }
    if(isNew && idx >= 0) throw new Error('Mã ' + key + ' đã có. Chọn mã khác.');
    var row = rowOut_(h, obj, idx >= 0 ? sh.getRange(idx + 1, 1, 1, h.length).getValues()[0] : null);
    if(table === 'ZALO_NHAN'){ var kg = h.indexOf('GIO_GUI'); if(kg >= 0){ row[kg] = gioChuan_(row[kg]); } }
    // cột kỳ (yyyy-mm): Google Sheets tự đổi "2026-11" thành ngày, nên đặt dạng chữ trước khi ghi
    var rn_ = idx >= 0 ? idx + 1 : sh.getLastRow() + 1; h.forEach(function(c, j){ if(c === 'KY' || c === 'LUONG_TU_KY'){ sh.getRange(rn_, j + 1).setNumberFormat('@'); } });
    if(idx >= 0){ if(table === 'ZALO_NHAN'){ sh.getRange(idx+1, 1, 1, h.length).setNumberFormat('@'); } sh.getRange(idx+1, 1, 1, h.length).setValues([row]); } else { if(table === 'ZALO_NHAN'){ sh.getRange(sh.getLastRow()+1, 1, 1, h.length).setNumberFormat('@'); sh.getRange(sh.getLastRow()+1, 1, 1, h.length).setValues([row.map(String)]); } else sh.appendRow(row); }
    bust_();
    return {ok:true, table:table, h:h, row:row.map(function(c){ return cell_(c, tz_()); })};
  } finally { lock.releaseLock(); }
};
SRV.deleteRow = function(table, key){
  can_(table, 'Xoá');
  var lock = lock_();
  try{
    var sh = ss_().getSheetByName(table), v = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
    for(var i=v.length-1;i>=1;i--) if(String(v[i][0]).trim() === String(key).trim()){ sh.deleteRow(i+1); bust_(); return {ok:true}; }
    throw new Error('Không tìm thấy ' + key);
  } finally { lock.releaseLock(); }
};
// Dán nhiều dòng (từ Excel/phần mềm kế toán) vào cuối bảng
SRV.appendRows = function(table, objs){
  can_(table, 'Sửa');
  var lock = lock_();
  try{
    var sh = ss_().getSheetByName(table), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var keys = {}; if(sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow()-1, 1).getValues().forEach(function(r){ keys[String(r[0])] = 1; });
    var out = [], bo = 0;
    objs.forEach(function(o){ var k = String(o[h[0]]||''); if(!k || keys[k]){ bo++; return; } keys[k] = 1; out.push(rowOut_(h, o, null)); });
    if(out.length) sh.getRange(sh.getLastRow()+1, 1, out.length, h.length).setValues(out);
    bust_();
    return {ok:true, n:out.length, bo:bo};
  } finally { lock.releaseLock(); }
};
// Định mức: lưu cả bộ NVL của 1 thành phẩm (thay toàn bộ dòng cũ cùng thành phẩm + ngày hiệu lực)
SRV.saveDinhMuc = function(tp, hieuluc, lines){
  can_('DINH_MUC', 'Sửa');
  if(!tp) throw new Error('Chưa chọn thành phẩm.');
  if(!lines || !lines.length) throw new Error('Chưa có dòng NVL nào.');
  var tz = tz_(), lock = lock_();
  try{
    var sh = ss_().getSheetByName('DINH_MUC'), v = sh.getDataRange().getValues(), h = v.shift();
    var iTP = h.indexOf('MA_HANG_TP'), iHL = h.indexOf('HIEU_LUC_TU');
    var keep = v.filter(function(r){ return r.join('') !== '' && !(String(r[iTP]) === tp && String(cell_(r[iHL], tz)||'') === String(hieuluc||'')); });
    var add = lines.map(function(l, i){
      var o = {ID_DM: tp + '-' + (hieuluc ? String(hieuluc).replace(/-/g,'') : '0') + '-' + ('00' + (i+1)).slice(-3), MA_HANG_TP:tp, MA_HANG_NVL:l.nvl, SL_TREN_1_DVT:Number(l.sl)||0, TY_LE_HAO_HUT:l.hh === '' ? '' : Number(l.hh)||0, HIEU_LUC_TU:hieuluc||'', GHI_CHU:l.gc||''};
      return h.map(function(c){ return c in o ? o[c] : ''; });
    });
    var all = keep.concat(add);
    ghiThay_(sh, h, v, all);
    bust_();
    return {ok:true, n:add.length};
  } finally { lock.releaseLock(); }
};
SRV.deleteDinhMuc = function(tp, hieuluc){
  can_('DINH_MUC', 'Xoá');
  var tz = tz_(), lock = lock_();
  try{
    var sh = ss_().getSheetByName('DINH_MUC'), v = sh.getDataRange().getValues(), h = v.shift();
    var iTP = h.indexOf('MA_HANG_TP'), iHL = h.indexOf('HIEU_LUC_TU');
    var keep = v.filter(function(r){ return r.join('') !== '' && !(String(r[iTP]) === tp && String(cell_(r[iHL], tz)||'') === String(hieuluc||'')); });
    ghiThay_(sh, h, v, keep);
    bust_();
    return {ok:true};
  } finally { lock.releaseLock(); }
};
// Lập phiếu nhập/xuất: kiểm tra tồn, tự đánh số, ghi PHIEU + DONG_PHIEU
SRV.savePhieu = function(p){
  var tz = tz_(), ss = ss_();
  var me = can_('PHIEU', 'Sửa');
  var lock = lock_();
  try{
    if(me.vaitro === 'Thủ kho' && me.kho !== 'Tất cả' && me.kho !== p.kho) throw new Error('Anh/chị chỉ được lập phiếu cho kho ' + me.kho + '.');
    var lnv = read_('DM_LOAI_NV', tz), L = lnv.h, loai = lnv.v.filter(function(r){ return r[0] === p.loainv; })[0];
    if(!loai) throw new Error('Chưa chọn loại phiếu.');
    var chieu = loai[L.indexOf('CHIEU')], batbuoc = loai[L.indexOf('BAT_BUOC_LSX')] === 'Có';
    if(batbuoc && !p.lsx && !(p.lines || []).every(function(l){ return l.lsx; })) throw new Error('Loại phiếu này phải gắn số bồn (lệnh sản xuất).');
    if(!p.lines || !p.lines.length) throw new Error('Phiếu chưa có dòng hàng.');
    var ky = String(p.ngay).slice(0,7), kks = read_('KY_KHOA_SO', tz);
    kks.v.forEach(function(r){ if(r[0] === ky && r[kks.h.indexOf('TRANG_THAI')] === 'Đã khoá') throw new Error('Kỳ ' + ky + ' đã khoá sổ, không lập phiếu được.'); });
    var dmh = {}, shH = ss.getSheetByName('DM_HANG'), nH = shH ? shH.getLastRow() - 1 : 0;   // chỉ cần cột mã để kiểm tra có trong danh mục (nhanh hơn đọc cả bảng 8.900 dòng)
    if(nH > 0) shH.getRange(2, 1, nH, 1).getValues().forEach(function(r){ dmh[r[0]] = 1; });
    var ton = {}, D = ss.getSheetByName('DONG_PHIEU').getRange(1, 1, 1, ss.getSheetByName('DONG_PHIEU').getLastColumn()).getValues()[0];
    if(chieu === 'Xuất'){   // chỉ phiếu xuất mới cần tồn để chặn xuất vượt; phiếu nhập bỏ qua việc đọc 2 bảng lớn
      var td = read_('TON_DAU', tz), dp = read_('DONG_PHIEU', tz), nmP = (p.nm === 'Bawin' ? 'Bawin' : 'Bali');   // tồn tính riêng từng nhà máy (14/12/2026)
      var ky0 = td.v.map(function(r){ return r[1]; }).sort()[0], iTN = td.h.indexOf('NHA_MAY'), phS = read_('PHIEU', tz), nmPh = {};
      phS.v.forEach(function(r){ nmPh[r[phS.h.indexOf('ID_PHIEU')]] = (String(r[phS.h.indexOf('NHA_MAY')] || '') === 'Bawin' ? 'Bawin' : 'Bali'); });
      td.v.forEach(function(r){ if(r[1] === ky0 && (iTN < 0 ? 'Bali' : (String(r[iTN] || '') === 'Bawin' ? 'Bawin' : 'Bali')) === nmP) ton[r[3]] = (ton[r[3]]||0) + Number(r[4]||0); });
      dp.v.forEach(function(r){ if((nmPh[r[D.indexOf('ID_PHIEU')]] || 'Bali') !== nmP) return; var m = r[D.indexOf('MA_HANG')]; ton[m] = (ton[m]||0) + Number(r[D.indexOf('SL_NHAP')]||0) - Number(r[D.indexOf('SL_XUAT')]||0); });
    }
    var can = {};
    p.lines.forEach(function(l){
      if(!dmh[l.ma]) throw new Error('Mã ' + l.ma + ' không có trong danh mục.');
      if(!(Number(l.sl) > 0)) throw new Error('Mã ' + l.ma + ' thiếu số lượng.');
      if(chieu === 'Xuất'){ can[l.ma] = (can[l.ma]||0) + Number(l.sl);
        if(can[l.ma] > (ton[l.ma]||0) + 1e-9) throw new Error('Vượt tồn: ' + l.ma + ' chỉ còn ' + (ton[l.ma]||0) + ', đang xuất ' + can[l.ma] + '.'); }
    });
    var ph = read_('PHIEU', tz), P = ph.h, pre = chieu === 'Nhập' ? 'N' : 'X', mm = Number(ky.slice(5,7)), mx = 0;
    ph.v.forEach(function(r){ if(r[P.indexOf('KHO')] !== p.kho || String(r[P.indexOf('NGAY')]).slice(0,7) !== ky) return;
      var m = String(r[P.indexOf('SO_PHIEU')]).match(new RegExp('^' + pre + '(\\d+)/')); if(m) mx = Math.max(mx, Number(m[1])); });
    var so = pre + (mx + 1) + '/' + mm, id = p.kho + '-' + so + '-' + Utilities.getUuid().slice(0,4);
    var rec = {ID_PHIEU:id, SO_PHIEU:so, KHO:p.kho, LOAI:chieu, MA_LOAI_NV:p.loainv, NGAY:p.ngay, MA_DOI_TAC:p.dt||'', MA_LSX:p.lsx||'', MA_CT_GOC:p.ct||'', NHA_MAY:(p.nm === 'Bawin' ? 'Bawin' : 'Bali'), SO_CT_KT:'', TRANG_THAI_KT:'Chờ hạch toán', NGUOI_LAP:me.email, TRANG_THAI:'Đã ghi', NGUON:'Web app', GHI_CHU:p.ghichu||'', BO_PHAN:String(p.bophan||'').trim()};
    var prow = P.map(function(c){ return c in rec ? rec[c] : ''; });
    ss.getSheetByName('PHIEU').appendRow(prow);
    var out = p.lines.map(function(l, i){
      var o = {ID_DONG:id + '-' + ('000' + (i+1)).slice(-4), ID_PHIEU:id, MA_HANG:l.ma, SL_NHAP: chieu === 'Nhập' ? Number(l.sl) : 0, SL_XUAT: chieu === 'Xuất' ? Number(l.sl) : 0, DON_GIA:l.gia||'', MA_LSX:l.lsx||p.lsx||'', SO_LO:l.lo||'', HSD:l.hsd||'', GHI_CHU:'', SO_PO:l.po||''};
      return D.map(function(c){ return c in o ? o[c] : ''; });
    });
    var sd = ss.getSheetByName('DONG_PHIEU'); sd.getRange(sd.getLastRow()+1, 1, out.length, D.length).setValues(out);
    bust_();
    return {ok:true, so:so, id:id, phieu:prow, dong:out};
  } finally { lock.releaseLock(); }
};
// Kế toán dán số tồn theo sổ: thay toàn bộ số của kỳ đó
SRV.saveKT = function(ky, rows){
  var me = can_('KT_TON_KHO', 'Sửa'), tz = tz_(), lock = lock_();
  try{
    var sh = ss_().getSheetByName('KT_TON_KHO'), v = sh.getDataRange().getValues(), h = v.shift();
    var keep = v.filter(function(r){ return r[1] !== ky && r.join('') !== ''; });
    var now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    var add = rows.map(function(r){ var o = {ID: ky + '-' + r.ma, KY:ky, MA_HANG:r.ma, SL_TON_KT:r.sl, GIA_TRI_TON_KT:r.gt||'', NGUON:'Dán từ sổ kế toán', NGAY_NHAP_SO:now, GHI_CHU:me.email};
      return h.map(function(c){ return c in o ? o[c] : ''; }); });
    var all = keep.concat(add);
    ghiThay_(sh, h, v, all);
    bust_();
    return {ok:true, n:add.length};
  } finally { lock.releaseLock(); }
};
SRV.setHachToan = function(id, soct){
  can_('KT_CHUNG_TU', 'Sửa');
  var sh = ss_().getSheetByName('PHIEU'), v = sh.getDataRange().getValues(), h = v[0];
  for(var i=1;i<v.length;i++) if(v[i][0] === id){
    sh.getRange(i+1, h.indexOf('SO_CT_KT')+1).setValue(soct||'');
    sh.getRange(i+1, h.indexOf('TRANG_THAI_KT')+1).setValue(soct ? 'Đã hạch toán' : 'Chờ hạch toán');
    bust_();
    return {ok:true};
  }
  throw new Error('Không tìm thấy phiếu ' + id);
};
// Tạo bảng mới (chỉ khi chưa có) + nạp dữ liệu ban đầu từ JSON trên Drive. Không đè bảng đã có dữ liệu.
SRV.napDuLieu = function(fileId){
  var me = meNow_(); if(!me.admin) throw new Error('Chỉ Quản lý được nạp dữ liệu ban đầu.');
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), ss = ss_(), kq = [];
  var lock = lock_();
  try{
    Object.keys(d).forEach(function(n){
      var tb = d[n], sh = ss.getSheetByName(n);
      if(!sh) sh = ss.insertSheet(n);
      if(sh.getLastRow() > 1){ kq.push(n + ': đã có dữ liệu, bỏ qua'); return; }
      sh.clear();
      sh.getRange(1, 1, 1, tb.h.length).setValues([tb.h]).setFontWeight('bold').setBackground('#FDE7C2');
      sh.setFrozenRows(1);
      var nr = Math.max(tb.v.length, 1) + 500;
      if(sh.getMaxRows() < nr + 1) sh.insertRowsAfter(sh.getMaxRows(), nr + 1 - sh.getMaxRows());
      tb.h.forEach(function(c, j){ if(/^(MA_|ID|KY$|SO_DON|SO_HD|SO_CT|KY_HIEU|D\d\d$|LUONG_TU_KY|DIEN_THOAI|EMAIL)/.test(c)) sh.getRange(2, j+1, nr, 1).setNumberFormat('@'); });
      if(tb.v.length) sh.getRange(2, 1, tb.v.length, tb.h.length).setValues(tb.v.map(function(r){ return r.map(function(c){ return c === null ? '' : c; }); }));
      kq.push(n + ': ' + tb.v.length + ' dòng');
    });
  } finally { lock.releaseLock(); }
  bust_();
  return {ok:true, kq:kq};
};

// ===================== BOT ZALO =====================
// Token chỉ nằm trong sheet ẩn HE_THONG (khoá ZALO_TOKEN), không bao giờ gửi về trình duyệt.
// Chạy tự động: hàm zaloTuDong() trong Code.gs, trigger 5 phút/lần -> zaloTick_():
//   1) đọc tin nhắn mới (getUpdates) và trả lời lệnh; 2) đến giờ thì gửi bản tin cho người nhận đã duyệt.
var ZALO_API = 'https://bot-api.zaloplatforms.com/bot';
var ZALO_LOAI = {BGD:'Bản tin Ban giám đốc', KD:'Kinh doanh', KHO:'Kho vận', SX:'Sản xuất', MUA:'Mua hàng', KT:'Kế toán', NS:'Nhân sự'};
function htGhi_(k, v){
  var ss = ss_(), sh = ss.getSheetByName('HE_THONG'); if(!sh){ hethong_(); sh = ss.getSheetByName('HE_THONG'); }
  var d = sh.getDataRange().getValues();
  for(var i=1;i<d.length;i++) if(d[i][0] === k){ sh.getRange(i+1, 2).setNumberFormat('@').setValue(v); return; }
  sh.appendRow([k, v]);
}
function zTok_(){ return String(hethong_().ZALO_TOKEN || '').trim(); }
function zGoi_(ham, obj, tok){
  tok = tok || zTok_(); if(!tok) throw new Error('Chưa có token bot Zalo.');
  var r = UrlFetchApp.fetch(ZALO_API + tok + '/' + ham, {method:'post', contentType:'application/json', payload:JSON.stringify(obj || {}), muteHttpExceptions:true});
  var j = {}; try{ j = JSON.parse(r.getContentText()); }catch(e){ j = {ok:false, description:'HTTP ' + r.getResponseCode()}; }
  return j;
}
function zGui_(chat, text){
  var phan = [], cur = '';
  String(text).split('\n').forEach(function(d){ if(cur.length + d.length + 1 > 1900){ phan.push(cur); cur = ''; } cur += d + '\n'; });
  if(cur.trim()) phan.push(cur);
  var ok = true; phan.forEach(function(p){ var j = zGui1_(chat, p.replace(/\s+$/,'')); if(!j.ok) ok = false; });
  return ok;
}
function zGui1_(chat, p){ return zGoi_('sendMessage', {chat_id:String(chat), text:p}); }
function zLog_(s){
  var c = cache_(), a = []; try{ a = JSON.parse(c.get('zalo_log') || '[]'); }catch(e){}
  a.unshift(Utilities.formatDate(new Date(), tz_(), 'dd/MM HH:mm') + ' ' + s); c.put('zalo_log', JSON.stringify(a.slice(0, 40)), 21600);
  try{ var bn = []; try{ bn = JSON.parse(String(hethong_().ZALO_LOG || '[]')); }catch(e){} bn.unshift(a[0]); htGhi_('ZALO_LOG', JSON.stringify(bn.slice(0, 30))); }catch(e){}
}
function zNhan_(){
  var ss = ss_(), sh = ss.getSheetByName('ZALO_NHAN');
  if(!sh){ sh = ss.insertSheet('ZALO_NHAN'); sh.getRange(1,1,1,BANG_MOI.ZALO_NHAN.length).setValues([BANG_MOI.ZALO_NHAN]).setFontWeight('bold').setBackground('#FDE7C2'); sh.setFrozenRows(1); sh.getRange(2,1,sh.getMaxRows()-1,BANG_MOI.ZALO_NHAN.length).setNumberFormat('@'); }
  return sh;
}
function zNhanDs_(){ var sh = zNhan_(), rg = sh.getDataRange(), v = rg.getValues(), dp = rg.getDisplayValues(), h = v.shift(); dp.shift();
  // Sheets hay tự đổi "14:54" thành kiểu giờ (Date lệch múi): cột giờ và ngày gửi luôn lấy dạng hiển thị để so sánh đúng
  return {sh:sh, h:h, v:v.map(function(r, i){ var o = {_r:i+2}; h.forEach(function(c, j){ o[c] = (c === 'GIO_GUI' || c === 'LAN_GUI') ? dp[i][j] : r[j];
    if(c === 'GIO_GUI' && !/\d{1,2}:\d{2}/.test(String(o[c])) && r[j] instanceof Date){ // ô bị định dạng ngày (hiện 1899-12-30): lấy giờ từ giá trị rồi ghi lại thành chữ HH:mm
      var gx = Utilities.formatDate(r[j], ss_().getSpreadsheetTimeZone(), 'HH:mm'); o[c] = gx;
      try{ var cl = sh.getRange(i + 2, j + 1); cl.setNumberFormat('@'); cl.setValue(gx); }catch(e){} } }); return o; })}; }

// ---------- số liệu cho bản tin ----------
function zData_(){
  var a = loadAll_(false), t = a.raw || unzip_(a.b64), tz = tz_(), D = {t:t};
  function rows(n){ var x = t[n] || {h:[], v:[]}; return x.v.map(function(r){ var o = {}; x.h.forEach(function(c, j){ o[c] = r[j]; }); return o; }); }
  D.rows = rows;
  var now = new Date(); D.hom = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  D.qua = Utilities.formatDate(new Date(now.getTime() - 864e5), tz, 'yyyy-MM-dd'); D.ky = D.hom.slice(0, 7);
  var loai = {}; rows('DM_LOAI_NV').forEach(function(r){ loai[r.MA_LOAI_NV] = r; });
  var ph = {}; rows('PHIEU').forEach(function(p){ if(p.TRANG_THAI === 'Huỷ') return; p.lines = []; ph[p.ID_PHIEU] = p; });
  rows('DONG_PHIEU').forEach(function(l){ var p = ph[l.ID_PHIEU]; if(p) p.lines.push(l); });
  D.ph = Object.keys(ph).map(function(k){ return ph[k]; }); D.loai = loai;
  var hang = {}; rows('DM_HANG').forEach(function(h){ hang[String(h.MA_HANG)] = h; }); D.hang = hang;
  var ton = {}; rows('TON_DAU').filter(function(r){ return String(r.KY).slice(0,7) === D.ky; }).forEach(function(r){ ton[r.MA_HANG] = (ton[r.MA_HANG]||0) + (+r.SL||0); });
  var kyTon = D.ky + '-01';
  D.ph.forEach(function(p){ if(String(p.NGAY).slice(0,10) < kyTon) return; p.lines.forEach(function(l){ ton[l.MA_HANG] = (ton[l.MA_HANG]||0) + (+l.SL_NHAP||0) - (+l.SL_XUAT||0); }); });
  D.ton = ton;
  var ct = {}; D.ph.forEach(function(p){ var k = String(p.MA_CT_GOC||'').toUpperCase(); if(!k) return; var o = ct[k] = ct[k] || {n:0, x:0, tra:0}; p.lines.forEach(function(l){ if(p.MA_LOAI_NV === 'NHAP_TRA') o.tra += +l.SL_NHAP||0; else o.n += +l.SL_NHAP||0; o.x += +l.SL_XUAT||0; }); });
  var dt = {}; rows('DM_DOI_TAC').forEach(function(r){ dt[r.MA_DOI_TAC] = r; }); D.dt = dt;
  var by = {}; rows('DON_BAN').forEach(function(r){ if(r.NHOM_DONG === 'VT') return; var k = String(r.SO_DON); var o = by[k] = by[k] || {so:k, ngay:String(r.NGAY).slice(0,10), kh:r.MA_KH, hen:String(r.NGAY_GIAO_HEN||'').slice(0,10), g:r.TRANG_THAI||'Mới', sl:0}; o.sl += +r.SL||0; });
  D.ban = Object.keys(by).map(function(k){ var o = by[k], c = ct[k.toUpperCase()] || {x:0, tra:0};
    o.tt = o.g === 'Huỷ' ? 'Huỷ' : (c.tra > 0 && c.tra >= c.x) ? 'Trả hàng' : o.g === 'Đã giao' ? 'Đã giao' : (o.sl && c.x >= o.sl) ? 'Đang đi đường' : c.x > 0 ? 'Xuất một phần' : (o.g === 'Chuẩn bị hàng' ? o.g : 'Mới');
    o.tre = ['Đã giao','Huỷ','Trả hàng'].indexOf(o.tt) < 0 && o.hen && o.hen < D.hom; return o; });
  var gm = {}; rows('DON_MUA_GIAO').forEach(function(g){ var k = String(g.SO_DON).toUpperCase(); gm[k] = (gm[k]||0) + (+g.SL||0); });
  var mu = {}; rows('DON_MUA').forEach(function(r){ var k = String(r.SO_DON); var o = mu[k] = mu[k] || {so:k, ncc:r.MA_DOI_TAC, nm:r.NHA_MAY||'NM1', giao:String(r.NGAY_GIAO||'').slice(0,10), g:r.TRANG_THAI||'Đã đặt', sl:0, ds:3}; o.sl += +r.SL_DAT||0; if(r.DUNG_SAI !== '' && r.DUNG_SAI != null) o.ds = +r.DUNG_SAI||0; });
  D.mua = Object.keys(mu).map(function(k){ var o = mu[k], c = ct[k.toUpperCase()] || {n:0}, n = Math.max(c.n, gm[k.toUpperCase()]||0); o.tt = o.g === 'Huỷ' ? 'Huỷ' : (o.sl && n >= o.sl * (1 - o.ds/100) - 0.5) ? 'Đã nhập kho đủ' : n > 0 ? 'Nhập kho một phần' : 'Đã đặt'; o.tre = (o.tt === 'Đã đặt' || o.tt === 'Nhập kho một phần') && o.giao && o.giao < D.hom; return o; });
  var tp = {}; D.ph.forEach(function(p){ if(p.MA_LOAI_NV === 'NHAP_SX') p.lines.forEach(function(l){ var k = l.MA_LSX || p.MA_LSX; if(k) tp[k] = (tp[k]||0) + (+l.SL_NHAP||0); }); });
  D.lsx = rows('LENH_SX').map(function(l){ var n = tp[l.MA_LSX] || 0, kh = +l.SL_KE_HOACH || 0; l.tpNhap = n; l.tt = (kh && n >= kh) ? 'Hoàn thành' : (l.TRANG_THAI === 'Huỷ' ? 'Huỷ' : 'Đang chạy'); return l; });
  return D;
}
function zf_(n){ n = Math.round((+n||0)*100)/100; return String(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function zDm_(s){ s = String(s||''); return s.slice(8,10) + '/' + s.slice(5,7); }
function zPhNgay_(D, ngay, lnv){ return D.ph.filter(function(p){ return String(p.NGAY).slice(0,10) === ngay && (!lnv || p.MA_LOAI_NV === lnv); }); }
function zSl_(ps, f){ var s = 0; ps.forEach(function(p){ p.lines.forEach(function(l){ s += +l[f]||0; }); }); return s; }
var ZBC = {
  KD: function(D, ngay, chiTiet){
    var B = D.ban, moi = B.filter(function(o){ return o.ngay === ngay; }), cho = B.filter(function(o){ return ['Mới','Chuẩn bị hàng','Xuất một phần'].indexOf(o.tt) >= 0; }),
      duong = B.filter(function(o){ return o.tt === 'Đang đi đường'; }), tre = B.filter(function(o){ return o.tre; }), thang = B.filter(function(o){ return o.ngay.slice(0,7) === ngay.slice(0,7); });
    var s = ['🛒 KINH DOANH', '• Đơn ' + zDm_(ngay) + ': ' + moi.length + ' đơn · ' + zf_(moi.reduce(function(a,o){ return a+o.sl; },0)) + ' sp',
      '• Tháng ' + ngay.slice(5,7) + ': ' + thang.length + ' đơn · ' + zf_(thang.reduce(function(a,o){ return a+o.sl; },0)) + ' sp',
      '• Chờ xuất kho: ' + cho.length + ' · Đang đi đường: ' + duong.length + ' · Trễ hẹn: ' + tre.length];
    if(chiTiet && tre.length) s.push('  Trễ: ' + tre.slice(0,5).map(function(o){ return o.so + ' (' + ((D.dt[o.kh]||{}).TEN_DOI_TAC || o.kh) + ', hẹn ' + zDm_(o.hen) + ')'; }).join('; '));
    if(chiTiet && cho.length) s.push('  Chờ xuất: ' + cho.slice(0,5).map(function(o){ return o.so; }).join(', ') + (cho.length > 5 ? '…' : ''));
    return s.join('\n');
  },
  KHO: function(D, ngay, chiTiet){
    var ps = zPhNgay_(D, ngay), nh = ps.filter(function(p){ return p.LOAI === 'Nhập'; }), xu = ps.filter(function(p){ return p.LOAI !== 'Nhập'; });
    var am = [], duoi = []; Object.keys(D.ton).forEach(function(m){ var v = D.ton[m], h = D.hang[m] || {}; if(v < -1e-9) am.push(m); else if(+h.TON_TOI_THIEU > 0 && v < +h.TON_TOI_THIEU) duoi.push(m); });
    Object.keys(D.hang).forEach(function(m){ var h = D.hang[m]; if(+h.TON_TOI_THIEU > 0 && !(m in D.ton)) duoi.push(m); });
    var s = ['📦 KHO VẬN', '• Phiếu ' + zDm_(ngay) + ': ' + nh.length + ' nhập · ' + xu.length + ' xuất', '• Tồn âm: ' + am.length + ' mã · Dưới tối thiểu: ' + duoi.length + ' mã'];
    if(chiTiet && am.length) s.push('  Tồn âm: ' + am.slice(0,6).map(function(m){ return m + ' (' + zf_(D.ton[m]) + ')'; }).join(', '));
    if(chiTiet && duoi.length) s.push('  Cần đặt: ' + duoi.slice(0,6).map(function(m){ return m + ' (' + zf_(D.ton[m]||0) + '/' + zf_(D.hang[m].TON_TOI_THIEU) + ')'; }).join(', '));
    return s.join('\n');
  },
  SX: function(D, ngay, chiTiet){
    var run = D.lsx.filter(function(l){ return l.tt === 'Đang chạy'; }), xong = D.lsx.filter(function(l){ return l.tt === 'Hoàn thành' && String(l.NGAY).slice(0,7) === ngay.slice(0,7); });
    var tp = zPhNgay_(D, ngay, 'NHAP_SX'), nvl = zPhNgay_(D, ngay, 'XUAT_SX');
    var s = ['🏭 SẢN XUẤT', '• Lệnh đang chạy: ' + run.length + ' · Hoàn thành tháng: ' + xong.length, '• ' + zDm_(ngay) + ': nhập TP ' + zf_(zSl_(tp,'SL_NHAP')) + ' (' + tp.length + ' phiếu) · cấp NVL ' + nvl.length + ' phiếu'];
    if(chiTiet && run.length) s.push('  Đang chạy: ' + run.slice(0,6).map(function(l){ return l.MA_LSX + (l.SL_KE_HOACH ? ' ' + Math.round(l.tpNhap / l.SL_KE_HOACH * 100) + '%' : ''); }).join(', '));
    return s.join('\n');
  },
  MUA: function(D, ngay, chiTiet){
    var mo = D.mua.filter(function(o){ return o.tt === 'Đã đặt' || o.tt === 'Nhập kho một phần'; }), tre = mo.filter(function(o){ return o.tre; }), nm = zPhNgay_(D, ngay, 'NHAP_MUA');
    var s = ['🧾 MUA HÀNG', '• Đơn mua đang mở: ' + mo.length + ' · Trễ hẹn: ' + tre.length, '• Nhập mua ' + zDm_(ngay) + ': ' + nm.length + ' phiếu'];
    if(chiTiet && tre.length) s.push('  Trễ: ' + tre.slice(0,5).map(function(o){ return o.so + ' (' + ((D.dt[o.ncc]||{}).TEN_DOI_TAC || o.ncc) + ', hẹn ' + zDm_(o.giao) + ')'; }).join('; '));
    return s.join('\n');
  },
  KT: function(D, ngay){
    var cho = D.ph.filter(function(p){ return p.TRANG_THAI_KT !== 'Đã hạch toán'; }).length;
    return ['💰 KẾ TOÁN', '• Phiếu kho chờ hạch toán: ' + cho].join('\n');
  },
  NS: function(D, ngay, chiTiet){
    var nv = D.rows('NHAN_VIEN').filter(function(n){ return !n.NGAY_NGHI && n.TRANG_THAI !== 'Đã nghỉ'; }), np = D.rows('NGHI_PHEP');
    var cho = np.filter(function(r){ return /^Chờ/.test(r.TRANG_THAI||''); }), nghi = np.filter(function(r){ return r.TRANG_THAI === 'Đã duyệt' && String(r.TU_NGAY) <= D.hom && String(r.DEN_NGAY || r.TU_NGAY) >= D.hom; });
    var dem = function(ld){ return nghi.filter(function(r){ return (r.LOAI_DON || 'Nghỉ phép') === ld; }).length; };
    var homNay; if(ngayNghi_(D.hom)) homNay = '• Hôm nay: nhà máy nghỉ'; else { var hc = ccHomNay_(D.hom); homNay = hc.co ? '• Hôm nay (theo chấm công ' + hc.co + '/' + hc.tong + ' người): đi làm ' + hc.dilam + ' · nghỉ ' + hc.nghi + ' · chưa chấm ' + Math.max(hc.tong - hc.co, 0) : '• Hôm nay: chưa có dữ liệu chấm công (đơn nghỉ phép đã duyệt ' + dem('Nghỉ phép') + ' · công tác ' + dem('Công tác') + ')'; }
    return ['👥 NHÂN SỰ', '• Đang làm: ' + nv.length + ' người', homNay, '• Đơn từ chờ duyệt: ' + cho.length].join('\n');
  }
};
// Mẫu bản tin tuỳ biến: CAU_HINH khoá ZALO_MAU = JSON [{ma,ten,muc:[KD,KHO..],chiTiet:true/false,dau,cuoi}]
function zMau_(){
  var sh = ss_().getSheetByName('CAU_HINH'); if(!sh) return {};
  var v = sh.getDataRange().getValues(), o = {};
  for(var i=1;i<v.length;i++) if(v[i][0] === 'ZALO_MAU'){ try{ JSON.parse(String(v[i][1]||'[]')).forEach(function(m){ if(m && m.ma) o[String(m.ma).toUpperCase()] = m; }); }catch(e){} }
  return o;
}
function zHopLe_(k, mau){ return !!(ZALO_LOAI[k] || (mau || zMau_())[k]); }
function zTachLoai_(s, mau){ mau = mau || zMau_(); return String(s||'').toUpperCase().split(/[,; ]+/).filter(function(k){ return zHopLe_(k, mau); }); }
function zTuMau_(m, D, ngay){
  var muc = (m.muc || []).filter(function(k){ return ZBC[k]; });
  var p = ['📊 ' + (m.ten || 'Bản tin') + '\nSố liệu ngày ' + zDm_(ngay) + '/' + ngay.slice(0,4)];
  if(m.dau) p.push(String(m.dau));
  muc.forEach(function(k){ p.push(ZBC[k](D, ngay, !!m.chiTiet)); });
  if(m.cuoi) p.push(String(m.cuoi));
  return p.join('\n\n');
}
function zBanTin_(loai, ngay, mauNhap){
  var D = zData_(); ngay = ngay || D.qua;
  var m = mauNhap || zMau_()[String(loai).toUpperCase()]; if(m) return zTuMau_(m, D, ngay);
  var tieu = '📊 BALIOGO KHOÁI CHÂU · ' + (ZALO_LOAI[loai] || loai) + '\nSố liệu ngày ' + zDm_(ngay) + '/' + ngay.slice(0,4);
  if(loai === 'BGD') return [tieu].concat(['KD','KHO','SX','MUA','KT','NS'].map(function(k){ return ZBC[k](D, ngay, false); })).join('\n\n') + '\n\nXem chi tiết: mở app ERP.';
  if(!ZBC[loai]) throw new Error('Không có bản tin ' + loai);
  return tieu + '\n\n' + ZBC[loai](D, ngay, true);
}
function zTon_(q){
  var D = zData_(); q = String(q||'').trim().toUpperCase(); if(!q) return 'Gõ: /ton <mã hoặc tên hàng>';
  var L = Object.keys(D.hang).filter(function(m){ return m.toUpperCase() === q; });
  if(!L.length) L = Object.keys(D.hang).filter(function(m){ return (m + ' ' + D.hang[m].TEN_HANG).toUpperCase().indexOf(q) >= 0; });
  if(!L.length) return 'Không thấy mã "' + q + '".';
  return L.slice(0, 8).map(function(m){ var h = D.hang[m]; return m + ' · ' + h.TEN_HANG + '\n  tồn ' + zf_(D.ton[m]||0) + ' ' + (h.DVT||'') + (+h.TON_TOI_THIEU ? ' (tối thiểu ' + zf_(h.TON_TOI_THIEU) + ')' : ''); }).join('\n') + (L.length > 8 ? '\n… còn ' + (L.length-8) + ' mã, gõ cụ thể hơn.' : '');
}

// ---------- ẢNH BIỂU ĐỒ gửi Zalo (vẽ bằng Charts service, lưu tạm Drive, xoá sau 1 ngày) ----------
var ZANH_MAU = ['#F7A01A','#E2231F','#4A6FA5','#3F9B6E','#8C6BB1','#9AA0A6'];
var ZANH_THU_MUC = 'ERP_KhoaiChau_AnhZalo';
function zCoAnh_(s){ return /(^|[,; ])ANH($|[,; ])/i.test(String(s||'')); }
function zNgay7_(ngay){ var a = [], g = new Date(ngay + 'T12:00:00Z').getTime(); for(var i=6;i>=0;i--) a.push(Utilities.formatDate(new Date(g - i*864e5), 'UTC', 'yyyy-MM-dd')); return a; }
function zVe_(kieu, tieu, cot, hang){
  if(!hang.length) return null;
  var tong = 0; hang.forEach(function(r){ for(var j=1;j<r.length;j++) tong += Math.abs(+r[j]||0); }); if(!tong) return null;
  var dt = Charts.newDataTable(); cot.forEach(function(c, i){ dt.addColumn(i ? Charts.ColumnType.NUMBER : Charts.ColumnType.STRING, c); });
  hang.forEach(function(r){ dt.addRow(r.map(function(x, j){ return j ? (Math.round((+x||0)*100)/100) : String(x); })); });
  var b = kieu === 'pie' ? Charts.newPieChart() : kieu === 'bar' ? Charts.newBarChart() : kieu === 'line' ? Charts.newLineChart() : Charts.newColumnChart();
  b.setDataTable(dt.build()).setTitle(tieu).setDimensions(960, 540).setColors(ZANH_MAU)
   .setTitleTextStyle(Charts.newTextStyle().setFontSize(22).setColor('#1F1F1F').build());
  if(kieu === 'pie'){ b.setLegendPosition(Charts.Position.RIGHT); try{ b.setOption('pieHole', 0.45); b.setOption('pieSliceText', 'value'); }catch(e){} }
  else { b.setLegendPosition(cot.length > 2 ? Charts.Position.TOP : Charts.Position.NONE); try{ b.setOption('chartArea', {left:150, right:30, top:80, bottom:60}); }catch(e){} if(kieu === 'line') try{ b.setPointStyle(Charts.PointStyle.MEDIUM); }catch(e){} }
  return b.build().getAs('image/png');
}
var ZANH = {
  BGD: function(D, ngay, d7){
    var ban = {}, tp = {}, xu = {}; d7.forEach(function(d){ ban[d] = tp[d] = xu[d] = 0; });
    D.ban.forEach(function(o){ if(o.ngay in ban && o.tt !== 'Huỷ') ban[o.ngay] += o.sl; });
    D.ph.forEach(function(p){ var d = String(p.NGAY).slice(0,10); if(!(d in tp)) return; if(p.MA_LOAI_NV === 'NHAP_SX') tp[d] += zSl_([p], 'SL_NHAP'); if(p.MA_LOAI_NV === 'XUAT_BAN') xu[d] += zSl_([p], 'SL_XUAT'); });
    return [['line', 'Toàn nhà máy · 7 ngày: đặt bán, sản xuất, xuất bán', ['Ngày','Đơn bán (sp)','Nhập thành phẩm','Xuất bán'], d7.map(function(d){ return [zDm_(d), ban[d], tp[d], xu[d]]; })]];
  },
  KD: function(D, ngay, d7){
    var s = {}; d7.forEach(function(d){ s[d] = 0; }); D.ban.forEach(function(o){ if(o.ngay in s && o.tt !== 'Huỷ') s[o.ngay] += o.sl; });
    var tt = {}; D.ban.forEach(function(o){ if(['Đã giao','Huỷ','Trả hàng'].indexOf(o.tt) >= 0) return; var k = o.tre ? 'Trễ hẹn' : o.tt; tt[k] = (tt[k]||0) + 1; });
    return [['column', 'Kinh doanh · Sản lượng đơn bán 7 ngày (sp)', ['Ngày','Sản phẩm'], d7.map(function(d){ return [zDm_(d), s[d]]; })],
            ['pie', 'Kinh doanh · Đơn đang xử lý theo trạng thái', ['Trạng thái','Số đơn'], Object.keys(tt).map(function(k){ return [k, tt[k]]; })]];
  },
  KHO: function(D, ngay, d7){
    var n = {}, x = {}; d7.forEach(function(d){ n[d] = x[d] = 0; });
    D.ph.forEach(function(p){ var d = String(p.NGAY).slice(0,10); if(!(d in n)) return; n[d] += zSl_([p], 'SL_NHAP'); x[d] += zSl_([p], 'SL_XUAT'); });
    var duoi = []; Object.keys(D.hang).forEach(function(m){ var h = D.hang[m], v = D.ton[m] || 0, mn = +h.TON_TOI_THIEU || 0; if(mn > 0 && v < mn) duoi.push([m, Math.max(v, 0), mn, mn - v]); });
    duoi.sort(function(a, b){ return b[3] - a[3]; });
    return [['column', 'Kho vận · Số lượng nhập / xuất 7 ngày', ['Ngày','Nhập','Xuất'], d7.map(function(d){ return [zDm_(d), n[d], x[d]]; })],
            ['bar', 'Kho vận · Mã dưới tồn tối thiểu (' + duoi.length + ' mã)', ['Mã hàng','Tồn hiện tại','Tối thiểu'], duoi.slice(0, 12).map(function(r){ return r.slice(0, 3); })]];
  },
  SX: function(D, ngay, d7){
    var s = {}; d7.forEach(function(d){ s[d] = 0; }); D.ph.forEach(function(p){ var d = String(p.NGAY).slice(0,10); if(d in s && p.MA_LOAI_NV === 'NHAP_SX') s[d] += zSl_([p], 'SL_NHAP'); });
    var run = D.lsx.filter(function(l){ return l.tt === 'Đang chạy' && +l.SL_KE_HOACH > 0; }).map(function(l){ return [String(l.MA_LSX), Math.min(100, Math.round(l.tpNhap / l.SL_KE_HOACH * 100))]; });
    run.sort(function(a, b){ return b[1] - a[1]; });
    return [['column', 'Sản xuất · Thành phẩm nhập kho 7 ngày', ['Ngày','Số lượng'], d7.map(function(d){ return [zDm_(d), s[d]]; })],
            ['bar', 'Sản xuất · Lệnh đang chạy, % hoàn thành', ['Lệnh SX','% hoàn thành'], run.slice(0, 12)]];
  },
  MUA: function(D, ngay, d7){
    var s = {}; d7.forEach(function(d){ s[d] = 0; }); D.ph.forEach(function(p){ var d = String(p.NGAY).slice(0,10); if(d in s && p.MA_LOAI_NV === 'NHAP_MUA') s[d]++; });
    var tt = {}; D.mua.forEach(function(o){ if(o.tt !== 'Đã đặt' && o.tt !== 'Nhập kho một phần') return; var k = o.tre ? 'Trễ hẹn' : o.tt; tt[k] = (tt[k]||0) + 1; });
    return [['pie', 'Mua hàng · Đơn mua đang mở', ['Trạng thái','Số đơn'], Object.keys(tt).map(function(k){ return [k, tt[k]]; })],
            ['column', 'Mua hàng · Phiếu nhập mua 7 ngày', ['Ngày','Số phiếu'], d7.map(function(d){ return [zDm_(d), s[d]]; })]];
  },
  KT: function(D){
    var c = {}; D.ph.forEach(function(p){ if(p.TRANG_THAI_KT === 'Đã hạch toán') return; var k = (D.loai[p.MA_LOAI_NV] || {}).TEN || p.MA_LOAI_NV || 'Khác'; c[k] = (c[k]||0) + 1; });
    return [['bar', 'Kế toán · Phiếu kho chờ hạch toán theo loại', ['Loại phiếu','Số phiếu'], Object.keys(c).map(function(k){ return [k, c[k]]; }).sort(function(a, b){ return b[1] - a[1]; })]];
  },
  NS: function(D){
    var nv = D.rows('NHAN_VIEN').filter(function(n){ return !n.NGAY_NGHI && n.TRANG_THAI !== 'Đã nghỉ'; }).length, tt = 'Nhân sự · Hôm nay ' + zDm_(D.hom);
    if(ngayNghi_(D.hom)) return [['pie', tt + ' · nhà máy nghỉ (' + nv + ' người)', ['Tình trạng','Người'], [['Nhà máy nghỉ', nv]]]];
    var h = ccHomNay_(D.hom);
    if(!h.co) return [['pie', tt + ' · chưa có dữ liệu chấm công (' + nv + ' người)', ['Tình trạng','Người'], [['Chưa có chấm công', nv]]]];
    return [['pie', tt + ' · theo chấm công (' + h.co + '/' + h.tong + ' người đã chấm)', ['Tình trạng','Người'], [['Đi làm', h.dilam], ['Nghỉ (theo ký hiệu)', h.nghi], ['Chưa chấm công', Math.max(h.tong - h.co, 0)]]]];
  }
};
function zThuMucAnh_(){ var it = DriveApp.getFoldersByName(ZANH_THU_MUC); return it.hasNext() ? it.next() : DriveApp.createFolder(ZANH_THU_MUC); }
// Trả về [{tieu, blob}] cho 1 bản tin (BGD, KD.. hoặc mẫu tự tạo)
function zAnhBlob_(loai, D){
  D = D || zData_(); var ngay = D.qua, d7 = zNgay7_(ngay), m = zMau_()[String(loai).toUpperCase()];
  var ks = m ? (m.muc || []).filter(function(k){ return ZANH[k]; }) : (ZANH[loai] ? [loai] : []), out = [];
  ks.forEach(function(k){ ZANH[k](D, ngay, d7).forEach(function(c){ try{ var b = zVe_(c[0], c[1], c[2], c[3]); if(b) out.push({tieu:c[1], blob:b.setName('zalo_' + k + '_' + Utilities.getUuid().slice(0, 8) + '.png')}); }catch(e){ zLog_('Lỗi vẽ ' + c[1] + ': ' + e.message); } }); });
  return out;
}
function zAnhUrl_(loai, D, cache){
  var k = 'anh_' + loai; if(cache && cache[k]) return cache[k];
  var dir = zThuMucAnh_(), r = zAnhBlob_(loai, D).map(function(a){
    var f = dir.createFile(a.blob); f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return {tieu:a.tieu, url:'https://lh3.googleusercontent.com/d/' + f.getId(), url2:'https://drive.google.com/uc?export=view&id=' + f.getId()};
  });
  if(cache) cache[k] = r; return r;
}
function zGuiAnh_(chat, anh){
  var ok = true;
  anh.forEach(function(a){
    var j = zGoi_('sendPhoto', {chat_id:String(chat), photo:a.url, caption:(a.cap !== undefined ? a.cap : '📊 ' + a.tieu)});
    if(!j.ok){ var j2 = zGoi_('sendPhoto', {chat_id:String(chat), photo:a.url2, caption:(a.cap !== undefined ? a.cap : '📊 ' + a.tieu)}); if(!j2.ok){ ok = false; zLog_('Gửi ảnh lỗi: ' + (j2.description || j.description || j2.error_code)); } }
  });
  return ok;
}
// Xoá ảnh cũ hơn 1 ngày (vào thùng rác: link ngừng hoạt động)
function zDonAnh_(){
  var it = DriveApp.getFoldersByName(ZANH_THU_MUC); if(!it.hasNext()) return 0;
  var han = Date.now() - 864e5, n = 0, fs = it.next().getFiles();
  while(fs.hasNext()){ var f = fs.next(); if(f.getDateCreated().getTime() < han){ f.setTrashed(true); n++; } }
  if(n) zLog_('Đã xoá ' + n + ' ảnh biểu đồ cũ');
  return n;
}
SRV.zaloXemAnh = function(loais){
  zAdmin_(); var D = zData_(), mau = zMau_(), ds = (loais || []).map(function(k){ return String(k).toUpperCase(); }).filter(function(k){ return zHopLe_(k, mau); }); if(!ds.length) ds = ['BGD'];
  var out = []; ds.forEach(function(k){ zAnhBlob_(k, D).forEach(function(a){ out.push({tieu:a.tieu, b64:Utilities.base64Encode(a.blob.getBytes())}); }); });
  return {anh:out};
};

// ---------- xử lý lệnh từ Zalo ----------
var Z_HD = 'Lệnh bot Baliogo:\n/id – xem mã chat\n/dangky – xin nhận báo cáo\n/baocao – bản tin hôm qua (/baocao 05/11)\n/kd /kho /sx /mua /kt /ns – báo cáo từng phòng\n/ton <mã> – tồn kho 1 mã\n/bieudo – ảnh biểu đồ (/bieudo kho)';

// Ngày nhà máy nghỉ: Chủ nhật hoặc ngày khai ở Thiết lập chung (khoá NGAY_NGHI, dạng 2026-12-05, cách nhau dấu phẩy)
function ngayNghi_(ymd){
  var d = new Date(String(ymd) + 'T12:00:00'); if(d.getDay() === 0) return true;
  try{ var c = read_('CAU_HINH', tz_()), r = c.v.filter(function(x){ return x[0] === 'NGAY_NGHI'; })[0]; return !!r && String(r[1]).split(/[,; \n]+/).indexOf(String(ymd)) >= 0; }catch(e){ return false; }
}
// Số liệu hôm nay lấy từ chấm công: đi làm, nghỉ theo ký hiệu, chưa chấm
function ccHomNay_(ngay){
  var tz = tz_(), ky = ngay.slice(0, 7), d = 'D' + ngay.slice(8, 10), nv = read_('NHAN_VIEN', tz), iT = nv.h.indexOf('TRANG_THAI'), tong = 0;
  nv.v.forEach(function(r){ if(r[iT] === 'Đang làm' || r[iT] === 'Thử việc') tong++; });
  var kh = read_('DM_KY_HIEU_CONG', tz), iKH = kh.h.indexOf('KY_HIEU'), iTC = kh.h.indexOf('TINH_CONG'), tc = {};
  kh.v.forEach(function(r){ tc[String(r[iKH]).trim().toUpperCase()] = parseFloat(String(r[iTC]).replace(',', '.')) || 0; });
  var cc = read_('CHAM_CONG', tz), iK = cc.h.indexOf('KY'), iD = cc.h.indexOf(d), o = {co:0, dilam:0, nghi:0};
  if(iD < 0) return o;
  cc.v.forEach(function(r){ if(String(r[iK]).slice(0, 7) !== ky) return; var v = String(r[iD]).trim(); if(v === '') return; o.co++;
    var n = parseFloat(v.replace(',', '.')); if(!isNaN(n)){ if(n > 0) o.dilam++; else o.nghi++; return; }
    if((tc[v.toUpperCase()] || 0) > 0) o.dilam++; else o.nghi++; });
  o.tong = Math.max(tong, o.co); return o;
}
function zXuLy_(chat, ten, text, nhom){
  text = String(text||'').trim();
  var vt = text.search(/(^|\s)\/+[a-zA-Z]/);   // bỏ phần @Bot ... đứng trước lệnh
  if(vt >= 0) text = text.slice(vt).trim(); else if(nhom) return;   // trong nhóm chỉ trả lời khi có lệnh /...
  var m = text.match(/^\/*(\S+)\s*(.*)$/); if(!m) return;
  var lenh = m[1].toLowerCase(), tham = m[2], N = zNhanDs_(), r = N.v.filter(function(x){ return String(x.CHAT_ID) === String(chat); })[0];
  if(lenh === 'id') return zGui_(chat, 'Mã chat của bạn: ' + chat + (r ? '\nTrạng thái: ' + r.TRANG_THAI : '\nGõ /dangky để xin nhận báo cáo.'));
  if(lenh === 'dangky'){
    if(r) return zGui_(chat, 'Bạn đã đăng ký. Trạng thái: ' + r.TRANG_THAI + '.');
    N.sh.appendRow(BANG_MOI.ZALO_NHAN.map(function(c){ return ({CHAT_ID:String(chat), TEN:ten||'', LOAI:nhom ? 'Nhóm' : 'Cá nhân', BAO_CAO:'BGD', GIO_GUI:'08:30', TRANG_THAI:'Chờ duyệt', NGAY_DK:Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm')})[c] || ''; }));
    bust_(); zLog_('Đăng ký mới: ' + (ten||chat));
    return zGui_(chat, 'Đã ghi nhận. Quản trị ERP duyệt xong bạn sẽ nhận bản tin hằng ngày.');
  }
  if(!r || r.TRANG_THAI !== 'Đang nhận') return zGui_(chat, 'Chào ' + (ten||'bạn') + '. Gõ /dangky để xin nhận báo cáo vận hành Baliogo.');
  var duoc = zTachLoai_(r.BAO_CAO || 'BGD'), all = duoc.indexOf('BGD') >= 0;
  if(lenh === 'baocao'){ var ng = null, d = tham.match(/(\d{1,2})\/(\d{1,2})/); if(d){ ng = Utilities.formatDate(new Date(), tz_(), 'yyyy') + '-' + ('0'+d[2]).slice(-2) + '-' + ('0'+d[1]).slice(-2); }
    return zGui_(chat, (all ? [zBanTin_('BGD', ng)] : duoc.map(function(k){ return zBanTin_(k, ng); })).join('\n\n')); }
  var k = lenh.toUpperCase(); if(ZBC[k]){ if(!all && duoc.indexOf(k) < 0) return zGui_(chat, 'Bạn chưa được cấp báo cáo ' + ZALO_LOAI[k] + '.'); return zGui_(chat, zBanTin_(k)); }
  if(lenh === 'ton') return zGui_(chat, zTon_(tham));
  if(lenh === 'bieudo' || lenh === 'anh'){
    var q = String(tham||'').trim().toUpperCase(), ds = q ? [q] : (all ? ['BGD'] : duoc);
    if(q && !ZANH[q]) return zGui_(chat, 'Gõ /bieudo hoặc /bieudo kd|kho|sx|mua|kt|ns');
    if(q && !all && duoc.indexOf(q) < 0) return zGui_(chat, 'Bạn chưa được cấp báo cáo ' + ZALO_LOAI[q] + '.');
    var D = zData_(), cache = {}, a = []; ds.forEach(function(k){ a = a.concat(zAnhUrl_(k, D, cache)); });
    if(!a.length) return zGui_(chat, 'Chưa có số liệu để vẽ biểu đồ.');
    return zGuiAnh_(chat, a);
  }
  return zGui_(chat, Z_HD);
}
// Xử lý 1 sự kiện tin nhắn (dùng chung cho getUpdates và Webhook)
function zMotTin_(u){
  var m = u.message || (u.result && u.result.message) || {}, c = m.chat || {}, chat = c.id || (m.from && m.from.id), fr = m.from || {};
  if(!chat){ zLog_('Tin không đọc được: ' + JSON.stringify(u).slice(0, 200)); return false; }
  var nhom = /group/i.test(String(c.chat_type || c.type || '')) || (fr.id && String(fr.id) !== String(chat));
  var ten = nhom ? (c.display_name || c.name || c.title || ('Nhóm của ' + (fr.display_name || fr.name || ''))) : (fr.display_name || fr.name || '');
  zLog_('Tin ' + (nhom ? 'nhóm ' : '') + (ten || chat) + ': ' + String(m.text || '[không phải chữ]').slice(0, 40));
  if(!m.text) return true;
  try{ zXuLy_(chat, ten, m.text, nhom); }catch(e){ zLog_('Lỗi lệnh: ' + e.message); try{ zGui_(chat, 'Lỗi: ' + e.message); }catch(e2){} }
  return true;
}
// Webhook: Zalo gọi doPost của web app, khoá bí mật nằm ở ?k=
function zWebhook_(e){
  var out = ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
  var k = String((e && e.parameter && e.parameter.k) || ''), key = String(hethong_().ZALO_WH_KEY || '');
  if(!key || k !== key) return out;
  var u = {}; try{ u = JSON.parse((e.postData && e.postData.contents) || '{}'); }catch(er){ return out; }
  if(u && (u.message || (u.result && u.result.message))){ var lock = LockService.getScriptLock(); try{ lock.waitLock(20000); }catch(er){} try{ zMotTin_(u); bust_(); } finally { try{ lock.releaseLock(); }catch(er){} } }
  return out;
}
function zUrlApp_(){ var u = ''; try{ u = ScriptApp.getService().getUrl() || ''; }catch(e){} return u.replace(/\/dev$/, '/exec'); }
function zBatWebhook_(){
  var key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8), url = zUrlApp_();
  if(!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) throw new Error('Không lấy được địa chỉ web app (' + url + ').');
  htGhi_('ZALO_WH_KEY', key);
  var j = zGoi_('setWebhook', {url:url + '?k=' + key, secret_token:key});
  if(!j.ok){ htGhi_('ZALO_WH_KEY', ''); throw new Error('Zalo không nhận webhook: ' + (j.description || j.error_code)); }
  var v = (j.result || {}).verification || {};
  zLog_('Bật nhận tin tức thì (webhook): ' + (v.outcome || 'đã lưu') + (v.hint ? ' · ' + v.hint : ''));
  return {ok:true, kiemTra:v.outcome || '', goiY:v.hint || ''};
}
function zDocTin_(soi){
  var t0 = Date.now(), n = 0;
  while(Date.now() - t0 < 40000){
    var j = zGoi_('getUpdates', {timeout:String(n || soi === 'nhanh' ? 3 : 20)});
    if(soi) zLog_('Zalo trả: ' + JSON.stringify(j).slice(0, 300));
    if(!j || !j.ok || !j.result){ var ma = j && j.error_code, mt = j && (j.description || j.message || ''); if(j && !j.ok && ma !== 408 && !/time ?out|no.*update/i.test(mt)){ zLog_('Zalo báo lỗi khi đọc tin: ' + (ma || '') + ' ' + mt); if(n === 0) throw new Error('Zalo báo lỗi khi đọc tin: ' + (ma || '') + ' ' + mt + (/webhook/i.test(mt) ? ' (bot đang đặt webhook, cần gỡ webhook trong Zalo Bot Creator)' : '')); } break; }
    var us = j.result instanceof Array ? j.result : [j.result], co = false;
    us.forEach(function(u){ if(zMotTin_(u)){ co = true; n++; } });
    if(!co) break;
  }
  return n;
}
function zGuiDinhKy_(){
  var N = zNhanDs_(), tz = tz_(), now = new Date(), gio = Utilities.formatDate(now, tz, 'HH:mm'), hom = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), iL = N.h.indexOf('LAN_GUI'), n = 0, cache = {}; var dbg = [];
  N.v.forEach(function(r){
    var g = gioChuan_(r.GIO_GUI || '08:30'); if(/^\d:/.test(g)) g = '0' + g;
    var daGui = String(r.LAN_GUI||'').slice(0,10) === hom;
    dbg.push((r.TEN||'?') + ' [gio=' + JSON.stringify(r.GIO_GUI) + '→' + g + ', lan=' + JSON.stringify(r.LAN_GUI) + ', tt=' + JSON.stringify(r.TRANG_THAI) + ', nay=' + gio + ']');
    if(r.TRANG_THAI !== 'Đang nhận' || daGui || gio < g){
      // ghi lý do bỏ qua 1 lần/ngày/người khi đã tới giờ, để biết vì sao bản tin không đi
      if(gio >= g && r.TRANG_THAI === 'Đang nhận'){ var sk = 'zskip_' + hom + '_' + r.CHAT_ID; if(!cache_().get(sk)){ cache_().put(sk, '1', 86400); zLog_('Bỏ qua ' + (r.TEN||r.CHAT_ID) + ': giờ đặt ' + g + ', đã gửi hôm nay=' + daGui + ', lần gửi ghi "' + String(r.LAN_GUI||'') + '"'); } }
      return;
    }
    var ds = zTachLoai_(r.BAO_CAO || 'BGD'); if(!ds.length){ if(/DON|POD/i.test(String(r.BAO_CAO||''))) return; ds = ['BGD']; }
    var txt = ds.map(function(k){ return cache[k] || (cache[k] = zBanTin_(k)); }).join('\n\n');
    var ok = zGui_(r.CHAT_ID, txt); n++;
    if(ok && zCoAnh_(r.BAO_CAO)){ try{ var D = cache._D || (cache._D = zData_()), a = []; ds.forEach(function(k){ a = a.concat(zAnhUrl_(k, D, cache)); }); if(!zGuiAnh_(r.CHAT_ID, a)) ok = false; }catch(e){ zLog_('Lỗi ảnh: ' + e.message); } }
    var rk = 'zretry_' + hom + '_' + r.CHAT_ID, nth = +(cache_().get(rk) || 0) + 1; if(!ok) cache_().put(rk, String(nth), 86400);
    // lỗi thì để trống ngày gửi để 5 phút sau thử lại, tối đa 6 lần/ngày (trước đây lỗi 1 lần là bỏ cả ngày)
    N.sh.getRange(r._r, iL+1).setNumberFormat('@').setValue(ok || nth >= 6 ? Utilities.formatDate(now, tz, 'yyyy-MM-dd HH:mm') + (ok ? '' : ' lỗi') : 'lỗi ' + Utilities.formatDate(now, tz, 'dd/MM HH:mm') + ' thử lại');
    zLog_('Gửi bản tin ' + ds.join('+') + (zCoAnh_(r.BAO_CAO) ? ' + ảnh' : '') + ' cho ' + (r.TEN||r.CHAT_ID) + (ok ? '' : ' (LỖI)'));
  });
  try{ htGhi_('ZALO_DEBUG', dbg.join(' ; ').slice(0, 900)); }catch(e){}
  return n;
}
function zaloTick_(){
  if(!zTok_()) return;
  var lock = LockService.getScriptLock(); if(!lock.tryLock(1000)) return;
  try{ var a = hethong_().ZALO_WH_KEY ? 0 : zDocTin_(), b = zGuiDinhKy_(); if(!cache_().get('zdon_anh')){ cache_().put('zdon_anh', '1', 3600); try{ zDonAnh_(); }catch(e){} } htGhi_('ZALO_TICK', Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm') + ' · ' + a + ' tin · ' + b + ' bản tin · bản máy chủ 22/11-c · ' + zNhanDs_().v.length + ' người nhận'); if(b) bust_(); }
  catch(e){ zLog_('Lỗi chạy: ' + e.message); }
  finally{ lock.releaseLock(); }
};
// ---------- gọi từ app (chỉ quản trị) ----------
function zAdmin_(){ var me = meNow_(); if(!me.admin) throw new Error('Chỉ quản trị hệ thống dùng được bot Zalo.'); return me; }
SRV.zaloTrangThai = function(){
  zAdmin_(); var ht = hethong_(), tok = String(ht.ZALO_TOKEN||'').trim(), tg = [];
  try{ tg = ScriptApp.getProjectTriggers().filter(function(t){ return t.getHandlerFunction() === 'zaloTuDong'; }); }catch(e){}
  var log = []; try{ log = JSON.parse(cache_().get('zalo_log') || '[]'); }catch(e){}
  if(!log.length){ try{ log = JSON.parse(String(ht.ZALO_LOG || '[]')); }catch(e){} }
  return {coToken:!!tok, duoi:tok ? '…' + tok.slice(-4) : '', ten:String(ht.ZALO_TEN||''), tick:String(ht.ZALO_TICK||'') + ' ‖ ' + String(ht.ZALO_DEBUG||''), lich:tg.length > 0, wh:!!String(ht.ZALO_WH_KEY||''), log:log};
};
SRV.zaloLuuToken = function(tok){
  zAdmin_(); tok = String(tok||'').trim(); if(!/^\d+:[\w-]{10,}$/.test(tok)) throw new Error('Token không đúng dạng (số:chuỗi).');
  var j = zGoi_('getMe', {}, tok); if(!j.ok) throw new Error('Zalo từ chối token: ' + (j.description || j.error_code || 'không rõ'));
  var r = j.result || {}; htGhi_('ZALO_TOKEN', tok); htGhi_('ZALO_TEN', r.account_name || r.display_name || r.name || ''); zLog_('Đã lưu token bot ' + (r.account_name || r.display_name || ''));
  var wh = null; try{ wh = zBatWebhook_(); }catch(e){ zLog_('Chưa bật được webhook: ' + e.message); }
  return {ok:true, ten:r.account_name || r.display_name || r.name || '', wh:wh};
};
SRV.zaloWebhook = function(bat){ zAdmin_(); if(bat) return zBatWebhook_(); var j = zGoi_('deleteWebhook', {}); htGhi_('ZALO_WH_KEY', ''); zLog_('Tắt webhook: ' + (j.ok ? 'xong' : (j.description || j.error_code))); return {ok:true}; };
SRV.zaloXoaToken = function(){ zAdmin_(); try{ zGoi_('deleteWebhook', {}); }catch(e){} htGhi_('ZALO_WH_KEY', ''); htGhi_('ZALO_TOKEN', ''); zLog_('Đã gỡ token'); return {ok:true}; };
SRV.zaloXem = function(loai, mau){ zAdmin_(); return {text:zBanTin_(loai || 'BGD', null, mau && mau.muc ? mau : null)}; };
// Gửi ngay: nhiều người/nhóm, kèm lời nhắn tự soạn và/hoặc các bản tin
SRV.zaloGui = function(chats, loais, text){
  zAdmin_(); var fl = (loais || []).filter(function(k){ return /^FILE:/i.test(String(k)); }).map(function(k){ return String(k).slice(5).trim(); }); loais = (loais || []).filter(function(k){ return !/^FILE:/i.test(String(k)); });
  chats = (chats || []).map(String).filter(String); if(!chats.length) throw new Error('Chưa chọn người nhận.');
  var mau = zMau_(), ds = (loais || []).map(function(k){ return String(k).toUpperCase(); }).filter(function(k){ return zHopLe_(k, mau); });
  text = String(text || '').trim(); var coAnh = (loais || []).some(function(k){ return String(k).toUpperCase() === 'ANH'; });
  if(!text && !ds.length && !coAnh && !fl.length) throw new Error('Chưa có nội dung: soạn lời nhắn hoặc chọn bản tin.');
  var noi = (text ? [text] : []).concat(ds.map(function(k){ return zBanTin_(k); })).join('\n\n'), loi = [], ten = {};
  var anh = []; if(coAnh){ var D = zData_(), cache = {}; (ds.length ? ds : ['BGD']).forEach(function(k){ anh = anh.concat(zAnhUrl_(k, D, cache)); }); }
  // Ảnh có sẵn trên Drive (dán link/ID ở màn Bot Zalo): chép vào thư mục ảnh tạm (tự xoá sau 1 ngày), chia sẻ link rồi gửi
  fl.forEach(function(id){ if(/^ERPANH_/.test(id)){ var u0='https://erp-baliogo.com/anh/' + id + '.png'; anh.push({tieu:'Ảnh hướng dẫn', cap:'', url:u0, url2:u0}); return; } var f = zThuMucAnh_().createFile(DriveApp.getFileById(id).getBlob()); f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); anh.push({tieu:'Ảnh kết quả', cap:'', url:'https://lh3.googleusercontent.com/d/' + f.getId(), url2:'https://drive.google.com/uc?export=view&id=' + f.getId()}); });
  zNhanDs_().v.forEach(function(r){ ten[String(r.CHAT_ID)] = r.TEN || r.CHAT_ID; });
  chats.forEach(function(c){ var ok = noi ? zGui_(c, noi) : true; if(ok && anh.length) ok = zGuiAnh_(c, anh); if(!ok) loi.push(ten[c] || c); });
  zLog_('Gửi ngay ' + (ds.join('+') || (noi ? 'lời nhắn' : '')) + (anh.length ? ' + ' + anh.length + ' ảnh' : '') + ' cho ' + chats.map(function(c){ return ten[c] || c; }).join(', ') + (loi.length ? ' (LỖI: ' + loi.join(', ') + ')' : ''));
  if(loi.length === chats.length) throw new Error('Zalo không nhận tin. Người nhận phải nhắn cho bot trước (ví dụ gõ /id).');
  return {ok:true, n:chats.length - loi.length, loi:loi};
};
SRV.zaloGuiNgay = function(chat, loai){ return SRV.zaloGui([chat], String(loai||'BGD').split(/[,; ]+/), ''); };
SRV.zaloDocNgay = function(){ zAdmin_(); var n = zDocTin_(true); bust_(); zLog_('Đọc ngay: ' + n + ' tin mới'); if(!n){ try{ zLog_('Webhook: ' + JSON.stringify(zGoi_('getWebhookInfo', {})).slice(0, 250)); }catch(e){} } return {ok:true, n:n}; };
SRV.zaloBatLich = function(bat){
  zAdmin_(); var tg = ScriptApp.getProjectTriggers().filter(function(t){ return t.getHandlerFunction() === 'zaloTuDong'; });
  tg.forEach(function(t){ ScriptApp.deleteTrigger(t); });
  if(bat) ScriptApp.newTrigger('zaloTuDong').timeBased().everyMinutes(5).create();
  zLog_(bat ? 'Bật chạy tự động 5 phút/lần' : 'Tắt chạy tự động'); return {ok:true, lich:!!bat};
};

// ===================== AN TOÀN DỮ LIỆU: khoá Sheet, sao lưu đêm, chuẩn hoá để chuyển SQL =====================
// Khoá chính = cột đầu mỗi bảng. Khoá ngoại: [bảng con, cột, bảng cha, cột cha]
var KHOA_NGOAI = [
  ['DONG_PHIEU','ID_PHIEU','PHIEU','ID_PHIEU'],['DONG_PHIEU','MA_HANG','DM_HANG','MA_HANG'],['DONG_PHIEU','MA_LSX','LENH_SX','MA_LSX'],
  ['PHIEU','KHO','DM_KHO','MA_KHO'],['PHIEU','MA_LOAI_NV','DM_LOAI_NV','MA_LOAI_NV'],['PHIEU','MA_DOI_TAC','DM_DOI_TAC','MA_DOI_TAC'],['PHIEU','MA_LSX','LENH_SX','MA_LSX'],
  ['TON_DAU','KHO','DM_KHO','MA_KHO'],['TON_DAU','MA_HANG','DM_HANG','MA_HANG'],['DM_HANG','KHO_MAC_DINH','DM_KHO','MA_KHO'],
  ['LENH_SX','MA_HANG_TP','DM_HANG','MA_HANG'],['LENH_SX','MA_KHSX','KE_HOACH_SX','MA_KHSX'],['KE_HOACH_SX','MA_HANG_TP','DM_HANG','MA_HANG'],
  ['DINH_MUC','MA_HANG_TP','DM_HANG','MA_HANG'],['DINH_MUC','MA_HANG_NVL','DM_HANG','MA_HANG'],
  ['DON_MUA','MA_DOI_TAC','DM_DOI_TAC','MA_DOI_TAC'],['DON_MUA','MA_HANG','DM_HANG','MA_HANG'],['DON_MUA_GIAO','ID_DONG','DON_MUA','ID'],['DM_HANG_MUA','MA_HANG','DM_HANG','MA_HANG'],
  ['DON_BAN','MA_KH','DM_DOI_TAC','MA_DOI_TAC'],['DON_BAN','MA_HANG','DM_HANG','MA_HANG'],
  ['NHAN_VIEN','MA_PB','DM_PHONG_BAN','MA_PB'],['CHAM_CONG','MA_NV','NHAN_VIEN','MA_NV'],['TANG_CA','MA_NV','NHAN_VIEN','MA_NV'],['NGHI_PHEP','MA_NV','NHAN_VIEN','MA_NV'],
  ['CO_CAU_LUONG','MA_NV','NHAN_VIEN','MA_NV'],['BANG_LUONG','MA_NV','NHAN_VIEN','MA_NV'],['HOP_DONG','MA_NV','NHAN_VIEN','MA_NV'],['HO_SO_GIAY_TO','MA_NV','NHAN_VIEN','MA_NV'],
  ['KT_DONG_TIEN','MA_TK','DM_TAI_KHOAN_TIEN','MA_TK'],['KT_DONG_TIEN','MA_KM','DM_KHOAN_MUC','MA_KM'],['KT_NGAN_SACH','MA_KM','DM_KHOAN_MUC','MA_KM'],
  ['KT_DOANH_THU','MA_DOI_TAC','DM_DOI_TAC','MA_DOI_TAC'],['KT_DOANH_THU','MA_HANG','DM_HANG','MA_HANG']];
var KHONG_PK = {PHAN_QUYEN:1, LOI_DU_LIEU:1, NGUOI_DUNG:1};
function kieuCot_(t, c){
  if(c === "LUONG_TU_KY") return "TEXT";
  if(/^D\d\d$/.test(c)) return t === 'TANG_CA' ? 'NUMERIC(6,2)' : 'TEXT';
  if(/^(NGAY|TU_NGAY|DEN_NGAY|HSD|HIEU_LUC|HIEU_LUC_TU|HET_HAN|HAN_NOP|HAN_THU|NGAY_[A-Z_]+|[A-Z_]+_NGAY)$/.test(c) && !/NGAY_TRONG_THANG|SO_NGAY|NGAY_KHOA|NGAY_DK|NGAY_NHAP_SO/.test(c)) return 'DATE';
  if(/^(SL|SL_[A-Z_0-9]+|DON_GIA|THANH_TIEN|SO_TIEN|DOANH_THU|THUE_VAT|DA_THU|GIA_TRI_[A-Z_]+|SO_NGAY|SO_CAN|DA_NHAN|DINH_BIEN|SO_DU_DAU|CK_PT|TY_LE[A-Z_]*|TON_TOI_THIEU|DUNG_TICH_L|LUONG_[A-Z_]+|HT_[A-Z_]+|THUONG_[A-Z_]+|GIA_OT_[A-Z_]+|CONG_[A-Z_]+|OT_[A-Z_]+|PHEP|NGHI_LE|TIEN_LAM_THEM|AN_CA|TONG_THU_NHAP|BH_NLD|KPCD|THUE_TNCN|TAM_UNG|TRUY_THU|TRUY_LINH|THUC_LINH|TN_TINH_THUE|NGUOI_PT|MUC_LUONG|THU_TU)$/.test(c)) return 'NUMERIC(18,4)';
  return 'TEXT';
}
function laMa_(c){ return /^(MA_|ID|SO_DON$|SO_PHIEU$|SO_HD$|KY$|KHO$|KHO_MAC_DINH$)/.test(c); }
function chuanBaoCao_(t){
  var out = [], pk = {};
  function them(bang, loai, so, vd){ if(so) out.push({bang:bang, loai:loai, so:so, vd:vd.slice(0, 5)}); }
  Object.keys(t).forEach(function(n){
    var T = t[n]; if(!T || !T.h || !T.h.length) return; var k0 = T.h[0], seen = {}, trung = [], rong = 0;
    pk[n] = {}; T.v.forEach(function(r){ var k = String(r[0]); pk[n][k.trim().toUpperCase()] = 1; if(k === '') rong++; else if(seen[k]) trung.push(k); else seen[k] = 1; });
    if(!KHONG_PK[n]){ them(n, 'Khoá chính ' + k0 + ' bị trùng', trung.length, trung); them(n, 'Khoá chính ' + k0 + ' bị trống', rong, []); }
    T.h.forEach(function(c, j){
      var ty = kieuCot_(n, c), sai = [], ma = [];
      T.v.forEach(function(r){ var x = r[j]; if(x === '' || x == null) return; var s = String(x);
        if(ty === 'DATE' && !/^\d{4}-\d{2}-\d{2}/.test(s)) sai.push(s);
        else if(/^NUMERIC/.test(ty) && isNaN(Number(String(s).replace(',', '.')))) sai.push(s);
        if(laMa_(c) && (s !== s.trim() || /\s{2,}/.test(s))) ma.push('"' + s + '"'); });
      them(n, 'Cột ' + c + ' sai kiểu ' + (ty === 'DATE' ? 'ngày' : 'số'), sai.length, sai);
      them(n, 'Mã ' + c + ' có khoảng trắng thừa', ma.length, ma);
    });
  });
  KHOA_NGOAI.forEach(function(f){
    var T = t[f[0]], P = pk[f[2]]; if(!T || !T.h || !P) return; var j = T.h.indexOf(f[1]); if(j < 0) return; var mo = {};
    T.v.forEach(function(r){ var s = String(r[j]||'').trim(); if(s && !P[s.toUpperCase()]) mo[s] = (mo[s]||0) + 1; });
    var ks = Object.keys(mo), dem = ks.reduce(function(a, k){ return a + mo[k]; }, 0);
    them(f[0], f[1] + ' không có trong ' + f[2], dem, ks.map(function(k){ return k + (mo[k] > 1 ? ' ×' + mo[k] : ''); }));
  });
  return out;
}
function sqlSchema_(t){
  var q = function(s){ return '"' + String(s).toLowerCase() + '"'; }, L = ['-- ERP Nhà máy Khoái Châu · lược đồ PostgreSQL sinh tự động ' + Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'), '-- Nạp CSV cùng thư mục: \\copy <bảng> FROM \'<bảng>.csv\' CSV HEADER', ''];
  Object.keys(t).forEach(function(n){ var T = t[n]; if(!T || !T.h || !T.h.length) return;
    L.push('CREATE TABLE ' + q(n) + ' (\n' + T.h.map(function(c, j){ return '  ' + q(c) + ' ' + kieuCot_(n, c) + (j === 0 && !KHONG_PK[n] ? ' PRIMARY KEY' : ''); }).join(',\n') + '\n);'); });
  L.push('', '-- Khoá ngoại: chạy sau khi đã sửa hết lỗi "không có trong" ở báo cáo chuẩn dữ liệu');
  KHOA_NGOAI.forEach(function(f){ if(t[f[0]] && t[f[2]]) L.push('ALTER TABLE ' + q(f[0]) + ' ADD FOREIGN KEY (' + q(f[1]) + ') REFERENCES ' + q(f[2]) + ' (' + q(f[3]) + ');'); });
  return L.join('\n') + '\n';
}
function csv_(T){ var e = function(x){ x = x == null ? '' : String(x); return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
  return [T.h].concat(T.v).map(function(r){ return r.map(e).join(','); }).join('\r\n') + '\r\n'; }
function tatCaBang_(){ var tz = tz_(), t = {}; TABLES.concat(LAZY, ['THAM_SO_LUONG','TANG_CA']).forEach(function(n){ if(!t[n]) t[n] = read_(n, tz); }); return t; }
// ---------- khoá Sheet ----------
function khoaSheet_(bat){
  var ss = ss_(), chu = '', n = 0, bo = {};
  try{ chu = DriveApp.getFileById(SS_ID).getOwner().getEmail(); }catch(e){}
  ss.getSheets().forEach(function(sh){
    var ps = sh.getProtections(SpreadsheetApp.ProtectionType.SHEET), p = ps.filter(function(x){ return x.getDescription() === 'ERP_KHOA'; })[0];
    if(!bat){ if(p){ p.remove(); n++; } return; }
    if(!p) p = sh.protect().setDescription('ERP_KHOA');
    p.setWarningOnly(false);
    var ed = p.getEditors().filter(function(u){ return u.getEmail() !== chu; }); ed.forEach(function(u){ bo[u.getEmail()] = 1; });
    if(ed.length) p.removeEditors(ed);
    if(p.canDomainEdit()) p.setDomainEdit(false);
    n++;
  });
  htGhi_('KHOA_SHEET', bat ? Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm') : '');
  return {ok:true, n:n, bo:Object.keys(bo)};
}
// ---------- sao lưu đêm ----------
function thuMuc_(cha, ten){ var it = cha.getFoldersByName(ten); return it.hasNext() ? it.next() : cha.createFolder(ten); }
function saoLuuDem_(){
  var tz = tz_(), ngay = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), file = DriveApp.getFileById(SS_ID), goc = thuMuc_(DriveApp.getRootFolder(), 'ERP_KhoaiChau_SaoLuu');
  var cu = goc.getFoldersByName(ngay); while(cu.hasNext()) cu.next().setTrashed(true);
  var f = goc.createFolder(ngay), t = tatCaBang_(), blobs = [];
  file.makeCopy('ERP_KhoaiChau_' + ngay, f);
  Object.keys(t).forEach(function(n){ if(t[n].h.length) blobs.push(Utilities.newBlob(csv_(t[n]), 'text/csv', n + '.csv')); });
  blobs.push(Utilities.newBlob(sqlSchema_(t), 'text/plain', 'schema_postgres.sql'));
  var bc = chuanBaoCao_(t); blobs.push(Utilities.newBlob(bc.map(function(x){ return x.bang + '\t' + x.loai + '\t' + x.so + '\t' + x.vd.join(' | '); }).join('\n') || 'Không có lỗi', 'text/plain', 'bao_cao_chuan.tsv'));
  f.createFile(Utilities.zip(blobs, 'ERP_KhoaiChau_' + ngay + '_csv_sql.zip'));
  // giữ 30 bản gần nhất
  var ds = [], it = goc.getFolders(); while(it.hasNext()){ var x = it.next(); if(/^\d{4}-\d{2}-\d{2}$/.test(x.getName())) ds.push(x); }
  ds.sort(function(a, b){ return a.getName() < b.getName() ? 1 : -1; }).slice(30).forEach(function(x){ x.setTrashed(true); });
  htGhi_('SAO_LUU', Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm') + ' · ' + Object.keys(t).length + ' bảng · ' + bc.length + ' nhóm lỗi');
  htGhi_('SAO_LUU_THU_MUC', goc.getUrl());
  return {ok:true, ngay:ngay, loi:bc.length};
}
// ---------- gọi từ app ----------
SRV.anToanTrangThai = function(){
  zAdmin_(); var ht = hethong_(), tg = []; try{ tg = ScriptApp.getProjectTriggers().map(function(x){ return x.getHandlerFunction(); }); }catch(e){}
  return {khoa:String(ht.KHOA_SHEET||''), saoLuu:String(ht.SAO_LUU||''), thuMuc:String(ht.SAO_LUU_THU_MUC||''), lichSaoLuu:tg.indexOf('saoLuuDem') >= 0, lichZalo:tg.indexOf('zaloTuDong') >= 0};
};
SRV.khoaSheet = function(bat){ zAdmin_(); var r = khoaSheet_(!!bat); return r; };
SRV.saoLuuNgay = function(){ zAdmin_(); return saoLuuDem_(); };
// Khôi phục các đơn mua có trong bản sao lưu nhưng đã mất khỏi bảng DON_MUA (không đụng đơn đang có, không đè dữ liệu mới).
// thu = true: chỉ đếm, chưa ghi. boQua: các số PO đã xoá chủ ý, không đưa lại.
SRV.khoiPhucDonMua = function(ngay, thu, boQua){
  zAdmin_(); ngay = String(ngay || '').trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) throw new Error('Ngày bản sao lưu viết dạng 2026-12-07.');
  var fo = thuMuc_(DriveApp.getRootFolder(), 'ERP_KhoaiChau_SaoLuu').getFoldersByName(ngay);
  if(!fo.hasNext()) throw new Error('Không có thư mục sao lưu ngày ' + ngay + '.');
  var fi = fo.next().getFilesByName('ERP_KhoaiChau_' + ngay);
  if(!fi.hasNext()) throw new Error('Thư mục sao lưu ' + ngay + ' không có bản sao Google Sheet.');
  var sb = SpreadsheetApp.openById(fi.next().getId()).getSheetByName('DON_MUA');
  if(!sb) throw new Error('Bản sao lưu không có bảng DON_MUA.');
  var tz = tz_(), lock = lock_();
  try{
    var sh = ss_().getSheetByName('DON_MUA'), v = sh.getDataRange().getValues(), h = v[0], j = h.indexOf('SO_DON');
    var bv = sb.getDataRange().getValues(), bh = bv[0], bj = bh.indexOf('SO_DON');
    if(j < 0 || bj < 0) throw new Error('Thiếu cột SO_DON.');
    var K = function(r, hh){ return ['NGAY','MA_DOI_TAC','MA_HANG','SL_DAT','DON_GIA'].map(function(c){ var k = hh.indexOf(c); return k < 0 ? '' : String(cell_(r[k], tz)).trim(); }).join('|'); };
    var co = {}, sg = {}, bo = {};
    v.slice(1).forEach(function(r){ if(r.join('') === '') return; co[String(r[j]).trim().toUpperCase()] = 1; sg[K(r, h)] = 1; });
    String(boQua || '').split(/[,;\s]+/).filter(String).forEach(function(x){ bo[x.toUpperCase()] = 1; });
    var them = [], ds = {}, trung = 0, boDem = {};
    bv.slice(1).forEach(function(r){
      var so = String(r[bj]).trim(); if(!so || r.join('') === '') return; var U = so.toUpperCase();
      if(co[U]) return;
      if(bo[U]){ boDem[so] = 1; return; }
      if(sg[K(r, bh)]){ trung++; return; }   // cùng nội dung đã có dưới số PO khác (do đổi số BL/BW)
      ds[so] = (ds[so] || 0) + 1;
      them.push(h.map(function(c){ var k = bh.indexOf(c); return k < 0 ? '' : r[k]; }));
    });
    var kq = {ngay:ngay, thu:!!thu, soDon:Object.keys(ds).length, soDong:them.length, boQua:Object.keys(boDem), trungNoiDung:trung, hienCo:v.length - 1, ds:Object.keys(ds).slice(0, 60)};
    if(thu || !them.length) return kq;
    var cu = v.slice(1), giu = cu.filter(function(r){ return r.join('') !== ''; });
    ghiThay_(sh, h, cu, giu.concat(them));
    bust_(); kq.daGhi = them.length; return kq;
  } finally { lock.releaseLock(); }
};
SRV.chuanKiemTra = function(){ zAdmin_(); return {ds:chuanBaoCao_(tatCaBang_())}; };
SRV.sqlSchema = function(){ zAdmin_(); return {sql:sqlSchema_(tatCaBang_())}; };

// ===================== MUA HÀNG: nạp lại dữ liệu theo dõi PO từ Excel phòng Mua =====================
// Thay các dòng có cùng khoá (keys) bằng dòng mới; bảng giữ nguyên các dòng khác.
function thayDong_(name, col, keys, objs){
  var sh = ss_().getSheetByName(name), v = sh.getDataRange().getValues(), h = v[0], j = h.indexOf(col);
  var keep = v.slice(1).filter(function(r){ return r.join('') !== '' && !keys[String(r[j])]; });
  var add = objs.map(function(o){ return h.map(function(c){ return o[c] == null ? '' : o[c]; }); });
  var all = keep.concat(add);
  if(sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow()-1, h.length).clearContent();
  if(all.length){ var rg = sh.getRange(2, 1, all.length, h.length); rg.setNumberFormat('@'); rg.setValues(all.map(function(r){ return r.map(function(c){ return c instanceof Date ? Utilities.formatDate(c, tz_(), 'yyyy-MM-dd') : (typeof c === 'number' ? c : String(c)); }); })); }
  h.forEach(function(c, k){ if(/^(SL|SL_|DON_GIA|SO_TIEN|GT_|DUNG_SAI|LAN$)/.test(c) && all.length) sh.getRange(2, k+1, all.length, 1).setNumberFormat('#,##0.##'); });
  return {giu:keep.length, them:add.length};
}
function obj_(h, r){ var o = {}; h.forEach(function(c, i){ o[c] = r[i]; }); return o; }
SRV.napMuaHang = function(fileId){
  zAdmin_(); nangCap_();
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), ss = ss_(), lock = lock_(), kq = {};
  try{
    // 1. Nhà cung cấp: thêm NCC mới, ghi mã cũ của phòng Mua vào MA_NCC_MUA
    var sh = ss.getSheetByName('DM_DOI_TAC'), v = sh.getDataRange().getValues(), h = v[0], co = {}, doi = false;
    for(var i=1;i<v.length;i++) co[String(v[i][0]).trim()] = i;
    var iMa = h.indexOf('MA_NCC_MUA'), iDc = h.indexOf('DIA_CHI'), iL = h.indexOf('LOAI'); kq.nccMoi = 0;
    d.NCC_MOI.forEach(function(r){ if(co[r[0]] != null) return; var row = h.map(function(){ return ''; }); row[0] = r[0]; row[1] = r[1]; if(iL >= 0) row[iL] = r[2]; if(iDc >= 0) row[iDc] = r[3]; if(r[4] && h.indexOf('MST') >= 0) row[h.indexOf('MST')] = r[4]; if(r[5] && h.indexOf('NGUOI_LIEN_HE') >= 0) row[h.indexOf('NGUOI_LIEN_HE')] = r[5]; v.push(row); co[r[0]] = v.length-1; doi = true; kq.nccMoi++; });
    Object.keys(d.NCC_MA_CU).forEach(function(m){ var i = co[m]; if(i == null) return;
      if(iMa >= 0){ var cu = String(v[i][iMa]||'').split(/[,; ]+/).filter(String); d.NCC_MA_CU[m].forEach(function(x){ if(cu.indexOf(x) < 0) cu.push(x); }); var s = cu.join(', '); if(s !== String(v[i][iMa])){ v[i][iMa] = s; doi = true; } }
      if(iL >= 0 && !v[i][iL]){ v[i][iL] = 'Nhà cung cấp'; doi = true; } });
    if(doi){ sh.getRange(1, 1, v.length, h.length).setNumberFormat('@'); sh.getRange(1, 1, v.length, h.length).setValues(v); }
    // 2. Mã hàng mới (có trong PO nhưng chưa có ở danh mục Kho)
    var hs = ss.getSheetByName('DM_HANG'), hv = hs.getRange(1, 1, hs.getLastRow(), 1).getValues(), coH = {}; kq.hangMoi = 0;
    hv.forEach(function(r){ coH[String(r[0]).trim()] = 1; });
    var hh = hs.getRange(1, 1, 1, hs.getLastColumn()).getValues()[0], HM = ['MA_HANG','TEN_HANG','LOAI_HANG','KHO_MAC_DINH','NHOM','NHAN','DVT','QUY_CACH','DUNG_TICH_L','HANG_LOI','VI_TRI','HSD','QUAN_LY_LO','TON_TOI_THIEU','DANG_DUNG','MA_GOC'];
    var addH = d.HANG_MOI.filter(function(r){ return !coH[r[0]]; }).map(function(r){ var o = obj_(HM, r); return hh.map(function(c){ return o[c] == null ? '' : String(o[c]); }); });
    if(addH.length){ var rg = hs.getRange(hs.getLastRow()+1, 1, addH.length, hh.length); rg.setNumberFormat('@'); rg.setValues(addH); kq.hangMoi = addH.length; }
    // 3. Thông số mua của mã hàng, 4. Đơn mua, 5. Lần giao
    var keyH = {}; d.DM_HANG_MUA.v.forEach(function(r){ keyH[r[0]] = 1; });
    kq.thongSo = thayDong_('DM_HANG_MUA', 'MA_HANG', keyH, d.DM_HANG_MUA.v.map(function(r){ return obj_(d.DM_HANG_MUA.h, r); }));
    var keyD = {}; d.DON_MUA.v.forEach(function(r){ keyD[r[1]] = 1; });
    kq.don = thayDong_('DON_MUA', 'SO_DON', keyD, d.DON_MUA.v.map(function(r){ return obj_(d.DON_MUA.h, r); }));
    kq.giao = thayDong_('DON_MUA_GIAO', 'SO_DON', keyD, d.DON_MUA_GIAO.v.map(function(r){ return obj_(d.DON_MUA_GIAO.h, r); }));
    bust_();
    return kq;
  } finally { lock.releaseLock(); }
};

// ===================== KẾ TOÁN: tải sổ MISA (Nhật ký chung, Nhập xuất tồn) =====================
// rows đã được app đọc từ file Excel và chuẩn hoá cột. Mỗi lần tải thay toàn bộ số của kỳ đó.
SRV.taiSoKT = function(loai, ky, rows, meta){
  var me = can_('KT_TON_KHO', 'Sửa'); nangCap_();
  if(!/^\d{4}-\d{2}$/.test(String(ky))) throw new Error('Kỳ không hợp lệ: ' + ky);
  var bang = loai === 'NKC' ? 'KT_NKC' : loai === 'NXT' ? 'KT_NXT' : ''; if(!bang) throw new Error('Loại sổ không hợp lệ.');
  rows = rows || []; if(!rows.length) throw new Error('File không có dòng số liệu nào.');
  var tz = tz_(), luc = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), lan = ky + '-' + loai + '-' + Utilities.formatDate(new Date(), tz, 'ddHHmmss');
  var lock = lock_();
  try{
    var keys = {}; keys[ky] = 1;
    var objs = rows.map(function(r, i){ r.KY = ky; r.LAN_TAI = lan; r.ID = ky + '-' + loai + '-' + ('0000' + (i+1)).slice(-5); return r; });
    var kq = thayDong_(bang, 'KY', keys, objs), tong = 0;
    if(loai === 'NKC') objs.forEach(function(r){ tong += +r.SO_TIEN || 0; });
    else {
      objs.forEach(function(r){ tong += +r.GT_CUOI || 0; });
      // số tồn cuối kỳ theo sổ → bảng KT_TON_KHO để màn Đối chiếu tồn dùng ngay
      var gom = {}; objs.forEach(function(r){ if(!r.MA_HANG) return; var g = gom[r.MA_HANG] = gom[r.MA_HANG] || {sl:0, gt:0}; g.sl += +r.SL_CUOI || 0; g.gt += +r.GT_CUOI || 0; });
      var now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
      thayDong_('KT_TON_KHO', 'KY', keys, Object.keys(gom).map(function(m){ return {ID:ky + '-' + m, KY:ky, MA_HANG:m, SL_TON_KT:gom[m].sl, GIA_TRI_TON_KT:gom[m].gt, NGUON:'MISA · ' + (meta && meta.file || ''), NGAY_NHAP_SO:now, GHI_CHU:me.email || me.ten || ''}; }));
    }
    var log = {ID:lan, LOAI:loai === 'NKC' ? 'Sổ nhật ký chung' : 'Tổng hợp nhập xuất tồn', KY:ky, TU_NGAY:meta && meta.tu || '', DEN_NGAY:meta && meta.den || '', TEN_FILE:meta && meta.file || '', SO_DONG:objs.length, TONG_TIEN:tong, NGUOI_TAI:me.ten || me.email || '', LUC:luc, GHI_CHU:meta && meta.gc || ''};
    var sl = ss_().getSheetByName('KT_SO_TAI'), H = sl.getRange(1, 1, 1, sl.getLastColumn()).getValues()[0];
    sl.getRange(sl.getLastRow()+1, 1, 1, H.length).setNumberFormat('@').setValues([H.map(function(c){ return log[c] == null ? '' : String(log[c]); })]);
    bust_();
    return {ok:true, n:kq.them, tong:tong, log:log};
  } finally { lock.releaseLock(); }
};
// Đọc sổ của 1 kỳ khi mở màn hình (bảng lớn, không tải sẵn)
SRV.ktSo = function(ky){
  can_('KT_TON_KHO', 'Xem'); var tz = tz_(), out = {};
  ['KT_NKC','KT_NXT'].forEach(function(n){ var t = read_(n, tz), j = t.h.indexOf('KY'); out[n] = {h:t.h, v:ky ? t.v.filter(function(r){ return r[j] === ky; }) : []}; });
  return out;
};


// ===================== BÁO CÁO TỰ TẠO + CHIA SẺ =====================
function meDangNhap_(){ var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập. Tải lại trang để đăng nhập.'); return me; }
function xemDuoc_(me, mod){ if(me.admin) return true; if(mod === 'chung' || !mod) return true; return (CAP[me.quyen[mod]] || 0) >= 1; }
// Lưu / xoá báo cáo tự tạo. Ai xem được phân hệ thì tạo được; chỉ người tạo hoặc Quản lý sửa/xoá.
SRV.luuBaoCao = function(o, xoa){
  var me = meDangNhap_(); o = o || {};
  if(MODS.indexOf(o.PHAN_HE) < 0) throw new Error('Phân hệ không hợp lệ.');
  if(!xemDuoc_(me, o.PHAN_HE)) throw new Error('Chưa có quyền xem phân hệ này.');
  if(!xoa && !String(o.TEN || '').trim()) throw new Error('Đặt tên cho báo cáo trước đã.');
  if(String(o.CAU_HINH || '').length > 20000) throw new Error('Cấu hình báo cáo quá dài.');
  nangCap_(); var lock = lock_();
  try{
    var sh = ss_().getSheetByName('BAO_CAO'), v = sh.getDataRange().getValues(), h = v[0], ai = me.email || me.ten || '', i = -1;
    if(o.ID) for(var k=1;k<v.length;k++) if(String(v[k][0]) === String(o.ID)){ i = k; break; }
    if(i > 0 && String(v[i][h.indexOf('NGUOI_TAO')]) !== ai && !me.admin) throw new Error('Chỉ người tạo hoặc Quản lý mới sửa/xoá được báo cáo này.');
    if(xoa){ if(i > 0) sh.deleteRow(i + 1); bust_(); return {ok:true, xoa:true, ID:o.ID}; }
    var r = {ID:o.ID || ('BC' + Utilities.formatDate(new Date(), tz_(), 'yyMMddHHmmss')), PHAN_HE:o.PHAN_HE, TEN:String(o.TEN).trim(), CAU_HINH:String(o.CAU_HINH || '{}'), NGUOI_TAO:i > 0 ? v[i][h.indexOf('NGUOI_TAO')] : ai, LUC:Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'), CHIA_SE:o.CHIA_SE === 'Cả phân hệ' ? 'Cả phân hệ' : 'Riêng tôi'};
    var row = h.map(function(c){ return r[c] == null ? '' : String(r[c]); });
    if(i > 0) sh.getRange(i + 1, 1, 1, h.length).setNumberFormat('@').setValues([row]);
    else sh.getRange(sh.getLastRow() + 1, 1, 1, h.length).setNumberFormat('@').setValues([row]);
    bust_(); return {ok:true, h:h, row:row};
  } finally { lock.releaseLock(); }
};
// Danh bạ Zalo cho người dùng thường: chỉ tên, không lộ mã chat
SRV.zaloDanhBa = function(){
  meDangNhap_();
  var ds = zNhanDs_().v.filter(function(r){ return r.TRANG_THAI === 'Đang nhận'; }).map(function(r){ return {k:String(r._r), ten:String(r.TEN || 'Không tên'), loai:String(r.LOAI || '')}; });
  return {co:!!zTok_(), ds:ds};
};
// Chia sẻ 1 phiếu / báo cáo qua bot Zalo: lời nhắn + link (người nhận vẫn phải đăng nhập, đúng quyền mới mở được) + ảnh biểu đồ (tuỳ chọn)
SRV.zaloChiaSe = function(ks, o){
  var me = meDangNhap_(); o = o || {};
  if(!xemDuoc_(me, o.mod)) throw new Error('Chưa có quyền xem nội dung này nên không chia sẻ được.');
  if(!zTok_()) throw new Error('Bot Zalo chưa được cài. Nhờ Quản lý vào Hệ thống > Bot Zalo.');
  ks = (ks || []).map(String); if(!ks.length) throw new Error('Chưa chọn người nhận.'); if(ks.length > 15) throw new Error('Mỗi lần gửi tối đa 15 người/nhóm.');
  var N = zNhanDs_().v, chon = N.filter(function(r){ return ks.indexOf(String(r._r)) >= 0 && r.TRANG_THAI === 'Đang nhận'; });
  if(!chon.length) throw new Error('Người nhận không còn trong danh sách Zalo.');
  var url = zUrlApp_(), link = o.xem && url ? url + '?xem=' + encodeURIComponent(String(o.xem)) : '';
  var txt = ['📤 ' + (me.ten || 'Đồng nghiệp') + ' chia sẻ: ' + String(o.tieu || '').slice(0, 200)];
  if(o.loi) txt.push('💬 ' + String(o.loi).slice(0, 1000));
  if(o.text) txt.push(String(o.text).slice(0, 3500));
  if(link) txt.push('🔗 Mở trên ERP (cần đăng nhập, đúng quyền mới xem được):\n' + link);
  var noi = txt.join('\n\n'), anh = [];
  if(o.anh && o.anh.hang && o.anh.hang.length){
    try{ var b = zVe_(o.anh.kieu || 'column', String(o.tieu || 'Báo cáo').slice(0, 80), o.anh.cot, o.anh.hang.slice(0, 20));
      if(b){ var f = zThuMucAnh_().createFile(b.setName('chiase_' + Utilities.getUuid().slice(0, 8) + '.png')); f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        anh = [{tieu:String(o.tieu || ''), url:'https://lh3.googleusercontent.com/d/' + f.getId(), url2:'https://drive.google.com/uc?export=view&id=' + f.getId()}]; } }catch(e){ zLog_('Lỗi vẽ ảnh chia sẻ: ' + e.message); }
  }
  var loi = [];
  chon.forEach(function(r){ var ok = zGui_(r.CHAT_ID, noi); if(ok && anh.length) ok = zGuiAnh_(r.CHAT_ID, anh); if(!ok) loi.push(r.TEN || r.CHAT_ID); });
  zLog_((me.ten || '') + ' chia sẻ "' + String(o.tieu || '').slice(0, 60) + '" cho ' + chon.map(function(r){ return r.TEN || r.CHAT_ID; }).join(', ') + (loi.length ? ' (LỖI: ' + loi.join(', ') + ')' : ''));
  if(loi.length === chon.length) throw new Error('Zalo không nhận tin. Người nhận phải nhắn cho bot trước.');
  return {ok:true, n:chon.length - loi.length, loi:loi, anh:anh.length};
};

// Xoá người dùng khỏi danh sách đăng nhập (chỉ Quản lý). Không xoá hồ sơ nhân viên, chỉ thu hồi quyền vào app.
SRV.xoaNguoiDung = function(key){
  var me = zAdmin_(); key = String(key || '').trim().toLowerCase(); if(!key) throw new Error('Thiếu người dùng.');
  if(key === String(me.email || '').toLowerCase()) throw new Error('Không tự xoá chính mình được.');
  var lock = lock_(), n = 0;
  try{
    ['NGUOI_DUNG','PHAN_QUYEN'].forEach(function(t){
      var sh = ss_().getSheetByName(t); if(!sh) return; var v = sh.getDataRange().getValues(), h = v[0], iE = h.indexOf('EMAIL'), iM = h.indexOf('MA_NV');
      var iT = h.indexOf('HO_TEN'), tn = key.indexOf('ten:') === 0 ? key.slice(4) : null;
      for(var i=v.length-1;i>=1;i--){ var e = String(v[i][iE]||'').trim().toLowerCase(), m = iM >= 0 ? String(v[i][iM]||'').trim().toLowerCase() : '';
        var trung = tn !== null ? (!e && !m && iT >= 0 && String(v[i][iT]||'').trim().toLowerCase() === tn) : (e === key || (m && m === key));
        if(trung){
          if(t === 'NGUOI_DUNG' && String(v[i][h.indexOf('VAI_TRO')]) === 'Quản lý' && v.slice(1).filter(function(x){ return String(x[h.indexOf('VAI_TRO')]) === 'Quản lý'; }).length < 2) throw new Error('Phải còn ít nhất 1 Quản lý.');
          sh.deleteRow(i + 1); n++; } }
    });
    bust_(); return {ok:true, n:n};
  } finally { lock.releaseLock(); }
};

// ================= LIÊN THÔNG v2 – A. NHẬP MUA THEO PO =================
var KHONG_PO = '[Không theo PO] ';
function poDoc_(so){
  var tz = tz_(), dm = read_('DON_MUA', tz), h = dm.h, iS = h.indexOf('SO_DON'), up = String(so || '').trim().toUpperCase(), L = [];
  dm.v.forEach(function(r){ if(String(r[iS]).trim().toUpperCase() === up) L.push(obj_(h, r)); });
  return L;
}
function poDaNhap_(so, boQuaId){ // tổng đã nhập kho theo PO: dòng có SO_PO thì tính theo dòng, dòng cũ theo PO ở đầu phiếu
  var tz = tz_(), ph = read_('PHIEU', tz), P = ph.h, dp = read_('DONG_PHIEU', tz), D = dp.h, up = String(so).toUpperCase(), hd = {}, n = {}, iS = D.indexOf('SO_PO');
  ph.v.forEach(function(r){ if(r[P.indexOf('MA_LOAI_NV')] === 'NHAP_MUA' && r[0] !== boQuaId) hd[r[0]] = String(r[P.indexOf('MA_CT_GOC')]).toUpperCase(); });
  dp.v.forEach(function(r){ var id = r[D.indexOf('ID_PHIEU')]; if(!(id in hd)) return; var po = (iS >= 0 && r[iS] ? String(r[iS]) : hd[id]).toUpperCase(); if(po !== up) return; var m = r[D.indexOf('MA_HANG')]; n[m] = (n[m]||0) + (+r[D.indexOf('SL_NHAP')]||0); });
  return n;
}
// nhóm dòng của phiếu theo PO (PO của dòng, không có thì PO ở đầu phiếu)
function poNhom_(p){ var G = [], idx = {}; (p.lines || []).forEach(function(l){ var po = String(l.po || p.ct || '').trim(); if(!po) return; var k = po.toUpperCase(); if(!(k in idx)){ idx[k] = G.length; G.push({ct:po, lines:[]}); } G[idx[k]].lines.push(l); }); return G; }
function poGiao_(so){ var tz = tz_(), g = read_('DON_MUA_GIAO', tz), h = g.h, up = String(so).toUpperCase(), n = {};
  g.v.forEach(function(r){ if(String(r[h.indexOf('SO_DON')]).toUpperCase() === up){ var m = r[h.indexOf('MA_HANG')]; n[m] = (n[m]||0) + (+r[h.indexOf('SL')]||0); } }); return n; }
var PL_XUAT_BAT_BUOC = true; // 14/12: anh Kỳ chốt bắt buộc lại: nhập mua phải có PO, xuất bán phải có phụ lục/đơn bán; ngoại lệ chỉ admin
(function(){ var f = SRV.savePhieu; SRV.savePhieu = function(p){
  if(PL_XUAT_BAT_BUOC && p && p.loainv === 'NHAP_MUA'){
    var gc = String(p.ghichu || ''), G = poNhom_(p), khong = gc.indexOf(KHONG_PO) === 0 && !!gc.replace(KHONG_PO, '').trim();
    if(gc.indexOf(KHONG_PO) === 0 && !can_('PHIEU', 'Sửa').admin) throw new Error('Chỉ quản trị viên được nhập hàng không có PO. Hãy chọn PO cho từng dòng, hoặc nhờ quản trị viên xử lý.');
    if(!G.length){ if(!khong) throw new Error('Phiếu nhập mua phải chọn đơn mua (PO) cho từng dòng, hoặc tích "Hàng không có PO" và ghi lý do.'); p.ct = ''; (p.lines || []).forEach(function(l){ l.po = ''; }); }
    else {
      var thieu = (p.lines || []).filter(function(l){ return !String(l.po || p.ct || '').trim(); });
      if(thieu.length && !khong) throw new Error('Còn dòng chưa gắn PO: ' + thieu.map(function(l){ return l.ma; }).join(', ') + '. Chọn PO cho từng dòng, hoặc tích "Hàng không có PO" và ghi lý do.');
      var ncc = String(p.dt || '');
      G.forEach(function(g){
        var L = poDoc_(g.ct); if(!L.length) throw new Error('Không thấy PO ' + g.ct + '.');
        var canon = String(L[0].SO_DON);
        if(String(L[0].TRANG_THAI) === 'Huỷ') throw new Error('PO ' + canon + ' đã huỷ.');
        if(!ncc) ncc = String(L[0].MA_DOI_TAC || '');
        if(L[0].MA_DOI_TAC && ncc !== String(L[0].MA_DOI_TAC)) throw new Error('PO ' + canon + ' là của NCC ' + L[0].MA_DOI_TAC + ', không cùng NCC ' + ncc + ' với các PO còn lại. Mỗi phiếu nhập chỉ của một NCC.');
        var kho = poDaNhap_(canon), giao = poGiao_(canon), dat = {}, gia = {}, moi = {};
        L.forEach(function(r){ var m = String(r.MA_HANG), ds = (r.DUNG_SAI !== '' && !isNaN(+r.DUNG_SAI)) ? +r.DUNG_SAI : 3; dat[m] = (dat[m]||0) + (+r.SL_DAT||0) * (1 + ds/100); if(+r.DON_GIA) gia[m] = +r.DON_GIA; });
        g.lines.forEach(function(l){ moi[l.ma] = (moi[l.ma]||0) + (+l.sl||0); });
        Object.keys(moi).forEach(function(m){
          if(!(m in dat)) throw new Error(m + ' không có trong PO ' + canon + '.');
          var da = Math.max(kho[m]||0, giao[m]||0);
          if(da + moi[m] > dat[m] + 0.5) throw new Error(m + ': nhập ' + moi[m] + ' vượt dung sai PO ' + canon + ' (còn nhận tối đa ' + Math.max(0, Math.floor(dat[m] - da)) + ').');
        });
        g.lines.forEach(function(l){ l.po = canon; if(!(+l.gia) && gia[l.ma]) l.gia = gia[l.ma]; });
        g.canon = canon;
      });
      p.dt = ncc; p.ct = G[0].canon;
    }
  }
  return f(p);
}; })();
// gắn PO cho phiếu nhập mua đã lập (so rỗng = đánh dấu không theo PO)
SRV.ganPO = function(id, so){
  var me = meNow_(); if(!(me.admin || CAP[me.quyen.kho] >= 2 || CAP[me.quyen.mua] >= 2)) throw new Error('Cần quyền Sửa ở Kho hoặc Mua hàng.');
  var lock = lock_();
  try{
    var ss = ss_(), sh = ss.getSheetByName('PHIEU'), v = sh.getDataRange().getValues(), h = v[0], i = -1;
    for(var k=1;k<v.length;k++) if(String(v[k][0]) === String(id)){ i = k; break; }
    if(i < 0) throw new Error('Không thấy phiếu.');
    if(v[i][h.indexOf('MA_LOAI_NV')] !== 'NHAP_MUA') throw new Error('Chỉ gắn PO cho phiếu nhập mua.');
    var iG = h.indexOf('GHI_CHU'), gc = String(v[i][iG] || ''), giaOut = {};
    if(!so){ if(gc.indexOf(KHONG_PO) !== 0) gc = KHONG_PO + (gc || 'Đánh dấu khi rà soát'); sh.getRange(i+1, iG+1).setValue(gc); bust_(); return {ok:true, ct:'', gc:gc}; }
    var L = poDoc_(so); if(!L.length) throw new Error('Không thấy PO ' + so + '.');
    so = String(L[0].SO_DON); sh.getRange(i+1, h.indexOf('MA_CT_GOC')+1).setValue(so);
    if(!v[i][h.indexOf('MA_DOI_TAC')] && L[0].MA_DOI_TAC) sh.getRange(i+1, h.indexOf('MA_DOI_TAC')+1).setValue(L[0].MA_DOI_TAC);
    var gia = {}; L.forEach(function(r){ if(+r.DON_GIA) gia[String(r.MA_HANG)] = +r.DON_GIA; });
    var sd = ss.getSheetByName('DONG_PHIEU'), dv = sd.getDataRange().getValues(), D = dv[0], iP = D.indexOf('ID_PHIEU'), iM = D.indexOf('MA_HANG'), iD = D.indexOf('DON_GIA');
    for(var j=1;j<dv.length;j++) if(String(dv[j][iP]) === String(id) && !(+dv[j][iD]) && gia[dv[j][iM]]){ sd.getRange(j+1, iD+1).setValue(gia[dv[j][iM]]); giaOut[dv[j][0]] = gia[dv[j][iM]]; }
    bust_(); return {ok:true, ct:so, gc:gc, gia:giaOut};
  } finally { lock.releaseLock(); }
};

// ================= B. QC ĐẦU VÀO =================
var QC_MAC_DINH = [
 ['CA','Ngoại quan vỏ','Không thủng, móp, bẩn, ba via','Đạt/Không','','','',1],['CA','Dung tích','Theo thông số mua (dung sai ±2%)','Số','','','ml',2],['CA','Trọng lượng vỏ','Theo thông số mua','Số','','','g',3],['CA','Khớp nắp / ren','Vặn kín, không rò khi lật ngược 1 phút','Đạt/Không','','','',4],['CA','Màu sắc so mẫu','Đúng mẫu duyệt','Đạt/Không','','','',5],
 ['TH','Ngoại quan thùng','Không rách, ướt, cong vênh','Đạt/Không','','','',1],['TH','In ấn màu & nội dung','Đúng file duyệt, không lem','Đạt/Không','','','',2],['TH','Kích thước','Theo thông số mua (±2mm)','Đạt/Không','','','mm',3],['TH','Số lớp sóng','Theo thông số mua','Đạt/Không','','','',4],['TH','Độ bục / độ nén','≥ thông số mua','Số','','','kgf/cm²',5],
 ['TE','Màu in so mẫu','Đúng mẫu duyệt','Đạt/Không','','','',1],['TE','Nội dung, chính tả, mã vạch','Đúng file duyệt, quét được mã vạch','Đạt/Không','','','',2],['TE','Kích thước','Theo thông số mua (±1mm)','Đạt/Không','','','mm',3],['TE','Độ bám dính','Dán lên vỏ, không bong sau 24h','Đạt/Không','','','',4],
 ['HC','COA / phiếu kiểm nghiệm','Có COA của lô','Đạt/Không','','','',1],['HC','Ngoại quan, màu, mùi','Đúng mẫu chuẩn','Đạt/Không','','','',2],['HC','pH','Theo COA / tiêu chuẩn','Số','','','',3],['HC','Tỷ trọng','Theo COA / tiêu chuẩn','Số','','','g/ml',4],['HC','Hạn sử dụng còn lại','≥ 6 tháng','Đạt/Không','','','',5],
 ['*','Số lượng thực đếm','Khớp phiếu giao (trong dung sai PO)','Đạt/Không','','','',9]
];
function qcSeed_(ss){ var sh = ss.getSheetByName('QC_CHI_TIEU'); if(!sh || sh.getLastRow() > 1) return;
  var out = QC_MAC_DINH.map(function(r, i){ return ['CT' + ('00' + (i+1)).slice(-3), r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], '']; });
  sh.getRange(2, 1, out.length, out[0].length).setValues(out); }
function qcBatBuoc_(){ try{ var c = read_('CAU_HINH', tz_()); var r = c.v.filter(function(x){ return x[0] === 'QC_BAT_BUOC'; })[0]; return !!r && String(r[1]) === 'Có'; }catch(e){ return false; } }
// phiếu nhập mua: nếu bật "bắt buộc QC" thì mỗi mã phải có lần kiểm Đạt chưa dùng; lưu xong gắn số phiếu vào lần kiểm
function qcKiemPO_(p, ct, lines, dung){
  { var tz = tz_(), q = read_('QC_KIEM', tz), h = q.h, up = String(ct).toUpperCase(), bb = qcBatBuoc_();
    if(h && h.length){
      var iPq = h.indexOf('ID_PHIEU'); if(iPq >= 0 && q.v.some(function(r){ return String(r[h.indexOf('SO_PO')]).toUpperCase() === up && r[iPq]; }) && qcGiaiPhong_(null)) q = read_('QC_KIEM', tz);
      var ok = {}, daDung = {}; q.v.forEach(function(r, i){ var o = obj_(h, r); if(String(o.SO_PO).toUpperCase() === up && (o.KET_QUA === 'Đạt' || o.KET_QUA === 'Đạt có điều kiện')){ if(!o.ID_PHIEU) (ok[o.MA_HANG] = ok[o.MA_HANG] || []).push(o.ID); else (daDung[o.MA_HANG] = daDung[o.MA_HANG] || []).push(o.ID + ' (đã dùng cho phiếu nhập ' + o.ID_PHIEU + ')'); } });
      var cho = {}, nhanRoi = null;
      q.v.forEach(function(r){ var o = obj_(h, r); if(String(o.SO_PO).toUpperCase() === up && (o.KET_QUA === 'Đạt' || o.KET_QUA === 'Đạt có điều kiện') && o.XU_LY === QC_CHO_PO) cho[o.MA_HANG] = (cho[o.MA_HANG] || 0) + qcSlThuc_(o.SL_GIAO, o.CHI_TIET, o.LAN_GIAO); });
      var daNhan = function(ma){ if(nhanRoi === null){ nhanRoi = {}; try{ var pv = read_('PHIEU', tz), dv = read_('DONG_PHIEU', tz), hd = {}; pv.v.forEach(function(r){ var o = obj_(pv.h, r); if(o.MA_LOAI_NV === 'NHAP_MUA' && o.TRANG_THAI !== 'Huỷ') hd[o.ID_PHIEU] = String(o.MA_CT_GOC).toUpperCase(); }); dv.v.forEach(function(r){ var o = obj_(dv.h, r); if(!(o.ID_PHIEU in hd)) return; if((o.SO_PO ? String(o.SO_PO).toUpperCase() : hd[o.ID_PHIEU]) === up) nhanRoi[o.MA_HANG] = (nhanRoi[o.MA_HANG] || 0) + (Number(o.SL_NHAP) || 0); }); }catch(e){} } return nhanRoi[ma] || 0; };
      var okTT = {}; q.v.forEach(function(r){ var o = obj_(h, r); if(String(o.SO_PO).toUpperCase() === up && (o.KET_QUA === 'Đạt' || o.KET_QUA === 'Đạt có điều kiện') && !o.ID_PHIEU && o.XU_LY !== QC_CHO_PO) okTT[o.MA_HANG] = 1; });
      /* 02/01/2027 (vụ SLES BL-SUN-26-012): Kho chỉ nhập đúng PO và đúng số QC đã đếm; lô, HSD lấy từ phiếu QC; phần đã nhập theo phiếu QC khác không bị trừ hai lần */
      var tu = {}, choLo = {}, dungKhac = {}, tongDong = {}, nguoiKiem = {};
      q.v.forEach(function(r){ var o = obj_(h, r); if(String(o.SO_PO).toUpperCase() !== up || !(o.KET_QUA === 'Đạt' || o.KET_QUA === 'Đạt có điều kiện')) return; var sl0 = qcSlThuc_(o.SL_GIAO, o.CHI_TIET, o.LAN_GIAO); if(o.NGUOI_KIEM) nguoiKiem[o.MA_HANG] = o.NGUOI_KIEM;
        if(o.XU_LY === QC_CHO_PO){ var c0 = choLo[o.MA_HANG] = choLo[o.MA_HANG] || {lo:{}, hsd:{}}; c0.lo[o.SO_LO || ''] = 1; c0.hsd[o.HSD ? cell_(o.HSD, tz).slice(0, 10) : ''] = 1; return; }
        if(o.ID_PHIEU){ dungKhac[o.MA_HANG] = (dungKhac[o.MA_HANG] || 0) + sl0; return; }
        var t0 = tu[o.MA_HANG] = tu[o.MA_HANG] || {sl:0, ids:[], lo:{}, hsd:{}}; t0.sl += sl0; t0.ids.push(o.ID); t0.lo[o.SO_LO || ''] = 1; t0.hsd[o.HSD ? cell_(o.HSD, tz).slice(0, 10) : ''] = 1; });
      (lines || []).forEach(function(l){ tongDong[l.ma] = (tongDong[l.ma] || 0) + (Number(l.sl) || 0);
        var t1 = okTT[l.ma] ? tu[l.ma] : choLo[l.ma], k1 = t1 ? Object.keys(t1.lo) : [], k2 = t1 ? Object.keys(t1.hsd) : [];
        if(t1 && !String(l.lo || '').trim() && k1.length === 1 && k1[0]) l.lo = k1[0];
        if(t1 && !String(l.hsd || '').trim() && k2.length === 1 && k2[0]) l.hsd = k2[0]; });
      var khacPO = function(ma){ var ds = []; q.v.forEach(function(r){ var o = obj_(h, r); if(o.MA_HANG === ma && String(o.SO_PO).toUpperCase() !== up && !o.ID_PHIEU && (o.KET_QUA === 'Đạt' || o.KET_QUA === 'Đạt có điều kiện')) ds.push(o.ID + ' đang ghi PO ' + o.SO_PO); }); return ds.length ? ' Lưu ý: có phiếu QC cùng mã chưa nhập kho: ' + ds.slice(0, 3).join(', ') + '. Nếu lô này thuộc PO ' + ct + ' thì QC sửa PO trên phiếu kiểm đó.' : ''; };
      var ai = function(ma){ return 'QC' + (nguoiKiem[ma] ? ' (' + nguoiKiem[ma] + ')' : ''); };
      (lines || []).forEach(function(l){
        if(/COC|TRUCIN/i.test(l.ma)) return; /* dòng cọc, chi phí trục in không phải hàng nhập kho, không cần QC */
        var sl = Number(l.sl) || 0;
        if(okTT[l.ma]){
          if(bb && tu[l.ma] && tongDong[l.ma] > tu[l.ma].sl + 0.5) throw new Error(l.ma + ' · PO ' + ct + ': QC đã đếm ' + Math.round(tu[l.ma].sl) + ' (phiếu ' + tu[l.ma].ids.join(', ') + '), Kho đang nhập ' + Math.round(tongDong[l.ma]) + '. Việc của Kho: nhập đúng số QC đã đếm. Nếu thực nhận nhiều hơn, báo ' + ai(l.ma) + ' kiểm và lập phiếu QC cho phần chênh.');
          Array.prototype.push.apply(dung, ok[l.ma]); return; }
        if(cho[l.ma] != null){
          var con = cho[l.ma] - Math.max(0, daNhan(l.ma) - (dungKhac[l.ma] || 0));
          if(sl <= con + 0.5){ if(ok[l.ma]) Array.prototype.push.apply(dung, ok[l.ma]); return; }
          if(bb) throw new Error(l.ma + ' · PO ' + ct + ': phiếu QC đang "Chờ giao đủ PO" mới xác nhận ' + Math.round(cho[l.ma]) + ', Kho đã nhập theo phiếu này ' + Math.round(cho[l.ma] - Math.max(0, con)) + ', nên lần này nhập tối đa ' + Math.max(0, Math.round(con)) + '. Việc của Kho: sửa số lượng về ' + Math.max(0, Math.round(con)) + '. Nếu xe này giao thêm, việc của ' + ai(l.ma) + ': vào Chất lượng › Chờ xử lý, ghi nhận lần giao thêm trên phiếu đó.');
          if(ok[l.ma]) Array.prototype.push.apply(dung, ok[l.ma]); return;
        }
        if(ok[l.ma]){ Array.prototype.push.apply(dung, ok[l.ma]); return; }
        if(bb && daDung[l.ma]){ /* phiếu QC đã gắn phiếu nhập nhưng QC đã ghi nhận LẦN GIAO THÊM: cho nhập phần QC đã duyệt mà kho chưa nhận */
          var apQC = 0, coLan = false; q.v.forEach(function(r){ var o = obj_(h, r); if(String(o.SO_PO).toUpperCase() === up && o.MA_HANG === l.ma && (o.KET_QUA === 'Đạt' || o.KET_QUA === 'Đạt có điều kiện')){ apQC += qcSlThuc_(o.SL_GIAO, o.CHI_TIET, o.LAN_GIAO); if(qcLanTong_(o.LAN_GIAO) > 0) coLan = true; } });
          if(coLan && sl <= apQC - daNhan(l.ma) + 0.5) return;
          if(coLan) throw new Error(l.ma + ' · PO ' + ct + ': QC đã duyệt tổng ' + Math.round(apQC) + ', Kho đã nhận ' + Math.round(daNhan(l.ma)) + ', chỉ còn được nhập ' + Math.max(0, Math.round(apQC - daNhan(l.ma))) + '. Việc của Kho: sửa số lượng về mức đó. Nếu xe này giao thêm, việc của ' + ai(l.ma) + ': ghi nhận lần giao thêm hoặc lập phiếu QC mới cho lần giao này.');
        }
        if(bb) throw new Error(daDung[l.ma] ? l.ma + ' · PO ' + ct + ': chưa có phiếu QC nào cho lần giao này (phiếu ' + daDung[l.ma].join(', ') + ' là của lần nhập trước). Việc của ' + ai(l.ma) + ': lập phiếu kiểm MỚI cho xe hàng này theo PO ' + ct + ', không sửa phiếu cũ. Kho nhập được ngay khi có phiếu QC đạt.' + khacPO(l.ma) : l.ma + ' · PO ' + ct + ': chưa có phiếu QC đạt. Việc của ' + ai(l.ma) + ': kiểm lần giao này và lập phiếu theo PO ' + ct + '. Kho nhập được ngay khi có phiếu QC đạt.' + khacPO(l.ma));
      });
    }
  }
}
(function(){ var f = SRV.savePhieu; SRV.savePhieu = function(p){
  var dung = [];
  if(p && p.loainv === 'NHAP_MUA'){ poNhom_(p).forEach(function(g){ qcKiemPO_(p, g.ct, g.lines, dung); }); }
  var r = f(p);
  if(dung.length){ try{ var sh = ss_().getSheetByName('QC_KIEM'), v = sh.getDataRange().getValues(), H = v[0], iP = H.indexOf('ID_PHIEU'); for(var i=1;i<v.length;i++) if(dung.indexOf(String(v[i][0])) >= 0) sh.getRange(i+1, iP+1).setValue(r.id); bust_(); }catch(e){} r.qc = dung; }
  return r;
}; })();
// ================= C. LỆNH SX BẮT BUỘC =================
var LSX_BB = ['NHAP_SX','XUAT_SX','HOAN_NHAP'];
(function(){ var f = SRV.savePhieu; SRV.savePhieu = function(p){
  if(p && LSX_BB.indexOf(p.loainv) >= 0){
    var dongL = p.lines || [], dau = String(p.lsx || '').trim();
    if(!dau && !(dongL.length && dongL.every(function(l){ return String(l.lsx || '').trim(); }))) throw new Error('Phiếu nhập thành phẩm, xuất NVL cho SX và hoàn nhập phải chọn lệnh sản xuất: chọn ở đầu phiếu hoặc điền bồn cho từng dòng.');
    var ls = read_('LENH_SX', tz_()), co = {}; ls.v.forEach(function(r){ co[String(r[0])] = 1; });
    [dau].concat(dongL.map(function(l){ return String(l.lsx || '').trim(); })).filter(Boolean).forEach(function(k){ if(!co[k]) throw new Error('Lệnh SX ' + k + ' chưa có. Tạo lệnh trước.'); });
    if(!dau) p.lsx = String(dongL[0].lsx).trim();
  }
  return f(p);
}; })();
// gắn lệnh SX cho dòng phiếu cũ: ds = [[ID_DONG, MA_LSX], ...]
SRV.ganLSX = function(ds){
  var me = meNow_(); if(!(me.admin || CAP[me.quyen.kho] >= 2 || CAP[me.quyen.sx] >= 2)) throw new Error('Cần quyền Sửa ở Kho hoặc Sản xuất.');
  ds = (ds || []).slice(0, 500); var lock = lock_();
  try{
    var ss = ss_(), tz = tz_(), ls = read_('LENH_SX', tz), co = {}; ls.v.forEach(function(r){ co[String(r[0])] = r; });
    ds.forEach(function(x){ if(!co[String(x[1])]) throw new Error('Không có lệnh SX ' + x[1] + '.'); });
    var want = {}; ds.forEach(function(x){ want[String(x[0])] = String(x[1]); });
    var sd = ss.getSheetByName('DONG_PHIEU'), v = sd.getDataRange().getValues(), D = v[0], iL = D.indexOf('MA_LSX'), iP = D.indexOf('ID_PHIEU'), iM = D.indexOf('MA_HANG'), iN = D.indexOf('SL_NHAP'), n = 0, phs = {};
    for(var i=1;i<v.length;i++){ var id = String(v[i][0]); if(want[id]){ sd.getRange(i+1, iL+1).setValue(want[id]); n++; phs[String(v[i][iP])] = 1; v[i][iL] = want[id]; } }
    // thành phẩm cho lệnh đang trống (lấy từ dòng nhập thành phẩm)
    var ph = read_('PHIEU', tz), P = ph.h, loai = {}; ph.v.forEach(function(r){ loai[String(r[0])] = r[P.indexOf('MA_LOAI_NV')]; });
    var tp = {}; for(var j=1;j<v.length;j++){ var lid = String(v[j][0]); if(want[lid] && loai[String(v[j][iP])] === 'NHAP_SX' && +v[j][iN] > 0 && !tp[want[lid]]) tp[want[lid]] = String(v[j][iM]); }
    var sl = ss.getSheetByName('LENH_SX'), lv = sl.getDataRange().getValues(), LH = lv[0], iT = LH.indexOf('MA_HANG_TP'), ghi = {};
    for(var k=1;k<lv.length;k++){ var m = String(lv[k][0]); if(tp[m] && !lv[k][iT]){ sl.getRange(k+1, iT+1).setValue(tp[m]); ghi[m] = tp[m]; } }
    bust_(); return {ok:true, n:n, tp:ghi};
  } finally { lock.releaseLock(); }
};

// ================= DỌN DANH MỤC: gộp mã trùng (thay mã ở mọi bảng rồi xoá mã cũ khỏi danh mục) =================
var GOP_COT = {
  hang: {DONG_PHIEU:['MA_HANG'], TON_DAU:['MA_HANG'], DON_MUA:['MA_HANG'], DON_MUA_GIAO:['MA_HANG'], DON_BAN:['MA_HANG'], DINH_MUC:['MA_HANG_TP','MA_HANG_NVL'], DM_HANG_MUA:['MA_HANG'], QC_KIEM:['MA_HANG'],
         KT_DOANH_THU:['MA_HANG'], KT_TON_KHO:['MA_HANG'], KT_CHUNG_TU:['MA_HANG'], LENH_SX:['MA_HANG_TP'], KE_HOACH_SX:['MA_HANG_TP'], KT_NKC:['MA_HANG'], KT_NXT:['MA_HANG']},
  dt:   {PHIEU:['MA_DOI_TAC'], DON_MUA:['MA_DOI_TAC'], DON_BAN:['MA_KH'], KT_DONG_TIEN:['MA_DOI_TAC'], KT_DOANH_THU:['MA_DOI_TAC'], KT_CHUNG_TU:['MA_DOI_TAC'], QC_KIEM:['MA_DOI_TAC'], DM_HANG_MUA:['MA_NCC_CHINH']}
};
SRV.gopMa = function(loai, tu, ve){
  var me = meNow_(); if(!me.admin) throw new Error('Chỉ Quản lý được gộp mã.');
  tu = String(tu || '').trim(); ve = String(ve || '').trim(); if(!tu || !ve || tu === ve) throw new Error('Chọn hai mã khác nhau.');
  var C = GOP_COT[loai]; if(!C) throw new Error('Loại gộp không hợp lệ.');
  var ss = ss_(), dmTen = loai === 'hang' ? 'DM_HANG' : 'DM_DOI_TAC', lock = lock_();
  try{
    var dm = ss.getSheetByName(dmTen), dv = dm.getDataRange().getValues(), coVe = false, iTu = -1;
    for(var i=1;i<dv.length;i++){ var k = String(dv[i][0]).trim(); if(k === ve) coVe = true; if(k === tu) iTu = i; }
    if(!coVe) throw new Error('Mã giữ lại ' + ve + ' không có trong danh mục.');
    var dem = {};
    Object.keys(C).forEach(function(t){ var sh = ss.getSheetByName(t); if(!sh || sh.getLastRow() < 2) return;
      var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      C[t].forEach(function(c){ var j = h.indexOf(c); if(j < 0) return; var rg = sh.getRange(2, j+1, sh.getLastRow()-1, 1), v = rg.getValues(), n = 0;
        v.forEach(function(r){ if(String(r[0]).trim() === tu){ r[0] = ve; n++; } }); if(n){ rg.setValues(v); dem[t] = (dem[t]||0) + n; } }); });
    // DM_HANG_MUA: nếu sau khi đổi có 2 dòng cùng mã thì bỏ dòng của mã cũ
    if(loai === 'hang'){ var hm = ss.getSheetByName('DM_HANG_MUA'); if(hm && hm.getLastRow() > 2){ var hv = hm.getDataRange().getValues(), thay = false; for(var a = hv.length-1; a >= 1; a--){ if(String(hv[a][0]) === ve && hv.slice(1, a).some(function(r){ return String(r[0]) === ve; })){ hm.deleteRow(a+1); thay = true; break; } } } }
    if(iTu > 0) dm.deleteRow(iTu + 1);
    bust_(); return {ok:true, dem:dem, xoa:iTu > 0};
  } finally { lock.releaseLock(); }
};

// ===== MST: bắt buộc khi tạo NCC/khách hàng mới, chặn trùng theo MST =====
function mstChuan_(x){ return String(x == null ? '' : x).replace(/[\s.]/g, '').trim(); }
function mstHopLe_(m){ return /^\d{10}(-\d{3})?$/.test(m) || /^\d{12}$/.test(m); }
function mstTrung_(sh, mst, key){
  var v = sh.getDataRange().getValues(), h = v[0], iM = h.indexOf('MST'), iT = h.indexOf('TEN_DOI_TAC');
  if(iM < 0) return null;
  for(var i=1;i<v.length;i++){ if(String(v[i][0]).trim() !== String(key).trim() && mstChuan_(v[i][iM]) === mst) return {ma:String(v[i][0]), ten:String(v[i][iT]||'')}; }
  return null;
}
(function(){
  var g = SRV.saveRow;
  SRV.saveRow = function(table, obj, isNew){
    if(table === 'DM_DOI_TAC' && obj){
      nangCap_();
      var mst = mstChuan_(obj.MST), noiBo = String(obj.LOAI||'') === 'Nội bộ';
      if(obj.MST != null) obj.MST = mst;
      if(isNew && !noiBo && !mst) throw new Error('Cần nhập Mã số thuế (MST) để tạo nhà cung cấp / khách hàng mới. Khách cá nhân nhập số CCCD 12 số.');
      if(mst){
        if(!mstHopLe_(mst)) throw new Error('MST "' + mst + '" không đúng dạng: 10 số, 10 số-3 số (chi nhánh), hoặc CCCD 12 số.');
        var t = mstTrung_(ss_().getSheetByName('DM_DOI_TAC'), mst, obj.MA_DOI_TAC);
        if(t) throw new Error('MST ' + mst + ' đã có ở mã ' + t.ma + ' – ' + t.ten + '. Dùng mã đó, không tạo trùng.');
      }
    }
    return g.apply(this, arguments);
  };
  var ga = SRV.appendRows;
  SRV.appendRows = function(table, objs){
    if(table === 'DM_DOI_TAC' && objs && objs.length){
      nangCap_();
      var sh = ss_().getSheetByName('DM_DOI_TAC'), v = sh.getDataRange().getValues(), iM = v[0].indexOf('MST'), co = {}, bo = 0;
      if(iM >= 0) for(var i=1;i<v.length;i++){ var m0 = mstChuan_(v[i][iM]); if(m0) co[m0] = 1; }
      objs = objs.filter(function(o){ var m = mstChuan_(o.MST); if(o.MST != null) o.MST = m; if(m && co[m]){ bo++; return false; } if(m) co[m] = 1; return true; });
      var r = ga.call(this, table, objs); r.bo = (r.bo||0) + bo; return r;
    }
    return ga.apply(this, arguments);
  };
})();

// ================= NHẬT KÝ NGƯỜI DÙNG (ai xem / thêm / sửa / xoá gì, lúc nào) =================
var _ME_LAST = null;
var NK_COT = ['LUC','NGUOI','TAI_KHOAN','VAI_TRO','HANH_DONG','PHAN_HE','BANG','DOI_TUONG','MO_TA'];
var NK_TEN_BANG = {PHIEU:'Phiếu kho', DONG_PHIEU:'Phiếu kho', DON_MUA:'Đơn mua', DON_MUA_GIAO:'Lần giao PO', DON_BAN:'Đơn bán', DM_HANG:'Danh mục hàng', DM_KHO:'Danh mục kho', DM_DOI_TAC:'Đối tác',
  DM_LOAI_NV:'Loại phiếu', LENH_SX:'Lệnh sản xuất', DINH_MUC:'Định mức', NHAN_VIEN:'Hồ sơ nhân viên', CHAM_CONG:'Chấm công', NGHI_PHEP:'Đơn từ', BANG_LUONG:'Bảng lương', CO_CAU_LUONG:'Cơ cấu lương',
  HOP_DONG:'Hợp đồng', THAM_SO_LUONG:'Tham số lương', NGUOI_DUNG:'Người dùng', PHAN_QUYEN:'Phân quyền', CAU_HINH:'Cấu hình', BAO_CAO:'Báo cáo', TAI_KHOAN:'Tài khoản PIN', KT_TON_KHO:'Tồn kho kế toán'};
function nkSheet_(){
  var ss = ss_(), sh = ss.getSheetByName('NHAT_KY');
  if(!sh){ sh = ss.insertSheet('NHAT_KY'); sh.getRange(1, 1, 1, NK_COT.length).setValues([NK_COT]).setFontWeight('bold').setBackground('#FDE7C2'); sh.setFrozenRows(1); sh.getRange('A:I').setNumberFormat('@'); sh.hideSheet(); }
  return sh;
}
function nkAi_(){ var me = _ME_LAST; if(!me){ try{ me = meNow_(); }catch(e){ me = {}; } } return me || {}; }
function nkGhi_(ds){
  if(!ds || !ds.length) return;
  var me = nkAi_(), luc = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm:ss');
  var out = ds.map(function(x){ return [x.luc || luc, x.nguoi || me.ten || '', x.tk || me.email || me.manv || '', x.vt || me.vaitro || '', x.hd || '', x.ph || '', x.bang || '', String(x.dt == null ? '' : x.dt).slice(0, 200), String(x.mt == null ? '' : x.mt).slice(0, 500)]; });
  var sh = nkSheet_(), last = sh.getLastRow();
  if(last + out.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), Math.max(out.length, 2000)); // sheet mới chỉ có 1.000 dòng, đầy là ghi lỗi và mất nhật ký
  sh.getRange(last + 1, 1, out.length, NK_COT.length).setValues(out);
}
function nkB_(t){ return NK_TEN_BANG[t] || t || ''; }
function nkPh_(t){ return MOD_OF[t] || ''; }
// mô tả hành động theo từng lệnh ghi (không ghi nội dung nhạy cảm: PIN, token, số lương…)
var NK_LENH = {
  saveRow: function(a, r){ var t = a[0], o = a[1] || {}; return {hd:a[2] ? 'Thêm' : 'Sửa', bang:nkB_(t), ph:nkPh_(t), dt:(r && r.row ? r.row[0] : '') || '', mt:t === 'PHAN_QUYEN' || t === 'NGUOI_DUNG' ? ['VAI_TRO','KD','KHO','MUA','SX','KT','NS','LUONG','GIA_MUA','GIA_BAN'].filter(function(k){ return k in o; }).map(function(k){ return k + '=' + o[k]; }).join(', ') : (t === 'DM_HANG' && typeof NK_DOI_ !== 'undefined' && NK_DOI_) ? NK_DOI_ : Object.keys(o).length + ' trường'}; },
  deleteRow: function(a){ return {hd:'Xoá', bang:nkB_(a[0]), ph:nkPh_(a[0]), dt:a[1]}; },
  appendRows: function(a, r){ return {hd:'Thêm', bang:nkB_(a[0]), ph:nkPh_(a[0]), dt:(r && r.n || 0) + ' dòng', mt:'Dán nhiều dòng'}; },
  luuNhom: function(a){ var n = (a[2] || []).length; return {hd:n ? 'Sửa' : 'Xoá', bang:nkB_(a[0]), ph:nkPh_(a[0]), dt:a[1], mt:n + ' dòng'}; },
  luuThang: function(a){ return {hd:'Sửa', bang:nkB_(a[0]), ph:nkPh_(a[0]), dt:'Kỳ ' + a[1], mt:(a[2] || []).length + ' dòng'}; },
  luuThamSo: function(a){ return {hd:'Sửa', bang:'Tham số lương', ph:'luong', dt:(a[0] || []).length + ' tham số'}; },
  savePhieu: function(a, r){ var p = a[0] || {}; return {hd:p.id ? 'Sửa' : 'Thêm', bang:'Phiếu kho', ph:'kho', dt:(r && r.so) || p.so || '', mt:[p.loainv, p.kho, (p.lines || []).length + ' dòng'].filter(String).join(' · ')}; },
  saveKT: function(a){ return {hd:'Sửa', bang:'Tồn kho kế toán', ph:'kt', dt:'Kỳ ' + a[0], mt:(a[1] || []).length + ' dòng'}; },
  setHachToan: function(a){ return {hd:'Hạch toán', bang:'Phiếu kho', ph:'kt', dt:a[0], mt:a[1] ? 'Số CT ' + a[1] : 'Bỏ hạch toán'}; },
  saveDinhMuc: function(a){ return {hd:'Sửa', bang:'Định mức', ph:'sx', dt:a[0], mt:'Hiệu lực ' + a[1]}; },
  deleteDinhMuc: function(a){ return {hd:'Xoá', bang:'Định mức', ph:'sx', dt:a[0], mt:'Hiệu lực ' + a[1]}; },
  guiDonNghi: function(a, r){ var o = a[0] || {}; return {hd:'Thêm', bang:'Đơn từ', ph:'ns', dt:(r && r.row ? r.row[0] : '') || '', mt:[o.LOAI_DON, o.TU_NGAY].filter(Boolean).join(' · ')}; },
  duyetDon: function(a){ return {hd:a[1] ? 'Duyệt' : 'Từ chối', bang:'Đơn từ', ph:'ns', dt:a[0]}; },
  huyDon: function(a){ return {hd:'Huỷ', bang:'Đơn từ', ph:'ns', dt:a[0]}; },
  rutDuyetDon: function(a){ return {hd:'Rút lại duyệt', bang:'Đơn từ', ph:'ns', dt:a[0]}; },
  capPin: function(a){ return {hd:'Cấp PIN', bang:'Tài khoản PIN', ph:'admin', dt:a[0]}; },
  khoaPin: function(a){ return {hd:'Khoá tài khoản', bang:'Tài khoản PIN', ph:'admin', dt:a[0]}; },
  doiPin: function(){ return {hd:'Đổi PIN', bang:'Tài khoản PIN', ph:'admin'}; },
  luuBaoCao: function(a, r){ var o = a[0] || {}; return {hd:a[1] ? 'Xoá' : (o.ID ? 'Sửa' : 'Thêm'), bang:'Báo cáo', ph:o.PHAN_HE || '', dt:o.TEN || o.ID || (r && r.row ? r.row[2] : ''), mt:o.CHIA_SE || ''}; },
  xoaNguoiDung: function(a){ return {hd:'Xoá', bang:'Người dùng', ph:'admin', dt:String(a[0] || '').replace(/^ten:/, '')}; },
  taiSoKT: function(a){ return {hd:'Tải sổ MISA', bang:a[0] === 'NXT' ? 'Tổng hợp NXT' : 'Sổ nhật ký chung', ph:'kt', dt:'Kỳ ' + a[1], mt:(a[2] || []).length + ' dòng'}; },
  napMuaHang: function(){ return {hd:'Nạp dữ liệu', bang:'Đơn mua', ph:'mua'}; },
  napDuLieu: function(){ return {hd:'Nạp dữ liệu', bang:'Kho', ph:'kho'}; },
  zaloChiaSe: function(a){ var o = a[1] || {}; return {hd:'Chia sẻ Zalo', bang:o.loai || '', ph:o.mod || '', dt:o.tieu || o.xem || '', mt:(a[0] || []).length + ' người nhận'}; },
  zaloGui: function(a){ return {hd:'Gửi Zalo', bang:'Bot Zalo', ph:'admin', dt:(a[1] || []).join(','), mt:(a[0] || []).length + ' người nhận'}; },
  zaloLuuToken: function(){ return {hd:'Đổi token bot', bang:'Bot Zalo', ph:'admin'}; },
  zaloXoaToken: function(){ return {hd:'Xoá token bot', bang:'Bot Zalo', ph:'admin'}; },
  zaloWebhook: function(a){ return {hd:a[0] ? 'Bật nhận tin' : 'Tắt nhận tin', bang:'Bot Zalo', ph:'admin'}; },
  zaloBatLich: function(a){ return {hd:a[0] ? 'Bật lịch gửi' : 'Tắt lịch gửi', bang:'Bot Zalo', ph:'admin'}; },
  khoaSheet: function(a){ return {hd:a[0] ? 'Khoá Google Sheet' : 'Mở khoá Google Sheet', bang:'An toàn dữ liệu', ph:'admin'}; },
  saoLuuNgay: function(){ return {hd:'Sao lưu', bang:'An toàn dữ liệu', ph:'admin'}; },
  khoiPhucDonMua: function(a, r){ return {hd:a[1] ? 'Xem trước khôi phục đơn mua' : 'Khôi phục đơn mua', bang:'Đơn mua', ph:'admin', dt:a[0], mt:(r && (r.daGhi || r.soDong) || 0) + ' dòng'}; },
  ganLSX: function(a, r){ return {hd:'Gắn lệnh SX', bang:'Phiếu kho', ph:'sx', dt:(r && r.n || 0) + ' dòng', mt:(a[0] || []).map(function(x){ return x[1]; }).filter(function(x, i, A){ return A.indexOf(x) === i; }).slice(0, 5).join(', ')}; },
  gopMa: function(a, r){ var d = r && r.dem ? Object.keys(r.dem).map(function(k){ return k + ':' + r.dem[k]; }).join(', ') : ''; return {hd:'Gộp mã', bang:a[0] === 'hang' ? 'Danh mục hàng' : 'Đối tác', ph:'admin', dt:a[1] + ' → ' + a[2], mt:d}; },
  ganPO: function(a){ return {hd:a[1] ? 'Gắn PO' : 'Đánh dấu không PO', bang:'Phiếu kho', ph:'mua', dt:a[0], mt:a[1] || ''}; }
};
Object.keys(NK_LENH).forEach(function(n){
  var f = SRV[n]; if(typeof f !== 'function') return;
  SRV[n] = function(){ var a = Array.prototype.slice.call(arguments), r = f.apply(null, a); try{ nkGhi_([NK_LENH[n](a, r)]); }catch(e){ console.log('nhat ky: ' + e); } return r; };
});
// đăng nhập bằng PIN: ghi cả lần sai
(function(){ var f = SRV.dangNhap; SRV.dangNhap = function(maNV, pin){
  var ma = String(maNV || '').trim(), nv = null; try{ var t = read_('NHAN_VIEN', tz_()), i = col_(t, 'HO_TEN'); nv = t.v.filter(function(x){ return String(x[0]) === ma; })[0]; nv = nv ? nv[i] : ''; }catch(e){}
  _ME_LAST = _ME_LAST || {}; try{ var r = f(maNV, pin); try{ nkGhi_([{hd:'Đăng nhập', nguoi:nv || ma, tk:ma, vt:'', ph:'admin', bang:'Tài khoản PIN', dt:ma, mt:'Mã PIN'}]); }catch(e){} return r; }
  catch(er){ try{ nkGhi_([{hd:'Đăng nhập sai', nguoi:nv || ma, tk:ma, vt:'', ph:'admin', bang:'Tài khoản PIN', dt:ma, mt:er.message}]); }catch(e){} throw er; }
}; })();
// mở app: ghi 1 lần / 30 phút / người
(function(){ var f = SRV.boot; SRV.boot = function(force){ var r = f(force); try{ var me = _ME_LAST; if(me && !me.khach){ var c = cache_(), k = 'nk_mo_' + (me.email || me.manv); if(!c.get(k)){ c.put(k, '1', 1800); nkGhi_([{hd:'Mở app', ph:'', bang:'', dt:''}]); } } }catch(e){} return r; }; })();
// máy khách báo các lần XEM (gom nhiều lần xem rồi gửi một lượt)
SRV.ghiXem = function(ds){
  var me = meDangNhap_(); ds = (ds || []).slice(0, 60);
  var tz = tz_(), out = ds.filter(function(x){ return x && x.dt; }).map(function(x){
    var ph = String(x.ph || ''); if(ph && ph !== 'chung' && MODS.indexOf(ph) >= 0 && !xemDuoc_(me, ph)) return null;
    var luc = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(String(x.luc || '')) ? x.luc : '';
    return {luc:luc, hd:String(x.hd || 'Xem').slice(0, 30), ph:ph, bang:String(x.bang || '').slice(0, 60), dt:String(x.dt).slice(0, 120), mt:String(x.mt || '').slice(0, 200)};
  }).filter(Boolean);
  nkGhi_(out); return {ok:true, n:out.length};
};
// đọc nhật ký (chỉ Quản lý). Đọc tối đa 20.000 dòng gần nhất.
SRV.nhatKy = function(tu, den){
  var me = meNow_(); if(!me.admin) throw new Error('Chỉ Quản lý xem được lịch sử người dùng.');
  var sh = nkSheet_(), n = sh.getLastRow() - 1; if(n < 1) return {h:NK_COT, v:[], tong:0};
  var lay = Math.min(n, 20000), v = sh.getRange(sh.getLastRow() - lay + 1, 1, lay, NK_COT.length).getDisplayValues();
  tu = String(tu || ''); den = String(den || '');
  v = v.filter(function(r){ var d = String(r[0]).slice(0, 10); return (!tu || d >= tu) && (!den || d <= den); });
  v.reverse(); return {h:NK_COT, v:v.slice(0, 5000), tong:n, cat:v.length > 5000};
};

// ================= DỰ ÁN SẢN XUẤT (đơn gấp) + PHÂN TÍCH 4M — SCHEMA 13 =================
// Một dự án = một đơn/đợt hàng gấp của khách. Tiến độ đi qua các công đoạn (danh mục sửa được),
// mỗi công đoạn có người phụ trách + hạn; vướng mắc ghi theo 4M (Con người, Máy móc, Vật tư, Phương pháp).
// Chỉ thêm bảng mới, tham chiếu khoá có sẵn: MA_KH (DM_DOI_TAC), SO_DON (DON_BAN), MA_HANG_TP (DM_HANG), MA_LSX (LENH_SX), SO_PO (DON_MUA), MA_NV, ID NHIEM_VU.
Object.assign(BANG_MOI, {
  DU_AN: ['MA_DA','TEN_DA','MA_KH','SO_DON','NGAY_NHAN','HAN_GIAO','UU_TIEN','MA_NV_PT','TEN_PT','TRANG_THAI','PO_LIEN_QUAN','NGAY_XONG','NGUOI_TAO','GHI_CHU','NHAT_KY'],
  DA_DONG: ['ID','MA_DA','MA_HANG_TP','SL','MA_LSX','GHI_CHU'],
  DA_MOC: ['ID','MA_DA','MA_CD','MA_NV_PT','TEN_PT','HAN','TRANG_THAI','NGAY_XONG','MA_NHIEM_VU','GHI_CHU'],
  DA_4M: ['ID','MA_DA','NHOM_M','VAN_DE','MUC_DO','NGUYEN_NHAN','BIEN_PHAP','MA_NV_PT','TEN_PT','HAN','TRANG_THAI','NGAY_TAO','NGUOI_TAO','NGAY_XONG','MA_NHIEM_VU','MA_CD'],
  DM_CONG_DOAN_DA: ['MA_CD','TEN_CD','THU_TU','BO_PHAN','SO_NGAY_CHUAN','TU_DONG','GHI_CHU'],
  DM_THIET_BI: ['MA_TB','TEN_TB','LOAI','CONG_SUAT','DVT_CS','TRANG_THAI','GHI_CHU']
});
['DU_AN','DA_DONG','DA_MOC','DA_4M','DM_CONG_DOAN_DA','DM_THIET_BI'].forEach(function(n){ MOD_OF[n] = 'sx'; if(TABLES.indexOf(n) < 0) TABLES.push(n); });
// ================= DUYỆT BẢNG LƯƠNG: HCNS gửi sau khi chốt -> TP HCNS -> TP Kế toán -> GĐ nhà máy -> GĐ điều hành -> Chủ tịch =================
Object.assign(BANG_MOI, {
  DUYET_LUONG: ['ID','TRANG_THAI','BUOC','TIEU_DE','TOM_TAT','NGUOI_GUI','MA_NV_GUI','LUC_GUI','B1_NGUOI','B1_LUC','B2_NGUOI','B2_LUC','B3_NGUOI','B3_LUC','B4_NGUOI','B4_LUC','B5_NGUOI','B5_LUC','Y_KIEN']
});
MOD_OF.DUYET_LUONG = 'admin'; if(TABLES.indexOf('DUYET_LUONG') < 0) TABLES.push('DUYET_LUONG'); if(LUON_GUI.indexOf('DUYET_LUONG') < 0) LUON_GUI.push('DUYET_LUONG');
var BL_B = [
  {k:'HCNS', ten:'Trưởng phòng HCNS', tt:'Chờ TP HCNS', pb:/hcns|nhân sự|nhan_su|hành chính/i, cv:/trưởng phòng.*(hcns|nhân sự|hành chính)|(hcns|nhân sự|hành chính).*trưởng phòng/i},
  {k:'KT', ten:'Trưởng phòng Kế toán', tt:'Chờ TP Kế toán', pb:/kế toán|ke_toan/i, cv:/kế toán trưởng|trưởng phòng.*kế toán|trưởng phòng tài chính/i},
  {k:'GDNM', ten:'Giám đốc nhà máy', tt:'Chờ GĐ nhà máy', cv:/giám đốc nhà máy|gđ nhà máy|gđnm/i},
  {k:'GDDH', ten:'Giám đốc điều hành', tt:'Chờ GĐ điều hành', cv:/giám đốc điều hành|gđ điều hành|gđđh|tổng giám đốc/i},
  {k:'CT', ten:'Chủ tịch', tt:'Chờ Chủ tịch', cv:/chủ tịch|hđqt/i}
];
// các bước tôi được duyệt: ưu tiên danh sách khai ở Thiết lập chung (DUYET_LUONG_<bước>: mã NV hoặc email), chưa khai thì nhận theo trưởng phòng / chức vụ; admin được mọi bước
var BL_MD = {GDNM:'LĐ03', GDDH:'LĐ02', CT:'LĐ01'}; /* mặc định theo anh Kỳ chốt 07/12/2026; TP HCNS và TP Kế toán chưa khai thì nhận theo trưởng phòng / chức vụ */
function blBuocCua_(me, nvT, pbT, chT){
  if(!me || me.khach) return [];
  var out = [], manv = String(me.manv || ''), email = String(me.email || '').toLowerCase(), cv = '', pbMinh = '';
  if(nvT && nvT.v && manv){ var r = nvT.v.filter(function(x){ return String(x[0]) === manv; })[0]; var j = col_(nvT, 'CHUC_VU'); if(r && j >= 0) cv = String(r[j] || ''); var jp = col_(nvT, 'MA_PB'); if(r && jp >= 0) pbMinh = String(r[jp] || ''); }
  var vt = String(me.vaitro || '') + ' ' + cv, trPB = [];
  if(pbT && pbT.v && manv){ var iT = col_(pbT, 'TRUONG_PB'), iN = col_(pbT, 'TEN_PB'); pbT.v.forEach(function(p){ if(String(p[iT]) === manv) trPB.push(String(p[0]) + ' ' + String(iN >= 0 ? p[iN] : '')); }); }
  var cfg = {}; if(chT && chT.v){ var iK = col_(chT, 'KHOA'), iG = col_(chT, 'GIA_TRI'); chT.v.forEach(function(r){ cfg[String(r[iK])] = String(r[iG] || ''); }); }
  BL_B.forEach(function(b){
    var ds = String(cfg['DUYET_LUONG_' + b.k] || BL_MD[b.k] || '').toLowerCase().split(/[,; \n]+/).filter(Boolean);
    var ok = ds.length ? (ds.indexOf(manv.toLowerCase()) >= 0 || (email && ds.indexOf(email) >= 0)) : ((b.pb && trPB.some(function(s){ return b.pb.test(s); })) || (b.pb && /trưởng/i.test(cv) && b.pb.test(pbMinh)) || b.cv.test(vt));
    if(ok || me.admin) out.push(b.k);
  });
  return out;
}
function blCtx_(){ var tz = tz_(), me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.'); return {me:me, tz:tz, nv:read_('NHAN_VIEN', tz), pb:read_('DM_PHONG_BAN', tz), ch:read_('CAU_HINH', tz)}; }
function blTim_(S, ky){ var g = String(ky).slice(0, 7); for(var k = 1; k < S.v.length; k++){ var v = S.v[k][0]; var t = (v instanceof Date) ? Utilities.formatDate(v, tz_(), 'yyyy-MM-dd') : String(v); if(t.slice(0, 7) === g) return k; } return -1; }
function blOut_(){ return {ok:true, t:{DUYET_LUONG: read_('DUYET_LUONG', tz_())}}; }
SRV.blGuiDuyet = function(ky){
  ky = String(ky || ''); if(!/^\d{4}-\d{2}$/.test(ky)) throw new Error('Kỳ lương không hợp lệ.');
  var me = can_('BANG_LUONG', 'Sửa'), tz = tz_(), lock = lock_();
  try{
    var bl = read_('BANG_LUONG', tz), iK = bl.h.indexOf('KY'), iT = bl.h.indexOf('TRANG_THAI'), iM = bl.h.indexOf('MA_NV'), iTL = bl.h.indexOf('THUC_LINH'), iTN = bl.h.indexOf('TONG_THU_NHAP');
    var L = bl.v.filter(function(r){ return String(r[iK]).slice(0, 7) === ky; });
    if(!L.length) throw new Error('Chưa có bảng lương ' + ky + '.');
    if(L.some(function(r){ return r[iT] !== 'Đã chốt'; })) throw new Error('Bảng lương ' + ky + ' chưa chốt hết. HCNS bấm Chốt bảng lương trước khi gửi duyệt.');
    var nv = read_('NHAN_VIEN', tz), iNP = col_(nv, 'MA_PB'), pbT = read_('DM_PHONG_BAN', tz), tenPB = {}; pbT.v.forEach(function(p){ tenPB[String(p[0])] = String(p[col_(pbT, 'TEN_PB')] || p[0]); });
    var pbNV = {}; nv.v.forEach(function(r){ pbNV[String(r[0])] = String(r[iNP] || ''); });
    var tong = 0, tn = 0, theoPB = {};
    L.forEach(function(r){ var tl = Number(r[iTL]) || 0; tong += tl; tn += Number(r[iTN]) || 0; var p = tenPB[pbNV[String(r[iM])]] || 'Khác'; (theoPB[p] = theoPB[p] || [0, 0]); theoPB[p][0]++; theoPB[p][1] += tl; });
    var tomtat = JSON.stringify({n:L.length, tn:Math.round(tn), tl:Math.round(tong), pb:Object.keys(theoPB).map(function(p){ return [p, theoPB[p][0], Math.round(theoPB[p][1])]; })});
    var S = daSheet_('DUYET_LUONG'), h = S.h, i = blTim_(S, ky), nowS = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm');
    if(i >= 0){ var t0 = String(S.v[i][h.indexOf('TRANG_THAI')]); if(t0 !== 'Từ chối') throw new Error('Bảng lương ' + ky + (t0 === 'Đã duyệt' ? ' đã được duyệt xong.' : ' đang trong luồng duyệt (' + t0 + ').')); }
    var o = {ID:ky, TRANG_THAI:BL_B[0].tt, BUOC:1, TIEU_DE:'Bảng lương tháng ' + ky.slice(5) + '/' + ky.slice(0, 4), TOM_TAT:tomtat, NGUOI_GUI:me.ten, MA_NV_GUI:String(me.manv || ''), LUC_GUI:nowS, Y_KIEN:''};
    var row = rowOut_(h, o, null);
    if(i >= 0) S.sh.getRange(i + 1, 1, 1, h.length).setValues([row]); else S.sh.appendRow(row);
    for(var k = S.v.length - 1; k > i && i >= 0; k--){ var v0 = S.v[k][0], t0 = (v0 instanceof Date) ? Utilities.formatDate(v0, tz, 'yyyy-MM-dd') : String(v0); if(t0.slice(0, 7) === ky) S.sh.deleteRow(k + 1); } // dọn dòng trùng cùng kỳ
    bust_(); return blOut_();
  } finally { lock.releaseLock(); }
};
SRV.blDuyet = function(ky, dongY, yKien){
  var x = blCtx_(), me = x.me, lock = lock_(); yKien = String(yKien || '').trim();
  try{
    var S = daSheet_('DUYET_LUONG'), h = S.h, i = blTim_(S, ky);
    if(i < 0) throw new Error('Bảng lương ' + ky + ' chưa gửi duyệt.');
    var r = S.v[i], n = Number(r[h.indexOf('BUOC')]) || 0, tt = String(r[h.indexOf('TRANG_THAI')]);
    if(tt === 'Đã duyệt' || tt === 'Từ chối' || n < 1 || n > 5) throw new Error('Bảng lương đã xử lý xong (' + tt + ').');
    var b = BL_B[n - 1];
    if(blBuocCua_(me, x.nv, x.pb, x.ch).indexOf(b.k) < 0) throw new Error('Bước này là của ' + b.ten + '. Anh/chị chưa được khai là người duyệt bước này (Hệ thống › Thiết lập chung).');
    if(!dongY && !yKien) throw new Error('Cần ghi lý do từ chối.');
    var nowS = Utilities.formatDate(new Date(), x.tz, 'yyyy-MM-dd HH:mm'), set = function(c, v){ var j = h.indexOf(c); if(j >= 0) r[j] = v; };
    set('B' + n + '_NGUOI', (dongY ? '✓ ' : '✗ ') + me.ten); set('B' + n + '_LUC', nowS);
    if(yKien) set('Y_KIEN', (r[h.indexOf('Y_KIEN')] ? r[h.indexOf('Y_KIEN')] + ' | ' : '') + me.ten + ' (' + b.ten + '): ' + yKien);
    if(!dongY) set('TRANG_THAI', 'Từ chối'); else if(n < 5){ set('BUOC', n + 1); set('TRANG_THAI', BL_B[n].tt); } else { set('BUOC', 6); set('TRANG_THAI', 'Đã duyệt'); }
    S.sh.getRange(i + 1, 1, 1, h.length).setValues([r]); bust_(); return blOut_();
  } finally { lock.releaseLock(); }
};
// người duyệt xem chi tiết từng người của bảng lương đã gửi duyệt (không cần quyền module Nhân sự)
SRV.blChiTiet = function(ky){
  var x = blCtx_(), me = x.me; ky = String(ky || '').slice(0, 7);
  if(!me.admin && !blBuocCua_(me, x.nv, x.pb, x.ch).length) throw new Error('Chỉ người được khai duyệt bảng lương mới xem được chi tiết.');
  var D = read_('DUYET_LUONG', x.tz); if(blTim_({v:[D.h].concat(D.v)}, ky) < 1) throw new Error('Bảng lương ' + ky + ' chưa gửi duyệt.');
  var bl = read_('BANG_LUONG', x.tz), iK = bl.h.indexOf('KY'), iM = bl.h.indexOf('MA_NV');
  var iNV = col_(x.nv, 'HO_TEN'), iPB = col_(x.nv, 'MA_PB'), iCV = col_(x.nv, 'CHUC_VU'), iTT = col_(x.nv, 'TRANG_THAI'), iNN = col_(x.nv, 'NGAY_NGHI'), tenPB = {};
  x.pb.v.forEach(function(p){ tenPB[String(p[0])] = String(p[col_(x.pb, 'TEN_PB')] || p[0]); });
  var nv = {}; x.nv.v.forEach(function(r){ nv[String(r[0])] = r; });
  var C = ['CONG_CHUAN','CONG_THUC_TE','PHEP','OT_NGAY_THUONG','OT_CHU_NHAT','OT_DEM','OT_LE','LUONG_NGAY_CONG','TIEN_LAM_THEM','AN_CA','TRUY_LINH','TONG_THU_NHAP','BH_NLD','KPCD','THUE_TNCN','TAM_UNG','TRUY_THU','THUC_LINH'];
  var ngay = function(v){ return v instanceof Date ? Utilities.formatDate(v, x.tz, 'yyyy-MM-dd') : String(v || '').slice(0, 10); };
  var num = function(r, c){ var j = bl.h.indexOf(c); return j >= 0 ? (Number(r[j]) || 0) : 0; };
  var prevKy = ''; bl.v.forEach(function(r){ var k = String(r[iK]).slice(0, 7); if(k < ky && k > prevKy) prevKy = k; });
  var out = bl.v.filter(function(r){ return String(r[iK]).slice(0, 7) === ky; }).map(function(r){
    var n = nv[String(r[iM])] || [], o = {MA_NV:String(r[iM]), HO_TEN:String(n[iNV] || r[iM]), CHUC_VU:String(n[iCV] || ''), PB:tenPB[String(n[iPB])] || 'Khác', TT:String(n[iTT] || ''), NGAY_NGHI:ngay(n[iNN])};
    C.forEach(function(c){ o[c] = num(r, c); }); return o; });
  var prev = {};
  if(prevKy) bl.v.forEach(function(r){ if(String(r[iK]).slice(0, 7) !== prevKy) return; var n = nv[String(r[iM])] || [];
    prev[String(r[iM])] = {HO_TEN:String(n[iNV] || r[iM]), THUC_LINH:num(r, 'THUC_LINH'), TONG_THU_NHAP:num(r, 'TONG_THU_NHAP'), CONG:num(r, 'CONG_THUC_TE'), GIO:num(r, 'OT_NGAY_THUONG') + num(r, 'OT_CHU_NHAT') + num(r, 'OT_DEM') + num(r, 'OT_LE')}; });
  return {ok:true, rows:out, prev:prev, prevKy:prevKy};
};
SRV.blThuHoi = function(ky){
  var x = blCtx_(), me = x.me, lock = lock_();
  try{
    var S = daSheet_('DUYET_LUONG'), h = S.h, i = blTim_(S, ky);
    if(i < 0) throw new Error('Không thấy bảng lương đã gửi duyệt.');
    var r = S.v[i], tt = String(r[h.indexOf('TRANG_THAI')]);
    if(tt === 'Đã duyệt' && !me.admin) throw new Error('Bảng lương đã duyệt xong, chỉ Quản lý thu hồi được.');
    if(String(r[h.indexOf('MA_NV_GUI')]) !== String(me.manv || '') && !me.admin) throw new Error('Chỉ người gửi duyệt hoặc Quản lý thu hồi được.');
    var g = String(ky).slice(0, 7); for(var k = S.v.length - 1; k >= 1; k--){ var v0 = S.v[k][0], t0 = (v0 instanceof Date) ? Utilities.formatDate(v0, tz_(), 'yyyy-MM-dd') : String(v0); if(t0.slice(0, 7) === g) S.sh.deleteRow(k + 1); }
    bust_(); return blOut_();
  } finally { lock.releaseLock(); }
};
// đang trong luồng duyệt hoặc đã duyệt thì không mở chốt được, phải thu hồi trước
(function(){ var f = SRV.luuThang; SRV.luuThang = function(table, ky, objs, cheDo){
  if(table === 'BANG_LUONG' && cheDo === 'mo'){ var S = read_('DUYET_LUONG', tz_()), i = blTim_({v:[S.h].concat(S.v)}, ky); if(i > 0){ var tt = String(S.v[i - 1][S.h.indexOf('TRANG_THAI')]); if(tt !== 'Từ chối') throw new Error('Bảng lương ' + ky + ' đang ở luồng duyệt (' + tt + '). Thu hồi gửi duyệt trước khi mở chốt.'); } }
  return f(table, ky, objs, cheDo); }; })();
var CD_MAC_DINH = [
  ['CD1','Nhận & xác nhận đơn',1,'Kinh doanh',1,'','Chốt mã, số lượng, hạn giao, mẫu nhãn với khách'],
  ['CD2','Kiểm vật tư & 4M',2,'KHSX',1,'VAT_TU','So định mức với tồn kho; rà người, máy, phương pháp'],
  ['CD3','Mua bổ sung vật tư',3,'Mua hàng',5,'MUA','Đặt PO cho phần thiếu, bám ngày về'],
  ['CD4','Lập lệnh sản xuất',4,'KHSX',1,'LSX','Mỗi thành phẩm có lệnh SX'],
  ['CD5','Pha chế',5,'Pha chế',2,'','Theo công thức / SOP'],
  ['CD6','Chiết rót – đóng gói – tem date',6,'Chiết / Tem-Date',2,'',''],
  ['CD7','QC thành phẩm',7,'QA-QC',1,'','Kiểm lô trước nhập kho'],
  ['CD8','Nhập kho thành phẩm',8,'Kho',1,'NHAP_TP','Phiếu NHAP_SX gắn lệnh SX'],
  ['CD9','Giao hàng',9,'Kho / Kinh doanh',1,'GIAO','Phiếu xuất bán gắn số đơn']
];
function daSeed_(ss){
  var sh = ss.getSheetByName('DM_CONG_DOAN_DA');
  if(sh && sh.getLastRow() < 2) sh.getRange(2, 1, CD_MAC_DINH.length, CD_MAC_DINH[0].length).setValues(CD_MAC_DINH);
}
function daQuyen_(me){
  var sx = CAP[me.quyen.sx] || 0, kd = CAP[me.quyen.kd] || 0;
  return {xem: me.admin || sx >= 1 || kd >= 1, sua: me.admin || sx >= 2 || kd >= 2, sx: me.admin || sx >= 2};
}
function daSheet_(n){ var ss = ss_(), sh = ss.getSheetByName(n); if(!sh){ sh = ss.insertSheet(n); sh.getRange(1, 1, 1, BANG_MOI[n].length).setValues([BANG_MOI[n]]).setFontWeight('bold').setBackground('#FDE7C2'); sh.setFrozenRows(1); sh.getRange(2, 1, sh.getMaxRows()-1, BANG_MOI[n].length).setNumberFormat('@'); }
  var v = sh.getDataRange().getValues(); return {sh:sh, h:v[0], v:v}; }
function daOut_(){ var tz = tz_(), o = {}; ['DU_AN','DA_DONG','DA_MOC','DA_4M'].forEach(function(n){ o[n] = read_(n, tz); }); return {ok:true, t:o}; }
function daGhiLog_(S, i, me, txt){
  var j = S.h.indexOf('NHAT_KY'); if(j < 0) return;
  var dong = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm') + ' · ' + (me.ten || '') + ' · ' + txt;
  var cu = String(S.v[i][j] || ''), L = cu ? cu.split('\n') : []; L.push(dong); if(L.length > 300) L = L.slice(-300);
  S.v[i][j] = L.join('\n');
}
function daTim_(S, ma){ for(var k=1;k<S.v.length;k++) if(String(S.v[k][0]) === String(ma)) return k; return -1; }
function ngayCong_(s, n){ var d = new Date(String(s).slice(0,10) + 'T12:00:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, tz_(), 'yyyy-MM-dd'); }
// Tạo / sửa dự án. dong = [{MA_HANG_TP, SL, MA_LSX, GHI_CHU}] thay toàn bộ dòng cũ của dự án.
SRV.daLuu = function(o, dong){
  o = o || {}; var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.');
  var q = daQuyen_(me); if(!q.sua) throw new Error('Cần quyền Sửa ở Sản xuất hoặc Kinh doanh để tạo/sửa dự án.');
  var ten = String(o.TEN_DA || '').trim(); if(!ten) throw new Error('Chưa nhập tên dự án.');
  var han = String(o.HAN_GIAO || '').slice(0,10); if(!/^\d{4}-\d{2}-\d{2}$/.test(han)) throw new Error('Chưa chọn hạn giao.');
  dong = (dong || []).filter(function(d){ return String(d.MA_HANG_TP || '').trim() && Number(d.SL) > 0; });
  if(!dong.length) throw new Error('Dự án cần ít nhất 1 thành phẩm có số lượng.');
  var lock = lock_();
  try{
    var tz = tz_(), S = daSheet_('DU_AN'), h = S.h, now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    var ma = String(o.MA_DA || '').trim(), i = ma ? daTim_(S, ma) : -1, moi = i < 0;
    if(moi){
      var tienTo = 'DA' + Utilities.formatDate(new Date(), tz, 'yyMM') + '-', so = 0;
      S.v.slice(1).forEach(function(r){ var m = String(r[0]); if(m.indexOf(tienTo) === 0) so = Math.max(so, Number(m.slice(tienTo.length)) || 0); });
      ma = tienTo + ('0' + (so + 1)).slice(-2);
      var rec = {MA_DA:ma, NGAY_NHAN:String(o.NGAY_NHAN || now).slice(0,10), TRANG_THAI:'Đang chạy', NGUOI_TAO:me.ten || '', NHAT_KY:''};
      S.v.push(rowOut_(h, rec, null)); i = S.v.length - 1;
    }
    var r = S.v[i], set = function(n, v){ var j = h.indexOf(n); if(j >= 0) r[j] = v; };
    ['TEN_DA','MA_KH','SO_DON','UU_TIEN','MA_NV_PT','TEN_PT','PO_LIEN_QUAN','GHI_CHU'].forEach(function(n){ if(n in o) set(n, String(o[n] == null ? '' : o[n]).trim()); });
    set('TEN_DA', ten); set('HAN_GIAO', han); if(o.NGAY_NHAN) set('NGAY_NHAN', String(o.NGAY_NHAN).slice(0,10));
    if('TRANG_THAI' in o && !moi){ var tt = String(o.TRANG_THAI); if(String(r[h.indexOf('TRANG_THAI')]) !== tt){ set('TRANG_THAI', tt); set('NGAY_XONG', tt === 'Hoàn thành' ? now : ''); daGhiLog_(S, i, me, 'Đổi trạng thái dự án: ' + tt); } }
    daGhiLog_(S, i, me, moi ? 'Tạo dự án, hạn giao ' + han : 'Sửa thông tin dự án (hạn giao ' + han + ')');
    if(moi) S.sh.appendRow(S.v[i]); else S.sh.getRange(i+1, 1, 1, h.length).setValues([S.v[i]]);
    // dòng thành phẩm
    var D = daSheet_('DA_DONG'), dh = D.h, giu = [D.h];
    D.v.slice(1).forEach(function(x){ if(String(x[dh.indexOf('MA_DA')]) !== ma && x.join('') !== '') giu.push(x); });
    dong.forEach(function(d, k){ giu.push(rowOut_(dh, {ID:ma + '-' + ('0' + (k+1)).slice(-2), MA_DA:ma, MA_HANG_TP:String(d.MA_HANG_TP).trim(), SL:Number(d.SL) || 0, MA_LSX:String(d.MA_LSX || '').trim(), GHI_CHU:String(d.GHI_CHU || '')}, null)); });
    D.sh.getRange(1, 1, Math.max(D.v.length, giu.length), dh.length).clearContent();
    D.sh.getRange(1, 1, giu.length, dh.length).setValues(giu);
    // công đoạn: dự án mới thì lập lịch lùi từ hạn giao theo số ngày chuẩn
    if(moi){
      var cd = read_('DM_CONG_DOAN_DA', tz).v.slice().sort(function(a, b){ return (Number(a[2]) || 0) - (Number(b[2]) || 0); });
      // lịch lùi từ hạn giao; nếu không đủ thời gian chuẩn thì nén đều các công đoạn vào khoảng từ ngày nhận đến hạn giao
      var M = daSheet_('DA_MOC'), mh = M.h, out = [], nhan = String(r[h.indexOf('NGAY_NHAN')] || now).slice(0,10);
      var tong = cd.reduce(function(s, c){ return s + (Number(c[4]) || 0); }, 0);
      var co = Math.round((new Date(han + 'T12:00:00') - new Date(nhan + 'T12:00:00')) / 864e5), he = (tong > co && tong > 0) ? Math.max(co, 0) / tong : 1, cong = 0;
      var bd = he < 1 ? nhan : ngayCong_(han, -tong);
      cd.forEach(function(c){ cong += Number(c[4]) || 0; out.push(rowOut_(mh, {ID:ma + ':' + c[0], MA_DA:ma, MA_CD:String(c[0]), HAN:ngayCong_(bd, Math.round(cong * he)), TRANG_THAI:'Chưa làm'}, null)); });
      if(out.length) M.sh.getRange(M.sh.getLastRow() + 1, 1, out.length, mh.length).setValues(out);
    }
    bust_();
  } finally { lock.releaseLock(); }
  var res = daOut_(); res.ma = ma; return res;
};
// Cập nhật một công đoạn của dự án (người phụ trách công đoạn tự cập nhật được dù không có quyền Sửa Sản xuất)
SRV.daMoc = function(maDA, maCD, f){
  f = f || {}; var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.');
  var q = daQuyen_(me), lock = lock_();
  try{
    var M = daSheet_('DA_MOC'), h = M.h, id = String(maDA) + ':' + String(maCD), i = daTim_(M, id), moi = i < 0;
    if(moi){ M.v.push(rowOut_(h, {ID:id, MA_DA:String(maDA), MA_CD:String(maCD), TRANG_THAI:'Chưa làm'}, null)); i = M.v.length - 1; }
    var r = M.v[i], C = function(n){ return h.indexOf(n); }, set = function(n, v){ var j = C(n); if(j >= 0) r[j] = v; };
    var laPT = String(r[C('MA_NV_PT')] || '') && String(r[C('MA_NV_PT')]) === nvId_(me);
    if(!q.sua && !laPT) throw new Error('Chỉ người phụ trách công đoạn, Sản xuất hoặc Kinh doanh (quyền Sửa) được cập nhật.');
    var thay = [];
    if('TRANG_THAI' in f){ var tt = String(f.TRANG_THAI); if(String(r[C('TRANG_THAI')]) !== tt){ set('TRANG_THAI', tt); set('NGAY_XONG', tt === 'Xong' ? Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm') : ''); thay.push(tt); } }
    if(q.sua){ ['MA_NV_PT','TEN_PT','HAN','MA_NHIEM_VU'].forEach(function(n){ if(n in f && String(r[C(n)]) !== String(f[n])){ set(n, String(f[n])); if(n === 'TEN_PT') thay.push('giao ' + f[n]); if(n === 'HAN') thay.push('hạn ' + f[n]); } }); }
    else if('MA_NHIEM_VU' in f) set('MA_NHIEM_VU', String(f.MA_NHIEM_VU));
    if('GHI_CHU' in f && String(f.GHI_CHU).trim()){ set('GHI_CHU', String(f.GHI_CHU).trim()); thay.push('ghi chú: ' + String(f.GHI_CHU).trim()); }
    if(moi) M.sh.appendRow(r); else M.sh.getRange(i+1, 1, 1, h.length).setValues([r]);
    if(thay.length){ var cdTen = (read_('DM_CONG_DOAN_DA', tz_()).v.filter(function(x){ return String(x[0]) === String(maCD); })[0] || [maCD, maCD])[1];
      var S = daSheet_('DU_AN'), k = daTim_(S, maDA); if(k > 0){ daGhiLog_(S, k, me, cdTen + ': ' + thay.join(', ')); S.sh.getRange(k+1, 1, 1, S.h.length).setValues([S.v[k]]); } }
    bust_();
  } finally { lock.releaseLock(); }
  return daOut_();
};
// Ghi / sửa một vướng mắc 4M. Ai xem được dự án cũng báo được vướng mắc; sửa/đóng: người tạo, người phụ trách, hoặc quyền Sửa.
SRV.da4M = function(o){
  o = o || {}; var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.');
  var q = daQuyen_(me); if(!q.xem) throw new Error('Chưa có quyền xem Sản xuất.');
  var lock = lock_();
  try{
    var tz = tz_(), S = daSheet_('DA_4M'), h = S.h, C = function(n){ return h.indexOf(n); }, now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm');
    var id = String(o.ID || ''), i = id ? daTim_(S, id) : -1, moi = i < 0, nhat = '';
    if(moi){
      if(['Con người','Máy móc','Vật tư','Phương pháp'].indexOf(String(o.NHOM_M)) < 0) throw new Error('Chọn nhóm 4M.');
      if(!String(o.VAN_DE || '').trim()) throw new Error('Chưa mô tả vướng mắc.');
      id = '4M' + Utilities.formatDate(new Date(), tz, 'yyMMddHHmmss') + Math.floor(Math.random()*90 + 10);
      S.v.push(rowOut_(h, {ID:id, MA_DA:String(o.MA_DA || ''), TRANG_THAI:'Mở', NGAY_TAO:now, NGUOI_TAO:me.ten || ''}, null)); i = S.v.length - 1;
      nhat = 'Báo vướng ' + o.NHOM_M + ': ' + String(o.VAN_DE).trim();
    } else {
      var r0 = S.v[i], laTao = String(r0[C('NGUOI_TAO')]) === String(me.ten), laPT = String(r0[C('MA_NV_PT')] || '') && String(r0[C('MA_NV_PT')]) === nvId_(me);
      if(!q.sua && !laTao && !laPT) throw new Error('Chỉ người báo, người phụ trách hoặc quyền Sửa được cập nhật vướng mắc này.');
    }
    var r = S.v[i], set = function(n, v){ var j = C(n); if(j >= 0) r[j] = v; };
    ['NHOM_M','VAN_DE','MUC_DO','NGUYEN_NHAN','BIEN_PHAP','MA_NV_PT','TEN_PT','HAN','MA_NHIEM_VU','MA_CD'].forEach(function(n){ if(n in o) set(n, String(o[n] == null ? '' : o[n]).trim()); });
    if('TRANG_THAI' in o && String(r[C('TRANG_THAI')]) !== String(o.TRANG_THAI)){ set('TRANG_THAI', String(o.TRANG_THAI)); set('NGAY_XONG', o.TRANG_THAI === 'Đã xử lý' ? now : ''); if(!nhat) nhat = 'Vướng ' + r[C('NHOM_M')] + ' "' + r[C('VAN_DE')] + '": ' + o.TRANG_THAI; }
    if(moi) S.sh.appendRow(r); else S.sh.getRange(i+1, 1, 1, h.length).setValues([r]);
    var maDA = String(r[C('MA_DA')] || '');
    if(nhat && maDA){ var P = daSheet_('DU_AN'), k = daTim_(P, maDA); if(k > 0){ daGhiLog_(P, k, me, nhat); P.sh.getRange(k+1, 1, 1, P.h.length).setValues([P.v[k]]); } }
    bust_();
  } finally { lock.releaseLock(); }
  var res = daOut_(); res.id = id; return res;
};
// Trao đổi tiến độ ngay trên dự án (thay cho việc gọi điện hỏi nhau)
SRV.daGhi = function(maDA, txt){
  var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.'); if(!daQuyen_(me).xem) throw new Error('Chưa có quyền xem dự án.');
  txt = String(txt || '').trim(); if(!txt) throw new Error('Chưa nhập nội dung.');
  var lock = lock_();
  try{ var S = daSheet_('DU_AN'), k = daTim_(S, maDA); if(k < 0) throw new Error('Không thấy dự án.'); daGhiLog_(S, k, me, '💬 ' + txt); S.sh.getRange(k+1, 1, 1, S.h.length).setValues([S.v[k]]); bust_(); }
  finally { lock.releaseLock(); }
  return daOut_();
};
// Nền cho 4M "Con người": danh bạ rút gọn + nhân lực từng tổ trong khoảng ngày (định biên, đang làm, nghỉ phép đã duyệt/chờ duyệt)
SRV.daNen = function(tu, den){
  var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập.'); if(!daQuyen_(me).xem) throw new Error('Chưa có quyền xem dự án.');
  var tz = tz_(), nv = read_('NHAN_VIEN', tz), pb = read_('DM_PHONG_BAN', tz), np = read_('NGHI_PHEP', tz);
  var C = function(t, n){ return t.h.indexOf(n); }, dangLam = function(r){ return !/nghỉ/i.test(String(r[C(nv,'TRANG_THAI')] || '')); };
  var danhBa = nv.v.filter(dangLam).map(function(r){ return [String(r[0]), r[C(nv,'HO_TEN')], String(r[C(nv,'MA_PB')] || ''), r[C(nv,'CHUC_VU')] || '']; });
  var ten = {}; danhBa.forEach(function(x){ ten[x[0]] = x; });
  tu = String(tu || '').slice(0,10); den = String(den || tu).slice(0,10);
  var to = {};
  pb.v.forEach(function(p){ to[String(p[0])] = {ma:String(p[0]), ten:p[1], khoi:p[C(pb,'KHOI')] || '', dinhBien:Number(p[C(pb,'DINH_BIEN')]) || 0, n:0, nghi:[]}; });
  danhBa.forEach(function(x){ var o = to[x[2]]; if(o) o.n++; });
  np.v.forEach(function(r){ var tt = String(r[C(np,'TRANG_THAI')] || ''); if(/từ chối|huỷ|hủy/i.test(tt)) return;
    var a = String(r[C(np,'TU_NGAY')] || '').slice(0,10), b = String(r[C(np,'DEN_NGAY')] || a).slice(0,10); if(!a || b < tu || a > den) return;
    var x = ten[String(r[C(np,'MA_NV')])]; if(!x || !to[x[2]]) return;
    to[x[2]].nghi.push({ma:x[0], ten:x[1], tu:a, den:b, loai:r[C(np,'LOAI_NGHI')] || '', tt:tt, ngay:Number(r[C(np,'SO_NGAY')]) || 0}); });
  return {danhBa:danhBa, to:Object.keys(to).map(function(k){ return to[k]; })};
};

// ===================== KHO: nạp lại dữ liệu kho từ bộ file Excel của thủ kho =====================
// d = JSON đã chuẩn hoá trên Drive. Thay toàn bộ phiếu có nguồn "Excel…" và tồn đầu của kỳ; GIỮ phiếu lập trong app (nguồn khác Excel).
// thu = true: chỉ xem trước, không ghi gì.
SRV.napKho = function(fileId, thu){
  zAdmin_(); nangCap_();
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), ss = ss_(), tz = tz_(), kq = {thu:!!thu, ky:d.KY};
  var S = function(c){ return c instanceof Date ? Utilities.formatDate(c, tz, 'yyyy-MM-dd') : c; };
  var doc = function(n){ var sh = ss.getSheetByName(n), v = sh.getDataRange().getValues(); return {sh:sh, h:v[0], v:v.slice(1).filter(function(r){ return r.join('') !== ''; })}; };
  var ghi = function(T, rows, so){
    var sh = T.sh, h = T.h; if(sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).clearContent();
    if(!rows.length) return;
    if(sh.getMaxRows() < rows.length + 50) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 50 - sh.getMaxRows());
    var rg = sh.getRange(2, 1, rows.length, h.length); rg.setNumberFormat('@');
    rg.setValues(rows.map(function(r){ var o = []; for(var i=0;i<h.length;i++){ var c = S(r[i]); o.push(c == null ? '' : (typeof c === 'number' ? c : String(c))); } return o; }));
    h.forEach(function(c, k){ if((so || /^(SL|SL_|DON_GIA)/).test(c)) sh.getRange(2, k+1, rows.length, 1).setNumberFormat('#,##0.####'); });
  };
  var hang = function(h, src, o){ return h.map(function(c){ var j = src.indexOf(c); return j < 0 ? '' : (o[j] == null ? '' : o[j]); }); };
  var lock = thu ? null : lock_();
  try{
    // 1. Phiếu: bỏ phiếu nguồn Excel, giữ phiếu lập trong app
    var P = doc('PHIEU'), iN = P.h.indexOf('NGUON'), iId = P.h.indexOf('ID_PHIEU'), iNg = P.h.indexOf('NGAY'), iK = P.h.indexOf('KHO'), iSo = P.h.indexOf('SO_PHIEU'), giuId = {};
    var giuP = P.v.filter(function(r){ return !/^Excel/i.test(String(r[iN])); });
    // Phiếu lập trong app mà Excel mới đã có cùng kho + số phiếu: bỏ bản app (tránh tính 2 lần), chuyển số bồn sang dòng Excel cùng mã hàng.
    var dd = {}; d.PHIEU.v.forEach(function(r){ dd[String(r[d.PHIEU.h.indexOf('KHO')]) + '|' + String(r[d.PHIEU.h.indexOf('SO_PHIEU')])] = String(r[0]); });
    var boApp = giuP.filter(function(r){ return dd[String(r[iK]) + '|' + String(r[iSo])]; }); kq.appTrung = boApp.map(function(r){ return String(r[iK]) + ' · ' + String(r[iSo]) + ' (đã có trong Excel)'; });
    var boId = {}, boLsx = {}; boApp.forEach(function(r){ boId[String(r[iId])] = dd[String(r[iK]) + '|' + String(r[iSo])]; });
    giuP = giuP.filter(function(r){ return !boId[String(r[iId])]; });
    giuP.forEach(function(r){ giuId[String(r[iId])] = 1; });
    kq.phieuCu = P.v.length - giuP.length; kq.phieuApp = giuP.length; kq.phieuMoi = d.PHIEU.v.length;
    var iDtA = P.h.indexOf('MA_DOI_TAC'), bbhc = giuP.filter(function(r){ return /^(BB|HC)$/.test(String(r[iK])); }), conLai = giuP.filter(function(r){ return !/^(BB|HC)$/.test(String(r[iK])); }); kq.dsApp = bbhc.concat(conLai).slice(0, 120).map(function(r){ return String(r[iK]) + ' · ' + String(r[iSo]) + ' · ' + String(S(r[iNg])).slice(0,10) + (/^(BB|HC)$/.test(String(r[iK])) ? ' · ' + String(r[iDtA]) : ''); }); kq.soBBHC = bbhc.length;
    var trung = {}; d.PHIEU.v.forEach(function(r){ if(giuId[r[0]]) trung[r[0]] = 1; }); kq.trungId = Object.keys(trung).length;
    var D = doc('DONG_PHIEU'), jP = D.h.indexOf('ID_PHIEU');
    var giuD = D.v.filter(function(r){ return giuId[String(r[jP])]; });
    D.v.forEach(function(r){ var e = boId[String(r[jP])]; if(e && r[D.h.indexOf('MA_LSX')]) boLsx[e + '|' + String(r[D.h.indexOf('MA_HANG')]).toUpperCase()] = r[D.h.indexOf('MA_LSX')]; });
    var dH = d.DONG_PHIEU.h, dL = dH.indexOf('MA_LSX'), dM = dH.indexOf('MA_HANG'), dI = dH.indexOf('ID_PHIEU'); kq.lsxChuyen = 0;
    d.DONG_PHIEU.v.forEach(function(r){ var k = String(r[dI]) + '|' + String(r[dM]).toUpperCase(); if(boLsx[k] && !r[dL]){ r[dL] = boLsx[k]; kq.lsxChuyen++; } });
    kq.dongCu = D.v.length - giuD.length; kq.dongApp = giuD.length; kq.dongMoi = d.DONG_PHIEU.v.length;
    // 2. Tồn đầu của kỳ
    var T = doc('TON_DAU'), jKy = T.h.indexOf('KY');
    var giuT = T.v.filter(function(r){ return String(S(r[jKy])).slice(0,7) !== d.KY; });
    kq.tonDauCu = T.v.length - giuT.length; kq.tonDauMoi = d.TON_DAU.v.length;
    // 3. Danh mục hàng: cập nhật mã đã có (giữ tồn tối thiểu và các cột khác), thêm mã mới
    var H = doc('DM_HANG'), co = {}, CN = ['TEN_HANG','LOAI_HANG','KHO_MAC_DINH','NHOM','NHAN','DVT','QUY_CACH','DUNG_TICH_L','HANG_LOI','VI_TRI','HSD','QUAN_LY_LO','DANG_DUNG','MA_GOC'];
    H.v.forEach(function(r, i){ co[String(r[0]).trim().toUpperCase()] = i; }); kq.hangMoi = 0; kq.hangSua = 0;
    var src = d.DM_HANG.h;
    d.DM_HANG.v.forEach(function(o){
      var i = co[o[0]];
      if(i == null){ H.v.push(hang(H.h, src, o)); co[o[0]] = H.v.length - 1; kq.hangMoi++; return; }
      var doi = false; CN.forEach(function(c){ var a = H.h.indexOf(c), b = src.indexOf(c); if(a < 0 || b < 0) return; var moi = o[b] == null ? '' : o[b];
        if((c === 'HSD' || c === 'VI_TRI' || c === 'NHAN' || c === 'QUY_CACH' || c === 'DUNG_TICH_L') && moi === '') return;
        if(String(S(H.v[i][a])) !== String(moi)){ H.v[i][a] = moi; doi = true; } });
      if(doi) kq.hangSua++; });
    (function(){ var iT = H.h.indexOf('TEN_HANG'), iQ = H.h.indexOf('QUY_CACH'), iL = H.h.indexOf('DUNG_TICH_L'); if(iT < 0 || iQ < 0 || iL < 0) return; H.v.forEach(function(r){ var l = litChuan_(r[iT], r[iQ], r[iL]); if(l !== (Number(r[iL]) || 0)) r[iL] = l; }); })();
    // 4. Kho, đối tác, lệnh SX: chỉ thêm cái chưa có
    var K = doc('DM_KHO'), coK = {}; K.v.forEach(function(r){ coK[String(r[0])] = 1; });
    var addK = d.DM_KHO.filter(function(r){ return !coK[r[0]]; }); kq.khoMoi = addK.map(function(r){ return r[1]; });
    var DT = doc('DM_DOI_TAC'), coD = {}; DT.v.forEach(function(r){ coD[String(r[0]).trim().toUpperCase()] = 1; });
    var addD = d.DM_DOI_TAC.filter(function(r){ return !coD[r[0]]; }); kq.doiTacMoi = addD.length;
    var L = doc('LENH_SX'), coL = {}; L.v.forEach(function(r){ coL[String(r[0])] = 1; });
    var addL = d.LENH_SX.filter(function(r){ return !coL[r[0]]; }); kq.lsxMoi = addL.length;
    kq.loi = d.LOI_DU_LIEU.v.length;
    if(thu) return kq;
    // ---- ghi
    ghi(H, H.v);
    addK.forEach(function(r){ K.sh.appendRow(K.h.map(function(c){ return c === 'MA_KHO' ? r[0] : c === 'TEN_KHO' ? r[1] : ''; })); });
    if(addD.length){ var rgD = DT.sh.getRange(DT.sh.getLastRow()+1, 1, addD.length, DT.h.length); rgD.setNumberFormat('@'); rgD.setValues(addD.map(function(r){ return DT.h.map(function(c){ return c === 'MA_DOI_TAC' ? r[0] : c === 'TEN_DOI_TAC' ? r[1] : c === 'LOAI' ? r[2] : ''; }); })); }
    if(addL.length){ var rgL = L.sh.getRange(L.sh.getLastRow()+1, 1, addL.length, L.h.length); rgL.setValues(addL.map(function(r){ return L.h.map(function(c){ return c === 'MA_LSX' ? r[0] : (c === 'NGAY' || c === 'NGAY_BAT_DAU') ? r[1] : c === 'TRANG_THAI' ? 'Đang chạy' : c === 'GHI_CHU' ? 'Tạo từ ghi chú phiếu xuất kho T11' : ''; }); })); }
    ghi(T, giuT.concat(d.TON_DAU.v.map(function(o){ return hang(T.h, d.TON_DAU.h, o); })));
    ghi(P, giuP.concat(d.PHIEU.v.map(function(o){ return hang(P.h, d.PHIEU.h, o); })));
    ghi(D, giuD.concat(d.DONG_PHIEU.v.map(function(o){ return hang(D.h, d.DONG_PHIEU.h, o); })));
    var E = doc('LOI_DU_LIEU'); ghi(E, d.LOI_DU_LIEU.v.map(function(o){ return hang(E.h, d.LOI_DU_LIEU.h, o); }));
    bust_();
    return kq;
  } finally { if(lock) lock.releaseLock(); }
};

// ================= SẢN XUẤT THEO BỒN (mẻ) — SCHEMA 15 =================
// Dựng theo bộ file thực tế của phòng KHSX (17/11/2026): KHSX số N -> bồn (11B033) -> pha chế BTP theo công thức -> cấp bao bì theo định mức
// -> chiết rót / dán tem theo tổ, máy, giờ -> nhập kho TP -> kết quả so kế hoạch.
// LENH_SX = 1 dòng / bồn (MA_LSX = BL26-11B033; BL = Bali Hưng Yên, BW = Bawin Tây Ninh). 1 bồn ra nhiều thành phẩm: bảng LSX_TP.
// Tồn kho vẫn chỉ tính từ PHIEU/DONG_PHIEU; phiếu xuất NVL, nhập TP gắn MA_LSX của bồn.
Object.assign(BANG_MOI, {
  LSX_TP: ['ID','MA_LSX','MA_HANG_TP','MA_TP_SX','TEN_TP','QUY_CACH','CAN_THUNG','LIT_CAN','SL_THUNG_KH','SL_CAN_KH','GIAO_TP'],
  SX_SAN_LUONG: ['ID','NGAY','MA_LSX','MA_HANG_TP','CONG_DOAN','MAY','TO_SX','SO_NGUOI','TU_GIO','DEN_GIO','SL_THUNG','SL_CAN','LIT','DAU_VOI_LIT','KHONG_DAT','GHI_CHU','NGUOI_NHAP','NGUON'],
  SX_BTP: ['MA_BTP','TEN_BTP','HUONG','MAU_DD','KHACH','CAP_NHAT','TEN_SHEET','GHI_CHU'],
  SX_CONG_THUC: ['ID','MA_BTP','STT','MA_HC','TEN_GOI','TY_LE','GHI_CHU'],
  SX_YEU_CAU: ['ID','NHA_MAY','NGAY','SO_YC','KHACH','MA_HANG_TP','SL_THUNG','SL_CAN','NGAY_GIAO','TRANG_THAI','GHI_CHU','NGUON']
});
COT_THEM.LENH_SX = ['NHA_MAY','SO_BON','SO_KHSX','MA_BTP','TEN_BTP','M3','GIO_GIAO_BTP'];
['LSX_TP','SX_SAN_LUONG','SX_BTP','SX_CONG_THUC','SX_YEU_CAU'].forEach(function(n){ MOD_OF[n] = 'sx'; if(TABLES.indexOf(n) < 0) TABLES.push(n); });
SCHEMA = 15;
function sxDoc_(n){ var ss = ss_(), sh = ss.getSheetByName(n); if(!sh) throw new Error('Chưa có bảng ' + n + '. Tải lại trang để hệ thống tự nâng cấp.'); var v = sh.getDataRange().getValues(); return {sh:sh, h:v[0], v:v.slice(1).filter(function(r){ return r.join('') !== ''; })}; }
function sxS_(c){ return c instanceof Date ? Utilities.formatDate(c, tz_(), 'yyyy-MM-dd') : c; }
function sxGhi_(T, rows){
  var sh = T.sh, h = T.h; if(sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).clearContent();
  if(!rows.length) return;
  if(sh.getMaxRows() < rows.length + 50) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 50 - sh.getMaxRows());
  var rg = sh.getRange(2, 1, rows.length, h.length); rg.setNumberFormat('@');
  rg.setValues(rows.map(function(r){ var o = []; for(var i=0;i<h.length;i++){ var c = sxS_(r[i]); o.push(c == null ? '' : (typeof c === 'number' ? c : String(c))); } return o; }));
  h.forEach(function(c, k){ if(/^(SL|SL_|DON_GIA|THANH_TIEN|LIT|DAU_VOI|M3$|TY_LE|CAN_THUNG|SO_NGUOI|KHONG_DAT|STT$)/.test(c)) sh.getRange(2, k+1, rows.length, 1).setNumberFormat('#,##0.#####'); });
}
function sxHang_(h, src, o){ return h.map(function(c){ var j = src.indexOf(c); return j < 0 ? '' : (o[j] == null ? '' : o[j]); }); }
function sxOut_(ds){ var tz = tz_(), o = {}; ds.forEach(function(n){ o[n] = read_(n, tz); }); return {ok:true, t:o}; }
// Mã lệnh cũ do kho ghi (KH07-11B0-25) -> mã bồn (BL26-11B025)
function sxMaMoi_(old, ngay){ var m = /^KH(\d+)-(\d\d)B(\d)-(\d+)$/.exec(String(old)); if(!m) return ''; var y = String(sxS_(ngay) || '').slice(2, 4) || '26'; return 'BL' + y + '-' + m[2] + 'B' + ('00' + parseInt(m[3] + m[4], 10)).slice(-3); }
function sxDoiMaKho_(){
  var L = sxDoc_('LENH_SX'), co = {}, n = 0; L.v.forEach(function(r){ co[String(r[0])] = 1; });
  var P = sxDoc_('PHIEU'), iL = P.h.indexOf('MA_LSX'), iN = P.h.indexOf('NGAY'), iI = P.h.indexOf('ID_PHIEU'), ngayP = {}, doiP = false;
  P.v.forEach(function(r){ ngayP[String(r[iI])] = r[iN]; var m = sxMaMoi_(r[iL], r[iN]); if(m && co[m]){ r[iL] = m; doiP = true; n++; } });
  var D = sxDoc_('DONG_PHIEU'), jL = D.h.indexOf('MA_LSX'), jP = D.h.indexOf('ID_PHIEU'), doiD = false;
  D.v.forEach(function(r){ var m = sxMaMoi_(r[jL], ngayP[String(r[jP])]); if(m && co[m]){ r[jL] = m; doiD = true; n++; } });
  var iNg = L.h.indexOf('NGAY'), giu = L.v.filter(function(r){ var m = sxMaMoi_(r[0], r[iNg]); return !(m && co[m]); });
  if(doiP) sxGhi_(P, P.v); if(doiD) sxGhi_(D, D.v); if(giu.length !== L.v.length) sxGhi_(L, giu);
  return n;
}
(function(){ var f = SRV.napKho; if(!f) return; SRV.napKho = function(fileId, thu){ var r = f(fileId, thu); if(!thu){ try{ sxDoiMaKho_(); bust_(); }catch(e){} } return r; }; })();
function sxSeed_(ss){}
// Nạp dữ liệu sản xuất từ bộ Excel (JSON đã chuẩn hoá trên Drive). thu = true: chỉ xem trước.
SRV.napSX = function(fileId, thu){
  zAdmin_(); nangCap_();
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), kq = {thu:!!thu};
  var lock = thu ? null : lock_();
  try{
    var thay = function(n, giuFn){ var T = sxDoc_(n), giu = T.v.filter(giuFn), moi = d[n].v.map(function(o){ return sxHang_(T.h, d[n].h, o); }); return {T:T, giu:giu, moi:moi, cu:T.v.length - giu.length}; };
    // 1. Bồn: cập nhật bồn đã có theo mã, thêm bồn mới, giữ bồn lập trong app
    var L = sxDoc_('LENH_SX'), co = {}, src = d.LENH_SX.h; L.v.forEach(function(r, i){ co[String(r[0])] = i; }); kq.bonMoi = 0; kq.bonSua = 0;
    d.LENH_SX.v.forEach(function(o){ var i = co[o[0]];
      if(i == null){ L.v.push(sxHang_(L.h, src, o)); co[o[0]] = L.v.length - 1; kq.bonMoi++; return; }
      src.forEach(function(c, b){ var a = L.h.indexOf(c); if(a < 0) return; var cu = String(L.v[i][a]);
        if(c === 'GHI_CHU' && cu !== '' && !/^Tạo từ ghi chú/.test(cu)) return; if(c === 'TRANG_THAI' && (cu === 'Hoàn thành' || cu === 'Huỷ')) return; if(c === 'NGAY_BAT_DAU' && cu !== '' && !o[b]) return;
        L.v[i][a] = o[b] == null ? '' : o[b]; }); kq.bonSua++; });
    var trong = {}; d.LENH_SX.v.forEach(function(o){ trong[o[0]] = 1; });
    var TP = thay('LSX_TP', function(r){ return !trong[String(r[1])]; });
    var SLn = sxDoc_('SX_SAN_LUONG').h.indexOf('NGUON'), SL = thay('SX_SAN_LUONG', function(r){ return !/^Excel/i.test(String(r[SLn])); });
    var coB = {}; d.SX_BTP.v.forEach(function(o){ coB[o[0]] = 1; });
    var B = thay('SX_BTP', function(r){ return !coB[String(r[0])]; });
    var coC = {}; d.SX_CONG_THUC.v.forEach(function(o){ coC[o[1]] = 1; });
    var C = thay('SX_CONG_THUC', function(r){ return !coC[String(r[1])]; });
    var YCn = sxDoc_('SX_YEU_CAU').h.indexOf('NGUON'), Y = thay('SX_YEU_CAU', function(r){ return String(r[YCn]) !== 'Excel'; });
    // Định mức bao bì: giữ định mức nhập trong app; thành phẩm đã có định mức trong app thì không đè
    var DM = sxDoc_('DINH_MUC'), iG = DM.h.indexOf('GHI_CHU'), iT = DM.h.indexOf('MA_HANG_TP'), giuDM = DM.v.filter(function(r){ return !/Excel MÃ BAO BÌ/.test(String(r[iG])); }), coDM = {};
    giuDM.forEach(function(r){ coDM[String(r[iT])] = 1; });
    var jT = d.DINH_MUC.h.indexOf('MA_HANG_TP'), moiDM = d.DINH_MUC.v.filter(function(o){ return !coDM[o[jT]]; }).map(function(o){ return sxHang_(DM.h, d.DINH_MUC.h, o); });
    var H = sxDoc_('DM_HANG'), coH = {}; H.v.forEach(function(r){ coH[String(r[0]).trim().toUpperCase()] = 1; });
    var HM = ['MA_HANG','TEN_HANG','LOAI_HANG','KHO_MAC_DINH','NHOM','NHAN','DVT','QUY_CACH','DUNG_TICH_L'], addH = d.DM_HANG_MOI.filter(function(o){ return !coH[String(o[0]).toUpperCase()]; });
    var TB = sxDoc_('DM_THIET_BI'), coT = {}; TB.v.forEach(function(r){ coT[String(r[0]).trim().toUpperCase()] = 1; });
    var addT = d.DM_THIET_BI.filter(function(o){ return !coT[String(o[0]).toUpperCase()]; });
    kq.tp = TP.moi.length; kq.slCu = SL.cu; kq.slMoi = SL.moi.length; kq.slApp = SL.giu.length; kq.btp = B.moi.length; kq.ct = C.moi.length; kq.dm = moiDM.length; kq.dmApp = giuDM.length;
    kq.yc = Y.moi.length; kq.hangMoi = addH.length; kq.tbMoi = addT.length; kq.bon = d.LENH_SX.v.length;
    if(thu) return kq;
    sxGhi_(L, L.v); sxGhi_(TP.T, TP.giu.concat(TP.moi)); sxGhi_(SL.T, SL.giu.concat(SL.moi)); sxGhi_(B.T, B.giu.concat(B.moi)); sxGhi_(C.T, C.giu.concat(C.moi)); sxGhi_(Y.T, Y.giu.concat(Y.moi));
    sxGhi_(DM, giuDM.concat(moiDM));
    if(addH.length){ var rg = H.sh.getRange(H.sh.getLastRow()+1, 1, addH.length, H.h.length); rg.setNumberFormat('@'); rg.setValues(addH.map(function(o){ return H.h.map(function(c){ var j = HM.indexOf(c); return j >= 0 ? (o[j] == null ? '' : o[j]) : c === 'DANG_DUNG' ? 'Có' : c === 'HANG_LOI' || c === 'QUAN_LY_LO' ? 'Không' : c === 'MA_GOC' ? o[0] : ''; }); })); }
    if(addT.length){ var rt = TB.sh.getRange(TB.sh.getLastRow()+1, 1, addT.length, TB.h.length); rt.setValues(addT.map(function(o){ return TB.h.map(function(c, j){ return o[j] == null ? '' : o[j]; }); })); }
    kq.doiMa = sxDoiMaKho_();
    bust_(); return kq;
  } finally { if(lock) lock.releaseLock(); }
};
function sxMaBon_(nm, so, ngay){
  so = String(so || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); var m = /^(\d{1,2})B0*(\d+)$/.exec(so); if(!m) throw new Error('Số bồn "' + so + '" chưa đúng dạng, ví dụ 11B062.');
  var mm = +m[1], y = +String(ngay).slice(0, 4), mo = +String(ngay).slice(5, 7); if(mm === 1 && mo === 12) y++; if(mm === 12 && mo === 1) y--;
  so = ('0' + mm).slice(-2) + 'B' + ('00' + (+m[2])).slice(-3);
  return {ma:(nm === 'Bawin' ? 'BW' : 'BL') + String(y).slice(2) + '-' + so, so:so};
}
// Lưu một kế hoạch sản xuất (KHSX số N): nhiều bồn, mỗi bồn nhiều thành phẩm
SRV.sxLuuKH = function(o){
  var me = can_('LENH_SX', 'Sửa'); if(!o || !o.ngay) throw new Error('Thiếu ngày ra kế hoạch.'); if(!o.bons || !o.bons.length) throw new Error('Kế hoạch chưa có bồn nào.');
  var nm = o.nm === 'Bawin' ? 'Bawin' : 'Bali', lock = lock_();
  try{
    var L = sxDoc_('LENH_SX'), T = sxDoc_('LSX_TP'), co = {}, ds = []; L.v.forEach(function(r, i){ co[String(r[0])] = i; });
    var soKH = String(o.soKH || '').trim(), mKH = /(\d+)/.exec(soKH);
    o.bons.forEach(function(b){
      var k = sxMaBon_(nm, b.so, o.ngay), tps = (b.tps || []).filter(function(t){ return t.tp; }); if(!tps.length) throw new Error('Bồn ' + k.so + ' chưa có thành phẩm.');
      if(b.moi && co[k.ma] != null) throw new Error('Bồn ' + k.so + ' đã có trong hệ thống. Đổi số bồn khác.');
      if(SX_PL_BAT_BUOC_ && b.moi && tps.some(function(t){ return !String(t.pl || '').trim(); })) throw new Error('Bồn ' + k.so + ': mỗi thành phẩm của lệnh sản xuất mới phải ghi số phụ lục.');
      if(SX_PL_BAT_BUOC_ && !b.moi && co[k.ma] != null){ var ttC = String(L.v[co[k.ma]][L.h.indexOf('TRANG_THAI')] || ''); if(ttC !== 'Hoàn thành' && ttC !== 'Huỷ' && tps.some(function(t){ return !String(t.pl || '').trim(); })) throw new Error('Bồn ' + k.so + ': mỗi thành phẩm phải ghi số phụ lục, không được để trống khi sửa bồn chưa hoàn thành.'); }
      var tong = 0; tps.forEach(function(t){ t.can = Number(t.can) || (Number(t.thung) || 0) * (Number(t.ct) || 1); tong += t.can; });
      var row = {MA_LSX:k.ma, NHA_MAY:nm, MA_KHSX:mKH ? (k.ma.slice(0, 4) + '-KH' + ('0' + mKH[1]).slice(-2)) : '', NGAY:o.ngay, MA_HANG_TP:tps[0].tp, SL_KE_HOACH:tong, BON:b.bon || '', SO_BON:k.so, SO_KHSX:soKH, MA_BTP:String(b.btp || '').toUpperCase(), TEN_BTP:b.tenBtp || '', M3:Number(b.m3) || '', GIO_GIAO_BTP:b.gio || ''};
      var i = co[k.ma];
      if(i == null){ row.TRANG_THAI = 'Kế hoạch'; L.v.push(rowOut_(L.h, row, null)); co[k.ma] = L.v.length - 1; } else L.v[i] = rowOut_(L.h, row, L.v[i]);
      T.v = T.v.filter(function(r){ return String(r[1]) !== k.ma; });
      tps.forEach(function(t, j){ T.v.push(rowOut_(T.h, {ID:k.ma + ':' + (j+1), MA_LSX:k.ma, MA_HANG_TP:t.tp, MA_TP_SX:t.tp, TEN_TP:t.ten || '', QUY_CACH:t.qc || '', CAN_THUNG:Number(t.ct) || '', LIT_CAN:Number(t.lit) || '', SL_THUNG_KH:Number(t.thung) || 0, SL_CAN_KH:t.can, GIAO_TP:t.giao || '', SO_PL:String(t.pl || '').trim().toUpperCase()}, null)); });
      ds.push(k.ma);
    });
    sxGhi_(L, L.v); sxGhi_(T, T.v); bust_();
    try{ nkGhi_([{hd:'Lưu', ph:'sx', bang:'LENH_SX', dt:(soKH || '') + ' · ' + ds.length + ' bồn'}]); }catch(e){}
    var r = sxOut_(['LENH_SX','LSX_TP']); r.ds = ds; return r;
  } finally { lock.releaseLock(); }
};
SRV.sxXoaBon = function(ma){
  can_('LENH_SX', 'Xoá'); var lock = lock_();
  try{
    var S = sxDoc_('SX_SAN_LUONG'); if(S.v.some(function(r){ return String(r[2]) === String(ma); })) throw new Error('Bồn này đã có sản lượng chiết rót, không xoá được. Chuyển trạng thái Huỷ nếu cần.');
    var D = sxDoc_('DONG_PHIEU'), j = D.h.indexOf('MA_LSX'); if(D.v.some(function(r){ return String(r[j]) === String(ma); })) throw new Error('Bồn này đã có phiếu kho, không xoá được.');
    var L = sxDoc_('LENH_SX'), T = sxDoc_('LSX_TP');
    sxGhi_(L, L.v.filter(function(r){ return String(r[0]) !== String(ma); })); sxGhi_(T, T.v.filter(function(r){ return String(r[1]) !== String(ma); })); bust_();
    try{ nkGhi_([{hd:'Xoá', ph:'sx', bang:'Lệnh sản xuất', dt:String(ma)}]); }catch(e){}
    return sxOut_(['LENH_SX','LSX_TP']);
  } finally { lock.releaseLock(); }
};
// Ghi sản lượng chiết rót / dán tem (nhiều dòng một lần). xoa = danh sách ID cần xoá.
SRV.sxGhiSL = function(rows, xoa){
  var me = can_('SX_SAN_LUONG', 'Sửa'), lock = lock_();
  try{
    var S = sxDoc_('SX_SAN_LUONG'), co = {}, L = sxDoc_('LENH_SX'), coL = {}, doiL = false, iTT = L.h.indexOf('TRANG_THAI'), iBD = L.h.indexOf('NGAY_BAT_DAU');
    if(xoa && xoa.length){ can_('SX_SAN_LUONG', 'Xoá'); S.v = S.v.filter(function(r){ return xoa.indexOf(String(r[0])) < 0; }); }
    S.v.forEach(function(r, i){ co[String(r[0])] = i; }); L.v.forEach(function(r, i){ coL[String(r[0])] = i; });
    (rows || []).forEach(function(o, k){
      if(!o.NGAY) throw new Error('Thiếu ngày sản xuất.'); if(!o.MA_LSX || coL[o.MA_LSX] == null) throw new Error('Chưa chọn bồn, hoặc bồn ' + (o.MA_LSX || '') + ' chưa có trong kế hoạch.'); if(!o.MA_HANG_TP) throw new Error('Thiếu thành phẩm.');
      ['SL_THUNG','SL_CAN','LIT','DAU_VOI_LIT'].forEach(function(c){ o[c] = Number(o[c]) || 0; });
      if(!o.ID){ o.ID = (o.CONG_DOAN === 'Dán tem' ? 'D-' : 'C-') + String(o.NGAY).replace(/-/g, '').slice(2) + '-' + Utilities.getUuid().slice(0, 6); o.NGUOI_NHAP = me.ten || ''; o.NGUON = 'Web app'; }
      var i = co[o.ID]; if(i == null){ S.v.push(rowOut_(S.h, o, null)); co[o.ID] = S.v.length - 1; } else S.v[i] = rowOut_(S.h, o, S.v[i]);
      var l = L.v[coL[o.MA_LSX]]; if(String(l[iTT]) === 'Kế hoạch' || String(l[iTT]) === '' || String(l[iTT]) === 'Hoàn thành'){ l[iTT] = 'Đang chạy'; doiL = true; } if(!l[iBD]){ l[iBD] = o.NGAY; doiL = true; }
    });
    if(sxTuHoanThanh_(L, S, (rows || []).map(function(o){ return o.MA_LSX; }))) doiL = true;
    sxGhi_(S, S.v); if(doiL) sxGhi_(L, L.v); bust_();
    try{ nkGhi_([{hd:'Ghi sản lượng', ph:'sx', bang:'Sản lượng chiết rót', dt:(rows || []).length ? String((rows[0] || {}).MA_LSX || '') : '', mt:(rows || []).length + ' dòng' + (xoa && xoa.length ? ', xoá ' + xoa.length : '')}]); }catch(e){}
    return sxOut_(['SX_SAN_LUONG','LENH_SX']);
  } finally { lock.releaseLock(); }
};
// Bồn tự chuyển 'Hoàn thành' khi MỌI thành phẩm đã chiết rót đủ >= 98% số can kế hoạch (L, S = bảng LENH_SX, SX_SAN_LUONG đã đọc; ids = các bồn cần xét, rỗng = mọi bồn Đang chạy)
function sxTuHoanThanh_(L, S, ids){
  var T = sxDoc_('LSX_TP'), iTT = L.h.indexOf('TRANG_THAI'), iM = T.h.indexOf('MA_LSX'), iH = T.h.indexOf('MA_HANG_TP'), iK = T.h.indexOf('SL_CAN_KH');
  var sM = S.h.indexOf('MA_LSX'), sH = S.h.indexOf('MA_HANG_TP'), sC = S.h.indexOf('SL_CAN'), sD = S.h.indexOf('CONG_DOAN');
  var kh = {}, tt = {}, dem = 0;
  T.v.forEach(function(r){ var m = String(r[iM]); (kh[m] = kh[m] || {})[String(r[iH])] = Number(r[iK]) || 0; });
  S.v.forEach(function(r){ if(String(r[sD]) === 'Dán tem') return; var m = String(r[sM]); (tt[m] = tt[m] || {})[String(r[sH])] = ((tt[m] || {})[String(r[sH])] || 0) + (Number(r[sC]) || 0); });
  var want = {}; (ids || []).forEach(function(m){ want[String(m)] = 1; });
  L.v.forEach(function(r){
    var m = String(r[0]); if(ids && ids.length && !want[m]) return; if(String(r[iTT]) !== 'Đang chạy') return;
    var k = kh[m]; if(!k) return; var ks = Object.keys(k).filter(function(h){ return k[h] > 0; }); if(!ks.length) return;
    if(ks.every(function(h){ return ((tt[m] || {})[h] || 0) >= 0.98 * k[h]; })){ r[iTT] = 'Hoàn thành'; dem++; }
  });
  return dem;
}
SRV.sxRaSoat = function(){
  var me = can_('LENH_SX', 'Sửa'), lock = lock_();
  try{
    var L = sxDoc_('LENH_SX'), S = sxDoc_('SX_SAN_LUONG'), n = sxTuHoanThanh_(L, S, null);
    if(n){ sxGhi_(L, L.v); bust_(); }
    var o = sxOut_(['LENH_SX']); o.dem = n; return o;
  } finally { lock.releaseLock(); }
};
// Lưu công thức pha chế của một bán thành phẩm
SRV.sxLuuCT = function(btp, lines){
  can_('SX_CONG_THUC', 'Sửa'); var ma = String(btp && btp.MA_BTP || '').trim().toUpperCase(); if(!ma) throw new Error('Thiếu mã bán thành phẩm.');
  var tong = 0; lines = (lines || []).filter(function(l){ return l.MA_HC && Number(l.TY_LE) > 0; }); lines.forEach(function(l){ tong += Number(l.TY_LE); }); if(tong > 100.0001) throw new Error('Tổng tỷ lệ ' + tong + '% vượt 100%.');
  var lock = lock_();
  try{
    var B = sxDoc_('SX_BTP'), C = sxDoc_('SX_CONG_THUC'), i = -1; B.v.forEach(function(r, k){ if(String(r[0]) === ma) i = k; });
    var cu = String(btp && btp.MA_BTP_CU || '').trim().toUpperCase();
    if(cu && cu !== ma){
      if(i >= 0) throw new Error('Mã ' + ma + ' đã có, không đổi được. Chọn mã khác.');
      var ic = -1; B.v.forEach(function(r, k){ if(String(r[0]) === cu) ic = k; });
      if(ic >= 0){ B.v[ic][0] = ma; i = ic; }
      C.v = C.v.filter(function(r){ return String(r[1]) !== cu; });
      var Lx = sxDoc_('LENH_SX'), jb = Lx.h.indexOf('MA_BTP'), dl = false;
      if(jb >= 0){ Lx.v.forEach(function(r){ if(String(r[jb]).toUpperCase() === cu){ r[jb] = ma; dl = true; } }); if(dl) sxGhi_(Lx, Lx.v); }
    }
    btp.MA_BTP = ma; btp.CAP_NHAT = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
    if(i < 0) B.v.push(rowOut_(B.h, btp, null)); else B.v[i] = rowOut_(B.h, btp, B.v[i]);
    C.v = C.v.filter(function(r){ return String(r[1]) !== ma; });
    lines.forEach(function(l, k){ C.v.push(rowOut_(C.h, {ID:ma + '-' + ('0' + (k+1)).slice(-2), MA_BTP:ma, STT:k+1, MA_HC:String(l.MA_HC).toUpperCase(), TEN_GOI:l.TEN_GOI || '', TY_LE:Number(l.TY_LE), GHI_CHU:l.GHI_CHU || ''}, null)); });
    sxGhi_(B, B.v); sxGhi_(C, C.v); bust_();
    try{ nkGhi_([{hd:'Lưu', ph:'sx', bang:'Công thức pha chế', dt:ma, mt:lines.length + ' hoá chất'}]); }catch(e){}
    return sxOut_(['SX_BTP','SX_CONG_THUC']);
  } finally { lock.releaseLock(); }
};
// ================= NHIỆM VỤ: việc con + người theo dõi + tổng quan BLĐ — SCHEMA 16 =================
COT_THEM.NHIEM_VU = ['CHA','THEO_DOI'];
// ================= MÀU DUNG DỊCH BTP — SCHEMA 17 =================
COT_THEM.SX_BTP = ['MAU_DD'];
// ================= HUỶ, SỬA PHIẾU KHO — SCHEMA 18 =================
COT_THEM.DUYET = (COT_THEM.DUYET || []).concat(['NOI_DUNG']);
COT_THEM.PHIEU = (COT_THEM.PHIEU || []).concat(['LY_DO_HUY','NGUOI_HUY','NGAY_HUY','NGUOI_SUA','NGAY_SUA']);
COT_THEM.DONG_PHIEU = (COT_THEM.DONG_PHIEU || []).concat(['SL_NHAP_GOC','SL_XUAT_GOC','SO_PO']);
function phQuyen_(me, rec, H, tz, boRole){
  var C = function(n){ return H.indexOf(n); };
  if(String(rec[C('TRANG_THAI')]) === 'Huỷ') throw new Error('Phiếu này đã huỷ rồi.');
  if(String(rec[C('TRANG_THAI_KT')]) === 'Đã hạch toán') throw new Error('Phiếu đã hạch toán. Nhờ Kế toán bỏ số chứng từ (Kế toán › Chứng từ) rồi mới sửa, huỷ được.');
  var ky = String(sxS_(rec[C('NGAY')])).slice(0, 7), kk = read_('KY_KHOA_SO', tz);
  kk.v.forEach(function(r){ if(r[0] === ky && r[kk.h.indexOf('TRANG_THAI')] === 'Đã khoá') throw new Error('Kỳ ' + ky + ' đã khoá sổ, không sửa hoặc huỷ phiếu được.'); });
  if(!boRole && !(me.admin || laBGD_(me) || me.vaitro === 'Kế toán')){
    if(me.kho !== 'Tất cả' && me.kho !== rec[C('KHO')]) throw new Error('Anh/chị chỉ được sửa phiếu của kho ' + me.kho + '.');
    // Phiếu của người khác, phiếu từ Excel hay đã qua ngày: không chặn, đi qua duyệt TP rồi BGĐ (người duyệt thấy rõ nội dung).
  }
}
function phTonKiem_(tz, delta, hang){
  // delta: {mã: thay đổi (nhập - xuất)}; báo lỗi nếu làm tồn âm
  var ton = {}, td = read_('TON_DAU', tz), dp = read_('DONG_PHIEU', tz), D = dp.h, ky0 = td.v.map(function(r){ return r[1]; }).sort()[0];
  td.v.forEach(function(r){ if(r[1] === ky0) ton[r[3]] = (ton[r[3]]||0) + Number(r[4]||0); });
  dp.v.forEach(function(r){ var m = r[D.indexOf('MA_HANG')]; ton[m] = (ton[m]||0) + Number(r[D.indexOf('SL_NHAP')]||0) - Number(r[D.indexOf('SL_XUAT')]||0); });
  Object.keys(delta).forEach(function(m){ if(delta[m] < -1e-9 && (ton[m]||0) + delta[m] < -1e-9) throw new Error('Làm tồn âm: ' + m + ' hiện tồn ' + (ton[m]||0) + ', thay đổi ' + delta[m] + '.'); });
}
function phTim_(id){
  var P = sxDoc_('PHIEU'), D = sxDoc_('DONG_PHIEU'), iP = P.h.indexOf('ID_PHIEU'), k = -1;
  P.v.forEach(function(r, i){ if(String(r[iP]) === String(id)) k = i; });
  if(k < 0) throw new Error('Không thấy phiếu.');
  var jP = D.h.indexOf('ID_PHIEU'), L = [];
  D.v.forEach(function(r, i){ if(String(r[jP]) === String(id)) L.push(i); });
  return {P:P, D:D, k:k, L:L};
}
function phGhiO_(T, i, h, obj){ Object.keys(obj).forEach(function(c){ var j = h.indexOf(c); if(j >= 0) T.sh.getRange(i + 2, j + 1).setValue(obj[c]); }); }
// phiếu nhập đã huỷ thì trả lại phiếu QC (bỏ ID_PHIEU) để nhập lại đúng ngày; idP rỗng = quét mọi phiếu đã huỷ
function qcGiaiPhong_(idP){
  try{ var tz = tz_(), sh = ss_().getSheetByName('QC_KIEM'); if(!sh) return 0; var v = sh.getDataRange().getValues(), H = v[0], iP = H.indexOf('ID_PHIEU'); if(iP < 0) return 0;
    var huy = {}; if(idP) huy[String(idP)] = 1; else { var pv = read_('PHIEU', tz); pv.v.forEach(function(r){ var o = obj_(pv.h, r); if(o.TRANG_THAI === 'Huỷ') huy[String(o.ID_PHIEU)] = 1; }); }
    var n = 0; for(var i = 1; i < v.length; i++){ if(v[i][iP] && huy[String(v[i][iP])]){ sh.getRange(i + 1, iP + 1).setValue(''); n++; } }
    if(n) bust_(); return n; }catch(e){ return 0; }
}
function phHuy_(me, tz, id, lyDo, boRole, ai, dry){
  lyDo = String(lyDo || '').trim(); if(lyDo.length < 3) throw new Error('Nhập lý do huỷ (ít nhất 3 chữ).');
  {
    var x = phTim_(id), H = x.P.h, rec = x.P.v[x.k], DH = x.D.h;
    phQuyen_(me, rec, H, tz, boRole);
    var delta = {};
    x.L.forEach(function(i){ var r = x.D.v[i], m = r[DH.indexOf('MA_HANG')]; delta[m] = (delta[m]||0) - (Number(r[DH.indexOf('SL_NHAP')]||0) - Number(r[DH.indexOf('SL_XUAT')]||0)); });
    phTonKiem_(tz, delta);
    if(dry) return {mt:x.L.length + ' dòng, lý do: ' + lyDo};
    var ngay = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), tong = 0;
    x.L.forEach(function(i){ var r = x.D.v[i], n = Number(r[DH.indexOf('SL_NHAP')]||0), xu = Number(r[DH.indexOf('SL_XUAT')]||0); tong += n + xu;
      phGhiO_(x.D, i, DH, {SL_NHAP_GOC:n, SL_XUAT_GOC:xu, SL_NHAP:0, SL_XUAT:0}); });
    phGhiO_(x.P, x.k, H, {TRANG_THAI:'Huỷ', LY_DO_HUY:lyDo, NGUOI_HUY:ai || me.ten || me.email, NGAY_HUY:ngay});
    bust_(); qcGiaiPhong_(id);
    try{ nkGhi_([{hd:'Huỷ', ph:'kho', bang:'Phiếu kho', dt:rec[H.indexOf('SO_PHIEU')], mt:x.L.length + ' dòng, lý do: ' + lyDo + (ai ? ' (duyệt theo yêu cầu của ' + ai + ')' : '')}]); }catch(e){}
    return sxOut_(['PHIEU','DONG_PHIEU']);
  }
}
function phSua_(me, tz, id, p, boRole, ai, dry){
  p = p || {};
  {
    var x = phTim_(id), H = x.P.h, rec = x.P.v[x.k], DH = x.D.h, C = function(n){ return H.indexOf(n); }, E = function(n){ return DH.indexOf(n); };
    phQuyen_(me, rec, H, tz, boRole);
    var ngayMoi = p.ngay ? String(p.ngay).slice(0, 10) : String(sxS_(rec[C('NGAY')])).slice(0, 10);
    if(ngayMoi !== String(sxS_(rec[C('NGAY')])).slice(0, 10)){
      var ky = ngayMoi.slice(0, 7); var kq0 = read_('KY_KHOA_SO', tz); kq0.v.forEach(function(r){ if(r[0] === ky && r[kq0.h.indexOf('TRANG_THAI')] === 'Đã khoá') throw new Error('Kỳ ' + ky + ' đã khoá sổ.'); });
      if(!(me.admin || me.vaitro === 'Kế toán') && ngayMoi !== Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd')) throw new Error('Thủ kho chỉ đổi ngày phiếu về hôm nay.');
    }
    var loai = read_('DM_LOAI_NV', tz), LH = loai.h, lo = loai.v.filter(function(r){ return r[0] === rec[C('MA_LOAI_NV')]; })[0] || [], batbuoc = lo[LH.indexOf('BAT_BUOC_LSX')] === 'Có';
    var lenh = {}; read_('LENH_SX', tz).v.forEach(function(r){ lenh[String(r[0])] = 1; });
    var tong = {}; var byId = {}; (p.lines || []).forEach(function(l){ byId[String(l.id)] = l; });
    var lsxHd = p.lsx != null ? String(p.lsx).trim() : String(rec[C('MA_LSX')] || '');
    if(lsxHd && !lenh[lsxHd]) throw new Error('Số bồn ' + lsxHd + ' chưa có trong Lệnh sản xuất.');
    var delta = {}, xoa = [], mo = [], conLai = 0, mt = [];
    x.L.forEach(function(i){
      var r = x.D.v[i], id2 = String(r[E('ID_DONG')]), l = byId[id2] || {}, m = r[E('MA_HANG')], nhap = Number(r[E('SL_NHAP')]||0), xuat = Number(r[E('SL_XUAT')]||0), cu = nhap + xuat;
      var sl = l.sl == null || l.sl === '' ? cu : Number(l.sl);
      if(l.xoa || sl === 0){ xoa.push(i); delta[m] = (delta[m]||0) - (nhap - xuat); mt.push(m + ' xoá dòng'); return; }
      if(!(sl > 0)) throw new Error('Mã ' + m + ' số lượng không hợp lệ.');
      var lsx = l.lsx != null ? String(l.lsx).trim() : String(r[E('MA_LSX')] || '');
      if(lsx && !lenh[lsx]) throw new Error('Số bồn ' + lsx + ' chưa có trong Lệnh sản xuất.');
      if(batbuoc && !lsx && !lsxHd) throw new Error('Loại phiếu này phải gắn số bồn, dòng ' + m + ' còn thiếu.');
      var o = {MA_LSX:lsx};
      if(nhap > 0){ o.SL_NHAP = sl; delta[m] = (delta[m]||0) + (sl - nhap); } else { o.SL_XUAT = sl; delta[m] = (delta[m]||0) - (sl - xuat); }
      if(sl !== cu) mt.push(m + ' ' + cu + '→' + sl);
      if(lsx !== String(r[E('MA_LSX')] || '')) mt.push(m + ' bồn ' + (r[E('MA_LSX')] || '-') + '→' + (lsx || '-'));
      if(l.lo != null) o.SO_LO = String(l.lo);
      mo.push([i, o]); conLai++;
    });
    var them = [], chieu = String(rec[C('LOAI')]) === 'Nhập' ? 1 : -1, hangOk = {}; read_('DM_HANG', tz).v.forEach(function(r){ hangOk[String(r[0])] = 1; });
    (p.them || []).forEach(function(l){
      var ma = String(l.ma || '').trim(), sl = Number(l.sl), lsx = l.lsx != null ? String(l.lsx).trim() : '';
      if(!ma && !sl) return;
      if(!hangOk[ma]) throw new Error('Mã ' + ma + ' chưa có trong danh mục hàng.');
      if(!(sl > 0)) throw new Error('Mã ' + ma + ' số lượng không hợp lệ.');
      if(lsx && !lenh[lsx]) throw new Error('Số bồn ' + lsx + ' chưa có trong Lệnh sản xuất.');
      if(batbuoc && !lsx && !lsxHd) throw new Error('Loại phiếu này phải gắn số bồn, mã ' + ma + ' còn thiếu.');
      delta[ma] = (delta[ma] || 0) + chieu * sl; mt.push('thêm ' + ma + ' ' + sl); conLai++;
      them.push({ma:ma, sl:sl, lsx:lsx || lsxHd, lo:String(l.lo || '')});
    });
    if(!conLai) throw new Error('Không thể xoá hết dòng hàng. Dùng nút Huỷ phiếu.');
    phTonKiem_(tz, delta);
    if(dry) return {mt:mt.join('; ') || 'không đổi nội dung'};
    mo.forEach(function(a){ phGhiO_(x.D, a[0], DH, a[1]); });
    xoa.sort(function(a, b){ return b - a; }).forEach(function(i){ x.D.sh.deleteRow(i + 2); });
    if(them.length){
      var iID = E('ID_DONG'), iPh = E('ID_PHIEU'), mx = 0; x.D.v.forEach(function(r){ if(String(r[iPh]) === String(id)){ var n = Number(String(r[iID]).split('-').pop()); if(n > mx) mx = n; } });
      var rowsN = them.map(function(l, k){ var o = {ID_DONG:id + '-' + ('000' + (mx + k + 1)).slice(-4), ID_PHIEU:id, MA_HANG:l.ma, SL_NHAP:chieu > 0 ? l.sl : 0, SL_XUAT:chieu < 0 ? l.sl : 0, DON_GIA:'', MA_LSX:l.lsx, SO_LO:l.lo, HSD:'', GHI_CHU:''}; return DH.map(function(c){ return c in o ? o[c] : ''; }); });
      x.D.sh.getRange(x.D.sh.getLastRow() + 1, 1, rowsN.length, DH.length).setValues(rowsN);
    }
    var up = {NGAY:ngayMoi, MA_LSX:lsxHd, NGUOI_SUA:ai || me.ten || me.email, NGAY_SUA:Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm')};
    if(p.dt != null) up.MA_DOI_TAC = String(p.dt).trim();
    if(p.gc != null) up.GHI_CHU = String(p.gc);
    if(up.NGAY !== String(sxS_(rec[C('NGAY')])).slice(0, 10)) mt.push('ngày ' + String(sxS_(rec[C('NGAY')])).slice(0, 10) + '→' + up.NGAY);
    if(p.dt != null && up.MA_DOI_TAC !== String(rec[C('MA_DOI_TAC')] || '')) mt.push('đối tác ' + (rec[C('MA_DOI_TAC')] || '-') + '→' + (up.MA_DOI_TAC || '-'));
    phGhiO_(x.P, x.k, H, up);
    bust_();
    try{ nkGhi_([{hd:'Sửa', ph:'kho', bang:'Phiếu kho', dt:rec[C('SO_PHIEU')], mt:(mt.join('; ') || 'không đổi nội dung') + (ai ? ' (duyệt theo yêu cầu của ' + ai + ')' : '')}]); }catch(e){}
    return sxOut_(['PHIEU','DONG_PHIEU']);
  }
}

// Gửi yêu cầu sửa, huỷ phiếu vào luồng duyệt (Trưởng phòng -> BGĐ). Quản lý, BGĐ tự thực hiện được ngay.
function phGuiYC_(me, tz, loai, id, ndoi){
  var key = loai + ':' + id, so, mo, ly;
  var lock = lock_();
  try{
    var x = phTim_(id); phQuyen_(me, x.P.v[x.k], x.P.h, tz, false);
    var S = duyetSheet_(), C = function(n){ return S.h.indexOf(n); }, i = -1;
    for(var k = 1; k < S.v.length; k++) if(String(S.v[k][0]) === key){ i = k; break; }
    if(i >= 0){ var t0 = S.v[i][C('TRANG_THAI')]; if(t0 === DUYET_TT.TP || t0 === DUYET_TT.GD || t0 === DUYET_TT.XL) throw new Error('Phiếu này đang có yêu cầu chờ duyệt (' + t0 + ').'); }
    so = x.P.v[x.k][x.P.h.indexOf('SO_PHIEU')];
    mo = loai === 'hp' ? phHuy_(me, tz, id, ndoi, false, '', true).mt : phSua_(me, tz, id, ndoi, false, '', true).mt;
    ly = loai === 'hp' ? 'Huỷ phiếu ' + so + ': ' + String(ndoi).trim() : 'Sửa phiếu ' + so + ': ' + mo;
    if(i >= 0){ S.sh.deleteRow(i + 1); bust_(); }
  } finally { lock.releaseLock(); }
  var o = SRV.guiDuyet(loai, id, ly.slice(0, 400));
  lock = lock_();
  try{
    var S2 = duyetSheet_(), j = -1, jN = S2.h.indexOf('NOI_DUNG');
    for(var k2 = 1; k2 < S2.v.length; k2++) if(String(S2.v[k2][0]) === key){ j = k2; break; }
    if(j >= 0 && jN >= 0){ var js = JSON.stringify({p:ndoi, mo:mo}); S2.sh.getRange(j + 1, jN + 1).setValue(js); S2.v[j][jN] = js; o = duyetOut_(S2, j); }
    bust_();
  } finally { lock.releaseLock(); }
  try{ nkGhi_([{hd:'Gửi duyệt', ph:'kho', bang:'Phiếu kho', dt:so, mt:ly.slice(0, 180)}]); }catch(e){}
  return {ok:true, pending:true, duyet:o};
}
function phTuDo_(){ try{ can_('PHIEU', 'Xoá'); return true; }catch(e){ return false; } }
SRV.huyPhieu = function(id, lyDo){
  var tz = tz_(), me = can_('PHIEU', 'Sửa');
  if(me.admin || laBGD_(me) || phTuDo_()){ var lock = lock_(); try{ return phHuy_(me, tz, id, lyDo, true, '', false); } finally { lock.releaseLock(); } }
  lyDo = String(lyDo || '').trim(); if(lyDo.length < 3) throw new Error('Nhập lý do huỷ (ít nhất 3 chữ).');
  return phGuiYC_(me, tz, 'hp', id, lyDo);
};
SRV.suaPhieu = function(id, p){
  var tz = tz_(), me = can_('PHIEU', 'Sửa');
  if(me.admin || laBGD_(me) || phTuDo_()){ var lock = lock_(); try{ return phSua_(me, tz, id, p, true, '', false); } finally { lock.releaseLock(); } }
  return phGuiYC_(me, tz, 'sp', id, p);
};
// Gọi từ duyetDoc khi BGĐ duyệt xong (đang giữ khoá, KHÔNG xin khoá lại)
function phApDung_(me, tz, loai, id, noiDung, nguoiGui){
  var d; try{ d = JSON.parse(noiDung || '{}'); }catch(e){ d = {}; }
  var ai = String(nguoiGui || '').split(' · ')[0];
  if(loai === 'hp') return phHuy_(me, tz, id, d.p, true, ai, false);
  return phSua_(me, tz, id, d.p, true, ai, false);
}
// ================= KINH DOANH BỔ SUNG ĐƠN → YÊU CẦU SẢN XUẤT (phụ lục bồn, nối theo mã TP) — SCHEMA 19 =================
var DB_DONG = ['Đã giao', 'Huỷ', 'Trả hàng'];
function sxYcTuDon_(so){
  try{
    var Y = sxDoc_('SX_YEU_CAU'), h = Y.h, iN = h.indexOf('NGUON'), iS = h.indexOf('SO_YC');
    var keep = Y.v.filter(function(r){ return !(String(r[iN]) === 'Kinh doanh' && (so == null || String(r[iS]) === String(so))); });
    var tz = tz_(), db = read_('DON_BAN', tz), D = db.h, hang = {}, dt = {};
    read_('DM_HANG', tz).v.forEach(function(r){ hang[String(r[0])] = r; });
    var dmh = read_('DM_HANG', tz).h; read_('DM_DOI_TAC', tz).v.forEach(function(r){ dt[String(r[0])] = r[1]; });
    var ten = function(m){ return dt[m] || m; }, add = [], n = 0, k = {};
    // 30/12: nhà máy lấy theo ô "Nhà máy sản xuất" của phụ lục (PL_JSON.nm: NM2 = Bawin), không có thì Bali như trước
    var iPj = D.indexOf('PL_JSON'), nmDon = {}; if(iPj >= 0) db.v.forEach(function(r){ var j = String(r[iPj] || ''); if(!j) return; try{ if(JSON.parse(j).nm === 'NM2') nmDon[String(r[D.indexOf('SO_DON')])] = 'Bawin'; }catch(e){} });
    db.v.forEach(function(r){
      var s = String(r[D.indexOf('SO_DON')]); if(so != null && s !== String(so)) return;
      var tt = String(r[D.indexOf('TRANG_THAI')]); if(DB_DONG.indexOf(tt) >= 0) return;
      var iPl = D.indexOf('SO_PL'), iGs = D.indexOf('GUI_SX'), iNd = D.indexOf('NHOM_DONG'); // phụ lục: chỉ sang SX sau khi bấm Gửi; dòng vật tư / chi phí không sản xuất
      if(iNd >= 0 && String(r[iNd]) === 'VT') return; if(iPl >= 0 && String(r[iPl]) && !(iGs >= 0 && String(r[iGs]))) return;
      var ma = String(r[D.indexOf('MA_HANG')]), hg = hang[ma]; if(!hg || String(hg[dmh.indexOf('KHO_MAC_DINH')]) !== 'TP') return;
      var can = Number(r[D.indexOf('SL')]) || 0; if(!(can > 0)) return;
      var qc = Number(hg[dmh.indexOf('QUY_CACH')]) || 1; k[s] = (k[s] || 0) + 1;
      add.push(rowOut_(h, {ID:'KD-' + s + '-' + ('0' + k[s]).slice(-2), NHA_MAY:nmDon[s] || 'Bali', NGAY:String(r[D.indexOf('NGAY')]).slice(0, 10), SO_YC:s, KHACH:ten(String(r[D.indexOf('MA_KH')])), MA_HANG_TP:ma, SL_THUNG:Math.round(can / qc * 10) / 10, SL_CAN:can, NGAY_GIAO:String(r[D.indexOf('NGAY_GIAO_HEN')] || '').slice(0, 10), TRANG_THAI:'Đang chạy', GHI_CHU:(iPl >= 0 && String(r[iPl]) ? 'Từ phụ lục PL' + r[iPl] + ' · ' : 'Từ đơn bán ') + s, NGUON:'Kinh doanh'}, null)); n++;
    });
    sxGhi_(Y, keep.concat(add)); bust_();
    return n;
  }catch(e){ console.log('sxYcTuDon_: ' + e); return -1; }
}
(function(){ var f = SRV.luuNhom; SRV.luuNhom = function(table, so, objs){ var r = f.apply(this, arguments); if(table === 'DON_BAN'){ var lk = lock_(); try{ sxYcTuDon_(so); } finally { lk.releaseLock(); } } return r; }; })();
SRV.sxDongBoDonBan = function(){
  can_('SX_YEU_CAU', 'Sửa'); var lock = lock_();
  try{ var n = sxYcTuDon_(null); if(n < 0) throw new Error('Chưa đồng bộ được, tải lại trang rồi thử lại.'); var o = sxOut_(['SX_YEU_CAU']); o.n = n; return o; } finally { lock.releaseLock(); }
};

// ===================== 19/11: BỘ PHẬN trên phiếu kho + cập nhật quy cách đóng gói =====================
COT_THEM.PHIEU = (COT_THEM.PHIEU || []).concat(['BO_PHAN']);
// Cập nhật quy cách (DVT, quy cách số/thùng, dung tích) trong DM_HANG theo bảng của kho; không đổi mã, tên, tồn.
// Đồng bộ sản xuất: dòng LSX_TP của bồn CHƯA hoàn thành lấy lại CAN_THUNG và LIT_CAN theo danh mục. thu = true: chỉ xem trước.
SRV.napQuyCach = function(fileId, thu){
  zAdmin_(); nangCap_();
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), tz = tz_(), kq = {thu:!!thu, ds:[]};
  var lock = thu ? null : lock_();
  try{
    var H = sxDoc_('DM_HANG'), I = function(c){ return H.h.indexOf(c); }, co = {};
    var coX = {}, xong = {};
    H.v.forEach(function(r, i){ co[String(r[0]).trim().toUpperCase()] = i; coX[String(r[0]).trim()] = i; });
    var src = d.DM_HANG.h, S = function(o, c){ var j = src.indexOf(c); return j < 0 ? '' : o[j]; };
    var num = function(x){ var n = Number(x); return isNaN(n) ? 0 : n; };
    kq.trongBang = d.DM_HANG.v.length; kq.khongCo = 0; kq.doiDvt = 0; kq.doiQc = 0; kq.doiLit = 0; kq.doiNhan = 0; var doi = {};
    d.DM_HANG.v.forEach(function(o){
      var k = coX[String(o[0]).trim()]; if(k == null) k = co[String(o[0]).trim().toUpperCase()]; if(k == null){ kq.khongCo++; return; } if(xong[k]) return; xong[k] = 1;
      var r = H.v[k], ch = [], dv = String(S(o, 'DVT')), qc = num(S(o, 'QUY_CACH')), lit = litChuan_(r[I('TEN_HANG')], qc > 0 ? qc : num(r[I('QUY_CACH')]), num(S(o, 'DUNG_TICH_L'))), nh = String(S(o, 'NHAN') || '');
      if(dv && String(r[I('DVT')]).trim().toLowerCase() !== dv.toLowerCase()){ ch.push('ĐVT ' + r[I('DVT')] + ' → ' + dv); r[I('DVT')] = dv; kq.doiDvt++; }
      if(qc > 0 && num(r[I('QUY_CACH')]) !== qc){ ch.push('quy cách ' + (r[I('QUY_CACH')] || 0) + ' → ' + qc); r[I('QUY_CACH')] = qc; kq.doiQc++; }
      if(lit > 0 && Math.abs(num(r[I('DUNG_TICH_L')]) - lit) > 1e-6){ ch.push('dung tích ' + (r[I('DUNG_TICH_L')] || 0) + ' → ' + lit); r[I('DUNG_TICH_L')] = lit; kq.doiLit++; }
      if(nh && !String(r[I('NHAN')] || '').trim()){ ch.push('nhãn → ' + nh); r[I('NHAN')] = nh; kq.doiNhan++; }
      if(ch.length){ doi[String(r[0]).trim().toUpperCase()] = r; if(kq.ds.length < 40) kq.ds.push(r[0] + ': ' + ch.join('; ')); }
    });
    kq.hangDoi = Object.keys(doi).length;
    // sản xuất: bồn chưa hoàn thành
    var L = sxDoc_('LENH_SX'), mo = {}, iT = L.h.indexOf('TRANG_THAI');
    L.v.forEach(function(r){ if(r[iT] !== 'Hoàn thành' && r[iT] !== 'Huỷ') mo[String(r[0])] = 1; });
    var T = sxDoc_('LSX_TP'), jL = T.h.indexOf('MA_LSX'), jH = T.h.indexOf('MA_HANG_TP'), jC = T.h.indexOf('CAN_THUNG'), jI = T.h.indexOf('LIT_CAN'), jQ = T.h.indexOf('QUY_CACH'), tp = {}, nSx = 0;
    H.v.forEach(function(r){ tp[String(r[0]).trim().toUpperCase()] = r; });
    T.v.forEach(function(r){
      if(!mo[String(r[jL])]) return; var h = tp[String(r[jH]).trim().toUpperCase()]; if(!h || !doi[String(r[jH]).trim().toUpperCase()]) return;
      var c = num(h[I('QUY_CACH')]), l = litChuan_(h[I('TEN_HANG')], c, num(h[I('DUNG_TICH_L')])), sua = false;
      if(jC >= 0 && c > 0 && num(r[jC]) !== c){ r[jC] = c; sua = true; } if(jI >= 0 && l > 0 && Math.abs(num(r[jI]) - l) > 1e-6){ r[jI] = l; sua = true; }
      if(sua) nSx++; });
    kq.sxDong = nSx;
    if(thu) return kq;
    if(kq.hangDoi){ var rg = H.sh.getRange(2, 1, H.v.length, H.h.length); rg.setValues(H.v.map(function(r){ return r.map(function(c){ return c instanceof Date ? sxS_(c) : (c == null ? '' : c); }); })); }
    if(nSx) sxGhi_(T, T.v);
    bust_();
    try{ nkGhi_([{hd:'Nạp', ph:'kho', bang:'Danh mục hàng', dt:'quy cách', mt:kq.hangDoi + ' mã đổi quy cách, ' + nSx + ' dòng sản xuất đồng bộ'}]); }catch(e){}
    return kq;
  } finally { if(lock) lock.releaseLock(); }
};
// Kho NG (hàng lỗi/không đạt): kho riêng, tách khỏi hàng lỗi nằm lẫn trong kho BB/HC/TP. Thêm kho + 2 loại phiếu chuyển.
function ngSeed_(ss){
  var K = ss.getSheetByName('DM_KHO'); if(K && K.getLastRow() >= 1){
    var kv = K.getDataRange().getValues(), kh = kv[0]; if(!kv.slice(1).some(function(r){ return String(r[0]) === 'NG'; })){ K.appendRow(kh.map(function(c){ return c === 'MA_KHO' ? 'NG' : c === 'TEN_KHO' ? 'Kho hàng NG (lỗi)' : ''; })); } }
  var L = ss.getSheetByName('DM_LOAI_NV'); if(L && L.getLastRow() >= 1){
    var lv = L.getDataRange().getValues(), lh = lv[0], co = {}; lv.slice(1).forEach(function(r){ co[String(r[0])] = 1; });
    [['XUAT_NG','Xuất chuyển hàng NG sang kho NG','Xuất','Không'], ['NHAP_NG','Nhập hàng NG vào kho NG','Nhập','Không']].forEach(function(x){
      if(!co[x[0]]) L.appendRow(lh.map(function(c){ var j = ['MA_LOAI_NV','TEN','CHIEU','BAT_BUOC_LSX'].indexOf(c); return j < 0 ? '' : x[j]; })); });
  }
  // Sửa một lần (20/11): định mức bao bì TP3NGI0816 nhập theo thùng (túi 6, thùng 1) trong khi cột là "SL cho 1 đơn vị TP (túi)"
  var D = ss.getSheetByName('DINH_MUC'); if(D && D.getLastRow() >= 2){
    var dv = D.getDataRange().getValues(), dh = dv[0], iI = dh.indexOf('ID_DM'), iS = dh.indexOf('SL_TREN_1_DVT'), iG = dh.indexOf('GHI_CHU');
    dv.forEach(function(r, k){ if(k < 1) return;
      if(String(r[iI]) === 'TP3NGI0816-0-001' && Number(r[iS]) === 6 && String(r[iG]) === 'CAN'){ D.getRange(k+1, iS+1).setValue(1); D.getRange(k+1, iG+1).setValue('Can/chai/túi · sửa 20/11'); }
      if(String(r[iI]) === 'TP3NGI0816-0-002' && Number(r[iS]) === 1 && String(r[iG]) === 'THU'){ D.getRange(k+1, iS+1).setValue(0.1667); D.getRange(k+1, iG+1).setValue('Thùng · sửa 20/11'); }
    });
  }
}
// ===================== 20/11: PHỤ LỤC HỢP ĐỒNG (đơn bán theo phụ lục) + gửi yêu cầu SX + gắn bồn + chuẩn hoá khách hàng =====================
COT_THEM.DON_BAN = (COT_THEM.DON_BAN || []).concat(['SO_PL','SO_HD','NHOM_DONG','TEN_IN','QUY_CACH_IN','DVT_IN','SL_THUNG','DON_GIA_DVT','THANH_TIEN','GHI_CHU_DONG','GUI_SX','NGUOI_GUI_SX','PL_JSON','SO_LIT']);
COT_THEM.DM_DOI_TAC = (COT_THEM.DM_DOI_TAC || []).concat(['MA_KH_GOC','TEN_GOI','LOAI_KH','GHI_CHU_KH']);
BANG_MOI.PL_BON = ['ID','SO_DON','ID_DONG','MA_HANG','MA_LSX','SL_THUNG','NGAY','NGUOI','GHI_CHU'];
MOD_OF.PL_BON = 'sx'; if(TABLES.indexOf('PL_BON') < 0) TABLES.push('PL_BON');
COT_GIA.ban.DON_BAN = COT_GIA.ban.DON_BAN.concat(['DON_GIA_DVT']);
// Gửi yêu cầu sản xuất: đóng dấu GUI_SX cho mọi dòng của phụ lục, đồng bộ sang SX_YEU_CAU (bên Sản xuất nhận ở tab "Phụ lục từ KD"), báo Zalo
SRV.plGuiSX = function(so){
  var me = can_('DON_BAN', 'Sửa'), lock = lock_(), tz = tz_(), tb = '';
  try{
    var sh = ss_().getSheetByName('DON_BAN'), v = sh.getDataRange().getValues(), h = v[0], jS = h.indexOf('SO_DON'), jG = h.indexOf('GUI_SX'), jN = h.indexOf('NGUOI_GUI_SX'), jP = h.indexOf('SO_PL');
    if(jG < 0 || jN < 0) throw new Error('Chưa nâng cấp bảng, tải lại trang rồi thử lại.');
    var now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), n = 0, daGui = false, sp = [], kh = '', pl = '', hen = '';
    for(var i = 1; i < v.length; i++){ if(String(v[i][jS]) !== String(so)) continue; n++;
      if(v[i][jG]) daGui = true;
      if(!v[i][jG]){ sh.getRange(i + 1, jG + 1, 1, 2).setNumberFormat('@').setValues([[now, me.ten || '']]); }
      pl = pl || v[i][jP]; kh = kh || String(v[i][h.indexOf('MA_KH')]); hen = hen || String(cell_(v[i][h.indexOf('NGAY_GIAO_HEN')], tz) || '');
      if(String(v[i][h.indexOf('NHOM_DONG')]) !== 'VT') sp.push(String(v[i][h.indexOf('MA_HANG')]) + ' × ' + (v[i][h.indexOf('SL_THUNG')] || v[i][h.indexOf('SL')]) + ' thùng');
    }
    if(!n) throw new Error('Không thấy phụ lục ' + so + '.');
    var k = sxYcTuDon_(so); if(k < 0) throw new Error('Chưa đồng bộ được sang Sản xuất, tải lại trang rồi thử lại.');
    bust_();
    var dt = ''; read_('DM_DOI_TAC', tz).v.forEach(function(r){ if(String(r[0]) === kh) dt = r[1]; });
    var tin = '📥 YÊU CẦU SẢN XUẤT MỚI · ' + (pl ? 'PL' + pl + ' · ' : '') + so + '\nKhách: ' + (dt || kh) + (hen ? '\nGiao hẹn: ' + hen.slice(8, 10) + '/' + hen.slice(5, 7) + '/' + hen.slice(0, 4) : '') + '\n' + sp.join('\n') + '\nGửi bởi ' + (me.ten || '') + '. Vào Sản xuất > Phụ lục từ KD để gắn lệnh SX / bồn.';
    try{
      if(zTok_()){ var ds = zNhanDs_().v.filter(function(x){ return x.TRANG_THAI === 'Đang nhận'; }), ch = ds.filter(function(x){ return /(^|[,; ])SXY([,; ]|$)/i.test(String(x.BAO_CAO || '')); }); if(!ch.length) ch = ds.filter(function(x){ return /(^|[,; ])SX([,; ]|$)/i.test(String(x.BAO_CAO || '')); }); var nhomKy = ds.filter(function(x){ return /nhóm của kỳ nhông/i.test(String(x.TEN || '')); }); nhomKy.forEach(function(x){ if(ch.indexOf(x) < 0) ch.push(x); });
        var ok = ch.filter(function(x){ return zGui_(String(x.CHAT_ID), tin); }).map(function(x){ return x.TEN || x.CHAT_ID; }); tb = ok.length ? 'Đã báo Zalo: ' + ok.join(', ') : 'Chưa có người nhận Zalo (cần nhóm Zalo đang nhận)'; } else tb = 'Bot Zalo chưa bật';
    }catch(e){ tb = 'Báo Zalo lỗi: ' + e.message; }
    try{ nkGhi_([{hd:daGui ? 'Gửi lại' : 'Gửi', ph:'kd', bang:'Phụ lục hợp đồng', dt:so, mt:'Yêu cầu sản xuất · ' + sp.length + ' mã'}]); }catch(e){}
    var o = sxOut_(['DON_BAN', 'SX_YEU_CAU']); o.zalo = tb; o.so = so; return o;
  } finally { lock.releaseLock(); }
};
// 30/12: Kế hoạch bấm nhận yêu cầu sản xuất của phụ lục (ghi PL_JSON.ycNhan ở dòng mang PL_JSON; KD gửi lại thì máy khách xoá ycNhan)
SRV.plNhanYC = function(so){
  var me = can_('PL_BON', 'Sửa'), lock = lock_(), tz = tz_();
  try{
    var sh = ss_().getSheetByName('DON_BAN'), v = sh.getDataRange().getValues(), h = v[0], jS = h.indexOf('SO_DON'), jG = h.indexOf('GUI_SX'), jJ = h.indexOf('PL_JSON');
    if(jJ < 0) throw new Error('Chưa nâng cấp bảng, tải lại trang rồi thử lại.');
    var now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), ok = false, gui = false;
    for(var i = 1; i < v.length; i++){ if(String(v[i][jS]) !== String(so)) continue; if(v[i][jG]) gui = true;
      if(!String(v[i][jJ] || '')) continue;
      var j = {}; try{ j = JSON.parse(String(v[i][jJ])) || {}; }catch(e){}
      j.ycNhan = {ten:me.ten || '', ma:me.manv || '', luc:now};
      sh.getRange(i + 1, jJ + 1).setValue(JSON.stringify(j)); ok = true; break;
    }
    if(!gui) throw new Error('Phụ lục ' + so + ' chưa được Kinh doanh gửi yêu cầu sản xuất.');
    if(!ok) throw new Error('Không thấy phụ lục ' + so + '.');
    bust_();
    try{ nkGhi_([{hd:'Nhận', ph:'sx', bang:'Phụ lục hợp đồng', dt:so, mt:'Kế hoạch nhận yêu cầu sản xuất'}]); }catch(e){}
    return sxOut_(['DON_BAN']);
  } finally { lock.releaseLock(); }
};
// 29/12: phụ lục KD đã gửi sản xuất → máy chủ Node (v2/duyet-bao.js) gửi tin vào nhóm Quản lý của nhà máy (mỗi phụ lục 1 lần)
function plChoGuiNhom_(){
  var tz = tz_(), db = read_('DON_BAN', tz), h = db.h, I = function(c){ return h.indexOf(c); }, by = {}, ds = [];
  if(I('GUI_SX') < 0 || I('SO_PL') < 0) return ds;
  db.v.forEach(function(r){ var so = String(r[I('SO_DON')]); if(!r[I('SO_PL')] && !(by[so])) return; var o = by[so] = by[so] || {so:so, pl:'', gui:'', ng:'', kh:'', hen:'', nm:'', huy:false, sp:[]};
    if(r[I('SO_PL')] && !o.pl) o.pl = String(r[I('SO_PL')]); if(r[I('GUI_SX')] && !o.gui){ o.gui = String(cell_(r[I('GUI_SX')], tz)); o.ng = String(r[I('NGUOI_GUI_SX')] || ''); }
    if(String(r[I('TRANG_THAI')]) === 'Huỷ') o.huy = true; o.kh = o.kh || String(r[I('MA_KH')]); o.hen = o.hen || String(cell_(r[I('NGAY_GIAO_HEN')], tz) || '');
    if(!o.nm && r[I('PL_JSON')]){ try{ o.nm = JSON.parse(r[I('PL_JSON')]).nm || ''; }catch(e){} }
    if(String(r[I('NHOM_DONG')]) !== 'VT' && r[I('MA_HANG')]) o.sp.push('• ' + r[I('MA_HANG')] + (r[I('TEN_IN')] ? ' ' + r[I('TEN_IN')] : '') + ': ' + (Number(r[I('SL_THUNG')]) || Number(r[I('SL')]) || 0) + ' thùng'); });
  var dt = {}; read_('DM_DOI_TAC', tz).v.forEach(function(r){ dt[String(r[0])] = r[1]; });
  Object.keys(by).forEach(function(so){ var o = by[so]; if(!o.pl || !o.gui || o.huy) return; var bw = o.nm === 'NM2', g = o.gui.replace('T', ' ');
    var d = function(x){ return x.slice(8, 10) + '/' + x.slice(5, 7) + '/' + x.slice(0, 4); };
    ds.push({so:so, nm:bw ? 'Bawin' : 'Bali', text:'📥 PHỤ LỤC MỚI CHỜ SẢN XUẤT · PL' + o.pl + ' · ' + so + '\nKhách: ' + (dt[o.kh] || o.kh) + '\nNhà máy: ' + (bw ? 'Bawin – Long An' : 'Bali – Hưng Yên') + (o.hen ? '\nGiao hẹn: ' + d(o.hen) : '') + '\n' + o.sp.join('\n') + '\nKinh doanh gửi: ' + o.ng + ' · ' + d(g) + ' ' + g.slice(11, 16) + '\nKế hoạch sản xuất vui lòng vào Sản xuất › Phụ lục từ KD để lên kế hoạch bồn; Mua hàng kiểm tra vật tư cần chuẩn bị.'});
  });
  return ds;
}
// Sản xuất gắn dòng phụ lục vào lệnh SX / bồn. items: [{MA_HANG, MA_LSX, SL_THUNG}] thay toàn bộ phần gắn của phụ lục này
SRV.plGanBon = function(so, items){
  var me = can_('PL_BON', 'Sửa'), lock = lock_(), tz = tz_();
  try{
    var P = sxDoc_('PL_BON'), h = P.h, jS = h.indexOf('SO_DON'), L = sxDoc_('LENH_SX'), co = {}; L.v.forEach(function(r){ co[String(r[0])] = 1; });
    var keep = P.v.filter(function(r){ return String(r[jS]) !== String(so); }), ngay = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), dem = {}, add = [];
    var db = read_('DON_BAN', tz), D = db.h, hang = {}; db.v.forEach(function(r){ if(String(r[D.indexOf('SO_DON')]) === String(so)) hang[String(r[D.indexOf('MA_HANG')])] = 1; });
    (items || []).forEach(function(x){
      var ma = String(x.MA_HANG || ''), ls = String(x.MA_LSX || ''), sl = Number(x.SL_THUNG) || 0; if(!ma || !ls) return;
      if(!hang[ma]) throw new Error('Mã ' + ma + ' không thuộc phụ lục ' + so + '.');
      if(!co[ls]) throw new Error('Không có lệnh / bồn ' + ls + '.'); if(!(sl > 0)) throw new Error('Số thùng gắn cho ' + ma + ' / ' + ls + ' phải > 0.');
      var k = ma + '|' + ls; if(dem[k]) throw new Error('Mã ' + ma + ' bị gắn hai lần vào ' + ls + '.'); dem[k] = 1;
      add.push(rowOut_(h, {ID:'PB-' + so + '-' + ('0' + (add.length + 1)).slice(-2), SO_DON:so, ID_DONG:'', MA_HANG:ma, MA_LSX:ls, SL_THUNG:sl, NGAY:ngay, NGUOI:me.ten || ''}, null));
    });
    sxGhi_(P, keep.concat(add)); bust_();
    try{ nkGhi_([{hd:'Gắn', ph:'sx', bang:'Phụ lục → bồn', dt:so, mt:add.length + ' dòng gắn'}]); }catch(e){}
    return sxOut_(['PL_BON']);
  } finally { lock.releaseLock(); }
};
// Danh sách khách hàng chuẩn hoá 20/11/2026: [mã KH gốc, tên chuẩn, tên gọi, liên hệ, ghi chú, loại KH, mã đang dùng (nếu trùng)]
var KH_20_11 = [["BALI.0001","CÔNG TY CỔ PHẦN TẬP ĐOÀN QUỐC TẾ BALIOGO","","","","Nội bộ tập đoàn",""],["BALI.0002","CÔNG TY CỔ PHẦN LILYA Á CHÂU","","","","Doanh nghiệp",""],["BALI.0003","Nguyễn Văn Quý","","","","Cá nhân","QUY"],["BALI.0016","Nguyễn Văn Khanh","","","","Cá nhân",""],["BALI.0017","CÔNG TY TNHH THƯƠNG MẠI VÀ DỊCH VỤ ANTECH","","","","Doanh nghiệp","ANTECH"],["BALI.0025","CÔNG TY CỔ PHẦN EPOL VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0027","CÔNG TY CỔ PHẦN THƯƠNG MẠI DỊCH VỤ B-COS GROUP","","","","Doanh nghiệp",""],["BALI.0053","CÔNG TY TÂY BẮC","","Hoàng Ngọc Hà","","Doanh nghiệp","TAYBAC"],["BALI.0059","CÔNG TY TNHH CHIKADO VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0060","CÔNG TY TNHH TẬP ĐOÀN U-KAA GREEN QUỐC TẾ","","","","Doanh nghiệp",""],["BALI.0063","Phan Thị Thanh Uyên","","","","Cá nhân",""],["BALI.0067","Lương Thị Thanh Hương","","","","Cá nhân","LTH"],["BALI.0075","CÔNG TY TNHH MỘT THÀNH VIÊN MOMMY & BABY CENTER","","Hoàng Hạnh Xanh","","Doanh nghiệp",""],["BALI.0076","CÔNG TY CỔ PHẦN SƠN XIKA PROS HOA KỲ","","","","Doanh nghiệp","XIKA"],["BALI.0077","CÔNG TY CỔ PHẦN TẬP ĐOÀN GASY","","","","Doanh nghiệp","GASY"],["BALI.0080","CÔNG TY CỔ PHẦN XÚC TIẾN THƯƠNG MẠI QUỐC TẾ VICOMMER","","","","Doanh nghiệp",""],["BALI.0085","Vương Bảo Yến","","","","Cá nhân","VBY"],["BALI.0093","CÔNG TY CỔ PHẦN DƯỢC MỸ PHẨM QUỐC TẾ XANH","","","","Doanh nghiệp",""],["BALI.0098","CÔNG TY CỔ PHẦN THƯƠNG MẠI QUỐC TẾ TTC","","chị Thủy","","Doanh nghiệp","TTC"],["BALI.0099","Tạ Thị Hà","","","","Cá nhân",""],["BALI.0104","Trần Quốc Hoàn","","","","Cá nhân","TQH"],["BALI.0105","CÔNG TY TNHH SẢN XUẤT THƯƠNG MẠI VÀ DỊCH VỤ MELY HOME","","","","Doanh nghiệp","MELY"],["BALI.0107","CÔNG TY TNHH THƯƠNG MẠI VÀ DỊCH VỤ DINH DƯỠNG MIN MIN VIỆT NAM","","","","Doanh nghiệp","MINMIN"],["BALI.0108","CÔNG TY TNHH SẢN XUẤT VÀ THƯƠNG MẠI TH LIFE VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0112","CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ LINH VŨ","","","","Doanh nghiệp","LV"],["BALI.0116","CÔNG TY TNHH S-BEAUTY","","","","Doanh nghiệp",""],["BALI.0117","CÔNG TY CỔ PHẦN THƯƠNG MẠI VÀ HỢP TÁC QUỐC TẾ TRANNA","","","","Doanh nghiệp",""],["BALI.0118","CÔNG TY CỔ PHẦN TRUYỀN THÔNG QUẢNG CÁO AUTO PRO","","","","Doanh nghiệp",""],["BALI.0119","Hồ Thị Thảo","","","","Cá nhân","HTT"],["BALI.0121","CÔNG TY TNHH THƯƠNG MẠI TỔNG HỢP LAN CHI","","","","Doanh nghiệp","LANCHI"],["BALI.0122","CÔNG TY TNHH SẢN XUẤT VÀ THƯƠNG MẠI DẠ THẢO LIÊN","","","","Doanh nghiệp","DTL"],["BALI.0125","CÔNG TY TNHH MILDY CARE VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0128","CÔNG TY CỔ PHẦN TẬP ĐOÀN ABI GREEN VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0130","CÔNG TY TNHH THƯƠNG MẠI LC VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0133","CÔNG TY TNHH TẬP ĐOÀN DƯỢC MỸ PHẨM BSSC","","","","Doanh nghiệp",""],["BALI.0137","CÔNG TY CỔ PHẦN DỊCH VỤ THƯƠNG MẠI MPS","","","","Doanh nghiệp",""],["BALI.0138","HỘ KINH DOANH VŨ THỊ PHƯƠNG THẢO","","","","Hộ kinh doanh",""],["BALI.0140","Nguyễn Thị Kim Ngân","","","","Cá nhân",""],["BALI.0141","CÔNG TY CỔ PHẦN CÔNG NGHỆ XANH BAWIN","","","","Doanh nghiệp","BAWIN"],["BALI.0143","Chu Văn Đáng","","","","Cá nhân",""],["BALI.0146","CÔNG TY TNHH CÔNG NGHỆ KORAN","","","","Doanh nghiệp",""],["BALI.0150","CÔNG TY TNHH TX GROUP","","","","Doanh nghiệp","THU HIEN"],["BALI.0151","HỘ KINH DOANH LÊ XUÂN DÂN","","","","Hộ kinh doanh",""],["BALI.0158","CÔNG TY TNHH QUỐC TẾ CN GROUP VN","","","","Doanh nghiệp","CN"],["BALI.0164","Nguyễn Thị Hân","","","","Cá nhân","HAN"],["BALI.0165","Nguyễn Thị Quyên","","","","Cá nhân","QUYEN"],["BALI.0167","Ngô Văn Dương","","","","Cá nhân",""],["BALI.0168","CÔNG TY CỔ PHẦN TẬP ĐOÀN CÔNG NGHỆ SINH HỌC VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0169","Huỳnh Ngọc Thuỳ","","","","Cá nhân",""],["BALI.0170","CÔNG TY TNHH THƯƠNG MẠI VÀ DỊCH VỤ KLAB","","","","Doanh nghiệp",""],["BALI.0171","HỘ KINH DOANH TRẦN VĂN XUẤT","","","","Hộ kinh doanh",""],["BALI.0173","HỘ KINH DOANH NGUYỄN VĂN TRƯỜNG","","","","Hộ kinh doanh","E TRƯỜNG"],["BALI.0174","CÔNG TY TNHH QUỐC TẾ MALIA","","","","Doanh nghiệp",""],["BALI.0176","CÔNG TY TNHH BOMI VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0177","Triệu Văn Hình","","","","Cá nhân",""],["BALI.0178","CÔNG TY CỔ PHẦN GREEN TECH GROUP","","","","Doanh nghiệp",""],["BALI.0179","HỘ KINH DOANH PHÙNG THỊ NGỌC MAI 1996","","","","Hộ kinh doanh",""],["BALI.0180","CÔNG TY TNHH SUMY BEAUTY","","","","Doanh nghiệp","SM"],["BALI.0181","Trần Thị Hiền","","","","Cá nhân",""],["BALI.0182","CÔNG TY CỔ PHẦN THƯƠNG MẠI CLEAN HOUSE VIỆT NAM","","","","Doanh nghiệp",""],["BALI.0184","HỘ KINH DOANH NGUYỄN VĂN HẢI 1989","","","","Hộ kinh doanh",""],["BALI.0186","CÔNG TY TNHH LNB GLOBAL","","","","Doanh nghiệp","LNB"],["BALI.0187","HỘ KINH DOANH DC SHOP","","","","Hộ kinh doanh","DC"],["BALI.0188","CÔNG TY ĐÔNG PHONG","MEDUSA","","","Doanh nghiệp",""],["BALI.0190","HỘ KINH DOANH VI VĂN VŨ","Idol Hồng Thắm","","","Hộ kinh doanh",""],["BALI.0192","CÔNG TY CỔ PHẦN TẬP ĐOÀN HHB TOÀN CẦU","","","","Doanh nghiệp",""],["BALI.0193","CÔNG TY TNHH ĐẦU TƯ VÀ XÂY DỰNG ĐỨC NAM","Balmy","","","Doanh nghiệp",""],["BALI.0194","Vũ Minh Sang","Star Lucky","","","Cá nhân","SANG"],["BALI.0195","HỘ KINH DOANH BÙI QUỐC TOẢN","Hương Tình","","","Hộ kinh doanh",""],["BALI.0196","HỘ KINH DOANH NHÀ PHÂN PHỐI QUANG ANH","Kenry","","","Hộ kinh doanh",""],["BALI.0197","Bưu Điện Đông Anh","","","","Đơn vị hành chính / công","BĐĐA"],["BALI.0198","Phạm Thị Hồng","Koran","","","Cá nhân",""],["BALI.0199","Trần Thị Thảo","Idol Thảo Trần","","","Cá nhân",""],["BALI.0200","Idol Phạm Hoàn","","","","Cá nhân (KOL / Idol)","PHAMHOAN"],["BALI.0201","CÔNG TY CỔ PHẦN TẬP ĐOÀN DESI GREEN","","","","Doanh nghiệp","DESI"],["BALI.0203","HỘ KINH DOANH PHẠM THỊ THUÝ HOANH","","","","Hộ kinh doanh","THUYHOANH"],["BALI.0205","Phan Văn Thế","LA CLEAN","","","Cá nhân",""],["BALI.0207","HỘ KINH DOANH HỒNG HÀ","","","","Hộ kinh doanh",""],["BALI.0208","CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ SẢN XUẤT PHÚC HẢI","","","","Doanh nghiệp",""],["BALI.0209","CÔNG TY TNHH MỘT THÀNH VIÊN THIÊN LAM TÂY SƠN","","","đặt cọc thiết kế tem","Doanh nghiệp",""],["BALI.0211","CÔNG TY TNHH BEAUTIFUL LIFE COSMETICS","","","","Doanh nghiệp",""],["BALI.0212","Đinh Công Thành","","","","Cá nhân","DCT"],["BALI.0213","Mr. Dương","BALIAN","","","Cá nhân",""],["BALI.0214","Xã Quang Đồng - Nghệ An","","","","Đơn vị hành chính / công",""],["BALI.0215","Xã Đông Thành - Nghệ An","","","","Đơn vị hành chính / công",""],["BALI.0216","Xã Anh Sơn - Nghệ An","","","","Đơn vị hành chính / công",""],["BALI.0219","Phường Trường Vinh","","","","Đơn vị hành chính / công",""],["BALI.0220","Hoàng Huy Thành","","","","Cá nhân",""],["BALI.0221","Phường Thành Vinh","","","","Đơn vị hành chính / công",""],["BALI.0222","Xã Vạn An","","","","Đơn vị hành chính / công",""],["BALI.0223","Xã Văn Hiến","","","","Đơn vị hành chính / công",""],["BALI.0224","Nguyễn Văn Trường","","","","Cá nhân",""],["EPOL.0052","Vũ Thị Hồng Quế","","","","Cá nhân",""],["KH.0020","CÔNG TY CỔ PHẦN CÔNG NGHỆ XANH BALIOGO","","","","Nội bộ tập đoàn",""]];
// thu = true: chỉ xem trước. Mã đang dùng được đổi tên chuẩn (giữ nguyên mã, phiếu cũ không đổi); khách chưa có thì thêm mới mã BALI.xxxx.
SRV.napKhachHang = function(thu){
  zAdmin_(); nangCap_();
  var T = sxDoc_('DM_DOI_TAC'), H = T.h, I = function(c){ return H.indexOf(c); }, lock = thu ? null : lock_(), kq = {thu:!!thu, tong:KH_20_11.length, them:0, doi:0, giu:0, ds:[]};
  try{
    var idx = {}; T.v.forEach(function(r, i){ idx[String(r[0]).trim().toUpperCase()] = i; });
    var goc = {}; T.v.forEach(function(r, i){ var g = String(r[I('MA_KH_GOC')] || '').trim().toUpperCase(); if(g) goc[g] = i; });
    var moi = [], ghi = function(r, o){ Object.keys(o).forEach(function(c){ if(I(c) >= 0) r[I(c)] = o[c]; }); };
    KH_20_11.forEach(function(k){
      var ma = k[0], k2 = String(k[6] || '').trim().toUpperCase(), i = goc[ma.toUpperCase()]; if(i == null && k2) i = idx[k2];
      var o = {TEN_DOI_TAC:k[1], TEN_GOI:k[2], NGUOI_LIEN_HE:k[3], GHI_CHU_KH:k[4], LOAI_KH:k[5], MA_KH_GOC:ma};
      if(i != null){
        var r = T.v[i], cu = String(r[I('TEN_DOI_TAC')]), loai = String(r[I('LOAI')] || '');
        if(!loai || loai === 'Nhà cung cấp') o.LOAI = loai === 'Nhà cung cấp' ? 'Cả hai' : (k[5] === 'Nội bộ tập đoàn' ? 'Nội bộ' : 'Khách hàng');
        if(String(r[I('NGUOI_LIEN_HE')] || '').trim() && !k[3]) delete o.NGUOI_LIEN_HE;
        if(cu !== k[1]){ kq.doi++; if(kq.ds.length < 60) kq.ds.push('Đổi tên ' + r[0] + ': ' + cu + ' → ' + k[1]); } else kq.giu++;
        if(!thu) ghi(r, o);
      } else {
        kq.them++; if(kq.ds.length < 60) kq.ds.push('Thêm ' + ma + ': ' + k[1] + ' (' + k[5] + ')');
        var r2 = H.map(function(){ return ''; }); o.MA_DOI_TAC = ma; o.LOAI = k[5] === 'Nội bộ tập đoàn' ? 'Nội bộ' : 'Khách hàng'; ghi(r2, o); moi.push(r2);
      }
    });
    if(thu) return kq;
    sxGhi_(T, T.v.concat(moi)); bust_();
    try{ nkGhi_([{hd:'Nạp', ph:'mua', bang:'Đối tác', dt:'khách hàng 20/11', mt:kq.them + ' thêm, ' + kq.doi + ' đổi tên'}]); }catch(e){}
    return kq;
  } finally { if(lock) lock.releaseLock(); }
};
// ===== QC mở rộng (SCHEMA 25): kiểm SX, lỗi, vấn đề chất lượng, tồn lâu, kế hoạch, năng lực =====
COT_THEM.QC_KIEM = (COT_THEM.QC_KIEM || []).concat(['SO_LO','NSX','HSD','XUAT_XU','COA','MSDS','SHELF_PCT','NGUOI_PT','HAN_XL','HUONG_XL','LY_DO_XL','NGUOI_XL','NGAY_XL','SL_XL']);
Object.assign(BANG_MOI, {
  QC_SX: ['ID','NGAY','KHUNG_GIO','LOAI','CHUYEN','TO_SX','MA_LSX','MA_HANG','SL_MAU','SL_LOI','KQ_5S','KQ_MAU','KQ_HUONG','KQ_KHOI_LUONG','KQ_QUY_CACH','KQ_VAT_TU','KL_MIN','KL_MAX','DAU_VOI_L','KET_QUA','NGUOI_KIEM','GHI_CHU'],
  QC_LOI: ['ID','NGAY','CONG_DOAN','TO_SX','MA_LSX','MA_HANG','LOAI_LOI','SL_KIEM','SL_LOI','NGUOI_GHI','GHI_CHU'],
  QC_VAN_DE: ['ID','NGAY','LOAI','NGUON','MA_HANG','MA_LSX','SO_LO','MA_DOI_TAC','SL','MO_TA_5W1H','NGUYEN_NHAN_4M','NGUYEN_NHAN_GOC','XU_LY','KHAC_PHUC','PHONG_NGUA','HAN','NGUOI_PT','TRANG_THAI','NGUOI_LAP','NGUOI_DUYET','NGAY_DUYET','ID_KIEM','GHI_CHU'],
  QC_LUU_KHO: ['ID','NGAY','LOAI','MA_HANG','SO_LO','KHO','TON','NGAY_NHAP','TINH_TRANG','KET_QUA','HAN_KIEM_LAI','NGUOI_KIEM','GHI_CHU'],
  QC_KE_HOACH: ['ID','THANG','HANG_MUC','NOI_DUNG','NGUOI_PT','HAN','TRANG_THAI','KET_QUA','GHI_CHU'],
  QC_NANG_LUC: ['ID','NHAN_VIEN','HANG_MUC','CAP','NGAY_DANH_GIA','NGUOI_DANH_GIA','GHI_CHU']
});
['QC_SX','QC_LOI','QC_VAN_DE','QC_LUU_KHO','QC_KE_HOACH','QC_NANG_LUC'].forEach(function(n){ MOD_OF[n] = 'qc'; if(TABLES.indexOf(n) < 0) TABLES.push(n); });
// ===== Công, lương của chính mình (Của tôi) + nhắc HCNS chấm công mỗi ngày =====
// Chỉ trả về dòng của người đang đăng nhập (khớp mã NV), không phụ thuộc quyền xem phân hệ Lương.
SRV.congLuongCuaToi = function(){
  var me = meNow_(); if(!me || me.khach) throw new Error('Chưa đăng nhập.');
  var ma = String(me.manv || ''); if(!ma) return {ma:'', ten:me.ten || '', cc:[], tc:[], bl:[], kh:[]};
  var tz = tz_();
  function mine(name){ var t = read_(name, tz), iM = t.h.indexOf('MA_NV'); return t.v.filter(function(r){ return String(r[iM]) === ma; }).map(function(r){ var o = {}; t.h.forEach(function(c, j){ o[c] = cell_(r[j], tz); }); return o; }); }
  function ky(o){ o.KY = String(o.KY || '').slice(0, 7); return o; }
  var bl = mine('BANG_LUONG').map(ky).map(function(o){ delete o.NGUOI_PT; delete o.NGUON; return o; });
  var kh = read_('DM_KY_HIEU_CONG', tz), kk = kh.h;
  return {ma:ma, ten:me.ten || '', cc:mine('CHAM_CONG').map(ky), tc:mine('TANG_CA').map(ky), bl:bl,
    kh:kh.v.map(function(r){ return {KY_HIEU:String(r[kk.indexOf('KY_HIEU')]), Y_NGHIA:r[kk.indexOf('Y_NGHIA')], TINH_CONG:r[kk.indexOf('TINH_CONG')], LOAI:r[kk.indexOf('LOAI')]}; }), now:Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm')};
};
// Nhắc HCNS chấm công realtime: 16:30 và 17:45 nếu hôm nay chấm chưa đủ 80% người; 08:30 sáng nhắc ngày làm việc trước
function ccDaCham_(ngay){
  var tz = tz_(), ky = ngay.slice(0, 7), d = 'D' + ngay.slice(8, 10), nv = read_('NHAN_VIEN', tz), iT = nv.h.indexOf('TRANG_THAI'), tong = 0;
  nv.v.forEach(function(r){ if(r[iT] === 'Đang làm' || r[iT] === 'Thử việc') tong++; });
  var cc = read_('CHAM_CONG', tz), iK = cc.h.indexOf('KY'), iD = cc.h.indexOf(d), co = 0, coDong = 0, i0 = cc.h.indexOf('D01');
  cc.v.forEach(function(r){ if(String(r[iK]).slice(0, 7) !== ky) return; var any = false; for(var j = 0; j < 31; j++) if(String(r[i0 + j]) !== '') { any = true; break; } if(any){ coDong++; if(iD >= 0 && String(r[iD]) !== '') co++; } });
  if(coDong) tong = coDong;
  return {co:co, tong:tong};
}
function nhacChamCong_(){
  var tz = tz_(), now = new Date(), hm = Utilities.formatDate(now, tz, 'HH:mm'), hom = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), thu = +Utilities.formatDate(now, tz, 'u'); // 7 = Chủ nhật
  var viec = [];
  if(thu !== 7){ if(hm >= '16:30' && hm < '17:45') viec.push(['16:30', hom, 'hôm nay']); if(hm >= '17:45' && hm < '20:00') viec.push(['17:45', hom, 'hôm nay']); }
  if(hm >= '08:30' && hm < '11:00' && thu !== 1 && thu !== 7){ var h1 = Utilities.formatDate(new Date(now.getTime() - 864e5), tz, 'yyyy-MM-dd'); viec.push(['08:30', h1, 'hôm qua']); }
  if(hm >= '08:30' && hm < '11:00' && thu === 1){ var h2 = Utilities.formatDate(new Date(now.getTime() - 2 * 864e5), tz, 'yyyy-MM-dd'); viec.push(['08:30', h2, 'thứ Bảy']); }
  var c = cache_();
  viec.forEach(function(v){
    if(ngayNghi_(v[1])) return;
    var key = 'ccnhac_' + hom + '_' + v[0]; if(c.get(key)) return; c.put(key, '1', 21600);
    var r = ccDaCham_(v[1]); if(!r.tong || r.co >= r.tong * 0.8) return;
    var ds = zNhanDs_().v.filter(function(x){ return x.TRANG_THAI === 'Đang nhận'; }), ch = ds.filter(function(x){ return /(^|[,; ])NS([,; ]|$)/i.test(String(x.BAO_CAO || '')); });
    if(!ch.length) ch = ds.filter(function(x){ return /nhóm của kỳ nhông/i.test(String(x.TEN || '')); });
    var tin = '⏰ NHẮC HCNS CHẤM CÔNG\nNgày ' + v[1].slice(8, 10) + '/' + v[1].slice(5, 7) + ' (' + v[2] + ') mới chấm ' + r.co + '/' + r.tong + ' người.\nVui lòng chấm công ngay trong ngày, không để dồn: ERP › Nhân sự › Chấm công.';
    var ok = ch.filter(function(x){ return zGui_(String(x.CHAT_ID), tin); }).length; zLog_('Nhắc chấm công ' + v[1] + ': ' + ok + ' nơi nhận');
  });
}
(function(){ var f = zaloTick_; zaloTick_ = function(){ try{ if(zTok_()) nhacChamCong_(); }catch(e){} return f(); }; })();
// ===== Dung tích = lít trên 1 can/chai/túi. Mã nhập nhầm lít trên 1 thùng được quy về lít/can (khớp đúng tên hàng) =====
function litNames_(ten){
  var s = String(ten || '').replace(/li[tí]t?/gi, 'l'), re = /(\d+(?:[.,]\d+)*)\s*(ml|l)(?![A-Za-z0-9])/gi, o = [], m;
  while((m = re.exec(s))){ var t = m[1], ml = m[2].toLowerCase() === 'ml', v;
    if(ml) v = /[.,]\d{3}$/.test(t) ? parseFloat(t.replace(/[.,]/g, '')) / 1000 : parseFloat(t.replace(',', '.')) / 1000; else v = parseFloat(t.replace(',', '.'));
    v = Math.round(v * 1000) / 1000; if(v > 0 && o.indexOf(v) < 0) o.push(v); }
  return o;
}
function litChuan_(ten, qc, lit){
  lit = Number(lit) || 0; qc = Number(qc) || 0; if(!(lit > 0) || !(qc > 1)) return lit;
  var v = litNames_(ten); if(v.length !== 1) return lit; var n = v[0];
  if(Math.abs(lit - n) < 0.06) return lit; if(Math.abs(lit - n * qc) < 0.06) return Math.round(lit / qc * 1000) / 1000; return lit;
}
function dmLitSua_(ss){
  var sh = ss.getSheetByName('DM_HANG'); if(!sh || sh.getLastRow() < 2) return 0;
  var v = sh.getDataRange().getValues(), h = v[0], iT = h.indexOf('TEN_HANG'), iQ = h.indexOf('QUY_CACH'), iL = h.indexOf('DUNG_TICH_L'), n = 0; if(iT < 0 || iQ < 0 || iL < 0) return 0;
  for(var i = 1; i < v.length; i++){ var l = litChuan_(v[i][iT], v[i][iQ], v[i][iL]); if(l !== (Number(v[i][iL]) || 0)){ sh.getRange(i + 1, iL + 1).setValue(l); n++; } }
  var ls = ss.getSheetByName('LSX_TP');
  if(ls && ls.getLastRow() >= 2){
    var tm = {}; for(var k = 1; k < v.length; k++) tm[String(v[k][0]).trim().toUpperCase()] = v[k][iT];
    var lv = ls.getDataRange().getValues(), lh = lv[0], jH = lh.indexOf('MA_HANG_TP'), jC = lh.indexOf('CAN_THUNG'), jI = lh.indexOf('LIT_CAN');
    if(jH >= 0 && jC >= 0 && jI >= 0) for(var m = 1; m < lv.length; m++){ var l2 = litChuan_(tm[String(lv[m][jH]).trim().toUpperCase()], lv[m][jC], lv[m][jI]); if(l2 !== (Number(lv[m][jI]) || 0)){ ls.getRange(m + 1, jI + 1).setValue(l2); n++; } }
  }
  return n;
}
(function(){ var f = nangCap_; nangCap_ = function(){ var c = cache_(), moi = c.get('schema') !== String(SCHEMA) && String(hethong_().SCHEMA) !== String(SCHEMA); var r = f.apply(this, arguments); if(moi){ try{ var n = dmLitSua_(ss_()); if(n) bust_(); }catch(e){} } return r; }; })();
// ===== QC chờ quyết định (SCHEMA 28): chỉ tiêu "Số lượng thực đếm" là số; nhắc quá hạn qua Zalo =====
function qcDemSua_(ss){
  var sh = ss.getSheetByName('QC_CHI_TIEU'); if(!sh || sh.getLastRow() < 2) return 0;
  var v = sh.getDataRange().getValues(), h = v[0], iT = h.indexOf('TEN_CHI_TIEU'), iK = h.indexOf('KIEU'), iD = h.indexOf('DON_VI'), n = 0;
  for(var i = 1; i < v.length; i++) if(String(v[i][iT]).trim() === 'Số lượng thực đếm' && v[i][iK] !== 'Số'){ sh.getRange(i + 1, iK + 1).setValue('Số'); if(!v[i][iD]) sh.getRange(i + 1, iD + 1).setValue('cái'); n++; }
  return n;
}
(function(){ var f = nangCap_; nangCap_ = function(){ var c = cache_(), moi = c.get('schema') !== String(SCHEMA) && String(hethong_().SCHEMA) !== String(SCHEMA); var r = f.apply(this, arguments); if(moi){ try{ if(qcDemSua_(ss_())) bust_(); }catch(e){} } return r; }; })();
function nhacQcCho_(){
  var tz = tz_(), now = new Date(), hm = Utilities.formatDate(now, tz, 'HH:mm'), hom = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), thu = +Utilities.formatDate(now, tz, 'u');
  if(thu === 7 || hm < '08:45' || hm >= '10:30') return;
  var c = cache_(), key = 'qcnhac_' + hom; if(c.get(key)) return; c.put(key, '1', 21600);
  var q = read_('QC_KIEM', tz), h = q.h, iX = h.indexOf('XU_LY'), iH = h.indexOf('HAN_XL'), iN = h.indexOf('NGAY'), iM = h.indexOf('MA_HANG'), iP = h.indexOf('NGUOI_PT'), qua = [];
  q.v.forEach(function(r){ if(/^Chờ/.test(String(r[iX])) && String(r[iH]) && String(r[iH]).slice(0,10) < hom) qua.push(r); });
  if(!qua.length) return;
  var ds = zNhanDs_().v.filter(function(x){ return x.TRANG_THAI === 'Đang nhận'; }), ch = ds.filter(function(x){ return /(^|[,; ])(QC|MUA)([,; ]|$)/i.test(String(x.BAO_CAO || '')); });
  if(!ch.length) ch = ds.filter(function(x){ return /nhóm của kỳ nhông/i.test(String(x.TEN || '')); });
  var tin = '⏰ PHIẾU QC QUÁ HẠN XỬ LÝ\n' + qua.length + ' phiếu kiểm đang chờ quyết định đã quá hạn:\n' + qua.slice(0, 8).map(function(r){ return '• ' + r[0] + ' · ' + r[iM] + ' · hạn ' + String(r[iH]).slice(8,10) + '/' + String(r[iH]).slice(5,7) + (r[iP] ? ' · ' + r[iP] : ''); }).join('\n') + (qua.length > 8 ? '\n… và ' + (qua.length - 8) + ' phiếu nữa' : '') + '\nVào ERP › Chất lượng › Chờ xử lý để quyết định.';
  var ok = ch.filter(function(x){ return zGui_(String(x.CHAT_ID), tin); }).length; zLog_('Nhắc QC chờ xử lý ' + hom + ': ' + qua.length + ' phiếu, ' + ok + ' nơi nhận');
}
(function(){ var f = zaloTick_; zaloTick_ = function(){ try{ if(zTok_()) nhacQcCho_(); }catch(e){} return f(); }; })();
SCHEMA = 28;

// ===== Nạp định mức bao bì theo thành phẩm (file Định mức bao bì 23/11/2026) =====
// Thay toàn bộ định mức có GHI_CHU "Excel MÃ BAO BÌ" bằng bản mới; định mức nhập tay trong app của thành phẩm nào thì giữ nguyên thành phẩm đó
SRV.napDinhMucBB = function(fileId, thu){
  zAdmin_(); nangCap_();
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), kq = {thu:!!thu};
  var lock = thu ? null : lock_();
  try{
    var DM = sxDoc_('DINH_MUC'), iG = DM.h.indexOf('GHI_CHU'), iT = DM.h.indexOf('MA_HANG_TP'), iN = DM.h.indexOf('MA_HANG_NVL'), iS = DM.h.indexOf('SL_TREN_1_DVT');
    var laExcel = function(r){ return /Excel MÃ BAO BÌ/.test(String(r[iG])); };
    var giu = DM.v.filter(function(r){ return !laExcel(r); }), cu = DM.v.filter(laExcel), coApp = {};
    giu.forEach(function(r){ coApp[String(r[iT])] = 1; });
    var jT = d.DINH_MUC.h.indexOf('MA_HANG_TP'), jN = d.DINH_MUC.h.indexOf('MA_HANG_NVL'), jS = d.DINH_MUC.h.indexOf('SL_TREN_1_DVT');
    var moi = d.DINH_MUC.v.filter(function(o){ return !coApp[String(o[jT])]; });
    var sig = function(rows, a, b, c){ var m = {}; rows.forEach(function(r){ var k = String(r[a]); (m[k] = m[k] || []).push(String(r[b]) + '=' + Number(r[c])); }); Object.keys(m).forEach(function(k){ m[k] = m[k].sort().join('|'); }); return m; };
    var sc = sig(cu, iT, iN, iS), sm = sig(moi, jT, jN, jS), them = 0, doi = 0, bo = 0, giong = 0;
    Object.keys(sm).forEach(function(k){ if(sc[k] == null) them++; else if(sc[k] !== sm[k]) doi++; else giong++; });
    Object.keys(sc).forEach(function(k){ if(sm[k] == null) bo++; });
    var H = sxDoc_('DM_HANG'), coH = {}; H.v.forEach(function(r){ coH[String(r[0]).trim().toUpperCase()] = 1; });
    var HM = ['MA_HANG','TEN_HANG','LOAI_HANG','KHO_MAC_DINH','NHOM','NHAN','DVT','QUY_CACH','DUNG_TICH_L'], addH = d.DM_HANG_MOI.filter(function(o){ return !coH[String(o[0]).toUpperCase()]; });
    kq.tpFile = Object.keys(sm).length; kq.dongMoi = moi.length; kq.dongCu = cu.length; kq.tpThem = them; kq.tpDoi = doi; kq.tpGiong = giong; kq.tpMatDM = bo; kq.tpGiuApp = Object.keys(coApp).length;
    kq.tpHangMoi = addH.filter(function(o){ return /^TP/i.test(o[0]); }).length; kq.bbHangMoi = addH.length - kq.tpHangMoi;
    if(thu) return kq;
    if(addH.length){ var rg = H.sh.getRange(H.sh.getLastRow()+1, 1, addH.length, H.h.length); rg.setNumberFormat('@'); rg.setValues(addH.map(function(o){ return H.h.map(function(c){ var j = HM.indexOf(c); return j >= 0 ? (o[j] == null ? '' : o[j]) : c === 'DANG_DUNG' ? 'Có' : c === 'HANG_LOI' || c === 'QUAN_LY_LO' ? 'Không' : c === 'MA_GOC' ? o[0] : ''; }); })); }
    sxGhi_(DM, giu.concat(moi.map(function(o){ return sxHang_(DM.h, d.DINH_MUC.h, o); })));
    bust_(); return kq;
  } finally { if(lock) lock.releaseLock(); }
};

// ===== Đổi số PO (khi đổi nhà máy BL⇄BW): cập nhật mọi nơi đang tham chiếu số PO =====
SRV.doiSoPO = function(cu, moi){
  can_('DON_MUA', 'Sửa');
  cu = String(cu || '').trim(); moi = String(moi || '').trim();
  if(!cu || !moi) throw new Error('Thiếu số PO.');
  if(cu.toUpperCase() === moi.toUpperCase()) return {ok:true, doi:0};
  var lock = lock_();
  try{
    var ss = ss_(), U = cu.toUpperCase(), kq = {};
    var DM = ss.getSheetByName('DON_MUA'); if(!DM) throw new Error('Chưa có bảng DON_MUA.');
    var dv = DM.getDataRange().getValues(), jS = dv[0].indexOf('SO_DON');
    if(dv.slice(1).some(function(r){ return String(r[jS]).trim().toUpperCase() === moi.toUpperCase(); })) throw new Error('Số PO ' + moi + ' đã có.');
    if(!dv.slice(1).some(function(r){ return String(r[jS]).trim().toUpperCase() === U; })) throw new Error('Không tìm thấy PO ' + cu + '.');
    // [bảng, cột khớp đúng số PO, cột ID bắt đầu bằng số PO + "-"]
    [['DON_MUA',['SO_DON'],['ID']], ['DON_MUA_GIAO',['SO_DON'],['ID','ID_DONG']], ['PHIEU',['MA_CT_GOC'],[]], ['QC_KIEM',['SO_PO'],[]], ['DONG_PHIEU',['SO_PO'],[]]].forEach(function(t){
      var sh = ss.getSheetByName(t[0]); if(!sh || sh.getLastRow() < 2) return;
      var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], n = sh.getLastRow() - 1, doi = 0;
      t[1].forEach(function(c){ var k = h.indexOf(c); if(k < 0) return; var rg = sh.getRange(2, k + 1, n, 1), v = rg.getValues(), ch = false;
        v.forEach(function(r){ if(String(r[0]).trim().toUpperCase() === U){ r[0] = moi; ch = true; doi++; } }); if(ch) rg.setValues(v); });
      t[2].forEach(function(c){ var k = h.indexOf(c); if(k < 0) return; var rg = sh.getRange(2, k + 1, n, 1), v = rg.getValues(), ch = false;
        v.forEach(function(r){ var s = String(r[0]); if(s.toUpperCase().indexOf(U + '-') === 0){ r[0] = moi + s.slice(cu.length); ch = true; } }); if(ch) rg.setValues(v); });
      kq[t[0]] = doi;
    });
    var da = ss.getSheetByName('DU_AN');   // PO liên quan của Dự án gấp: danh sách cách nhau dấu phẩy
    if(da && da.getLastRow() >= 2){ var hd = da.getRange(1, 1, 1, da.getLastColumn()).getValues()[0], kp = hd.indexOf('PO_LIEN_QUAN');
      if(kp >= 0){ var rg2 = da.getRange(2, kp + 1, da.getLastRow() - 1, 1), v2 = rg2.getValues(), ch2 = false;
        v2.forEach(function(r){ var s = String(r[0]); var m = s.split(/([,;\s]+)/).map(function(x){ return x.trim().toUpperCase() === U ? moi : x; }).join(''); if(m !== s){ r[0] = m; ch2 = true; } }); if(ch2) rg2.setValues(v2); } }
    bust_(); kq.ok = true; return kq;
  } finally { lock.releaseLock(); }
};

// ===== Sửa / bổ sung phiếu kiểm QC đã xác nhận (26/11/2026) =====
// QC đề xuất bản sửa (lưu vào SUA_CHO, phiếu vẫn giữ nội dung cũ), QA duyệt mới có hiệu lực; bản trước lưu vào LICH_SU, ghi nhật ký
COT_THEM.QC_KIEM = (COT_THEM.QC_KIEM || []).concat(['SUA_CHO','SUA_NGUOI','SUA_NGAY','SUA_LY_DO','LICH_SU']);
MAC_DINH['QC-QA'] = {kd:'Xem', kt:'Không', mua:'Xem', kho:'Xem', sx:'Xem', ns:'Không', luong:'Không', qc:'Xoá'};
MAC_DINH['QA'] = {kd:'Xem', kt:'Không', mua:'Xem', kho:'Xem', sx:'Xem', ns:'Không', luong:'Không', qc:'Xoá'};
var QC_SUA_COT = ['XU_LY','NGAY','SL_GIAO','SL_MAU','SL_LOI','KET_QUA','CHI_TIET','GHI_CHU','SO_LO','XUAT_XU','NSX','HSD','COA','MSDS','SHELF_PCT','SO_PO'];
function qcDong_(id){
  var sh = ss_().getSheetByName('QC_KIEM'); if(!sh) throw new Error('Chưa có bảng phiếu kiểm.');
  var v = sh.getDataRange().getValues(), h = v[0];
  ['SUA_CHO','SUA_NGUOI','SUA_NGAY','SUA_LY_DO','LICH_SU'].forEach(function(c){ if(h.indexOf(c) < 0) throw new Error('Chưa nâng cấp bảng, tải lại trang rồi thử lại.'); });
  for(var i = 1; i < v.length; i++) if(String(v[i][0]).trim() === String(id).trim()) return {sh:sh, h:h, r:v[i], n:i + 1};
  throw new Error('Không thấy phiếu kiểm ' + id + '.');
}
function qcTra_(d){ var row = d.sh.getRange(d.n, 1, 1, d.h.length).getValues()[0], tz = tz_(); return {ok:true, table:'QC_KIEM', h:d.h, row:row.map(function(c){ return cell_(c, tz); })}; }
// 02/01/2027 (vụ SLES): số thực đếm phải > 0 mới lập/sửa phiếu kiểm; phiếu đã nhập kho khoá số lượng, ngày, lô, xử lý
function qcDemDuoc_(giao, chiTiet){ try{ var L = typeof chiTiet === 'string' ? JSON.parse(chiTiet || '[]') : (chiTiet || []); for(var i = 0; i < L.length; i++) if(/thực đếm/i.test(String(L[i].ten || ''))){ var n = qcSoTrongChuoi_(L[i].tt); return n !== null && n > 0; } }catch(e){} return Number(giao) > 0; }
var QC_CHUA_DEM = 'Chưa có số lượng thực đếm (đang là 0 hoặc để trống). Hàng về và đếm xong mới lập phiếu kiểm; nếu hàng về thiếu, ghi đúng số thực đếm và chọn "Chờ giao đủ PO".';
function qcPhieuNhap_(idP){ if(!idP) return null; try{ var pv = read_('PHIEU', tz_()); for(var i = 0; i < pv.v.length; i++){ var o = obj_(pv.h, pv.v[i]); if(String(o.ID_PHIEU) === String(idP)) return o.TRANG_THAI === 'Huỷ' ? null : o; } }catch(e){} return null; }
SRV.qcDeXuatSua = function(id, thay, ly){
  var me = can_('QC_KIEM', 'Sửa');
  if(!(me.admin || me.vaitro === 'QC' || me.vaitro === 'QC-QA')) throw new Error('Chỉ QC được đề xuất sửa phiếu kiểm.');
  ly = String(ly || '').trim(); if(!ly) throw new Error('Ghi lý do sửa / bổ sung.');
  var out = {}; QC_SUA_COT.forEach(function(k){ if(thay && thay[k] !== undefined) out[k] = thay[k]; });
  if(!Object.keys(out).length) throw new Error('Chưa có nội dung sửa.');
  var lock = lock_();
  try{
    var d = qcDong_(id), g = function(k){ return d.r[d.h.indexOf(k)]; };
    if(String(g('SUA_CHO') || '')) throw new Error('Phiếu đang chờ QA duyệt một bản sửa khác. QA duyệt hoặc từ chối xong mới sửa tiếp.');
    if(String(g('ID_PHIEU') || '') && out.KET_QUA === 'Không đạt' && String(g('KET_QUA')) !== 'Không đạt') throw new Error('Phiếu đã nhập kho, không đổi kết luận sang Không đạt ở đây. Báo QA / Quản lý xử lý.');
    var pn = qcPhieuNhap_(g('ID_PHIEU'));
    if(pn){ var tz0 = tz_(), doi = [], bang = function(x){ return x instanceof Date ? cell_(x, tz0) : String(x == null ? '' : x); };
      if(out.SL_GIAO !== undefined && Number(out.SL_GIAO) !== Number(g('SL_GIAO'))) doi.push('số lượng');
      if(out.CHI_TIET !== undefined && qcSlGoc_(g('SL_GIAO'), out.CHI_TIET) !== qcSlGoc_(g('SL_GIAO'), g('CHI_TIET'))) { if(doi.indexOf('số lượng') < 0) doi.push('số lượng'); }
      if(out.NGAY !== undefined && bang(out.NGAY).slice(0, 10) !== bang(g('NGAY')).slice(0, 10)) doi.push('ngày');
      if(out.SO_LO !== undefined && String(out.SO_LO).trim() !== String(g('SO_LO') || '').trim()) doi.push('số lô');
      if(out.XU_LY !== undefined && String(out.XU_LY) !== String(g('XU_LY') || '')) doi.push('xử lý');
      if(doi.length) throw new Error('Phiếu kiểm ' + id + ' đã dùng cho phiếu nhập kho ' + (pn.SO_PHIEU || pn.ID_PHIEU) + ' ngày ' + bang(pn.NGAY).slice(0, 10) + ', nên không sửa ' + doi.join(', ') + ' được nữa. Nếu đây là xe hàng mới: lập phiếu kiểm MỚI. Nếu số của lần nhập đó sai: Kho sửa phiếu nhập trước, rồi báo Quản lý.'); }
    if(out.CHI_TIET !== undefined && !qcDemDuoc_(out.SL_GIAO !== undefined ? out.SL_GIAO : g('SL_GIAO'), out.CHI_TIET)) throw new Error(QC_CHUA_DEM);
    var now = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm');
    [['SUA_CHO', JSON.stringify(out)], ['SUA_NGUOI', me.ten || ''], ['SUA_NGAY', now], ['SUA_LY_DO', ly]].forEach(function(p){ d.sh.getRange(d.n, d.h.indexOf(p[0]) + 1).setNumberFormat('@').setValue(p[1]); });
    bust_();
    nkGhi_([{hd:'Đề xuất sửa phiếu kiểm', ph:'qc', bang:'Phiếu kiểm QC', dt:id + ' · ' + ly}]);
    return qcTra_(d);
  } finally { lock.releaseLock(); }
};
SRV.qcDuyetSua = function(id, quyet, ghi){
  var me = can_('QC_KIEM', 'Sửa');
  if(!(me.admin || me.vaitro === 'QA' || me.vaitro === 'QC-QA')) throw new Error('Chỉ QA (hoặc Quản lý) được duyệt bản sửa phiếu kiểm.');
  var lock = lock_();
  try{
    var d = qcDong_(id), g = function(k){ return d.r[d.h.indexOf(k)]; }, tz = tz_();
    var cho = String(g('SUA_CHO') || ''); if(!cho) throw new Error('Phiếu này không có bản sửa nào đang chờ duyệt.');
    var nguoi = String(g('SUA_NGUOI') || '');
    if(nguoi && nguoi === String(me.ten || '') && me.vaitro !== 'QC-QA' && !me.admin) throw new Error('Người đề xuất không tự duyệt bản sửa của mình. Nhờ QA khác duyệt.');
    var thay = {}; try{ thay = JSON.parse(cho); }catch(e){}
    var pnD = qcPhieuNhap_(g('ID_PHIEU')), poMoi = thay.SO_PO !== undefined && String(thay.SO_PO).trim().toUpperCase() !== String(g('SO_PO') || '').trim().toUpperCase() ? String(thay.SO_PO).trim() : '';
    if(quyet && pnD && poMoi){
      if(!me.admin) throw new Error('Phiếu kiểm này đã nhập kho (phiếu ' + (pnD.SO_PHIEU || pnD.ID_PHIEU) + '). Đổi PO sẽ đổi luôn phiếu nhập kho, nên chỉ Quản lý được duyệt.');
      var dm = read_('DON_MUA', tz); if(!dm.v.some(function(r){ var o = obj_(dm.h, r); return String(o.SO_DON).trim().toUpperCase() === poMoi.toUpperCase() && String(o.MA_HANG) === String(g('MA_HANG')); })) throw new Error('PO ' + poMoi + ' không có mã ' + g('MA_HANG') + '. Kiểm tra lại số PO.');
    }
    var ls = []; try{ ls = JSON.parse(String(g('LICH_SU') || '[]')) || []; }catch(e){}
    var now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), mot = {luc:now, nguoiSua:nguoi, ngaySua:String(g('SUA_NGAY') || ''), ly:String(g('SUA_LY_DO') || ''), nguoiDuyet:me.ten || '', ghi:String(ghi || '').trim(), loai:quyet ? 'Đã duyệt' : 'Từ chối', de:thay};
    if(quyet){
      var truoc = {}; QC_SUA_COT.forEach(function(k){ var c = d.r[d.h.indexOf(k)]; truoc[k] = c instanceof Date ? cell_(c, tz) : c; });
      mot.truoc = truoc;
      Object.keys(thay).forEach(function(k){ var j = d.h.indexOf(k); if(j >= 0 && QC_SUA_COT.indexOf(k) >= 0) d.sh.getRange(d.n, j + 1).setValue(thay[k]); });
    }
    if(quyet && pnD && poMoi){ var sd = ss_().getSheetByName('DONG_PHIEU'), dv = sd.getDataRange().getValues(), DH = dv[0], iP = DH.indexOf('ID_PHIEU'), iM = DH.indexOf('MA_HANG'), iS = DH.indexOf('SO_PO'), nD = 0;
      for(var x = 1; x < dv.length; x++) if(String(dv[x][iP]) === String(pnD.ID_PHIEU) && String(dv[x][iM]) === String(g('MA_HANG'))){ sd.getRange(x + 1, iS + 1).setValue(poMoi); nD++; }
      mot.phieuKho = (pnD.SO_PHIEU || pnD.ID_PHIEU) + ': ' + nD + ' dòng đổi sang PO ' + poMoi; }
    ls.push(mot);
    [['LICH_SU', JSON.stringify(ls)], ['SUA_CHO', ''], ['SUA_NGUOI', ''], ['SUA_NGAY', ''], ['SUA_LY_DO', '']].forEach(function(p){ d.sh.getRange(d.n, d.h.indexOf(p[0]) + 1).setNumberFormat('@').setValue(p[1]); });
    bust_();
    nkGhi_([{hd:quyet ? 'QA duyệt bản sửa phiếu kiểm' : 'QA từ chối bản sửa phiếu kiểm', ph:'qc', bang:'Phiếu kiểm QC', dt:id + ' · người sửa ' + nguoi + (mot.ghi ? ' · ' + mot.ghi : '')}]);
    return qcTra_(d);
  } finally { lock.releaseLock(); }
};
(function(){
  var g = SRV.saveRow;
  SRV.saveRow = function(table, obj, isNew){
    if(table === 'QC_KIEM' && obj && isNew && obj.CHI_TIET !== undefined && !qcDemDuoc_(obj.SL_GIAO, obj.CHI_TIET)) throw new Error(QC_CHUA_DEM);
    if(table === 'QC_KIEM' && obj && !isNew){
      ['CHI_TIET','SL_GIAO','SL_MAU','SL_LOI','KET_QUA','NGAY','MA_HANG','SO_PO','MA_DOI_TAC','SUA_CHO','SUA_NGUOI','LICH_SU'].forEach(function(k){
        if(k === 'KET_QUA' && obj.XU_LY === 'Nhập kho đặc cách') return; // quyết định đặc cách có sẵn từ trước, đã có kiểm soát riêng
        if(obj[k] !== undefined) throw new Error('Phiếu kiểm đã xác nhận chỉ sửa qua "Sửa / bổ sung": QC đề xuất, QA duyệt.');
      });
    }
    return g.apply(this, arguments);
  };
})();
// ---------- Sơ đồ tổ chức tuỳ biến: bảng VI_TRI (mỗi dòng là một vị trí / chỗ định biên của một phòng) ----------
BANG_MOI.VI_TRI = ['MA_VT','MA_PB','TEN_VT','MA_NV','THU_TU','GHI_CHU'];
MOD_OF.VI_TRI = 'ns'; if(TABLES.indexOf('VI_TRI') < 0) TABLES.push('VI_TRI');
function orgSheet_(n){ var sh = ss_().getSheetByName(n); if(!sh) throw new Error('Chưa có sheet ' + n + '. Tải lại trang rồi thử lại.'); var v = sh.getDataRange().getValues(); return {sh:sh, h:v[0], v:v}; }
function orgRowOut_(T, i){ return {table:T.sh.getName(), h:T.h, row:T.v[i].map(function(c){ return cell_(c, tz_()); })}; }
// Gán người vào vị trí: một người chỉ giữ một vị trí; đồng bộ Phòng + Chức vụ trong hồ sơ nhân viên
SRV.orgGanNguoi = function(maVt, maNv){
  can_('VI_TRI', 'Sửa'); var lock = lock_();
  try{
    maVt = String(maVt || '').trim(); maNv = String(maNv || '').trim();
    var VT = orgSheet_('VI_TRI'), iK = VT.h.indexOf('MA_VT'), iN = VT.h.indexOf('MA_NV'), iP = VT.h.indexOf('MA_PB'), iT = VT.h.indexOf('TEN_VT'), out = [], at = -1, i;
    for(i = 1; i < VT.v.length; i++) if(String(VT.v[i][iK]).trim() === maVt){ at = i; break; }
    if(at < 0) throw new Error('Không thấy vị trí ' + maVt);
    if(maNv){ for(i = 1; i < VT.v.length; i++) if(i !== at && String(VT.v[i][iN]).trim() === maNv){ VT.v[i][iN] = ''; VT.sh.getRange(i + 1, iN + 1).setValue(''); out.push(orgRowOut_(VT, i)); } }
    VT.v[at][iN] = maNv; VT.sh.getRange(at + 1, iN + 1).setValue(maNv); out.push(orgRowOut_(VT, at));
    if(maNv){
      var NV = orgSheet_('NHAN_VIEN'), jM = NV.h.indexOf('MA_NV'), jP = NV.h.indexOf('MA_PB'), jC = NV.h.indexOf('CHUC_VU');
      for(i = 1; i < NV.v.length; i++) if(String(NV.v[i][jM]).trim() === maNv){
        if(jP >= 0){ NV.v[i][jP] = VT.v[at][iP]; NV.sh.getRange(i + 1, jP + 1).setValue(VT.v[at][iP]); }
        if(jC >= 0){ NV.v[i][jC] = VT.v[at][iT]; NV.sh.getRange(i + 1, jC + 1).setValue(VT.v[at][iT]); }
        out.push(orgRowOut_(NV, i)); break; }
    }
    bust_(); return {ok:true, rows:out};
  } finally { lock.releaseLock(); }
};
// Chuyển vị trí sang phòng khác (người đang giữ chuyển theo)
SRV.orgChuyenVt = function(maVt, maPb){
  can_('VI_TRI', 'Sửa'); var lock = lock_();
  try{
    var VT = orgSheet_('VI_TRI'), iK = VT.h.indexOf('MA_VT'), iP = VT.h.indexOf('MA_PB'), iN = VT.h.indexOf('MA_NV'), out = [], i;
    for(i = 1; i < VT.v.length; i++) if(String(VT.v[i][iK]).trim() === String(maVt).trim()){
      VT.v[i][iP] = maPb; VT.sh.getRange(i + 1, iP + 1).setValue(maPb); out.push(orgRowOut_(VT, i));
      var nv = String(VT.v[i][iN] || '').trim();
      if(nv){ var NV = orgSheet_('NHAN_VIEN'), jM = NV.h.indexOf('MA_NV'), jP = NV.h.indexOf('MA_PB');
        for(var k = 1; k < NV.v.length; k++) if(String(NV.v[k][jM]).trim() === nv && jP >= 0){ NV.v[k][jP] = maPb; NV.sh.getRange(k + 1, jP + 1).setValue(maPb); out.push(orgRowOut_(NV, k)); break; } }
      bust_(); return {ok:true, rows:out};
    }
    throw new Error('Không thấy vị trí ' + maVt);
  } finally { lock.releaseLock(); }
};
// Khởi tạo vị trí từ nhân sự hiện có: mỗi người đang làm một vị trí (tên = chức vụ), thêm vị trí trống cho đủ định biên. Chỉ làm với phòng chưa có vị trí nào.
SRV.orgKhoiTao = function(maPb){
  can_('VI_TRI', 'Sửa'); var lock = lock_();
  try{
    var VT = orgSheet_('VI_TRI'), PB = orgSheet_('DM_PHONG_BAN'), NV = orgSheet_('NHAN_VIEN'), i, co = {}, ra = [], stt = Date.now();
    var iP = VT.h.indexOf('MA_PB'); for(i = 1; i < VT.v.length; i++) co[String(VT.v[i][iP])] = 1;
    var kP = PB.h.indexOf('MA_PB'), kD = PB.h.indexOf('DINH_BIEN'), kTr = PB.h.indexOf('TRUONG_PB'), jM = NV.h.indexOf('MA_NV'), jP = NV.h.indexOf('MA_PB'), jC = NV.h.indexOf('CHUC_VU'), jT = NV.h.indexOf('TRANG_THAI'), n = 0;
    for(i = 1; i < PB.v.length; i++){
      var pb = String(PB.v[i][kP]).trim(); if(!pb || co[pb] || (maPb && maPb !== 'ALL' && maPb !== pb)) continue;
      var ds = NV.v.slice(1).filter(function(r){ return String(r[jP]).trim() === pb && String(r[jT]) !== 'Đã nghỉ'; });
      var truong = String(PB.v[i][kTr] || '').trim();
      ds.sort(function(a, b){ return (String(a[jM]) === truong ? 0 : 1) - (String(b[jM]) === truong ? 0 : 1); });
      var dinh = Math.max(Number(PB.v[i][kD]) || 0, ds.length);
      for(var k = 0; k < dinh; k++){ var r = ds[k]; ra.push(['VT' + (stt++).toString(36).toUpperCase(), pb, r ? (String(r[jC] || '').trim() || 'Nhân viên') : 'Vị trí trống', r ? String(r[jM]) : '', k + 1, '']); n++; }
    }
    if(ra.length){ VT.sh.getRange(VT.sh.getLastRow() + 1, 1, ra.length, VT.h.length).setValues(ra.map(function(r){ return VT.h.map(function(c){ return r[BANG_MOI.VI_TRI.indexOf(c)]; }); })); }
    bust_(); var T2 = orgSheet_('VI_TRI'); return {ok:true, them:n, bang:{table:'VI_TRI', h:T2.h, v:T2.v.slice(1).map(function(r){ return r.map(function(c){ return cell_(c, tz_()); }); })}};
  } finally { lock.releaseLock(); }
};
// Người có quyền Sửa ở Nhân sự được xoá phòng ban / vị trí khi chúng đã trống (không cần quyền Xoá của cả phân hệ)
var ORG_XOA_ = false;
(function(){
  var g = SRV.deleteRow;
  SRV.deleteRow = function(table, key){
    if(table !== 'VI_TRI' && table !== 'DM_PHONG_BAN') return g.apply(this, arguments);
    can_(table, 'Sửa'); key = String(key || '').trim();
    if(table === 'DM_PHONG_BAN'){
      var cd = {VI_TRI:'MA_PB', NHAN_VIEN:'MA_PB', DM_PHONG_BAN:'CAP_TREN'}, ten = {VI_TRI:'vị trí', NHAN_VIEN:'nhân viên', DM_PHONG_BAN:'phòng con'};
      Object.keys(cd).forEach(function(t){ var T = orgSheet_(t), i = T.h.indexOf(cd[t]); for(var r = 1; r < T.v.length; r++) if(String(T.v[r][i]).trim() === key) throw new Error('Phòng ' + key + ' còn ' + ten[t] + ', chuyển hoặc xoá hết trước rồi mới xoá phòng.'); });
    }
    ORG_XOA_ = true;
    try{ return g.apply(this, arguments); } finally { ORG_XOA_ = false; }
  };
})();
SCHEMA = 31;

// ===== QC: phiếu thiếu hàng so với PO chờ giao đủ; cộng dồn các chuyến đủ PO thì tự chuyển Đạt có điều kiện -> Đạt =====
var QC_CHO_PO = 'Chờ giao đủ PO';
// Số lượng thực nhận của một phiếu kiểm: ưu tiên chỉ tiêu "Số lượng thực đếm" (gõ số), không có thì lấy lô giao
function qcSoTrongChuoi_(t){ var m = /\d[\d.,]*/.exec(String(t == null ? '' : t)); if(!m) return null; var x = m[0].replace(/[.,]+$/, ''); if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(x)) x = x.replace(/\./g, '').replace(',', '.'); else x = x.replace(',', '.'); var n = Number(x); return isNaN(n) ? null : n; }
function qcLanTong_(lan){ try{ var L = typeof lan === 'string' ? JSON.parse(lan || '[]') : (lan || []); return L.reduce(function(a, x){ return a + (Number(x.sl) || 0); }, 0); }catch(e){ return 0; } }
function qcSlThuc_(giao, chiTiet, lan){
  return qcSlGoc_(giao, chiTiet) + qcLanTong_(lan);
}
function qcSlGoc_(giao, chiTiet){
  try{ var L = typeof chiTiet === 'string' ? JSON.parse(chiTiet || '[]') : (chiTiet || []);
    for(var i = 0; i < L.length; i++) if(/thực đếm/i.test(String(L[i].ten || '')) ){ var n = qcSoTrongChuoi_(L[i].tt); if(n !== null && n > 0) return n; } }catch(e){}
  return Number(giao) || 0;
}
function qcPoMap_(){
  var D = read_('DON_MUA', tz_()), po = {};
  D.v.forEach(function(r){ var o = obj_(D.h, r), k = String(o.SO_PO_GOC || o.SO_DON || '').toUpperCase() + '|' + o.MA_HANG, e = po[k] = po[k] || {sl:0, ds:null};
    e.sl += Number(o.SL_DAT) || 0; if(e.ds === null && o.DUNG_SAI !== '' && o.DUNG_SAI != null && !isNaN(Number(o.DUNG_SAI))) e.ds = Number(o.DUNG_SAI); });
  return po;
}
// tong: tổng lô giao (không tính phiếu Không đạt) của PO+mã; them: lô đang thêm mới
function qcThieu_(po, tong, so, ma, them){
  var k = String(so).toUpperCase() + '|' + ma, P = po[k]; if(!P || !(P.sl > 0)) return null;
  var ds = P.ds === null ? 3 : P.ds, t = (tong[k] || 0) + (Number(them) || 0);
  return {sl:P.sl, ds:ds, tong:t, du:t >= P.sl * (1 - ds / 100) - 1e-9};
}
function qcGop_(soPo, preview, bulk){
  var sh = ss_().getSheetByName('QC_KIEM'); if(!sh) return {n:0, ids:[], rows:[]};
  var v = sh.getDataRange().getValues(), H = v[0], ix = function(c){ return H.indexOf(c); }, up = soPo ? String(soPo).toUpperCase() : '';
  var iLG = ix('LAN_GIAO'), iIDP = ix('ID_PHIEU'), iCT = ix('CHI_TIET'), iKQ = ix('KET_QUA'), iXL = ix('XU_LY'), iSO = ix('SO_PO'), iMA = ix('MA_HANG'), iGI = ix('SL_GIAO'), iGC = ix('GHI_CHU');
  if(iKQ < 0 || iXL < 0 || iSO < 0 || iMA < 0 || iGI < 0 || iGC < 0) throw new Error('Chưa nâng cấp bảng phiếu kiểm, tải lại trang rồi thử lại.');
  var po = qcPoMap_(), tong = {}, i, hom = Utilities.formatDate(new Date(), tz_(), 'dd/MM');
  for(i = 1; i < v.length; i++){ var so = String(v[i][iSO]).toUpperCase(); if(!so || (up && so !== up) || v[i][iKQ] === 'Không đạt') continue; var k = so + '|' + v[i][iMA]; tong[k] = (tong[k] || 0) + qcSlThuc_(v[i][iGI], iCT >= 0 ? v[i][iCT] : '', iLG >= 0 ? v[i][iLG] : ''); }
  var ids = [], rows = [], f0 = function(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  for(i = 1; i < v.length; i++){
    var so2 = String(v[i][iSO]).toUpperCase(); if(!so2 || (up && so2 !== up)) continue;
    var T = qcThieu_(po, tong, so2, v[i][iMA], 0); if(!T) continue;
    if(v[i][iKQ] === 'Đạt' && !T.du && /Đã giao đủ PO: cộng dồn/.test(String(v[i][iGC] || ''))){
      ids.push(String(v[i][0])); if(preview) continue;
      sh.getRange(i + 1, iKQ + 1).setValue('Đạt có điều kiện'); sh.getRange(i + 1, iXL + 1).setValue(QC_CHO_PO);
      sh.getRange(i + 1, iGC + 1).setValue(String(v[i][iGC]) + ' · [' + hom + '] Hoàn lại: cộng theo số thực đếm còn thiếu ' + f0(T.tong) + ' / PO ' + f0(T.sl) + ', chờ NCC giao đủ.');
      var rw = sh.getRange(i + 1, 1, 1, H.length).getValues()[0]; rows.push({table:'QC_KIEM', h:H, row:rw.map(function(c){ return cell_(c, tz_()); })}); continue;
    }
    if(v[i][iKQ] !== 'Đạt có điều kiện') continue;
    var xl = String(v[i][iXL] || ''), gc = String(v[i][iGC] || ''), moi = null;
    if(xl === QC_CHO_PO && T.du){
      moi = {kq:'Đạt', xl:'Nhập kho', gc:(gc ? gc + ' · ' : '') + '[Tự động ' + hom + '] Đã giao đủ PO: cộng dồn ' + f0(T.tong) + ' / PO ' + f0(T.sl) + ' (dung sai ' + T.ds + '%), chuyển sang Đạt.'};
    } else if(xl !== QC_CHO_PO && xl !== 'Nhập kho đặc cách' && !/^Chờ/.test(xl) && !T.du && !(iIDP >= 0 && String(v[i][iIDP] || ''))){
      moi = {kq:'Đạt có điều kiện', xl:QC_CHO_PO, gc:(gc ? gc + ' · ' : '') + '[' + hom + '] Thiếu so PO: cộng dồn ' + f0(T.tong) + ' / PO ' + f0(T.sl) + ', chờ NCC giao đủ.'};
    }
    if(!moi) continue;
    ids.push(String(v[i][0]));
    if(preview) continue;
    sh.getRange(i + 1, iKQ + 1).setValue(moi.kq); sh.getRange(i + 1, iXL + 1).setValue(moi.xl); sh.getRange(i + 1, iGC + 1).setValue(moi.gc);
    var row = sh.getRange(i + 1, 1, 1, H.length).getValues()[0]; rows.push({table:'QC_KIEM', h:H, row:row.map(function(c){ return cell_(c, tz_()); })});
  }
  if(!preview && ids.length){ bust_(); try{ nkGhi_([{hd:bulk ? 'Đưa phiếu QC thiếu hàng vào chờ giao đủ PO' : 'QC tự chuyển Đạt khi đủ PO', ph:'qc', bang:'Phiếu kiểm QC', dt:ids.slice(0, 6).join(', ') + (ids.length > 6 ? '…' : '')}]); }catch(e){} }
  return {n:ids.length, ids:ids, rows:rows};
}
SRV.qcGopDua = function(preview){
  var me = can_('QC_KIEM', 'Sửa');
  if(!(me.admin || me.vaitro === 'QC' || me.vaitro === 'QA' || me.vaitro === 'QC-QA')) throw new Error('Chỉ QC / QA hoặc Quản lý được đưa phiếu vào chờ giao đủ PO.');
  var lock = lock_(); try{ return qcGop_('', !!preview, true); } finally { lock.releaseLock(); }
};
(function(){
  var g = SRV.saveRow;
  SRV.saveRow = function(table, obj, isNew){
    if(table === 'QC_KIEM' && obj && isNew && obj.KET_QUA === 'Đạt có điều kiện' && obj.SO_PO && obj.MA_HANG && !/^Chờ/.test(String(obj.XU_LY || ''))){
      try{
        var po = qcPoMap_(), v = read_('QC_KIEM', tz_()), tong = {};
        v.v.forEach(function(r){ var o = obj_(v.h, r), so = String(o.SO_PO).toUpperCase(); if(so && o.KET_QUA !== 'Không đạt'){ var k = so + '|' + o.MA_HANG; tong[k] = (tong[k] || 0) + qcSlThuc_(o.SL_GIAO, o.CHI_TIET, o.LAN_GIAO); } });
        var T = qcThieu_(po, tong, obj.SO_PO, obj.MA_HANG, qcSlThuc_(obj.SL_GIAO, obj.CHI_TIET));
        if(T && !T.du){ obj.XU_LY = QC_CHO_PO; obj.GHI_CHU = (obj.GHI_CHU ? obj.GHI_CHU + ' · ' : '') + 'Thiếu so PO: cộng dồn ' + Math.round(T.tong) + ' / PO ' + Math.round(T.sl) + ', chờ NCC giao đủ.'; }
      }catch(e){}
    }
    var r = g.apply(this, arguments);
    if(table === 'QC_KIEM' && obj && obj.SO_PO && r && typeof r === 'object'){
      try{ var lock = lock_(); try{ var c = qcGop_(obj.SO_PO, false, false); if(c.n) r.qcGop = c.rows; } finally { lock.releaseLock(); } }catch(e){}
    }
    return r;
  };
  var d = SRV.qcDuyetSua;
  SRV.qcDuyetSua = function(){
    var r = d.apply(this, arguments);
    try{ if(r && r.row && r.h){ var so = r.row[r.h.indexOf('SO_PO')]; if(so){ var lock = lock_(); try{ var c = qcGop_(so, false, false); if(c.n) r.qcGop = c.rows; } finally { lock.releaseLock(); } } } }catch(e){}
    return r;
  };
})();

// ===== QC: ghi nhận lần giao thêm (ngày + số lượng) trên phiếu đang chờ giao đủ PO, cộng dồn, đủ PO thì tự lên Đạt =====
COT_THEM.QC_KIEM = (COT_THEM.QC_KIEM || []).concat(['LAN_GIAO']);
SRV.qcThemLanGiao = function(id, ngay, sl, ghi){
  var me = can_('QC_KIEM', 'Sửa');
  if(!(me.admin || me.vaitro === 'QC' || me.vaitro === 'QA' || me.vaitro === 'QC-QA')) throw new Error('Chỉ QC / QA hoặc Quản lý được ghi nhận lần giao thêm.');
  sl = Number(sl); if(!(sl > 0)) throw new Error('Nhập số lượng giao thêm lớn hơn 0.');
  ngay = String(ngay || '').slice(0, 10); if(!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) throw new Error('Chọn ngày giao.');
  var so = '', row, lock = lock_();
  try{
    var sh = ss_().getSheetByName('QC_KIEM'); if(!sh) throw new Error('Chưa có bảng phiếu kiểm.');
    var v = sh.getDataRange().getValues(), H = v[0], iLG = H.indexOf('LAN_GIAO'), n = -1, i;
    if(iLG < 0) throw new Error('Chưa nâng cấp bảng, tải lại trang rồi thử lại.');
    for(i = 1; i < v.length; i++) if(String(v[i][0]).trim() === String(id).trim()){ n = i; break; }
    if(n < 0) throw new Error('Không thấy phiếu kiểm ' + id + '.');
    if(v[n][H.indexOf('KET_QUA')] === 'Không đạt') throw new Error('Phiếu Không đạt không nhận thêm lần giao.');
    so = String(v[n][H.indexOf('SO_PO')] || ''); if(!so) throw new Error('Phiếu không theo PO nên không cộng dồn được.');
    var L = []; try{ L = JSON.parse(String(v[n][iLG] || '[]')) || []; }catch(e){}
    L.push({ngay:ngay, sl:sl, nguoi:me.ten || '', ghi:String(ghi || '').trim(), luc:Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm')});
    sh.getRange(n + 1, iLG + 1).setNumberFormat('@').setValue(JSON.stringify(L));
    bust_();
    try{ nkGhi_([{hd:'QC ghi nhận lần giao thêm', ph:'qc', bang:'Phiếu kiểm QC', dt:id + ' · ' + ngay + ' · +' + sl}]); }catch(e){}
  } finally { lock.releaseLock(); }
  var lock2 = lock_(), rows = [];
  try{ var c = qcGop_(so, false, false); rows = c.rows; } finally { lock2.releaseLock(); }
  var sh2 = ss_().getSheetByName('QC_KIEM'), v2 = sh2.getDataRange().getValues(), H2 = v2[0], r2 = null;
  for(var k = 1; k < v2.length; k++) if(String(v2[k][0]).trim() === String(id).trim()){ r2 = v2[k]; break; }
  return {ok:true, table:'QC_KIEM', h:H2, row:r2.map(function(c){ return cell_(c, tz_()); }), qcGop:rows};
};
SCHEMA = 32;

// ===== QC trong sản xuất: nhiều khung giờ trong một phiếu (cột LAN_KIEM là JSON), kết luận chung lấy mức xấu nhất =====
COT_THEM.QC_SX = (COT_THEM.QC_SX || []).concat(['LAN_KIEM']);
SRV.qcSxThemLan = function(id, lan){
  var me = can_('QC_SX', 'Sửa'); lan = lan || {};
  var gio = String(lan.gio || '').trim(); if(!gio) throw new Error('Chọn khung giờ.');
  var kq = ['Đạt', 'Đạt có điều kiện', 'Không đạt'].indexOf(lan.kq) >= 0 ? lan.kq : 'Đạt', row, H, lock = lock_();
  try{
    var sh = ss_().getSheetByName('QC_SX'); if(!sh) throw new Error('Chưa có bảng phiếu kiểm sản xuất.');
    var v = sh.getDataRange().getValues(); H = v[0]; var iL = H.indexOf('LAN_KIEM'), iK = H.indexOf('KET_QUA'), n = -1, i;
    if(iL < 0) throw new Error('Chưa nâng cấp bảng, tải lại trang rồi thử lại.');
    for(i = 1; i < v.length; i++) if(String(v[i][0]).trim() === String(id).trim()){ n = i; break; }
    if(n < 0) throw new Error('Không thấy phiếu ' + id + '.');
    var L = []; try{ L = JSON.parse(String(v[n][iL] || '[]')) || []; }catch(e){}
    var e = {gio:gio, mau:Number(lan.mau) || 0, loi:Number(lan.loi) || 0, kq:kq, klmin:lan.klmin === '' || lan.klmin == null ? '' : Number(lan.klmin), klmax:lan.klmax === '' || lan.klmax == null ? '' : Number(lan.klmax), dv:lan.dv === '' || lan.dv == null ? '' : Number(lan.dv), gc:String(lan.gc || '').trim(), nguoi:me.ten || '', luc:Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm')};
    ['KQ_5S', 'KQ_MAU', 'KQ_HUONG', 'KQ_KHOI_LUONG', 'KQ_QUY_CACH', 'KQ_VAT_TU'].forEach(function(k){ e[k] = String(lan[k] || ''); });
    L.push(e);
    sh.getRange(n + 1, iL + 1).setNumberFormat('@').setValue(JSON.stringify(L));
    var hang = {'Đạt':0, 'Đạt có điều kiện':1, 'Không đạt':2}, cur = hang[v[n][iK]] == null ? 0 : hang[v[n][iK]];
    if(hang[kq] > cur) sh.getRange(n + 1, iK + 1).setValue(kq);
    bust_();
    try{ nkGhi_([{hd:'QC thêm khung giờ kiểm SX', ph:'qc', bang:'Phiếu kiểm trong SX', dt:id + ' · ' + gio + ' · ' + kq}]); }catch(er){}
  } finally { lock.releaseLock(); }
  var sh2 = ss_().getSheetByName('QC_SX'), v2 = sh2.getDataRange().getValues(), r2 = null;
  for(var k = 1; k < v2.length; k++) if(String(v2[k][0]).trim() === String(id).trim()){ r2 = v2[k]; break; }
  return {ok:true, table:'QC_SX', h:v2[0], row:r2.map(function(c){ return cell_(c, tz_()); })};
};
// ---- Theo dõi kế hoạch: ghi tay KH / TH theo ngày, dời KH ----
BANG_MOI.SX_KH_NGAY = ['ID','NGAY','NHA_MAY','MA_HANG','LOAI','SL','NGAY_GOC','GHI_CHU','NGUOI','LUC','LICH_SU'];
MOD_OF.SX_KH_NGAY = 'sx'; if(TABLES.indexOf('SX_KH_NGAY') < 0) TABLES.push('SX_KH_NGAY');
function tkNgayOk_(d){ return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }
function tkLoai_(l){ l = String(l || '').toUpperCase(); if(l !== 'KH' && l !== 'TH') throw new Error('Loại phải là KH hoặc TH.'); return l; }
function tkNow_(){ return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'); }
function tkDat_(T, o){
  var iI = 0, n = -1, i; for(i = 0; i < T.v.length; i++) if(String(T.v[i][iI]) === o.ID){ n = i; break; }
  if(n < 0){ T.v.push(rowOut_(T.h, o, null)); } else { T.v[n] = rowOut_(T.h, o, T.v[n]); }
}
// Ghi tay một ô: sl rỗng = xoá số ghi tay (về số tự động). sl = 0 là ghi tay "không".
SRV.tkGhi = function(nm, tp, loai, ngay, sl, ghi){
  var me = can_('SX_KH_NGAY', 'Sửa'), lock = lock_(); loai = tkLoai_(loai); nm = String(nm || ''); tp = String(tp || '').trim();
  if(!tp) throw new Error('Thiếu mã thành phẩm.'); if(!tkNgayOk_(ngay)) throw new Error('Ngày không hợp lệ.');
  try{
    var T = sxDoc_('SX_KH_NGAY'), id = loai + '|' + nm + '|' + tp + '|' + ngay, blank = (sl === '' || sl == null);
    if(blank){ T.v = T.v.filter(function(r){ return String(r[0]) !== id; }); }
    else{
      var v = Number(sl); if(isNaN(v) || v < 0) throw new Error('Số thùng không hợp lệ.');
      var old = null; T.v.forEach(function(r){ if(String(r[0]) === id) old = r; });
      var ls = []; if(old){ try{ ls = JSON.parse(String(old[T.h.indexOf('LICH_SU')] || '[]')) || []; }catch(e){} }
      ls.push({luc:tkNow_(), nguoi:me.ten || '', sl:v}); if(ls.length > 20) ls = ls.slice(-20);
      tkDat_(T, {ID:id, NGAY:ngay, NHA_MAY:nm, MA_HANG:tp, LOAI:loai, SL:v, NGAY_GOC:old ? old[T.h.indexOf('NGAY_GOC')] : '', GHI_CHU:String(ghi || '').trim(), NGUOI:me.ten || '', LUC:tkNow_(), LICH_SU:JSON.stringify(ls)});
    }
    sxGhi_(T, T.v); bust_();
    try{ nkGhi_([{hd:'Ghi ' + loai + ' theo dõi KH', ph:'sx', bang:'Theo dõi kế hoạch', dt:tp + ' · ' + ngay, mt:blank ? 'về số tự động' : String(sl) + ' thùng'}]); }catch(e){}
    return sxOut_(['SX_KH_NGAY']);
  } finally { lock.releaseLock(); }
};
// Dời KH từ ngày tu sang ngày den. sl = số thùng dời (rỗng = dời hết số đang có ở ngày tu), slTu = số đang hiển thị ở ngày tu, slDen = số đang hiển thị ở ngày den.
SRV.tkDoi = function(nm, tp, tu, den, sl, slTu, slDen, ghi){
  var me = can_('SX_KH_NGAY', 'Sửa'), lock = lock_(); nm = String(nm || ''); tp = String(tp || '').trim();
  if(!tp) throw new Error('Thiếu mã thành phẩm.'); if(!tkNgayOk_(tu) || !tkNgayOk_(den)) throw new Error('Ngày không hợp lệ.'); if(tu === den) throw new Error('Ngày dời đến phải khác ngày hiện tại.');
  try{
    var T = sxDoc_('SX_KH_NGAY'), a = 'KH|' + nm + '|' + tp + '|' + tu, b = 'KH|' + nm + '|' + tp + '|' + den;
    slTu = Number(slTu) || 0; slDen = Number(slDen) || 0; var v = (sl === '' || sl == null) ? slTu : Number(sl);
    if(isNaN(v) || v <= 0) throw new Error('Không có số thùng để dời.'); if(v > slTu + 0.0001) throw new Error('Số dời lớn hơn số đang có ở ngày ' + tu + '.');
    var rowA = null, rowB = null; T.v.forEach(function(r){ if(String(r[0]) === a) rowA = r; if(String(r[0]) === b) rowB = r; });
    var iG = T.h.indexOf('NGAY_GOC'), iL = T.h.indexOf('LICH_SU'), goc = (rowA && rowA[iG]) || tu, t = tkNow_();
    var lsA = [], lsB = []; try{ lsA = rowA ? JSON.parse(String(rowA[iL] || '[]')) : []; }catch(e){} try{ lsB = rowB ? JSON.parse(String(rowB[iL] || '[]')) : []; }catch(e){}
    lsA.push({luc:t, nguoi:me.ten || '', sl:slTu - v, doi:'sang ' + den}); lsB.push({luc:t, nguoi:me.ten || '', sl:slDen + v, doi:'từ ' + tu});
    tkDat_(T, {ID:a, NGAY:tu, NHA_MAY:nm, MA_HANG:tp, LOAI:'KH', SL:Math.max(0, slTu - v), NGAY_GOC:(rowA && rowA[iG]) || '', GHI_CHU:'Dời ' + v + ' thùng sang ' + den + (ghi ? ' · ' + String(ghi).trim() : ''), NGUOI:me.ten || '', LUC:t, LICH_SU:JSON.stringify(lsA.slice(-20))});
    tkDat_(T, {ID:b, NGAY:den, NHA_MAY:nm, MA_HANG:tp, LOAI:'KH', SL:slDen + v, NGAY_GOC:goc, GHI_CHU:'Dời ' + v + ' thùng từ ' + tu + (ghi ? ' · ' + String(ghi).trim() : ''), NGUOI:me.ten || '', LUC:t, LICH_SU:JSON.stringify(lsB.slice(-20))});
    sxGhi_(T, T.v); bust_();
    try{ nkGhi_([{hd:'Dời KH theo dõi KH', ph:'sx', bang:'Theo dõi kế hoạch', dt:tp + ' · ' + tu + ' → ' + den, mt:v + ' thùng'}]); }catch(e){}
    return sxOut_(['SX_KH_NGAY']);
  } finally { lock.releaseLock(); }
};
// Thư viện tạo file Excel cho trình duyệt: file riêng trên Drive, không nằm trong trang giao diện
SRV.xlsLib = function(){
  var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập. Tải lại trang để đăng nhập.');
  var it = DriveApp.getFilesByName('ERP_KhoaiChau_xlsx.txt'), best = null;
  while(it.hasNext()){ var f = it.next(); if(f.isTrashed()) continue; if(!best || f.getDateCreated() > best.getDateCreated()) best = f; }
  if(!best) throw new Error('Chưa có file thư viện Excel trên Drive.');
  return best.getBlob().getDataAsString('UTF-8');
};
// ---- Nạp Báo cáo KHSX Hưng Yên (anh Kỳ, 30/11/2026): tồn đơn còn phải SX, KH/TH từng ngày từ 01/11, mã BTP của từng mã TP ----
BANG_MOI.SX_TP_BTP = ['MA_HANG_TP','MA_BTP','NGUON'];
MOD_OF.SX_TP_BTP = 'sx'; if(TABLES.indexOf('SX_TP_BTP') < 0) TABLES.push('SX_TP_BTP');
SRV.napKhsx = function(fileId, thu){
  zAdmin_(); nangCap_();
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), kq = {thu:!!thu, ngay:d.ngay};
  var lock = thu ? null : lock_();
  try{
    var H = sxDoc_('DM_HANG'), co = {}; H.v.forEach(function(r){ co[String(r[0]).trim().toUpperCase()] = 1; });
    var ok = function(m){ return !!co[String(m).trim().toUpperCase()]; };
    var nm = d.nm === 'Bawin' ? 'Bawin' : 'Bali', pre = nm === 'Bawin' ? 'BW' : 'BL', tenNM = nm === 'Bawin' ? 'Bawin Long An' : 'Bali Hưng Yên'; kq.nm = nm;
    // File Tây Ninh (3/12/2026): mã TP để nguyên như file, quy về mã kho tại đây (TP4/TP3, hậu tố quy cách); mã không khớp thì thêm vào danh mục
    if(nm === 'Bawin'){
      var maH = {}; H.v.forEach(function(r){ maH[String(r[0]).trim().toUpperCase()] = String(r[0]).trim(); });
      var keys = Object.keys(maH), nho = {};
      var quy = function(code, ct){ var t = String(code || '').trim().toUpperCase(); if(!t) return ''; if(nho[t + '|' + ct] != null) return nho[t + '|' + ct];
        var kq1 = (function(){ if(maH[t]) return maH[t]; var t2 = t.replace(/^TP[34]?/, 'TP'), du = t2.slice(2), ds = ['TP4' + du, 'TP3' + du, t2];
          for(var i = 0; i < ds.length; i++) if(maH[ds[i]]) return maH[ds[i]];
          for(var k = 0; k < 2; k++){ var core = (k ? 'TP3' : 'TP4') + du;
            var cand = keys.filter(function(c){ return c.indexOf(core) === 0 && !/LOI$/.test(c) && /^[A-Z]\d+$/.test(c.slice(core.length)); });
            if(ct){ var c2 = cand.filter(function(c){ return /\d+$/.exec(c)[0] === String(Math.round(ct)); }); if(c2.length === 1) return maH[c2[0]]; }
            if(cand.length === 1) return maH[cand[0]]; }
          return ''; })();
        return (nho[t + '|' + ct] = kq1); };
      var ctOf = {}, moiM = {}; d.YC.forEach(function(o){ ctOf[String(o.MA_HANG_TP).trim().toUpperCase()] = o.CT || 0; });
      var doi = function(o){ var raw = String(o.MA_HANG_TP).trim().toUpperCase(), m = quy(raw, ctOf[raw] || 0); if(!m){ m = raw; moiM[raw] = o.TEN || moiM[raw] || raw; } o.MA_HANG_TP = m; };
      d.YC.forEach(doi); d.KHD.forEach(doi); d.BTP.forEach(doi);
      d.MOI = Object.keys(moiM).map(function(k){ return {MA_HANG:k, TEN:moiM[k]}; });
    }
    // 0. Mã trong file chưa có ở danh mục Kho: thêm vào DM_HANG (tên lấy từ file) để không bị bỏ sót
    kq.hangMoi = 0; var moiH = (d.MOI || []).filter(function(o){ return o.MA_HANG && !ok(o.MA_HANG); });
    if(moiH.length){ var hs0 = H.sh, hh0 = H.h;
      var addH = moiH.map(function(o){ var x = {MA_HANG:o.MA_HANG, TEN_HANG:o.TEN || o.MA_HANG, LOAI_HANG:'Thành phẩm', KHO_MAC_DINH:'TP', DVT:'Thùng', HANG_LOI:'Không', QUAN_LY_LO:'Không', DANG_DUNG:'Có', MA_GOC:o.MA_HANG}; return hh0.map(function(c){ return x[c] == null ? '' : String(x[c]); }); });
      kq.hangMoi = addH.length; kq.hangMoiMa = moiH.slice(0, 20).map(function(o){ return o.MA_HANG; });
      if(!thu){ var rg0 = hs0.getRange(hs0.getLastRow()+1, 1, addH.length, hh0.length); rg0.setNumberFormat('@'); rg0.setValues(addH); }
      moiH.forEach(function(o){ co[String(o.MA_HANG).trim().toUpperCase()] = 1; }); }
    // 1. Yêu cầu: thay các dòng Excel của Bali, giữ dòng Bawin và dòng Kinh doanh
    var Y = sxDoc_('SX_YEU_CAU'), iN = Y.h.indexOf('NGUON'), iM = Y.h.indexOf('NHA_MAY');
    var giuY = Y.v.filter(function(r){ return !(String(r[iN]) === 'Excel' && String(r[iM]) === nm); }), khongMa = {}, moiY = [];
    d.YC.forEach(function(o){ if(!ok(o.MA_HANG_TP)){ khongMa[o.MA_HANG_TP] = 1; return; }
      moiY.push(rowOut_(Y.h, {ID:'YC-' + pre + '-' + String(d.ngay).replace(/-/g, '').slice(2) + '-' + ('000' + (moiY.length + 1)).slice(-4), NHA_MAY:nm, NGAY:d.ngay, SO_YC:'Tồn đơn đến ' + String(d.ngay).slice(8) + '/' + String(d.ngay).slice(5, 7), KHACH:o.KHACH || '', MA_HANG_TP:o.MA_HANG_TP, SL_THUNG:o.SL_THUNG, SL_CAN:o.SL_CAN, NGAY_GIAO:'', TRANG_THAI:'Đang chạy', GHI_CHU:'Lấy từ cột "SX (tồn PL)" của Báo cáo KHSX ' + tenNM + ' ' + d.ngay, NGUON:'Excel'}, null)); });
    kq.ycCu = Y.v.length - giuY.length; kq.ycMoi = moiY.length;
    // 2. KH/TH từng ngày: ghi như số ghi tay; giữ số người dùng đã nhập trong app
    var T = sxDoc_('SX_KH_NGAY'), iNg = T.h.indexOf('NGUOI'), iId = 0, nguon = 'Excel KHSX';
    var iTN = T.h.indexOf('NHA_MAY'), cuaNM = function(r){ return String(r[iNg]) === nguon && String(r[iTN] || 'Bali') === nm; };
    var cuaApp = {}; T.v.forEach(function(r){ if(String(r[iNg]) !== nguon) cuaApp[String(r[iId])] = 1; });
    var giuT = T.v.filter(function(r){ return !cuaNM(r); }), moiT = [], boQua = 0, t = tkNow_();
    d.KHD.forEach(function(o){ if(!ok(o.MA_HANG_TP)){ khongMa[o.MA_HANG_TP] = 1; return; }
      var id = o.LOAI + '|' + nm + '|' + o.MA_HANG_TP + '|' + o.NGAY; if(cuaApp[id]){ boQua++; return; }
      moiT.push(rowOut_(T.h, {ID:id, NGAY:o.NGAY, NHA_MAY:nm, MA_HANG:o.MA_HANG_TP, LOAI:o.LOAI, SL:o.SL, NGAY_GOC:'', GHI_CHU:'Excel KHSX ' + tenNM + ' ' + d.ngay, NGUOI:nguon, LUC:t, LICH_SU:'[]'}, null)); });
    kq.khCu = T.v.length - giuT.length; kq.khMoi = moiT.length; kq.khApp = boQua;
    // 3. Mã BTP của từng mã TP
    var B = sxDoc_('SX_TP_BTP'), moiB = [], coB = {};
    d.BTP.forEach(function(o){ coB[o.MA_HANG_TP] = 1; });
    var giuB = B.v.filter(function(r){ return !coB[String(r[0])]; });
    d.BTP.forEach(function(o){ if(ok(o.MA_HANG_TP)) moiB.push(rowOut_(B.h, {MA_HANG_TP:o.MA_HANG_TP, MA_BTP:o.MA_BTP, NGUON:'Excel KHSX ' + d.ngay}, null)); });
    kq.btp = moiB.length; kq.khongMa = Object.keys(khongMa).length; kq.maThieu = Object.keys(khongMa).slice(0, 12);
    if(thu) return kq;
    sxGhi_(Y, giuY.concat(moiY)); sxGhi_(T, giuT.concat(moiT)); sxGhi_(B, giuB.concat(moiB)); bust_();
    try{ nkGhi_([{hd:'Nạp Báo cáo KHSX ' + tenNM, ph:'sx', bang:'Theo dõi kế hoạch', dt:String(d.ngay), mt:kq.ycMoi + ' yêu cầu, ' + kq.khMoi + ' ô KH/TH, ' + kq.btp + ' mã BTP'}]); }catch(e){}
    return kq;
  } finally { if(lock) lock.releaseLock(); }
};
// ===================== SỔ NHẬT KÝ CHUNG: đồng bộ theo chứng từ (Kế toán up hằng ngày) =====================
// Mỗi chứng từ có 1 dấu vân tay (HASH) tính từ các dòng định khoản. Mỗi lần up: chứng từ mới thì thêm, đã đổi thì thay, không còn trong file (trong cùng khoảng ngày) thì xoá, giống hệt thì giữ nguyên.
BANG_MOI.KT_NKC_CT = ['SO_CT','KY','NGAY_HT','HASH','SO_DONG','TONG_NO','LAN_TAI'];
BANG_MOI.KT_NKC_TH = ['ID','KY','TK_NO','TK_CO','MA_DOI_TUONG','TEN_DOI_TUONG','MA_KMCP','TEN_KMCP','SO_TIEN','SO_DONG'];
MOD_OF.KT_NKC_CT = 'kt'; MOD_OF.KT_NKC_TH = 'kt'; LAZY.push('KT_NKC_CT', 'KT_NKC_TH');
COT_THEM.KT_NKC = ['DG_CHUNG','MA_KMCP','TEN_KMCP','MA_NV'];
function nkcSh_(n){ var sh = ss_().getSheetByName(n); if(!sh) throw new Error('Chưa có bảng ' + n + '. Tải lại trang để hệ thống tự tạo.'); return sh; }
function nkcH_(sh){ return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]; }
function nkcDoc_(n){ var sh = nkcSh_(n), h = nkcH_(sh), lr = sh.getLastRow(); return {sh:sh, h:h, v: lr > 1 ? sh.getRange(2, 1, lr - 1, h.length).getValues() : []}; }
function nkcNgay_(x){ return x instanceof Date ? Utilities.formatDate(x, tz_(), 'yyyy-MM-dd') : String(x == null ? '' : x).slice(0, 10); }
function nkcRong_(sh, can){ var m = sh.getMaxRows(); if(m < can) sh.insertRowsAfter(m, can - m); }
// ghi lại toàn bộ bảng (sau khi lọc): cột chữ giữ dạng chữ, cột tiền là số
function nkcViet_(sh, h, v, cotSo){
  var lr = sh.getLastRow(); if(lr > 1) sh.getRange(2, 1, lr - 1, h.length).clearContent();
  if(!v.length) return;
  nkcRong_(sh, v.length + 2);
  var rg = sh.getRange(2, 1, v.length, h.length); rg.setNumberFormat('@');
  (cotSo || []).forEach(function(c){ var j = h.indexOf(c); if(j >= 0) sh.getRange(2, j + 1, v.length, 1).setNumberFormat('#,##0'); });
  rg.setValues(v);
}
function nkcSet_(a){ var o = {}; (a || []).forEach(function(x){ o[String(x)] = 1; }); return o; }

// Bước 1: so file vừa đọc với những gì đã có. ds = [[số CT, ngày hạch toán, hash, số dòng, tổng Nợ]]
SRV.nkcKiem = function(ds, tu, den){
  can_('KT_TON_KHO', 'Sửa'); nangCap_();
  var C = nkcDoc_('KT_NKC_CT'), iS = C.h.indexOf('SO_CT'), iN = C.h.indexOf('NGAY_HT'), iH = C.h.indexOf('HASH'), db = {}, file = {}, moi = [], doi = [], mat = [], giu = 0;
  C.v.forEach(function(r){ db[String(r[iS])] = {h: String(r[iH]), ht: nkcNgay_(r[iN])}; });
  (ds || []).forEach(function(d){ var so = String(d[0]); file[so] = 1; var x = db[so]; if(!x) moi.push(so); else if(x.h !== String(d[2])) doi.push(so); else giu++; });
  Object.keys(db).forEach(function(so){ if(!file[so] && db[so].ht >= tu && db[so].ht <= den) mat.push(so); });
  // dòng đã có trong sổ từ lần tải kiểu cũ (chưa có dấu vân tay): xoá để không bị trùng khi nạp lại
  var mo = [], sh = nkcSh_('KT_NKC'), lr = sh.getLastRow();
  if(lr > 1){ var h = nkcH_(sh), a = h.indexOf('SO_CT') + 1, b = h.indexOf('NGAY_HT') + 1;
    var cs = sh.getRange(2, a, lr - 1, 1).getValues(), cn = sh.getRange(2, b, lr - 1, 1).getValues(), vu = {};
    for(var i = 0; i < cs.length; i++){ var so2 = String(cs[i][0]); if(db[so2] || vu[so2]) continue; var ht = nkcNgay_(cn[i][0]); if(file[so2] || (ht >= tu && ht <= den)){ vu[so2] = 1; mo.push(so2); } } }
  return {moi: moi, doi: doi, mat: mat, giu: giu, mo: mo, trongSo: C.v.length};
};
// Bước 2: xoá các chứng từ đã đổi hoặc không còn
SRV.nkcXoa = function(soList){
  can_('KT_TON_KHO', 'Sửa'); nangCap_();
  var set = nkcSet_(soList), n = Object.keys(set).length; if(!n) return {xoa: 0};
  var lock = lock_();
  try{
    var sh = nkcSh_('KT_NKC'), lr = sh.getLastRow(), xoa = 0;
    if(lr > 1){
      var h = nkcH_(sh), iS = h.indexOf('SO_CT'), col = sh.getRange(2, iS + 1, lr - 1, 1).getValues(), dai = [], cur = null;
      for(var i = 0; i < col.length; i++){
        if(set[String(col[i][0])]){ xoa++; var row = i + 2; if(cur && cur[1] === row - 1) cur[1] = row; else { cur = [row, row]; dai.push(cur); } }
      }
      if(xoa){
        if(dai.length <= 150){ for(var k = dai.length - 1; k >= 0; k--) sh.deleteRows(dai[k][0], dai[k][1] - dai[k][0] + 1); }
        else { var D = nkcDoc_('KT_NKC'), keep = D.v.filter(function(r){ return !set[String(r[iS])]; }); nkcViet_(D.sh, D.h, keep, ['SO_TIEN','SL']); }
      }
    }
    var C = nkcDoc_('KT_NKC_CT'), jS = C.h.indexOf('SO_CT'), giu = C.v.filter(function(r){ return !set[String(r[jS])]; });
    if(giu.length !== C.v.length) nkcViet_(C.sh, C.h, giu, ['SO_DONG','TONG_NO']);
    bust_();
    return {xoa: xoa};
  } finally { lock.releaseLock(); }
};
// Bước 3: thêm dòng của chứng từ mới/đã đổi (gửi từng đợt, mỗi đợt gồm trọn các chứng từ). ct = [[số CT, kỳ, ngày HT, hash, số dòng, tổng Nợ]]
SRV.nkcThem = function(rows, ct, lan){
  can_('KT_TON_KHO', 'Sửa'); nangCap_();
  rows = rows || []; ct = ct || []; if(!rows.length && !ct.length) return {them: 0};
  var lock = lock_();
  try{
    var sh = nkcSh_('KT_NKC'), h = nkcH_(sh), lr = Math.max(sh.getLastRow(), 1);
    if(rows.length){
      nkcRong_(sh, lr + rows.length + 2);
      var arr = rows.map(function(o){ return h.map(function(c){ return o[c] == null ? '' : o[c]; }); });
      var rg = sh.getRange(lr + 1, 1, arr.length, h.length); rg.setNumberFormat('@');
      ['SO_TIEN','SL'].forEach(function(c){ var j = h.indexOf(c); if(j >= 0) sh.getRange(lr + 1, j + 1, arr.length, 1).setNumberFormat('#,##0'); });
      rg.setValues(arr);
    }
    if(ct.length){
      var s2 = nkcSh_('KT_NKC_CT'), h2 = nkcH_(s2), l2 = Math.max(s2.getLastRow(), 1);
      nkcRong_(s2, l2 + ct.length + 2);
      var a2 = ct.map(function(r){ return [String(r[0]), String(r[1]), String(r[2]), String(r[3]), +r[4] || 0, +r[5] || 0, lan || '']; });
      var r2 = s2.getRange(l2 + 1, 1, a2.length, h2.length); r2.setNumberFormat('@'); r2.setValues(a2);
    }
    return {them: rows.length};
  } finally { lock.releaseLock(); }
};
// Bước 4: gộp số liệu theo tháng, tài khoản, đối tượng, khoản mục (cho báo cáo) và ghi lịch sử
SRV.nkcChot = function(meta){
  var me = can_('KT_TON_KHO', 'Sửa'); nangCap_(); meta = meta || {};
  var lock = lock_();
  try{
    var C = nkcDoc_('KT_NKC_CT'), jS = C.h.indexOf('SO_CT'), seen = {}, ct = [];
    for(var i = C.v.length - 1; i >= 0; i--){ var so = String(C.v[i][jS]); if(seen[so]) continue; seen[so] = 1; ct.push(C.v[i]); }
    ct.reverse(); if(ct.length !== C.v.length) nkcViet_(C.sh, C.h, ct, ['SO_DONG','TONG_NO']);
    var D = nkcDoc_('KT_NKC'), h = D.h, ix = {}; ['KY','TK_NO','TK_CO','MA_DOI_TUONG','TEN_DOI_TUONG','MA_KMCP','TEN_KMCP','SO_TIEN'].forEach(function(c){ ix[c] = h.indexOf(c); });
    var g = {}, ord = [], tong = 0;
    D.v.forEach(function(r){
      var t = +r[ix.SO_TIEN] || 0; tong += t;
      var k = [r[ix.KY], r[ix.TK_NO], r[ix.TK_CO], r[ix.MA_DOI_TUONG], r[ix.MA_KMCP]].join('|'), o = g[k];
      if(!o){ o = g[k] = [String(r[ix.KY]), String(r[ix.TK_NO]), String(r[ix.TK_CO]), String(r[ix.MA_DOI_TUONG]), String(r[ix.TEN_DOI_TUONG]), String(r[ix.MA_KMCP]), String(r[ix.TEN_KMCP]), 0, 0]; ord.push(k); }
      o[7] += t; o[8]++;
    });
    var TH = nkcDoc_('KT_NKC_TH'), out = ord.map(function(k, n){ var o = g[k]; return [o[0] + '-' + ('00000' + (n + 1)).slice(-5), o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8]]; });
    nkcViet_(TH.sh, TH.h, out, ['SO_TIEN','SO_DONG']);
    var tz = tz_(), luc = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), lan = 'NKC-' + Utilities.formatDate(new Date(), tz, 'yyMMddHHmmss');
    var ky = (meta.tu || '').slice(0, 7) + (meta.den && meta.den.slice(0, 7) !== (meta.tu || '').slice(0, 7) ? ' → ' + meta.den.slice(0, 7) : '');
    var log = {ID: lan, LOAI: 'Sổ nhật ký chung', KY: ky, TU_NGAY: meta.tu || '', DEN_NGAY: meta.den || '', TEN_FILE: meta.file || '', SO_DONG: D.v.length, TONG_TIEN: tong, NGUOI_TAI: me.ten || me.email || '', LUC: luc, GHI_CHU: meta.gc || ''};
    var sl = nkcSh_('KT_SO_TAI'), H = nkcH_(sl), lr = sl.getLastRow();
    nkcRong_(sl, lr + 3); sl.getRange(lr + 1, 1, 1, H.length).setNumberFormat('@').setValues([H.map(function(c){ return log[c] == null ? '' : String(log[c]); })]);
    bust_();
    return {ok: true, dong: D.v.length, chungTu: ct.length, tong: tong, nhom: out.length, log: log};
  } finally { lock.releaseLock(); }
};
// Số liệu đã gộp cho báo cáo
SRV.nkcTongHop = function(){
  can_('KT_TON_KHO', 'Xem'); var t = nkcDoc_('KT_NKC_TH'); return {h: t.h, v: t.v};
};
// Tra chứng từ: lọc theo số CT, diễn giải, tài khoản, đối tượng, khoảng ngày. Tối đa 300 dòng
SRV.nkcTim = function(q){
  can_('KT_TON_KHO', 'Xem'); q = q || {};
  var D = nkcDoc_('KT_NKC'), h = D.h, g = function(r, c){ return r[h.indexOf(c)]; }, ts = String(q.text || '').toLowerCase().trim(), so = String(q.so || '').toLowerCase().trim(), tk = String(q.tk || '').trim(), dt = String(q.dt || '').toLowerCase().trim(), tu = q.tu || '', den = q.den || '9999', out = [], tong = 0, n = 0;
  for(var i = 0; i < D.v.length; i++){
    var r = D.v[i], ht = nkcNgay_(g(r, 'NGAY_HT'));
    if(ht < tu || ht > den) continue;
    if(so && String(g(r, 'SO_CT')).toLowerCase().indexOf(so) < 0) continue;
    if(tk && String(g(r, 'TK_NO')).indexOf(tk) !== 0 && String(g(r, 'TK_CO')).indexOf(tk) !== 0) continue;
    if(dt && (String(g(r, 'MA_DOI_TUONG')) + ' ' + String(g(r, 'TEN_DOI_TUONG'))).toLowerCase().indexOf(dt) < 0) continue;
    if(ts && (String(g(r, 'DIEN_GIAI')) + ' ' + String(g(r, 'DG_CHUNG'))).toLowerCase().indexOf(ts) < 0) continue;
    n++; tong += +g(r, 'SO_TIEN') || 0; if(out.length < 300) out.push(r);
  }
  return {h: h, v: out, tong: tong, n: n};
};
SCHEMA = 37;
// Nạp sổ nhật ký chung từ file đã chuẩn bị sẵn trên Drive (nén gzip), dùng cho lần nạp đầu để khỏi phải up file Excel lớn. Chạy lại được: chỉ làm phần còn thiếu.
SRV.napNkc = function(fileId){
  zAdmin_(); nangCap_();
  var blob = DriveApp.getFileById(fileId).getBlob(), txt = /gzip|octet/.test(String(blob.getContentType())) || /\.gz$/i.test(String(blob.getName())) ? Utilities.ungzip(blob).getDataAsString('UTF-8') : blob.getDataAsString('UTF-8');
  var d = JSON.parse(txt), h = d.h, P = SRV.nkcKiem(d.ds, d.tu, d.den), xoa = P.doi.concat(P.mat, P.mo);
  if(xoa.length) SRV.nkcXoa(xoa);
  var cap = nkcSet_(P.moi.concat(P.doi)), lan = 'NKC-NAP-' + Utilities.formatDate(new Date(), tz_(), 'yyMMddHHmmss'), pos = 0, rows = [], ct = [], xong = 0;
  var day = function(){ if(rows.length || ct.length){ SRV.nkcThem(rows, ct, lan); rows = []; ct = []; } };
  d.ds.forEach(function(x){
    var n = x[3], so = String(x[0]);
    if(cap[so]){
      for(var i = 0; i < n; i++){ var r = d.v[pos + i], o = {}; h.forEach(function(c, j){ o[c] = r[j]; }); o.LAN_TAI = lan; rows.push(o); }
      ct.push([so, String(x[1]).slice(0, 7), x[1], x[2], n, x[4]]); xong++;
      if(rows.length >= 4000) day();
    }
    pos += n;
  });
  day();
  var kq = SRV.nkcChot({file: d.file || 'nạp sẵn từ Drive', tu: d.tu, den: d.den, gc: 'Nạp lần đầu từ file chuẩn bị sẵn · mới ' + P.moi.length + ' · sửa ' + P.doi.length + ' · xoá ' + (P.mat.length + P.mo.length) + ' · giữ ' + P.giu});
  kq.moi = P.moi.length; kq.doi = P.doi.length; kq.mat = P.mat.length; kq.giu = P.giu; return kq;
};
// ---- Công nợ phải thu / phải trả: số dư theo từng đối tượng, up từ MISA "Tổng hợp công nợ" ----
BANG_MOI.KT_CONG_NO = ['ID','KY','LOAI','TK','MA_DOI_TUONG','TEN_DOI_TUONG','NO_DAU','CO_DAU','PS_NO','PS_CO','NO_CUOI','CO_CUOI','TU_NGAY','DEN_NGAY','LAN_TAI'];
MOD_OF.KT_CONG_NO = 'kt'; if(TABLES.indexOf('KT_CONG_NO') < 0) TABLES.push('KT_CONG_NO');
// loai: 'PT' phải thu, 'PTR' phải trả. Mỗi lần up thay số của (loại, kỳ)
SRV.taiCongNo = function(loai, ky, rows, meta){
  var me = can_('KT_TON_KHO', 'Sửa'); nangCap_(); meta = meta || {};
  if(loai !== 'PT' && loai !== 'PTR') throw new Error('Loại công nợ không hợp lệ.');
  if(!/^\d{4}-\d{2}$/.test(String(ky))) throw new Error('Kỳ không hợp lệ: ' + ky);
  rows = rows || []; if(!rows.length) throw new Error('File không có dòng công nợ nào.');
  var lock = lock_();
  try{
    var D = nkcDoc_('KT_CONG_NO'), iL = D.h.indexOf('LOAI'), iK = D.h.indexOf('KY'), lan = 'CN-' + loai + '-' + Utilities.formatDate(new Date(), tz_(), 'yyMMddHHmmss');
    var giu = D.v.filter(function(r){ return !(String(r[iL]) === loai && String(r[iK]) === ky); });
    var them = rows.map(function(o, i){ var r = {ID: ky + '-' + loai + '-' + ('0000' + (i + 1)).slice(-5), KY: ky, LOAI: loai, TU_NGAY: meta.tu || '', DEN_NGAY: meta.den || '', LAN_TAI: lan}; Object.keys(o).forEach(function(k){ r[k] = o[k]; }); return D.h.map(function(c){ return r[c] == null ? '' : r[c]; }); });
    nkcViet_(D.sh, D.h, giu.concat(them), ['NO_DAU','CO_DAU','PS_NO','PS_CO','NO_CUOI','CO_CUOI']);
    var tong = 0; rows.forEach(function(o){ tong += (+o.NO_CUOI || 0) - (+o.CO_CUOI || 0); });
    var luc = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'), log = {ID: lan, LOAI: loai === 'PT' ? 'Công nợ phải thu' : 'Công nợ phải trả', KY: ky, TU_NGAY: meta.tu || '', DEN_NGAY: meta.den || '', TEN_FILE: meta.file || '', SO_DONG: rows.length, TONG_TIEN: tong, NGUOI_TAI: me.ten || me.email || '', LUC: luc, GHI_CHU: ''};
    var sl = nkcSh_('KT_SO_TAI'), H = nkcH_(sl), lr = sl.getLastRow(); nkcRong_(sl, lr + 3);
    sl.getRange(lr + 1, 1, 1, H.length).setNumberFormat('@').setValues([H.map(function(c){ return log[c] == null ? '' : String(log[c]); })]);
    bust_();
    return {ok: true, n: rows.length, tong: tong};
  } finally { lock.releaseLock(); }
};
SCHEMA = 39;

// ===================== NGÂN SÁCH & P&L 2027 (phân hệ "Ngân sách", 02/12/2026) =====================
// Dữ liệu nằm ở file Google Sheet riêng "Baliogo - P&L và Ngân sách phòng ban 2027" (công thức tính sẵn ở đó).
// App đọc/ghi file đó thay người dùng, nên các phòng không cần quyền mở file: lương ở trang Định biên được giữ kín.
// Ai được làm gì: trang 03. DM ĐƠN VỊ, cột H (email Google hoặc mã nhân viên ERP, cách nhau dấu phẩy).
//   Dòng phòng: người đó nhập ngân sách của phòng. Dòng BGD hoặc dòng "Quản trị file": xem, điều chỉnh, duyệt mọi phòng.
//   Phòng NS: thêm quyền Định biên và lương. Phòng KT: thêm quyền nhập Thực tế kế toán. Vai trò Quản lý của ERP: toàn quyền.
// Không chèn cột trong trang phòng: app đọc theo vị trí cột (tháng m: NHẬP ở cột 6+4(m-1); năm từ cột 66; kỹ thuật 74-78).
var NGS_ID_MD = '1VPHiBn3XBzvSYtVorczjp5Racoh9K__E-XpD207EAiQ';
var NGS_T = {DV:'03. DM ĐƠN VỊ', GD:'04. GIẢ ĐỊNH', DB:'05. ĐỊNH BIÊN NHÂN SỰ', TT:'21. THỰC TẾ KẾ TOÁN', DH:'51. ĐIỀU HÀNH', BGD:'52. BGĐ ĐIỀU CHỈNH', NK:'90. NHẬT KÝ', DM:'02. DM KHOẢN MỤC'};
var NGS_BC = {pl:'31. P&L TỔNG HỢP', pk:'32. P&L 4 TẦNG KÊNH', nsp:'33. NS PHÒNG BAN', nsl:'34. NHÂN SỰ & LƯƠNG', xh:'35. XU HƯỚNG THÁNG'};
var NGS_R0 = 7, NGS_K0 = 12, NGS_P0 = 20, NGS_DB0 = 7, NGS_DBN = 150, NGS_TT0 = 6, NGS_TTN = 1505;
function ngsSS_(){ var id = ''; try{ id = String(hethong_().PL_SHEET_ID || ''); }catch(e){} return SpreadsheetApp.openById(id || NGS_ID_MD); }
function ngsTach_(s){ return String(s || '').split(/[,;\s]+/).map(function(x){ return x.trim().toLowerCase(); }).filter(String); }
function ngsQ_(ss){
  var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập. Tải lại trang để đăng nhập.');
  var sh = ss.getSheetByName(NGS_T.DV), v = sh.getRange(6, 1, 20, 8).getValues();
  var keys = [me.email, me.manv].filter(function(x){ return x; }).map(function(x){ return String(x).toLowerCase(); });
  var hit = function(c){ var t = ngsTach_(c); return keys.some(function(k){ return t.indexOf(k) >= 0; }); };
  var ds = [], ph = [], qt = false;
  v.forEach(function(r){
    if(r[2] === 'Phòng'){ ds.push({ma:String(r[0]), ten:String(r[1]), tab:String(r[5]), nguoi:String(r[6] || '')}); if(hit(r[7])) ph.push(String(r[0])); }
    else if(String(r[0]).indexOf('Quản trị file') === 0 && hit(r[7])) qt = true;
  });
  var bgd = !!me.admin || qt || ph.indexOf('BGD') >= 0;
  return {me:me, ds:ds, phong:bgd ? ds.map(function(p){ return p.ma; }) : ph, bgd:bgd, ns:bgd || ph.indexOf('NS') >= 0, kt:bgd || ph.indexOf('KT') >= 0};
}
function ngsCan_(q, ma){ if(q.phong.indexOf(ma) < 0) throw new Error('Tài khoản này chưa được gắn với phòng ' + ma + '. Nhờ BGĐ thêm email hoặc mã nhân viên vào trang 03. DM ĐƠN VỊ của file P&L.'); return q.ds.filter(function(p){ return p.ma === ma; })[0]; }
function ngsCanBGD_(q){ if(!q.bgd) throw new Error('Chỉ Ban Giám đốc và người quản trị file P&L dùng được chức năng này.'); }
function ngsN_(x){ var n = Number(x); return isFinite(n) ? n : 0; }
function ngsNK_(ss, q, viec, phong, ghi){
  var sh = ss.getSheetByName(NGS_T.NK);
  if(!sh){ sh = ss.insertSheet(NGS_T.NK); sh.appendRow(['Thời điểm', 'Người', 'Việc', 'Phòng', 'Ghi chú']); sh.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#2A1D17').setFontColor('#FFFFFF'); sh.setFrozenRows(1); }
  sh.appendRow([new Date(), (q.me.ten || '') + ' (' + (q.me.email || q.me.manv || '') + ')', viec, phong || '', ghi || '']);
}
function ngsKhoa_(ss){ var gd = ss.getSheetByName(NGS_T.GD), f = gd.createTextFinder('Tháng thực tế đã khóa').findNext(); return f ? {r:f.getRow(), n:ngsN_(gd.getRange(f.getRow(), 3).getValue())} : {r:0, n:0}; }
function ngsBgdRow_(ss, ma){ var sh = ss.getSheetByName(NGS_T.BGD), v = sh.getRange(NGS_P0, 1, 9, 1).getValues(); for(var i = 0; i < v.length; i++) if(String(v[i][0]) === ma) return NGS_P0 + i; return 0; }

// Mở phân hệ: quyền của người đang đăng nhập + danh sách phòng + kỳ xem
SRV.ngsMo = function(){
  var ss = ngsSS_(), q = ngsQ_(ss), dh = ss.getSheetByName(NGS_T.DH).getRange('C5:E5').getValues()[0];
  return {ten:q.me.ten || '', ds:q.ds.map(function(p){ return {ma:p.ma, ten:p.ten, nguoi:p.nguoi}; }), phong:q.phong, bgd:q.bgd, ns:q.ns, kt:q.kt,
    ky:[ngsN_(dh[0]) || 1, ngsN_(dh[2]) || 12], khoa:ngsKhoa_(ss).n, nam:ngsN_(ss.getSheetByName(NGS_T.GD).getRange('C5').getValue()) || 2027, url:q.bgd ? ss.getUrl() : ''};
};

// Trang ngân sách một phòng: các dòng khoản mục, số nhập 12 tháng, ngân sách, thực tế
function ngsDocPhong_(ss, p){
  var sh = ss.getSheetByName(p.tab), last = sh.getLastRow(), n = last - NGS_R0 + 1;
  var v = sh.getRange(NGS_R0, 1, n, 78).getValues(), f = sh.getRange(NGS_R0, 6, n, 1).getFormulas(), h2 = sh.getRange('A2:N2').getValues()[0];
  var rows = [];
  v.forEach(function(r, i){
    var loai = String(r[76] || ''), ten = String(r[1] || ''), ma = String(r[0] || '');
    if(!loai){ if(ma && !ten) rows.push({r:NGS_R0 + i, tieu:ma}); return; }
    if(loai === 'GT1') return;
    var o = {r:NGS_R0 + i, ma:ma, ten:ten.replace(/^\s+/, ''), cap:Math.floor((ten.length - ten.replace(/^\s+/, '').length) / 4), tc:String(r[2] || ''), kenh:String(r[3] || ''), cc:String(r[4] || ''), loai:loai,
      sua:(loai === 'LA' || loai === 'SL') && !f[i][0], nhap:[], ns:[], tt:[], nsY:ngsN_(r[65]), ttY:ngsN_(r[66]), dtt:r[68] === '' ? '' : ngsN_(r[68])};
    for(var m = 0; m < 12; m++){ var c = 5 + 4 * m; o.nhap.push(r[c] === '' ? '' : ngsN_(r[c])); o.ns.push(ngsN_(r[c + 1])); o.tt.push(ngsN_(r[c + 2])); }
    rows.push(o);
  });
  var b = ngsBgdRow_(ss, p.ma), bv = b ? ss.getSheetByName(NGS_T.BGD).getRange(b, 1, 1, 10).getValues()[0] : [];
  return {ma:p.ma, ten:p.ten, nguoi:p.nguoi, lap:String(h2[1] || ''), tt:String(h2[4] || 'Đang lập'), rows:rows,
    bgd:{lap:ngsN_(bv[2]), pct:ngsN_(bv[3]), sau:ngsN_(bv[5]), qd:String(bv[7] || 'Chờ xem'), luc:bv[8] ? Utilities.formatDate(new Date(bv[8]), tz_(), 'dd/MM/yyyy HH:mm') : '', yk:String(bv[9] || '')}};
}
SRV.ngsPhong = function(ma){ var ss = ngsSS_(), q = ngsQ_(ss); return ngsDocPhong_(ss, ngsCan_(q, ma)); };
// Lưu một hoặc nhiều dòng: L = [{r, ma, nhap:[12 số], cc}]. Biến phí gửi dạng tỷ lệ (2% = 0.02).
SRV.ngsLuu = function(ma, L){
  var ss = ngsSS_(), q = ngsQ_(ss), p = ngsCan_(q, ma), sh = ss.getSheetByName(p.tab);
  var tt = String(sh.getRange('E2').getValue() || ''), b = ngsBgdRow_(ss, ma), qd = b ? String(ss.getSheetByName(NGS_T.BGD).getRange(b, 8).getValue()) : '';
  if(!q.bgd && tt === 'Đã gửi BGĐ') throw new Error('Kế hoạch đã gửi BGĐ nên đang khóa. Bấm "Rút về để sửa" rồi sửa tiếp.');
  if(!q.bgd && qd === 'Duyệt') throw new Error('BGĐ đã duyệt kế hoạch này. Muốn sửa, nhờ BGĐ chuyển về "Trả lại sửa".');
  var lock = lock_();
  try{
    (L || []).forEach(function(x){
      var r = Number(x.r); if(!(r >= NGS_R0)) throw new Error('Dòng không hợp lệ.');
      var chk = sh.getRange(r, 1).getValue(), loai = sh.getRange(r, 77).getValue(), fo = sh.getRange(r, 6).getFormula();
      if(String(chk) !== String(x.ma || '') || (loai !== 'LA' && loai !== 'SL') || fo) throw new Error('Dòng ' + x.ma + ' không nhập được (có thể file vừa đổi bố cục). Tải lại trang rồi thử lại.');
      for(var m = 0; m < 12; m++){ var val = x.nhap && x.nhap[m]; sh.getRange(r, 6 + 4 * m).setValue(val === '' || val == null ? 0 : ngsN_(val)); }
      if(x.cc != null) sh.getRange(r, 5).setValue(String(x.cc).slice(0, 500));
    });
    if(!String(sh.getRange('B2').getValue() || '')) sh.getRange('B2').setValue(q.me.ten || q.me.email || q.me.manv);
    ngsNK_(ss, q, 'Sửa ngân sách', ma, (L || []).map(function(x){ return x.ma; }).join(', '));
  } finally { lock.releaseLock(); }
  SpreadsheetApp.flush();
  return ngsDocPhong_(ss, p);
};
// Gửi kế hoạch lên BGĐ (rut = true: rút về để sửa)
SRV.ngsGui = function(ma, rut){
  var ss = ngsSS_(), q = ngsQ_(ss), p = ngsCan_(q, ma), sh = ss.getSheetByName(p.tab), b = ngsBgdRow_(ss, ma), bg = ss.getSheetByName(NGS_T.BGD);
  if(rut && b && String(bg.getRange(b, 8).getValue()) === 'Duyệt' && !q.bgd) throw new Error('BGĐ đã duyệt, không rút về được. Nhờ BGĐ chuyển "Trả lại sửa".');
  sh.getRange('E2').setValue(rut ? 'Đang lập' : 'Đã gửi BGĐ');
  if(b && !rut){ bg.getRange(b, 8).setValue('Chờ xem'); bg.getRange(b, 9).setValue(new Date()); }
  ngsNK_(ss, q, rut ? 'Rút kế hoạch về sửa' : 'Gửi kế hoạch lên BGĐ', ma, '');
  SpreadsheetApp.flush();
  return ngsDocPhong_(ss, p);
};

// Định biên và lương (chỉ HCNS, BGĐ, quản trị)
var NGS_DB_COT = ['phong','bp','vt','loai','kenh','co','luong','ot','an','bh'];
function ngsDocDB_(ss){
  var sh = ss.getSheetByName(NGS_T.DB), v = sh.getRange(NGS_DB0, 1, NGS_DBN - NGS_DB0 + 1, 28).getValues(), out = [], trong = 0;
  v.forEach(function(r, i){
    if(!String(r[0] || '')){ trong++; return; }
    var o = {r:NGS_DB0 + i, tn:ngsN_(r[10]), db:r.slice(11, 23).map(ngsN_), bq:ngsN_(r[23]), ql:ngsN_(r[24]), bhn:ngsN_(r[25]), tong:ngsN_(r[26]), ghi:String(r[27] || '')};
    NGS_DB_COT.forEach(function(k, j){ o[k] = j >= 5 ? ngsN_(r[j]) : String(r[j] || ''); });
    out.push(o);
  });
  return {rows:out, trong:trong};
}
SRV.ngsDB = function(){ var ss = ngsSS_(), q = ngsQ_(ss); if(!q.ns) throw new Error('Định biên và lương chỉ HCNS, BGĐ xem được.'); return ngsDocDB_(ss); };
SRV.ngsDBLuu = function(o, xoa){
  var ss = ngsSS_(), q = ngsQ_(ss); if(!q.ns) throw new Error('Chỉ HCNS, BGĐ sửa được định biên.');
  var sh = ss.getSheetByName(NGS_T.DB), lock = lock_(), r = Number(o.r) || 0;
  try{
    if(!r){ var a = sh.getRange(NGS_DB0, 1, NGS_DBN - NGS_DB0 + 1, 1).getValues(); for(var i = 0; i < a.length; i++) if(!String(a[i][0] || '')){ r = NGS_DB0 + i; break; } if(!r) throw new Error('Bảng định biên đã đủ ' + (NGS_DBN - NGS_DB0 + 1) + ' dòng.'); }
    if(r < NGS_DB0 || r > NGS_DBN) throw new Error('Dòng không hợp lệ.');
    if(xoa){ sh.getRange(r, 1, 1, 10).clearContent(); sh.getRange(r, 12, 1, 12).clearContent(); sh.getRange(r, 28).clearContent(); }
    else {
      if(!o.phong || !o.vt) throw new Error('Cần chọn phòng và ghi tên vị trí.');
      sh.getRange(r, 1, 1, 10).setValues([NGS_DB_COT.map(function(k, j){ return j >= 5 ? ngsN_(o[k]) : String(o[k] || ''); })]);
      sh.getRange(r, 12, 1, 12).setValues([(o.db || []).slice(0, 12).concat([0,0,0,0,0,0,0,0,0,0,0,0]).slice(0, 12).map(ngsN_)]);
      sh.getRange(r, 28).setValue(String(o.ghi || ''));
    }
    ngsNK_(ss, q, xoa ? 'Xoá vị trí định biên' : 'Sửa định biên', o.phong || '', o.vt || '');
  } finally { lock.releaseLock(); }
  SpreadsheetApp.flush();
  return ngsDocDB_(ss);
};

// Thực tế kế toán (bảng dọc trang 21)
function ngsDocTT_(ss){
  var sh = ss.getSheetByName(NGS_T.TT), v = sh.getRange(NGS_TT0, 1, NGS_TTN - NGS_TT0 + 1, 12).getValues(), out = [], trong = 0;
  v.forEach(function(r, i){ if(r[0] === '' && r[1] === ''){ trong++; return; }
    out.push({r:NGS_TT0 + i, th:ngsN_(r[0]), ma:String(r[1] || ''), ten:String(r[2] || ''), ph:String(r[3] || ''), kenh:String(r[4] || ''), tien:ngsN_(r[5]), dg:String(r[6] || ''), ct:String(r[7] || ''), nhom:String(r[8] || '')}); });
  return {rows:out, trong:trong, khoa:ngsKhoa_(ss).n};
}
SRV.ngsTT = function(){
  var ss = ngsSS_(), q = ngsQ_(ss); if(!q.kt) throw new Error('Số thực tế chỉ Kế toán, BGĐ nhập được.');
  var d = ngsDocTT_(ss), dm = ss.getSheetByName(NGS_T.DM), n = dm.getLastRow() - 5;
  d.dm = n > 0 ? dm.getRange(6, 1, n, 7).getValues().filter(function(r){ return r[0]; }).map(function(r){ return [String(r[0]), String(r[1]), String(r[2]), String(r[3]), String(r[5])]; }) : [];
  return d;
};
// L = [{r (0 = dòng mới), th, ma, ph, kenh, tien, dg, ct}]; xoa = true thì xoá các dòng r
SRV.ngsTTLuu = function(L, xoa){
  var ss = ngsSS_(), q = ngsQ_(ss); if(!q.kt) throw new Error('Chỉ Kế toán, BGĐ sửa được số thực tế.');
  var sh = ss.getSheetByName(NGS_T.TT), khoa = ngsKhoa_(ss).n, lock = lock_();
  try{
    var cur = sh.getRange(NGS_TT0, 1, NGS_TTN - NGS_TT0 + 1, 2).getValues(), free = [];
    cur.forEach(function(r, i){ if(r[0] === '' && r[1] === '') free.push(NGS_TT0 + i); });
    (L || []).forEach(function(x){
      var r = Number(x.r) || 0;
      if(r){ if(r < NGS_TT0 || r > NGS_TTN) throw new Error('Dòng không hợp lệ.'); var cu = ngsN_(cur[r - NGS_TT0][0]); if(cu && cu <= khoa && !q.bgd) throw new Error('Tháng ' + cu + ' đã khóa sổ, không sửa được.'); }
      if(xoa){ if(r){ sh.getRange(r, 1, 1, 2).clearContent(); sh.getRange(r, 4, 1, 5).clearContent(); } return; }
      var th = Math.round(ngsN_(x.th)); if(th < 1 || th > 12) throw new Error('Tháng phải từ 1 đến 12.');
      if(th <= khoa && !q.bgd) throw new Error('Tháng ' + th + ' đã khóa sổ, không nhập thêm được.');
      if(!x.ma) throw new Error('Thiếu mã khoản mục.'); if(!x.ph) throw new Error('Thiếu phòng chịu chi phí (khoản ' + x.ma + ').');
      if(!r){ r = free.shift(); if(!r) throw new Error('Trang thực tế đã đầy ' + (NGS_TTN - NGS_TT0 + 1) + ' dòng.'); }
      sh.getRange(r, 1, 1, 2).setValues([[th, String(x.ma).trim().toUpperCase()]]);
      sh.getRange(r, 4, 1, 5).setValues([[String(x.ph || '').toUpperCase(), String(x.kenh || '').toUpperCase(), ngsN_(x.tien), String(x.dg || ''), String(x.ct || '')]]);
    });
    ngsNK_(ss, q, xoa ? 'Xoá số thực tế' : 'Nhập số thực tế', 'KT', (L || []).length + ' dòng');
  } finally { lock.releaseLock(); }
  SpreadsheetApp.flush();
  return ngsDocTT_(ss);
};
SRV.ngsKhoaThang = function(n){
  var ss = ngsSS_(), q = ngsQ_(ss); if(!q.kt) throw new Error('Chỉ Kế toán, BGĐ khóa sổ được.');
  n = Math.round(ngsN_(n)); if(n < 0 || n > 12) throw new Error('Tháng khóa từ 0 đến 12.');
  var k = ngsKhoa_(ss); if(!q.bgd && n < k.n) throw new Error('Mở khóa tháng đã khóa cần BGĐ làm.');
  ss.getSheetByName(NGS_T.GD).getRange(k.r, 3).setValue(n); ngsNK_(ss, q, 'Khóa số thực tế', 'KT', 'đến tháng ' + n);
  return {khoa:n};
};

// BGĐ: tổng quan, điều chỉnh, duyệt, báo cáo
SRV.ngsBGD = function(){
  var ss = ngsSS_(), q = ngsQ_(ss); ngsCanBGD_(q);
  var dh = ss.getSheetByName(NGS_T.DH), bg = ss.getSheetByName(NGS_T.BGD);
  var d = dh.getRange(1, 1, Math.min(dh.getLastRow(), 60), 12).getValues();
  var b = bg.getRange(1, 1, 30, 10).getValues();
  var fmt = function(x){ return x ? Utilities.formatDate(new Date(x), tz_(), 'dd/MM/yyyy HH:mm') : ''; };
  return {dh:d, ky:[ngsN_(d[4][2]) || 1, ngsN_(d[4][4]) || 12],
    muc:{dt:ngsN_(b[4][2]), ln:ngsN_(b[5][2]), dtKH:ngsN_(b[6][2]), lnKH:ngsN_(b[7][2])},
    kenh:b.slice(NGS_K0 - 1, NGS_K0 + 3).map(function(r){ return {ma:String(r[0]), ten:String(r[1]), lap:ngsN_(r[2]), pct:ngsN_(r[3]), sau:ngsN_(r[5]), t2:ngsN_(r[6]), bien:r[7] === '' ? '' : ngsN_(r[7]), yk:String(r[9] || '')}; }),
    phong:b.slice(NGS_P0 - 1, NGS_P0 + 8).map(function(r){ return {ma:String(r[0]), ten:String(r[1]), lap:ngsN_(r[2]), pct:ngsN_(r[3]), sau:ngsN_(r[5]), tt:String(r[6] || ''), qd:String(r[7] || 'Chờ xem'), luc:fmt(r[8]), yk:String(r[9] || '')}; }),
    khoa:ngsKhoa_(ss).n, url:ss.getUrl()};
};
// o = {ky:[tu,den], muc:{dt, ln}, kenh:{DA:0.1}, ykKenh:{DA:''}, phong:{KD:-0.05}}
SRV.ngsDieuChinh = function(o){
  var ss = ngsSS_(), q = ngsQ_(ss); ngsCanBGD_(q); o = o || {};
  var dh = ss.getSheetByName(NGS_T.DH), bg = ss.getSheetByName(NGS_T.BGD), lock = lock_(), ghi = [];
  try{
    if(o.ky){ var tu = Math.round(ngsN_(o.ky[0])), den = Math.round(ngsN_(o.ky[1])); if(tu < 1 || den > 12 || tu > den) throw new Error('Kỳ xem không hợp lệ.'); dh.getRange('C5').setValue(tu); dh.getRange('E5').setValue(den); ghi.push('kỳ ' + tu + '-' + den); }
    if(o.muc){ if(o.muc.dt != null) bg.getRange('C5').setValue(ngsN_(o.muc.dt)); if(o.muc.ln != null) bg.getRange('C6').setValue(ngsN_(o.muc.ln)); ghi.push('mục tiêu'); }
    var ma = bg.getRange(1, 1, 30, 1).getValues().map(function(r){ return String(r[0]); });
    var dat = function(map, c, tu, den, ten){ Object.keys(map || {}).forEach(function(k){ var i = ma.indexOf(k, tu - 1); if(i < 0 || i > den - 1) return; bg.getRange(i + 1, c).setValue(c === 4 ? Math.max(-1, Math.min(5, ngsN_(map[k]))) : String(map[k] || '')); ghi.push(ten + ' ' + k); }); };
    dat(o.kenh, 4, NGS_K0, NGS_K0 + 3, '% kênh'); dat(o.ykKenh, 10, NGS_K0, NGS_K0 + 3, 'ý kiến kênh'); dat(o.phong, 4, NGS_P0, NGS_P0 + 8, '% phòng');
    ngsNK_(ss, q, 'BGĐ điều chỉnh', '', ghi.join(', '));
  } finally { lock.releaseLock(); }
  SpreadsheetApp.flush();
  return SRV.ngsBGD();
};
SRV.ngsDuyet = function(ma, qd, yk){
  var ss = ngsSS_(), q = ngsQ_(ss); ngsCanBGD_(q);
  if(['Duyệt', 'Trả lại sửa', 'Chờ xem'].indexOf(qd) < 0) throw new Error('Quyết định không hợp lệ.');
  var b = ngsBgdRow_(ss, ma); if(!b) throw new Error('Không thấy phòng ' + ma + '.');
  var bg = ss.getSheetByName(NGS_T.BGD); bg.getRange(b, 8, 1, 3).setValues([[qd, new Date(), String(yk || '')]]);
  var p = q.ds.filter(function(x){ return x.ma === ma; })[0];
  if(p && qd === 'Trả lại sửa') ss.getSheetByName(p.tab).getRange('E2').setValue('Đang lập');
  ngsNK_(ss, q, 'BGĐ ' + qd, ma, yk || '');
  SpreadsheetApp.flush();
  return SRV.ngsBGD();
};
SRV.ngsBaoCao = function(k){
  var ss = ngsSS_(), q = ngsQ_(ss); ngsCanBGD_(q);
  var sh = ss.getSheetByName(NGS_BC[k]); if(!sh) throw new Error('Không thấy báo cáo.');
  var nr = Math.min(sh.getLastRow(), 220), nc = Math.min(sh.getLastColumn(), 40), rg = sh.getRange(1, 1, nr, nc);
  return {ten:NGS_BC[k], v:rg.getDisplayValues(), bg:rg.getBackgrounds(), w:rg.getFontWeights()};
};
// ghi nhật ký ERP (không ghi số tiền)
(function(){ var NL = {
  ngsLuu: function(a){ return {hd:'Sửa', bang:'Ngân sách phòng', ph:'ngs', dt:a[0], mt:(a[1] || []).length + ' khoản'}; },
  ngsGui: function(a){ return {hd:a[1] ? 'Rút về sửa' : 'Gửi BGĐ', bang:'Ngân sách phòng', ph:'ngs', dt:a[0]}; },
  ngsDBLuu: function(a){ var o = a[0] || {}; return {hd:a[1] ? 'Xoá' : (o.r ? 'Sửa' : 'Thêm'), bang:'Định biên nhân sự', ph:'ngs', dt:[o.phong, o.vt].filter(String).join(' · ')}; },
  ngsTTLuu: function(a){ return {hd:a[1] ? 'Xoá' : 'Nhập', bang:'Thực tế kế toán (P&L)', ph:'ngs', dt:(a[0] || []).length + ' dòng'}; },
  ngsKhoaThang: function(a){ return {hd:'Khóa sổ', bang:'Thực tế kế toán (P&L)', ph:'ngs', dt:'đến tháng ' + a[0]}; },
  ngsDieuChinh: function(){ return {hd:'Điều chỉnh', bang:'BGĐ điều chỉnh', ph:'ngs'}; },
  ngsDuyet: function(a){ return {hd:a[1], bang:'Ngân sách phòng', ph:'ngs', dt:a[0]}; }
}; Object.keys(NL).forEach(function(n){ var f = SRV[n]; SRV[n] = function(){ var a = Array.prototype.slice.call(arguments), r = f.apply(null, a); try{ nkGhi_([NL[n](a, r)]); }catch(e){ console.log('nhat ky: ' + e); } return r; }; }); })();

// ===================== LƯƠNG: nạp bảng lương, chấm công, tăng ca các tháng từ file Excel của HCNS =====================
// d = JSON trên Drive: {BANG_LUONG, CO_CAU_LUONG, CHAM_CONG, TANG_CA:{h,v}, NHAN_VIEN_MOI:[[ma,ten,bo_phan]]}. Ghi đè đúng các dòng cùng ID (KY-MA_NV); dòng khác giữ nguyên.
// thu = true: chỉ xem trước.
SRV.napLuong = function(fileId, thu){
  zAdmin_(); nangCap_();
  var d = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString('UTF-8')), ss = ss_(), tz = tz_(), kq = {thu:!!thu, bang:{}, ky:[]};
  var S = function(c){ return c instanceof Date ? Utilities.formatDate(c, tz, 'yyyy-MM') : c; };
  var TB = ['BANG_LUONG','CO_CAU_LUONG','CHAM_CONG','TANG_CA'];
  var lock = thu ? null : lock_();
  try{
    var ky = {}; d.BANG_LUONG.v.forEach(function(r){ ky[r[1]] = 1; }); kq.ky = Object.keys(ky).sort();
    var T = {};
    TB.forEach(function(n){
      var sh = ss.getSheetByName(n); if(!sh) throw new Error('Thiếu bảng ' + n);
      var v = sh.getDataRange().getValues(), h = v[0], rows = v.slice(1).filter(function(r){ return r.join('') !== ''; });
      var iI = h.indexOf('ID'), iK = h.indexOf('KY'), iM = h.indexOf('MA_NV');
      var moiId = {}; d[n].v.forEach(function(r){ moiId[r[0]] = 1; });
      var gd = 0, gi = 0, chotApp = 0;
      rows.forEach(function(r){ var k = String(S(r[iK])).slice(0,7); if(!ky[k]) return; if(moiId[String(r[iI])]) gd++; else gi++;
        if(n === 'BANG_LUONG' && String(r[h.indexOf('NGUON')]).indexOf('Excel') !== 0 && String(r[h.indexOf('TRANG_THAI')]) === 'Đã chốt') chotApp++; });
      kq.bang[n] = {moi:d[n].v.length, ghiDe:gd, giu:gi, chotTrongApp:chotApp};
      T[n] = {sh:sh, h:h, rows:rows, iI:iI, iK:iK, iM:iM, moiId:moiId};
    });
    // nhân viên chưa có trong hồ sơ
    var NV = ss.getSheetByName('NHAN_VIEN'), nvv = NV.getDataRange().getValues(), nvh = nvv[0], coNV = {};
    nvv.slice(1).forEach(function(r){ coNV[String(r[0]).trim()] = 1; });
    var thieu = {}; TB.forEach(function(n){ d[n].v.forEach(function(r){ var m = String(r[2]); if(!coNV[m]) thieu[m] = 1; }); });
    var moiNV = (d.NHAN_VIEN_MOI || []).filter(function(r){ return thieu[String(r[0])]; });
    var khong = Object.keys(thieu).filter(function(m){ return !moiNV.some(function(r){ return String(r[0]) === m; }); });
    kq.nvMoi = moiNV.map(function(r){ return r[0] + ' ' + r[1]; }); kq.nvThieu = khong;
    if(thu) return kq;
    // ghi
    var hang = function(h, src, o){ return h.map(function(c){ var j = src.indexOf(c); return j < 0 ? '' : (o[j] == null ? '' : o[j]); }); };
    TB.forEach(function(n){
      var t = T[n], h = t.h, src = d[n].h, moi = d[n].v.map(function(o){ return hang(h, src, o); });
      if(n === 'CO_CAU_LUONG'){ // thừa hưởng cách tính, đơn giá OT, tỷ lệ BH từ dòng trước đó của cùng người
        var CP = ['CACH_TINH','GIA_OT_THUONG','GIA_OT_CN','GIA_OT_LE','GIA_OT_DEM','TY_LE_BH','CC_KIEU'], gan = {};
        var tatca = t.rows.map(function(r){ return {k:String(S(r[t.iK])).slice(0,7), m:String(r[t.iM]), r:r}; });
        moi.forEach(function(r){ var k = String(r[t.iK]), m = String(r[t.iM]); var tr = null;
          tatca.forEach(function(x){ if(x.m === m && x.k < k && (!tr || x.k > tr.k)) tr = x; });
          if(tr) CP.forEach(function(c){ var a = h.indexOf(c); if(a >= 0 && (r[a] === '' || r[a] == null)) r[a] = tr.r[a]; }); });
      }
      var giu = t.rows.filter(function(r){ return !t.moiId[String(r[t.iI])]; });
      var all = giu.concat(moi), sh = t.sh;
      if(sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).clearContent();
      if(sh.getMaxRows() < all.length + 50) sh.insertRowsAfter(sh.getMaxRows(), all.length + 50 - sh.getMaxRows());
      h.forEach(function(c, j){ if(/^(ID|KY|MA_NV|D\d\d)$/.test(c)) sh.getRange(2, j+1, all.length, 1).setNumberFormat('@'); });
      sh.getRange(2, 1, all.length, h.length).setValues(all.map(function(r){ return r.map(function(c){ c = S(c); return c == null ? '' : c; }); }));
    });
    moiNV.forEach(function(r){ var o = nvh.map(function(c){ return c === 'MA_NV' ? String(r[0]) : c === 'HO_TEN' ? r[1] : c === 'BO_PHAN' ? r[2] : c === 'TRANG_THAI' ? 'Đã nghỉ' : ''; });
      var rg = NV.getRange(NV.getLastRow()+1, 1, 1, nvh.length); rg.setNumberFormat('@'); rg.setValues([o]); });
    bust_();
    return kq;
  } finally { if(lock) lock.releaseLock(); }
};

// ================= GẮN PHỤ LỤC (09/12/2026) =================
// Kinh doanh chưa nhập đủ phụ lục lên ERP nên Kho phải ghi số phụ lục khi xuất bán, Sản xuất ghi số phụ lục khi lên lệnh.
COT_THEM.LSX_TP = (COT_THEM.LSX_TP || []).concat(['SO_PL']);
COT_THEM.DON_BAN = (COT_THEM.DON_BAN || []).concat(['PL_DINH_KEM']); // 10/12: đơn bán nhanh phải ghi số phụ lục đính kèm

// 14/12: lập đơn bán (PO bán hàng) mới bắt buộc gắn số phụ lục
(function(){ var f = SRV.luuNhom; SRV.luuNhom = function(table, so, objs){
  if(table === 'DON_BAN' && objs && objs.length){
    var T = read_('DON_BAN', tz_()), j = T.h.indexOf('SO_DON'), moi = !T.v.some(function(r){ return String(r[j]) === String(so); });
    if(DB_PL_BAT_BUOC_ && moi && !objs.some(function(o){ return String(o.SO_PL || o.PL_DINH_KEM || '').trim(); })) throw new Error('Đơn bán mới phải gắn số phụ lục (vd PL09). Nhập số phụ lục rồi lưu lại.');
  }
  return f(table, so, objs);
}; })();
var XUAT_BAN_CHI_KHO_ = true;
SCHEMA = 41;
(function(){ var f = SRV.savePhieu; SRV.savePhieu = function(p){
  if(XUAT_BAN_CHI_KHO_ && p && p.loainv === 'XUAT_BAN'){ var m1_ = meNow_(); if(!(m1_.admin || m1_.vaitro === 'Thủ kho')) throw new Error('Phiếu xuất bán do Kho lập. Kinh doanh chỉ lên đơn bán, Thủ kho sẽ lập phiếu xuất khi giao hàng.'); }
  if(p && p.loainv === 'XUAT_BAN' && String(p.ghichu || '').indexOf('[Không theo phụ lục]') === 0 && !(can_('PHIEU', 'Sửa').admin || meNow_().vaitro === 'Thủ kho')) throw new Error('Chỉ quản trị viên và thủ kho được xuất bán không theo phụ lục. Hãy chọn phụ lục hoặc đơn bán cho phiếu xuất.');
  if(p && p.loainv === 'XUAT_BAN' && !String(p.ct || '').trim() && String(p.ghichu || '').indexOf('[Không theo phụ lục]') !== 0)
    throw new Error('Phiếu xuất bán phải ghi số phụ lục. Chọn phụ lục trong danh sách hoặc gõ số phụ lục (vd PL09). Hàng mẫu, hàng tặng: tích ô "Xuất không theo phụ lục" và ghi lý do. Nếu không thấy ô này, bấm Ctrl+F5 để tải lại trang.');
  var ps = (p && p.loainv === 'XUAT_BAN') ? psTinh_(p) : [];
  if(ps.length){ var thieu_ = psThieuDuyet_(ps); if(thieu_.length) throw new Error('Phiếu có hàng xuất vượt phụ lục chưa được Kinh doanh duyệt: ' + thieu_.join(', ') + '. Bấm "Xin Kinh doanh duyệt xuất thêm", chờ Kinh doanh duyệt rồi mới lưu phiếu.'); }
  var r = f(p);
  if(ps.length){ try{ psGhi_(p, ps, r); }catch(e){ r.psLoi = String(e.message || e); } }
  return r;
}; })();
// ================= HÀNG PHÁT SINH KHI XUẤT BÁN (14/12/2026): xuất vượt phụ lục/đơn bán thì ghi nhận thành dòng phát sinh gắn đơn gốc, Kinh doanh xác nhận giá sau =================
Object.assign(BANG_MOI, {
  PS_XUAT: ['ID','SO_DON','MA_HANG','SL_PS','LY_DO','SO_PHIEU','NGAY','NGUOI_TAO','TRANG_THAI','DON_GIA','NGUOI_XN','NGAY_XN','GHI_CHU_KD']
});
MOD_OF.PS_XUAT = 'admin'; if(TABLES.indexOf('PS_XUAT') < 0) TABLES.push('PS_XUAT'); if(LUON_GUI.indexOf('PS_XUAT') < 0) LUON_GUI.push('PS_XUAT');
COT_GIA.ban.PS_XUAT = ['DON_GIA'];
COT_THEM.PHIEU = (COT_THEM.PHIEU || []).concat(['NHA_MAY']); COT_THEM.TON_DAU = (COT_THEM.TON_DAU || []).concat(['NHA_MAY']); // 14/12: tồn theo từng nhà máy (trống = Bali)
COT_THEM.NHAN_VIEN = (COT_THEM.NHAN_VIEN || []).concat(['NHA_MAY']); // 14/12: nhân viên thuộc nhà máy Bali hoặc Bawin (trống = Bali)
COT_THEM.NGUOI_DUNG = (COT_THEM.NGUOI_DUNG || []).concat(['NHA_MAY']); // 14/12: người dùng chỉ thuộc 1 nhà máy (trống = cả hai)
(function(){ var f = SRV.savePhieu; SRV.savePhieu = function(p){ var me = meNow_(); if(me && me.nm && p){ if(p.nm && p.nm !== me.nm) throw new Error('Tài khoản này chỉ được lập phiếu cho nhà máy ' + me.nm + '.'); p.nm = me.nm; } return f.apply(this, arguments); }; })();
var SX_PL_BAT_BUOC_ = true; // Sản xuất lên bồn mới bắt buộc phụ lục
var DB_PL_BAT_BUOC_ = false; // 15/12: anh Kỳ tạm bỏ bắt buộc phụ lục khi Kinh doanh lên đơn bán; đặt true để bật lại
SCHEMA = 47;
function psTinh_(p){ // gom dòng theo phụ lục của từng dòng (SO_PO), dòng không ghi thì theo phụ lục đầu phiếu
  var g = {}, ord = []; (p.lines || []).forEach(function(l){ var k = String(l.po || p.ct || '').trim().toUpperCase(); if(!k) return; if(!g[k]){ g[k] = []; ord.push(k); } g[k].push(l); });
  var out = []; ord.forEach(function(k){ psTinh1_({ct:k, lines:g[k], ngay:p.ngay}).forEach(function(x){ x.ct = k; out.push(x); }); }); return out;
}
function psTinh1_(p){
  var ct = String(p.ct || '').trim().toUpperCase(); if(!ct) return [];
  var tz = tz_(), db = read_('DON_BAN', tz), D = db.h, iS = D.indexOf('SO_DON'), iM = D.indexOf('MA_HANG'), iL = D.indexOf('SL'), iV = D.indexOf('NHOM_DONG'), co = false, don = {};
  db.v.forEach(function(r){ if(String(r[iS]).toUpperCase() !== ct || (iV >= 0 && r[iV] === 'VT')) return; co = true; var m = String(r[iM]); don[m] = (don[m] || 0) + (Number(r[iL]) || 0); });
  if(!co) return [];
  var ph = read_('PHIEU', tz), dp = read_('DONG_PHIEU', tz), id = {}, iPo = dp.h.indexOf('SO_PO');
  ph.v.forEach(function(r){ if(r[ph.h.indexOf('MA_LOAI_NV')] === 'XUAT_BAN' && r[ph.h.indexOf('TRANG_THAI')] !== 'Huỷ') id[r[ph.h.indexOf('ID_PHIEU')]] = String(r[ph.h.indexOf('MA_CT_GOC')]).toUpperCase(); });
  var da = {}; dp.v.forEach(function(r){ var hd = id[r[dp.h.indexOf('ID_PHIEU')]]; if(hd === undefined) return; var k = String(iPo >= 0 ? r[iPo] : '').trim().toUpperCase() || hd; if(k !== ct) return; var m = String(r[dp.h.indexOf('MA_HANG')]); da[m] = (da[m] || 0) + (Number(r[dp.h.indexOf('SL_XUAT')]) || 0); });
  var nay = {}; (p.lines || []).forEach(function(l){ var m = String(l.ma); nay[m] = (nay[m] || 0) + (Number(l.sl) || 0); });
  var out = []; Object.keys(nay).forEach(function(m){ var con = Math.max(0, (don[m] || 0) - (da[m] || 0)), v = Math.round((nay[m] - con) * 1e6) / 1e6; if(v > 1e-9) out.push({ma:m, sl:v}); });
  return out;
}
function psGhi_(p, ps, r){
  var tz = tz_(), me = meNow_(), lock = lock_();
  try{
    var S = daSheet_('PS_XUAT'), h = S.h, ct = String(p.ct).trim();
    ps.forEach(function(x, i){
      var k = psXinDuyet_(S, x); if(k > 0){ var cur = S.v[k].slice(); cur[h.indexOf('SO_PHIEU')] = r.so || ''; cur[h.indexOf('NGAY')] = String(p.ngay || '').slice(0, 10); S.v[k] = cur; S.sh.getRange(k + 1, 1, 1, h.length).setValues([cur]); return; } // 30/12: dòng đã được KD duyệt trước thì gắn số phiếu, không ghi dòng mới
      var o = {ID:'PS-' + String(r.so || '').replace(/\W/g, '') + '-' + (i + 1) + '-' + Utilities.getUuid().slice(0, 4), SO_DON:String(x.ct || ct).trim(), MA_HANG:x.ma, SL_PS:x.sl, LY_DO:String(p.psly).trim(), SO_PHIEU:r.so || '', NGAY:String(p.ngay || '').slice(0, 10), NGUOI_TAO:me.ten || me.email || '', TRANG_THAI:'Chờ Kinh doanh xác nhận', DON_GIA:'', NGUOI_XN:'', NGAY_XN:'', GHI_CHU_KD:''};
      S.sh.appendRow(rowOut_(h, o, null));
    });
    bust_();
  } finally { lock.releaseLock(); }
}
SRV.psXacNhan = function(id, donGia, ghiChu, tuChoi, khongChoXuat){
  var me = can_('DON_BAN', 'Sửa'), tz = tz_(), lock = lock_();
  try{
    var S = daSheet_('PS_XUAT'), h = S.h, i = -1; S.v.forEach(function(r, k){ if(String(r[0]) === String(id)) i = k; });
    if(i < 0) throw new Error('Không thấy dòng phát sinh ' + id + '.');
    var xin = /^XIN-/.test(String(id));
    if(xin){ // 30/12: Kho xin xuất thêm → chỉ Kinh doanh (hoặc quản trị) duyệt, người xin không tự duyệt
      if(String(S.v[i][h.indexOf('TRANG_THAI')]) !== PS_CHO_XIN_) throw new Error('Yêu cầu này đã được xử lý.');
      if(!me.admin && !psLaKD_(me)) throw new Error('Chỉ Kinh doanh duyệt hàng xuất thêm ngoài phụ lục.');
      if(!me.admin && me.manv && String(id).split('-')[2] === String(me.manv)) throw new Error('Người xin không tự duyệt yêu cầu của mình.');
    }
    var g = Number(donGia); if(!tuChoi && !khongChoXuat && !(g > 0)) throw new Error('Nhập đơn giá của hàng phát sinh (lớn hơn 0).');
    var cur = S.v[i].slice(); cur[h.indexOf('TRANG_THAI')] = (xin && khongChoXuat) ? PS_KHONG_XUAT_ : tuChoi ? 'Kinh doanh ghi nhận không tính tiền' : 'Đã xác nhận giá'; cur[h.indexOf('DON_GIA')] = (tuChoi || khongChoXuat) ? 0 : g;
    cur[h.indexOf('NGUOI_XN')] = me.ten || me.email || ''; cur[h.indexOf('NGAY_XN')] = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'); cur[h.indexOf('GHI_CHU_KD')] = String(ghiChu || '');
    S.sh.getRange(i + 1, 1, 1, h.length).setValues([cur]); bust_();
    return {ok:true, t:{PS_XUAT: read_('PS_XUAT', tz)}};
  } finally { lock.releaseLock(); }
};
// ================= 30/12/2026 (anh Kỳ chốt): KINH DOANH DUYỆT TRƯỚC, KHO MỚI XUẤT VƯỢT PHỤ LỤC =================
// Kho xin (SRV.psXin) → dòng PS_XUAT ID "XIN-<nhà máy>-<mã NV>-<lô>-<n>", chưa có SO_PHIEU, trạng thái PS_CHO_XIN_.
// Kinh doanh duyệt giá / không tính tiền / không cho xuất (SRV.psXacNhan). savePhieu chỉ lưu khi mọi phần vượt đã được duyệt đủ số lượng.
var PS_CHO_XIN_ = 'Chờ Kinh doanh duyệt xuất', PS_KHONG_XUAT_ = 'Kinh doanh không duyệt xuất';
function psLaKD_(me){ var nd = read_('NGUOI_DUNG', tz_()), iM = nd.h.indexOf('MA_NV'), iP = nd.h.indexOf('PHONG');
  return nd.v.some(function(r){ return me.manv && String(r[iM]) === String(me.manv) && String(r[iP]) === 'KINH_DOANH'; }); }
function psXinDuyet_(S, x){ // dòng đã duyệt, chưa gắn phiếu, cùng đơn + mã, đủ số lượng; trả chỉ số dòng hoặc -1
  var h = S.h, k = -1; S.v.forEach(function(r, j){ if(j === 0 || k >= 0) return;
    if(/^XIN-/.test(String(r[0])) && !String(r[h.indexOf('SO_PHIEU')]) && String(r[h.indexOf('SO_DON')]).toUpperCase() === String(x.ct).toUpperCase() && String(r[h.indexOf('MA_HANG')]) === String(x.ma)
      && /^(Đã xác nhận giá|Kinh doanh ghi nhận không tính tiền)$/.test(String(r[h.indexOf('TRANG_THAI')])) && Number(r[h.indexOf('SL_PS')]) >= x.sl - 1e-9) k = j; });
  return k; }
function psThieuDuyet_(ps){ var S = daSheet_('PS_XUAT'); return ps.filter(function(x){ return psXinDuyet_(S, x) < 0; }).map(function(x){ return x.ma + ' +' + x.sl + ' (' + x.ct + ')'; }); }
SRV.psXin = function(p){
  var me = meNow_(); if(!(me.admin || me.vaitro === 'Thủ kho')) throw new Error('Chỉ Thủ kho xin xuất thêm ngoài phụ lục.');
  if(!p || p.loainv !== 'XUAT_BAN') throw new Error('Chỉ phiếu xuất bán mới xin xuất thêm.');
  if(!String(p.psly || '').trim()) throw new Error('Ghi lý do xuất thêm (vd đủ tải xe cont) rồi gửi lại.');
  var ps = psTinh_(p); if(!ps.length) throw new Error('Phiếu không vượt phụ lục, lưu phiếu bình thường.');
  var tz = tz_(), lock = lock_();
  try{
    var S = daSheet_('PS_XUAT'), h = S.h, lo = Utilities.getUuid().slice(0, 6), nm = me.nm || p.nm || 'Bali', n = 0;
    ps.forEach(function(x){
      if(psXinDuyet_(S, x) > 0) return; // đã duyệt đủ thì thôi
      var k = -1; S.v.forEach(function(r, j){ if(j > 0 && /^XIN-/.test(String(r[0])) && !String(r[h.indexOf('SO_PHIEU')]) && String(r[h.indexOf('TRANG_THAI')]) === PS_CHO_XIN_ && String(r[h.indexOf('SO_DON')]).toUpperCase() === x.ct && String(r[h.indexOf('MA_HANG')]) === String(x.ma)) k = j; });
      if(k > 0){ var cur = S.v[k].slice(); cur[h.indexOf('SL_PS')] = x.sl; cur[h.indexOf('LY_DO')] = String(p.psly).trim(); S.sh.getRange(k + 1, 1, 1, h.length).setValues([cur]); return; } // đang chờ thì cập nhật số lượng
      n++; S.sh.appendRow(rowOut_(h, {ID:['XIN', nm, me.manv || 'x', lo, n].join('-'), SO_DON:x.ct, MA_HANG:x.ma, SL_PS:x.sl, LY_DO:String(p.psly).trim(), SO_PHIEU:'', NGAY:String(p.ngay || '').slice(0, 10), NGUOI_TAO:me.ten || '', TRANG_THAI:PS_CHO_XIN_, DON_GIA:'', NGUOI_XN:'', NGAY_XN:'', GHI_CHU_KD:''}, null));
    });
    bust_();
    try{ nkGhi_([{hd:'Gửi', ph:'kho', bang:'Hàng phát sinh', dt:ps.map(function(x){ return x.ct; }).join(','), mt:'Xin Kinh doanh duyệt xuất thêm ngoài phụ lục'}]); }catch(e){}
    return {ok:true, t:{PS_XUAT:read_('PS_XUAT', tz)}};
  } finally { lock.releaseLock(); }
};
SRV.psTai = function(){ meNow_(); return {ok:true, t:{PS_XUAT:read_('PS_XUAT', tz_())}}; };
// Máy chủ Node (v2/duyet-bao.js) gửi tin vào nhóm Quản lý của nhà máy: Kho vừa xin (tag Kinh doanh) và Kinh doanh vừa duyệt xong (báo Kho). Mỗi khoá 1 lần.
function psChoGuiNhom_(){
  var tz = tz_(), S = read_('PS_XUAT', tz), h = S.h, I = function(c){ return h.indexOf(c); }, lo = {}, ds = [];
  var dt = {}, kh = {}; read_('DM_DOI_TAC', tz).v.forEach(function(r){ dt[String(r[0])] = r[1]; });
  var db = read_('DON_BAN', tz); db.v.forEach(function(r){ kh[String(r[db.h.indexOf('SO_DON')]).toUpperCase()] = dt[String(r[db.h.indexOf('MA_KH')])] || String(r[db.h.indexOf('MA_KH')]); });
  var nd = read_('NGUOI_DUNG', tz), nv = read_('NHAN_VIEN', tz), nghi = {}; nv.v.forEach(function(r){ if(/nghỉ|thôi/i.test(String(r[nv.h.indexOf('TRANG_THAI')]))) nghi[String(r[0])] = 1; });
  var kd = function(nm){ return nd.v.filter(function(r){ var m = String(r[nd.h.indexOf('NHA_MAY')] || ''); return String(r[nd.h.indexOf('PHONG')]) === 'KINH_DOANH' && !nghi[String(r[nd.h.indexOf('MA_NV')])] && (!m || m === nm); }).map(function(r){ return '@' + r[nd.h.indexOf('HO_TEN')]; }); };
  S.v.forEach(function(r){ var id = String(r[0]); if(!/^XIN-/.test(id)) return; var p = id.split('-'), k = p.slice(0, 4).join('-'), tt = String(r[I('TRANG_THAI')]);
    var o = lo[k] = lo[k] || {nm:p[1] === 'Bawin' ? 'Bawin' : 'Bali', cho:[], xong:[], ng:String(r[I('NGUOI_TAO')]), ly:String(r[I('LY_DO')]), xn:''};
    var dong = '• ' + r[I('SO_DON')] + ' · ' + (kh[String(r[I('SO_DON')]).toUpperCase()] || '') + ' · ' + r[I('MA_HANG')] + ': +' + Number(r[I('SL_PS')]);
    if(tt === PS_CHO_XIN_) o.cho.push(dong); else { o.xong.push(dong + ' → ' + (tt === 'Đã xác nhận giá' ? 'duyệt, đơn giá ' + Number(r[I('DON_GIA')]).toLocaleString('vi-VN') : tt === PS_KHONG_XUAT_ ? 'KHÔNG cho xuất' : 'duyệt, không tính tiền') + (r[I('GHI_CHU_KD')] ? ' (' + r[I('GHI_CHU_KD')] + ')' : '')); o.xn = String(r[I('NGUOI_XN')]); }
  });
  Object.keys(lo).forEach(function(k){ var o = lo[k];
    if(o.cho.length || o.xong.length) ds.push({k:k + ':xin', nm:o.nm, text:'🚚 KHO XIN XUẤT THÊM NGOÀI PHỤ LỤC\n' + o.cho.concat(o.xong.map(function(x){ return x.split(' → ')[0]; })).join('\n') + '\nLý do: ' + o.ly + '\nKho xin: ' + o.ng + '\n' + kd(o.nm).join(' ') + ' Kinh doanh vui lòng vào Kinh doanh › Hàng phát sinh để duyệt giá hoặc không cho xuất. Chưa duyệt thì Kho không lưu được phiếu xuất.'});
    if(!o.cho.length && o.xong.length) ds.push({k:k + ':xong', nm:o.nm, text:'✅ KINH DOANH ĐÃ XỬ LÝ YÊU CẦU XUẤT THÊM\n' + o.xong.join('\n') + '\nNgười duyệt: ' + o.xn + '\n@' + o.ng + ' Kho bấm "Kiểm tra lại" trên phiếu xuất rồi lưu phiếu (phần không được duyệt thì bỏ khỏi phiếu).'});
  });
  return ds;
}
// Chẩn đoán/ép nâng cấp cấu trúc bảng (admin): cho biết SCHEMA đang lưu, rồi chạy nangCap_ và trả về tiêu đề các bảng liên quan.
SRV.nangCapNgay = function(){
  var me = meNow_(); if(!me.admin) throw new Error('Chỉ quản trị.');
  var c = cache_(), truoc = {schemaMay:SCHEMA, cache:c.get('schema'), luu:hethong_().SCHEMA}, loi = '';
  c.remove('schema');
  try{ nangCap_(); }catch(e){ loi = String(e && e.stack || e).slice(0, 400); }
  var ss = ss_(), ds = ['PHIEU','TON_DAU','PS_XUAT'], o = {};
  ds.forEach(function(n){ var sh = ss.getSheetByName(n); o[n] = sh ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].slice(-4) : null; });
  bust_(); return {ok:true, truoc:truoc, loi:loi, tieuDe:o, sauLuu:hethong_().SCHEMA};
};
// CHƯA ĐƯA VÀO BẢN CHẠY. Dùng đúng đêm chuyển (hoặc diễn tập): đẩy mọi bảng của Google Sheet sang máy chủ mới qua POST /nap.
// Chỉ quản trị dùng được. Nối vào cuối ERP_KhoaiChau_may_chu.txt khi deploy bản chuyển.
function chuyenAdmin_(){ var me = meNow_(); if(!me.admin) throw new Error('Chỉ quản trị hệ thống được chuyển dữ liệu.'); return me; }
function chuyenGiaTri_(v){
  if(v instanceof Date){ var g = Utilities.formatDate(v, tz_(), 'HH:mm:ss'); return g === '00:00:00' ? Utilities.formatDate(v, tz_(), 'yyyy-MM-dd') : Utilities.formatDate(v, tz_(), "yyyy-MM-dd'T'HH:mm:ssXXX"); }
  if(v === null || v === undefined) return '';
  return typeof v === 'number' || typeof v === 'boolean' ? v : String(v);
}
// Danh sách bảng và số dòng (để đối chiếu với máy chủ mới)
SRV.chuyenDanhSach = function(){
  chuyenAdmin_();
  return ss_().getSheets().map(function(s){ return {bang: s.getName(), dong: Math.max(0, s.getLastRow() - 1), cot: s.getLastColumn()}; });
};
// Đẩy một đoạn của một bảng: url = https://xxx.onrender.com, token = ADMIN_TOKEN. tu = dòng dữ liệu bắt đầu (0), n = số dòng mỗi lần.
SRV.chuyenBang = function(url, token, ten, tu, n){
  chuyenAdmin_();
  var sh = ss_().getSheetByName(ten); if(!sh) throw new Error('Không có bảng ' + ten);
  var lr = sh.getLastRow(), lc = sh.getLastColumn(); tu = Number(tu || 0); n = Number(n || 2000);
  var cot = sh.getRange(1, 1, 1, lc).getValues()[0].map(function(h){ return String(h).trim(); });
  var tong = Math.max(0, lr - 1), cuoi = Math.min(tong, tu + n), dong = [];
  if(cuoi > tu) dong = sh.getRange(2 + tu, 1, cuoi - tu, lc).getValues().map(function(r){ return r.map(chuyenGiaTri_); });
  var r = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/nap', {method:'post', contentType:'application/json', muteHttpExceptions:true,
    headers:{Authorization:'Bearer ' + token}, payload:JSON.stringify({bang:ten, cot:cot, dong:dong, batDau: tu === 0})});
  var j = {}; try{ j = JSON.parse(r.getContentText()); }catch(e){ throw new Error('Máy chủ mới trả lời lỗi HTTP ' + r.getResponseCode()); }
  if(j.loi) throw new Error(ten + ': ' + j.loi);
  return {bang: ten, tu: tu, den: cuoi, tong: tong, xong: cuoi >= tong};
};
// Báo máy chủ mới nạp lại bộ nhớ sau khi đẩy xong
SRV.chuyenXong = function(url, token){
  chuyenAdmin_();
  var r = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/nap/xong', {method:'post', muteHttpExceptions:true, headers:{Authorization:'Bearer ' + token}});
  return JSON.parse(r.getContentText());
};

// ================= THANH TOÁN MUA HÀNG (19/12/2026) =================
// Mỗi PO có hình thức thanh toán (bắt buộc khi tạo mới). Mua hàng lập đề nghị cọc/thanh toán gắn PO, Kế toán xác nhận "Đã chi" kèm số chứng từ.
COT_THEM.DON_MUA = (COT_THEM.DON_MUA || []).concat(['HINH_THUC_TT','TY_LE_COC','SO_NGAY_NO']);
BANG_MOI.TT_MUA = ['ID','SO_DON','MA_DOI_TAC','LOAI','SO_TIEN','HAN_TT','NOI_DUNG','TEP','TRANG_THAI','NGUOI_DN','LUC_DN','SO_CT','NGAY_CHI','NGUOI_CHI','LUC_CHI','LY_DO_HUY'];
MOD_OF.TT_MUA = 'mua'; if(TABLES.indexOf('TT_MUA') < 0) TABLES.push('TT_MUA');
COT_GIA.mua.TT_MUA = ['SO_TIEN'];
var HTTT_ = ['Cọc trước','Công nợ','Trả khi nhận hàng','Trả trước 100%'], TT_LOAI_ = ['Đặt cọc','Thanh toán','Hoàn cọc'];
SCHEMA = 48;
// PO mới phải đủ: hình thức thanh toán (kèm % cọc / số ngày nợ), ngày giao hẹn, đơn giá mọi dòng
(function(){ var f = SRV.luuNhom; SRV.luuNhom = function(table, so, objs){
  if(table === 'DON_MUA' && objs && objs.length){
    var T = read_('DON_MUA', tz_()), j = T.h.indexOf('SO_DON'), moi = !T.v.some(function(r){ return String(r[j]) === String(so); });
    if(moi){
      var o = objs[0], ht = String(o.HINH_THUC_TT || ''), err = [];
      if(HTTT_.indexOf(ht) < 0) err.push('chọn hình thức thanh toán');
      if(ht === 'Cọc trước' && !(Number(o.TY_LE_COC) > 0 && Number(o.TY_LE_COC) < 100)) err.push('ghi tỷ lệ cọc (%)');
      if(ht === 'Công nợ' && !(Number(o.SO_NGAY_NO) > 0)) err.push('ghi số ngày công nợ');
      if(!String(o.NGAY_GIAO || '').trim()) err.push('ghi ngày giao hẹn');
      if(objs.some(function(x){ return !(Number(x.DON_GIA) > 0); })) err.push('ghi đơn giá cho mọi dòng hàng');
      if(err.length) throw new Error('PO mới chưa lưu được, cần ' + err.join(', ') + '.');
    }
  }
  return f(table, so, objs);
}; })();
function ttMuaTim_(S, id){ var i = -1; S.v.forEach(function(r, k){ if(k > 0 && String(r[0]) === String(id)) i = k; }); if(i < 0) throw new Error('Không thấy đề nghị ' + id + '.'); return i; }
SRV.ttMuaDeNghi = function(o){
  var me = can_('TT_MUA', 'Sửa'), tz = tz_(), lock = lock_();
  try{
    o = o || {}; var so = String(o.so || '').trim(), loai = String(o.loai || ''), tien = Number(o.tien), han = String(o.han || '').slice(0, 10);
    if(TT_LOAI_.indexOf(loai) < 0) throw new Error('Chọn loại: Đặt cọc, Thanh toán hoặc Hoàn cọc.');
    if(!(tien > 0)) throw new Error('Số tiền phải lớn hơn 0.');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(han)) throw new Error('Ghi hạn thanh toán.');
    var dm = read_('DON_MUA', tz), j = dm.h.indexOf('SO_DON'), r = dm.v.filter(function(x){ return String(x[j]) === so; })[0];
    if(!r) throw new Error('Không thấy PO ' + so + '.');
    var S = daSheet_('TT_MUA'), now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm');
    S.sh.appendRow(rowOut_(S.h, {ID:'TT' + Date.now().toString(36).toUpperCase(), SO_DON:so, MA_DOI_TAC:r[dm.h.indexOf('MA_DOI_TAC')], LOAI:loai, SO_TIEN:tien, HAN_TT:han,
      NOI_DUNG:String(o.nd || ''), TEP:String(o.tep || ''), TRANG_THAI:'Chờ chi', NGUOI_DN:me.ten || me.email || '', LUC_DN:now}, null));
    bust_(); return {ok:true, t:{TT_MUA: read_('TT_MUA', tz)}};
  } finally { lock.releaseLock(); }
};
// Chỉ Kế toán (hoặc Quản lý) xác nhận đã chi, phải có số chứng từ (UNC/phiếu chi)
SRV.ttMuaChi = function(id, soCt, ngay){
  var me = can_('TT_MUA', 'Sửa'); if(!(me.admin || me.vaitro === 'Kế toán')) throw new Error('Chỉ Kế toán xác nhận đã chi.');
  var tz = tz_(), lock = lock_();
  try{
    soCt = String(soCt || '').trim(); ngay = String(ngay || '').slice(0, 10);
    if(!soCt) throw new Error('Ghi số chứng từ (UNC / phiếu chi).');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) throw new Error('Ghi ngày chi.');
    var S = daSheet_('TT_MUA'), h = S.h, i = ttMuaTim_(S, id), cur = S.v[i].slice();
    if(cur[h.indexOf('TRANG_THAI')] !== 'Chờ chi') throw new Error('Đề nghị này không còn ở trạng thái Chờ chi.');
    cur[h.indexOf('TRANG_THAI')] = 'Đã chi'; cur[h.indexOf('SO_CT')] = soCt; cur[h.indexOf('NGAY_CHI')] = ngay;
    cur[h.indexOf('NGUOI_CHI')] = me.ten || me.email || ''; cur[h.indexOf('LUC_CHI')] = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm');
    S.sh.getRange(i + 1, 1, 1, h.length).setValues([cur]); bust_();
    return {ok:true, t:{TT_MUA: read_('TT_MUA', tz)}};
  } finally { lock.releaseLock(); }
};
// Huỷ đề nghị chưa chi: người lập, Kế toán hoặc Quản lý
SRV.ttMuaHuy = function(id, lyDo){
  var me = can_('TT_MUA', 'Sửa'), tz = tz_(), lock = lock_();
  try{
    if(!String(lyDo || '').trim()) throw new Error('Ghi lý do huỷ.');
    var S = daSheet_('TT_MUA'), h = S.h, i = ttMuaTim_(S, id), cur = S.v[i].slice();
    if(cur[h.indexOf('TRANG_THAI')] !== 'Chờ chi') throw new Error('Chỉ huỷ được đề nghị đang Chờ chi.');
    if(!(me.admin || me.vaitro === 'Kế toán' || String(cur[h.indexOf('NGUOI_DN')]) === String(me.ten || me.email || ''))) throw new Error('Chỉ người lập đề nghị hoặc Kế toán được huỷ.');
    cur[h.indexOf('TRANG_THAI')] = 'Huỷ'; cur[h.indexOf('LY_DO_HUY')] = String(lyDo).trim() + ' (' + (me.ten || '') + ')';
    S.sh.getRange(i + 1, 1, 1, h.length).setValues([cur]); bust_();
    return {ok:true, t:{TT_MUA: read_('TT_MUA', tz)}};
  } finally { lock.releaseLock(); }
};
// 21/12/2026: đơn bán / đơn mua MỚI mà số đơn đã có người khác lưu trước (hai máy cùng tính ra một số) thì cấp số kế tiếp, không ghi đè đơn cũ.
(function(){ var f = SRV.luuNhom; SRV.luuNhom = function(table, so, objs, moi){
  if((table === 'DON_BAN' || table === 'DON_MUA') && moi && objs && objs.length){
    var lock = lock_();
    try{
      var T = read_(table, tz_()), j = T.h.indexOf('SO_DON'), co = {}; T.v.forEach(function(r){ co[String(r[j])] = 1; });
      if(co[String(so)]){
        var m = /^(.*?)(\d+)$/.exec(String(so)); if(!m) throw new Error('Số đơn ' + so + ' đã có người lưu trước. Tải lại trang rồi lập lại.');
        var n = 0; Object.keys(co).forEach(function(s){ if(s.indexOf(m[1]) === 0){ var t = s.slice(m[1].length); if(/^\d+$/.test(t) && Number(t) > n) n = Number(t); } });
        var moiSo = m[1] + ('00' + (n + 1)).slice(-Math.max(3, m[2].length));
        objs.forEach(function(o){ if(String(o.SO_DON) === String(so)) o.SO_DON = moiSo; if(o.ID && String(o.ID).indexOf(so + '-') === 0) o.ID = moiSo + String(o.ID).slice(String(so).length); });
        so = moiSo;
      }
    } finally { lock.releaseLock(); }
  }
  var r = f(table, so, objs); if(r && typeof r === 'object') r.so = so; return r;
}; })();
