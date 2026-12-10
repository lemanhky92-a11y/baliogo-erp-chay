
// ===================== AN TOÀN DỮ LIỆU: khoá Sheet, sao lưu đêm, chuẩn hoá để chuyển SQL =====================
// Khoá chính = cột đầu mỗi bảng. Khoá ngoại: [bảng con, cột, bảng cha, cột cha]
var KHOA_NGOAI = [
  ['DONG_PHIEU','ID_PHIEU','PHIEU','ID_PHIEU'],['DONG_PHIEU','MA_HANG','DM_HANG','MA_HANG'],['DONG_PHIEU','MA_LSX','LENH_SX','MA_LSX'],
  ['PHIEU','KHO','DM_KHO','MA_KHO'],['PHIEU','MA_LOAI_NV','DM_LOAI_NV','MA_LOAI_NV'],['PHIEU','MA_DOI_TAC','DM_DOI_TAC','MA_DOI_TAC'],['PHIEU','MA_LSX','LENH_SX','MA_LSX'],
  ['TON_DAU','KHO','DM_KHO','MA_KHO'],['TON_DAU','MA_HANG','DM_HANG','MA_HANG'],['DM_HANG','KHO_MAC_DINH','DM_KHO','MA_KHO'],
  ['LENH_SX','MA_HANG_TP','DM_HANG','MA_HANG'],['LENH_SX','MA_KHSX','KE_HOACH_SX','MA_KHSX'],['KE_HOACH_SX','MA_HANG_TP','DM_HANG','MA_HANG'],
  ['DINH_MUC','MA_HANG_TP','DM_HANG','MA_HANG'],['DINH_MUC','MA_HANG_NVL','DM_HANG','MA_HANG'],
  ['DON_MUA','MA_DOI_TAC','DM_DOI_TAC','MA_DOI_TAC'],['DON_MUA','MA_HANG','DM_HANG','MA_HANG'],
  ['DON_BAN','MA_KH','DM_DOI_TAC','MA_DOI_TAC'],['DON_BAN','MA_HANG','DM_HANG','MA_HANG'],
  ['NHAN_VIEN','MA_PB','DM_PHONG_BAN','MA_PB'],['CHAM_CONG','MA_NV','NHAN_VIEN','MA_NV'],['TANG_CA','MA_NV','NHAN_VIEN','MA_NV'],['NGHI_PHEP','MA_NV','NHAN_VIEN','MA_NV'],
  ['CO_CAU_LUONG','MA_NV','NHAN_VIEN','MA_NV'],['BANG_LUONG','MA_NV','NHAN_VIEN','MA_NV'],['HOP_DONG','MA_NV','NHAN_VIEN','MA_NV'],['HO_SO_GIAY_TO','MA_NV','NHAN_VIEN','MA_NV'],
  ['KT_DONG_TIEN','MA_TK','DM_TAI_KHOAN_TIEN','MA_TK'],['KT_DONG_TIEN','MA_KM','DM_KHOAN_MUC','MA_KM'],['KT_NGAN_SACH','MA_KM','DM_KHOAN_MUC','MA_KM'],
  ['KT_DOANH_THU','MA_DOI_TAC','DM_DOI_TAC','MA_DOI_TAC'],['KT_DOANH_THU','MA_HANG','DM_HANG','MA_HANG']];
var KHONG_PK = {PHAN_QUYEN:1, LOI_DU_LIEU:1};
function kieuCot_(t, c){
  if(/^D\d\d$/.test(c)) return t === 'TANG_CA' ? 'NUMERIC(6,2)' : 'TEXT';
  if(/^(NGAY|TU_NGAY|DEN_NGAY|HSD|HIEU_LUC|HIEU_LUC_TU|HET_HAN|HAN_NOP|HAN_THU|NGAY_[A-Z_]+|[A-Z_]+_NGAY)$/.test(c) && !/NGAY_TRONG_THANG|SO_NGAY|NGAY_KHOA|NGAY_DK|NGAY_NHAP_SO/.test(c)) return 'DATE';
  if(/^(SL|SL_[A-Z_0-9]+|DON_GIA|THANH_TIEN|SO_TIEN|DOANH_THU|THUE_VAT|DA_THU|GIA_TRI[A-Z_]*|SO_NGAY|SO_CAN|DA_NHAN|DINH_BIEN|SO_DU_DAU|CK_PT|TY_LE[A-Z_]*|TON_TOI_THIEU|DUNG_TICH_L|LUONG_[A-Z_]+|HT_[A-Z_]+|THUONG_[A-Z_]+|GIA_OT_[A-Z_]+|CONG_[A-Z_]+|OT_[A-Z_]+|PHEP|NGHI_LE|TIEN_LAM_THEM|AN_CA|TONG_THU_NHAP|BH_NLD|KPCD|THUE_TNCN|TAM_UNG|TRUY_THU|TRUY_LINH|THUC_LINH|TN_TINH_THUE|NGUOI_PT|MUC_LUONG|THU_TU)$/.test(c)) return 'NUMERIC(18,4)';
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
function tatCaBang_(){ var tz = tz_(), t = {}; TABLES.concat(['THAM_SO_LUONG','TANG_CA']).forEach(function(n){ if(!t[n]) t[n] = read_(n, tz); }); return t; }
// ---------- khoá Sheet ----------
function khoaSheet_(bat){
  var ss = ss_(), toi = Session.getEffectiveUser(), n = 0, bo = {};
  ss.getSheets().forEach(function(sh){
    var ps = sh.getProtections(SpreadsheetApp.ProtectionType.SHEET), p = ps.filter(function(x){ return x.getDescription() === 'ERP_KHOA'; })[0];
    if(!bat){ if(p){ p.remove(); n++; } return; }
    if(!p) p = sh.protect().setDescription('ERP_KHOA');
    p.setWarningOnly(false); p.addEditor(toi);
    var ed = p.getEditors().filter(function(u){ return u.getEmail() !== toi.getEmail(); }); ed.forEach(function(u){ bo[u.getEmail()] = 1; });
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
SRV.chuanKiemTra = function(){ zAdmin_(); return {ds:chuanBaoCao_(tatCaBang_())}; };
SRV.sqlSchema = function(){ zAdmin_(); return {sql:sqlSchema_(tatCaBang_())}; };
