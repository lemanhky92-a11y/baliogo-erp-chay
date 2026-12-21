
// ================= SẢN XUẤT THEO BỒN (mẻ) — SCHEMA 15 =================
// Dựng theo bộ file thực tế của phòng KHSX (17/11/2026): KHSX số N -> bồn (11B033) -> pha chế BTP theo công thức -> cấp bao bì theo định mức
// -> chiết rót / dán tem theo tổ, máy, giờ -> nhập kho TP -> kết quả so kế hoạch.
// LENH_SX = 1 dòng / bồn (MA_LSX = BL26-11B033; BL = Bali Hưng Yên, BW = Bawin Tây Ninh). 1 bồn ra nhiều thành phẩm: bảng LSX_TP.
// Tồn kho vẫn chỉ tính từ PHIEU/DONG_PHIEU; phiếu xuất NVL, nhập TP gắn MA_LSX của bồn.
Object.assign(BANG_MOI, {
  LSX_TP: ['ID','MA_LSX','MA_HANG_TP','MA_TP_SX','TEN_TP','QUY_CACH','CAN_THUNG','LIT_CAN','SL_THUNG_KH','SL_CAN_KH','GIAO_TP'],
  SX_SAN_LUONG: ['ID','NGAY','MA_LSX','MA_HANG_TP','CONG_DOAN','MAY','TO_SX','SO_NGUOI','TU_GIO','DEN_GIO','SL_THUNG','SL_CAN','LIT','DAU_VOI_LIT','KHONG_DAT','GHI_CHU','NGUOI_NHAP','NGUON'],
  SX_BTP: ['MA_BTP','TEN_BTP','HUONG','KHACH','CAP_NHAT','TEN_SHEET','GHI_CHU'],
  SX_CONG_THUC: ['ID','MA_BTP','STT','MA_HC','TEN_GOI','TY_LE','GHI_CHU'],
  SX_YEU_CAU: ['ID','NHA_MAY','NGAY','SO_YC','KHACH','MA_HANG_TP','SL_THUNG','SL_CAN','NGAY_GIAO','TRANG_THAI','GHI_CHU','NGUON']
});
COT_THEM.LENH_SX = ['NHA_MAY','SO_BON','SO_KHSX','MA_BTP','TEN_BTP','M3','GIO_GIAO_BTP','CT_CHOT','PHOI_M3','PHOI_NGUON'];
// PHOI_M3 = dịch phối thêm từ ngoài bồn (m³), PHOI_NGUON = dịch lấy từ đâu (bồn/lô gốc). Hoá chất vẫn tính theo M3, thể tích và hao hụt tính theo M3 + PHOI_M3.
// CT_CHOT = bản chụp công thức BTP (JSON) tại thời điểm lập bồn hoặc trước khi sửa công thức; bồn đọc bản chụp này, không đọc công thức hiện tại.
function sxCtChot_(ma){ var C = sxDoc_('SX_CONG_THUC'), iM = C.h.indexOf('MA_BTP'), o = [];
  C.v.forEach(function(r){ if(String(r[iM]) === ma) o.push({STT:r[C.h.indexOf('STT')], MA_HC:r[C.h.indexOf('MA_HC')], TEN_GOI:r[C.h.indexOf('TEN_GOI')], TY_LE:r[C.h.indexOf('TY_LE')], GHI_CHU:r[C.h.indexOf('GHI_CHU')]}); });
  return o.length ? JSON.stringify(o) : ''; }
['LSX_TP','SX_SAN_LUONG','SX_BTP','SX_CONG_THUC','SX_YEU_CAU'].forEach(function(n){ MOD_OF[n] = 'sx'; if(TABLES.indexOf(n) < 0) TABLES.push(n); });
if(SCHEMA < 15) SCHEMA = 15; // không hạ SCHEMA đã đặt ở srv.js
if(SCHEMA < 49) SCHEMA = 49; // 21/12/2026: thêm PHOI_M3, PHOI_NGUON cho LENH_SX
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
      if(Number(b.phoi) > 0 && !String(b.nguon || '').trim()) throw new Error('Bồn ' + k.so + ': ghi nguồn dịch phối thêm (lấy từ bồn hoặc lô nào).');
      var tong = 0; tps.forEach(function(t){ t.can = Number(t.can) || (Number(t.thung) || 0) * (Number(t.ct) || 1); tong += t.can; });
      var row = {MA_LSX:k.ma, NHA_MAY:nm, MA_KHSX:mKH ? (k.ma.slice(0, 4) + '-KH' + ('0' + mKH[1]).slice(-2)) : '', NGAY:o.ngay, MA_HANG_TP:tps[0].tp, SL_KE_HOACH:tong, BON:b.bon || '', SO_BON:k.so, SO_KHSX:soKH, MA_BTP:String(b.btp || '').toUpperCase(), TEN_BTP:b.tenBtp || '', M3:Number(b.m3) || '', GIO_GIAO_BTP:b.gio || '', PHOI_M3:Number(b.phoi) || '', PHOI_NGUON:Number(b.phoi) > 0 ? String(b.nguon || '').trim() : ''};
      var i = co[k.ma];
      var iBt = L.h.indexOf('MA_BTP'), iCh = L.h.indexOf('CT_CHOT');
      if(i == null || (iBt >= 0 && String(L.v[i][iBt]) !== row.MA_BTP) || (iCh >= 0 && !L.v[i][iCh])) row.CT_CHOT = row.MA_BTP ? sxCtChot_(row.MA_BTP) : '';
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
      var l = L.v[coL[o.MA_LSX]]; if((String(l[iTT]) === 'Kế hoạch' || String(l[iTT]) === '') && SX_PL_BAT_BUOC_ && sxThieuPl_(o.MA_LSX)) throw new Error('Bồn ' + o.MA_LSX + ' chưa gắn phụ lục nên chưa được chạy. Vào Kế hoạch sản xuất, ghi số phụ lục cho từng thành phẩm của bồn rồi ghi sản lượng lại.');
      if(String(l[iTT]) === 'Kế hoạch' || String(l[iTT]) === ''){ l[iTT] = 'Đang chạy'; doiL = true; } if(!l[iBD]){ l[iBD] = o.NGAY; doiL = true; }
    });
    sxGhi_(S, S.v); if(doiL) sxGhi_(L, L.v); bust_();
    return sxOut_(['SX_SAN_LUONG','LENH_SX']);
  } finally { lock.releaseLock(); }
};
// Lưu công thức pha chế của một bán thành phẩm
SRV.sxLuuCT = function(btp, lines){
  can_('SX_CONG_THUC', 'Sửa'); var ma = String(btp && btp.MA_BTP || '').trim().toUpperCase(); if(!ma) throw new Error('Thiếu mã bán thành phẩm.');
  var tong = 0; lines = (lines || []).filter(function(l){ return l.MA_HC && Number(l.TY_LE) > 0; }); lines.forEach(function(l){ tong += Number(l.TY_LE); }); if(tong > 100.0001) throw new Error('Tổng tỷ lệ ' + tong + '% vượt 100%.');
  var lock = lock_();
  try{
    var B = sxDoc_('SX_BTP'), C = sxDoc_('SX_CONG_THUC'), i = -1; B.v.forEach(function(r, k){ if(String(r[0]) === ma) i = k; });
    btp.MA_BTP = ma; btp.CAP_NHAT = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
    if(i < 0) B.v.push(rowOut_(B.h, btp, null)); else B.v[i] = rowOut_(B.h, btp, B.v[i]);
    // chốt công thức cũ vào các bồn chưa có bản chụp, để sửa công thức không làm đổi bồn đã lập
    var LS = sxDoc_('LENH_SX'), jB = LS.h.indexOf('MA_BTP'), jC = LS.h.indexOf('CT_CHOT'), cu = sxCtChot_(ma), chot = 0;
    if(cu && jB >= 0 && jC >= 0) LS.v.forEach(function(r){ if(String(r[jB]) === ma && !r[jC]){ r[jC] = cu; chot++; } });
    if(chot) sxGhi_(LS, LS.v);
    C.v = C.v.filter(function(r){ return String(r[1]) !== ma; });
    lines.forEach(function(l, k){ C.v.push(rowOut_(C.h, {ID:ma + '-' + ('0' + (k+1)).slice(-2), MA_BTP:ma, STT:k+1, MA_HC:String(l.MA_HC).toUpperCase(), TEN_GOI:l.TEN_GOI || '', TY_LE:Number(l.TY_LE), GHI_CHU:l.GHI_CHU || ''}, null)); });
    sxGhi_(B, B.v); sxGhi_(C, C.v); bust_();
    return sxOut_(['SX_BTP','SX_CONG_THUC','LENH_SX']);
  } finally { lock.releaseLock(); }
};

// 17/12: bồn thiếu phụ lục không được chuyển sang Đang chạy
function sxThieuPl_(ma){
  var T = sxDoc_('LSX_TP'), iM = T.h.indexOf('MA_LSX'), iP = T.h.indexOf('SO_PL'), n = 0, thieu = false;
  T.v.forEach(function(r){ if(String(r[iM]) === String(ma)){ n++; if(!String(r[iP] || '').trim()) thieu = true; } });
  return n === 0 || thieu;
}
(function(){
  var g = SRV.saveRow;
  SRV.saveRow = function(table, obj, isNew){
    if(SX_PL_BAT_BUOC_ && table === 'LENH_SX' && obj && String(obj.TRANG_THAI || '') === 'Đang chạy' && obj.MA_LSX && sxThieuPl_(obj.MA_LSX)) throw new Error('Bồn ' + obj.MA_LSX + ' chưa gắn phụ lục nên chưa được chuyển sang Đang chạy.');
    return g.apply(this, arguments);
  };
})();
