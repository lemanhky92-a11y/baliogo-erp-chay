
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
['DU_AN','DA_DONG','DA_MOC','DA_4M','DM_CONG_DOAN_DA','DM_THIET_BI'].forEach(function(n){ MOD_OF[n] = 'sx'; if(TABLES.indexOf(n) < 0) TABLES.push(n); if(LUON_GUI.indexOf(n) < 0) LUON_GUI.push(n); });
if(SCHEMA < 13) SCHEMA = 13; // không hạ SCHEMA đã đặt ở srv.js (sự cố 14/12/2026: dòng này đè về 13 nên nangCap_ không chạy)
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
      var M = daSheet_('DA_MOC'), mh = M.h, ngay = han, out = [];
      for(var k = cd.length - 1; k >= 0; k--){ out.unshift(rowOut_(mh, {ID:ma + ':' + cd[k][0], MA_DA:ma, MA_CD:String(cd[k][0]), HAN:ngay, TRANG_THAI:'Chưa làm'}, null)); ngay = ngayCong_(ngay, -(Number(cd[k][4]) || 0)); }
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
