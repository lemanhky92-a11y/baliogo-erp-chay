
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
// 24/12/2026: KHSX đã ra thì chỉ điều chỉnh, không huỷ. Mỗi lần lưu có thay đổi kế hoạch = một "lần" (KHSX_LAN), giữ nguyên bản đầy đủ + lý do.
BANG_MOI.KHSX_LAN = ['ID','NHA_MAY','SO_KHSX','NGAY_KH','LAN','LUC','NGUOI','LY_DO','GHI_CHU','SAU_CHOT','THAY_DOI','DU_LIEU'];
MOD_OF.KHSX_LAN = 'sx'; if(TABLES.indexOf('KHSX_LAN') < 0) TABLES.push('KHSX_LAN');
if(SCHEMA < 50) SCHEMA = 50;
if(SCHEMA < 51) SCHEMA = 51; // 26/12/2026: chạy npSuaNuaNgay_ (srv.js) một lần
// 26/12/2026 anh Kỳ duyệt: sửa một lần dòng bồn 12B044 (đã khoá): TP3NGI1103 túi 200ml không đóng thùng (quy cách 1), 4.950 túi, 0,2 lít/túi; ghi lần điều chỉnh KHSX 08 + nhật ký
if(SCHEMA < 52) SCHEMA = 52;
if(SCHEMA < 53) SCHEMA = 53; // 28/12/2026: cột TRUONG_BAWIN (DM_PHONG_BAN) + chạy npBawinChuyen_ (srv.js) một lần
if(SCHEMA < 54) SCHEMA = 54; // 30/12/2026: chạy sxYcNmPl_ một lần
// 30/12/2026: phụ lục chọn nhà máy Bawin (PL_JSON.nm = NM2) mà yêu cầu SX đang ghi Bali (sxYcTuDon_ từng gán cứng Bali): dựng lại các đơn đó. Chạy lại vô hại.
if(SCHEMA < 55) SCHEMA = 55; // 30/12/2026: chạy sxSuaCanKH_ một lần
if(SCHEMA < 56) SCHEMA = 56; // 31/12/2026: chạy sxSuaSoKhBw_ một lần
// 30/12/2026 (anh Hà tin 2627, anh Kỳ: lỗi ở đâu sửa ở đấy): bồn cũ lập trước khi KHSX tự tính số can (26/12) ghi SL_CAN_KH lệch với thùng × can/thùng
// (11B083: 155 thùng × 2 can mà ghi 930 can → KH hiện 8.928 lít thay vì 2.976). Sửa đúng các dòng dưới, chỉ khi còn giá trị cũ; chạy lại vô hại.
function sxSuaSoKhBw_(){ var CU = 'KHSX 10', MOI = 'KHSX 01', NG = '2027-01-02', L = sxDoc_('LENH_SX'), h = L.h, c = function(k){ return h.indexOf(k); }, n = 0, trung = false;
  L.v.forEach(function(x){ if(String(x[c('NHA_MAY')]) === 'Bawin' && String(sxS_(x[c('NGAY')])).slice(0, 7) === '2027-01' && String(x[c('SO_KHSX')]) === MOI) trung = true; });
  if(trung) return;
  L.v.forEach(function(x){ if(String(x[c('NHA_MAY')]) === 'Bawin' && String(x[c('SO_KHSX')]) === CU && String(sxS_(x[c('NGAY')])).slice(0, 10) === NG){ x[c('SO_KHSX')] = MOI; if(c('MA_KHSX') >= 0) x[c('MA_KHSX')] = 'BW27-KH01'; n++; } });
  if(!n) return; sxGhi_(L, L.v);
  var LN = sxDoc_('KHSX_LAN'), lh = LN.h, k = function(x){ return lh.indexOf(x); };
  LN.v.forEach(function(x){ if(String(x[k('NHA_MAY')]) === 'Bawin' && String(x[k('SO_KHSX')]) === CU && String(sxS_(x[k('NGAY_KH')])).slice(0, 10) === NG){ x[k('SO_KHSX')] = MOI; x[k('ID')] = 'Bawin|' + MOI + '|' + NG + '|' + x[k('LAN')]; } });
  sxGhi_(LN, LN.v);
  try{ nkGhi_([{nguoi:'Trợ lý ERP', tk:'he-thong', vt:'Hệ thống', hd:'Sửa', ph:'sx', bang:'Kế hoạch sản xuất', dt:'Bawin ' + NG, mt:'Kế hoạch Bawin ngày 02/01/2027 bị đánh số nối tiếp tháng 12 (KHSX 10), đổi về KHSX 01 (' + n + ' bồn)'}]); }catch(e){}
}
function sxSuaCanKH_(){ var SUA = {'BL26-11B083:1':930, 'BL26-12B018:2':619, 'BL26-11B096:1':248, 'BW26-12B020:1':155, 'BW26-12B021:1':155}, T = sxDoc_('LSX_TP'), h = T.h, c = function(k){ return h.indexOf(k); }, doi = {}, mt = [];
  T.v.forEach(function(x){ var id = String(x[c('ID')]); if(!(id in SUA) || Number(x[c('SL_CAN_KH')]) !== SUA[id]) return; var moi = (Number(x[c('SL_THUNG_KH')]) || 0) * (Number(x[c('CAN_THUNG')]) || 1); x[c('SL_CAN_KH')] = moi; doi[String(x[c('MA_LSX')])] = 1; mt.push(id + ': ' + SUA[id] + ' → ' + moi + ' can'); });
  if(!mt.length) return; sxGhi_(T, T.v);
  var L = sxDoc_('LENH_SX'), lh = L.h, tong = {}; T.v.forEach(function(x){ var m = String(x[c('MA_LSX')]); if(doi[m]) tong[m] = (tong[m] || 0) + (Number(x[c('SL_CAN_KH')]) || 0); });
  L.v.forEach(function(x){ var m = String(x[lh.indexOf('MA_LSX')]); if(doi[m]) x[lh.indexOf('SL_KE_HOACH')] = tong[m]; }); sxGhi_(L, L.v);
  var S = sxDoc_('SX_SAN_LUONG'), sh = S.h, sd = false; S.v.forEach(function(x){ if(String(x[sh.indexOf('ID')]) === 'C-261126-4d87fa' && Number(x[sh.indexOf('SL_CAN')]) === 924){ x[sh.indexOf('SL_CAN')] = 308; sd = true; mt.push('Sản lượng 26/11 bồn 11B083: 924 → 308 can'); } }); if(sd) sxGhi_(S, S.v);
  try{ nkGhi_([{nguoi:'Trợ lý ERP', tk:'he-thong', vt:'Hệ thống', hd:'Sửa', ph:'sx', bang:'Kế hoạch sản xuất', dt:'Số can kế hoạch', mt:'Số can lệch thùng × can/thùng: ' + mt.join('; ')}]); }catch(e){}
}
function sxYcNmPl_(){ var db = read_('DON_BAN', tz_()), D = db.h, iPj = D.indexOf('PL_JSON'), iS = D.indexOf('SO_DON'), bw = {}; if(iPj < 0) return;
  db.v.forEach(function(r){ var j = String(r[iPj] || ''); if(!j) return; try{ if(JSON.parse(j).nm === 'NM2') bw[String(r[iS])] = 1; }catch(e){} });
  var Y = sxDoc_('SX_YEU_CAU'), h = Y.h, sai = {};
  Y.v.forEach(function(x){ if(String(x[h.indexOf('NGUON')]) === 'Kinh doanh' && bw[String(x[h.indexOf('SO_YC')])] && String(x[h.indexOf('NHA_MAY')]) !== 'Bawin') sai[String(x[h.indexOf('SO_YC')])] = 1; });
  Object.keys(sai).forEach(function(so){ sxYcTuDon_(so);
    try{ nkGhi_([{nguoi:'Trợ lý ERP', tk:'he-thong', vt:'Hệ thống', hd:'Sửa', ph:'sx', bang:'Tiến độ đơn hàng', dt:so, mt:'Yêu cầu SX của phụ lục Bawin ' + so + ' ghi nhầm nhà máy Bali, chuyển về Bawin'}]); }catch(e){} });
}
function sxSua12B044_(){ var T = sxDoc_('LSX_TP'), h = T.h, c = function(k){ return h.indexOf(k); }, r = null;
  T.v.forEach(function(x){ if(String(x[c('ID')]) === 'BL26-12B044:2' && String(x[c('MA_HANG_TP')]) === 'TP3NGI1103' && Number(x[c('CAN_THUNG')]) === 2 && Number(x[c('SL_THUNG_KH')]) === 4950) r = x; });
  if(!r) return;
  r[c('QUY_CACH')] = '1 túi/thùng'; r[c('CAN_THUNG')] = 1; r[c('LIT_CAN')] = 0.2; r[c('SL_CAN_KH')] = 4950;
  sxGhi_(T, T.v);
  var L = sxDoc_('LENH_SX'), k = 'Bali|KHSX 08|2026-12-12', LN = sxDoc_('KHSX_LAN'), iID = LN.h.indexOf('ID'), iLan = LN.h.indexOf('LAN'), lan = 0;
  LN.v.forEach(function(x){ if(String(x[iID]).indexOf(k + '|') === 0) lan = Math.max(lan, Number(x[iLan]) || 0); });
  var td = 'Bồn 12B044: TP3NGI1103 2 túi/thùng, 3 lít/túi, 9.900 túi → 1 túi/thùng (không đóng thùng), 0,2 lít/túi, 4.950 túi', nay = [];
  try{ nay = sxKhChup_(L, sxDoc_('LSX_TP'), sxKhNhom_(L, 'Bali', 'KHSX 08', '2026-12-12')); }catch(e){}
  sxGhi_(LN, LN.v.concat([rowOut_(LN.h, {ID:k + '|' + (lan + 1), NHA_MAY:'Bali', SO_KHSX:'KHSX 08', NGAY_KH:'2026-12-12', LAN:lan + 1, LUC:Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'), NGUOI:'Trợ lý ERP (anh Kỳ duyệt 26/12)', LY_DO:'Kế hoạch lập sai', GHI_CHU:'Anh Hà báo 26/12: kế hoạch 4.950 túi nhưng ERP nhân đôi do quy cách sai; bồn đã khoá nên sửa thẳng theo duyệt của Quản lý', SAU_CHOT:'Có', THAY_DOI:td, DU_LIEU:JSON.stringify(nay)}, null)]));
  try{ nkGhi_([{nguoi:'Trợ lý ERP (anh Kỳ duyệt 26/12)', tk:'he-thong', vt:'Hệ thống', hd:'Sửa', ph:'sx', bang:'Kế hoạch sản xuất', dt:'BL26-12B044', mt:td + ' · lý do: Kế hoạch lập sai'}]); }catch(e){}
}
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
// Chụp nội dung một KHSX (các bồn chưa huỷ) để lưu thành một lần
function sxKhNhom_(L, nm, soKH, ngay){ var iN = L.h.indexOf('NHA_MAY'), iS = L.h.indexOf('SO_KHSX'), iD = L.h.indexOf('NGAY'), o = [];
  L.v.forEach(function(r, i){ if(String(r[iN] || 'Bali') === nm && String(r[iS] || '') === soKH && String(sxS_(r[iD]) || '').slice(0, 10) === ngay) o.push(i); }); return o; }
function sxKhChup_(L, T, idx){ var g = function(r, c){ var k = L.h.indexOf(c); return k < 0 ? '' : r[k]; }, tg = function(r, c){ return r[T.h.indexOf(c)]; }, ds = [];
  idx.forEach(function(i){ var r = L.v[i]; if(String(g(r, 'TRANG_THAI')) === 'Huỷ') return; var ma = String(r[0]);
    ds.push({ma:ma, so:String(g(r, 'SO_BON') || ma), bon:String(g(r, 'BON') || ''), btp:String(g(r, 'MA_BTP') || ''), tenBtp:String(g(r, 'TEN_BTP') || ''), m3:Number(g(r, 'M3')) || 0, phoi:Number(g(r, 'PHOI_M3')) || 0,
      tps:T.v.filter(function(t){ return String(t[1]) === ma; }).map(function(t){ return {tp:String(tg(t, 'MA_HANG_TP')), ten:String(tg(t, 'TEN_TP') || ''), thung:Number(tg(t, 'SL_THUNG_KH')) || 0, can:Number(tg(t, 'SL_CAN_KH')) || 0, giao:String(tg(t, 'GIAO_TP') || ''), pl:String(tg(t, 'SO_PL') || '')}; })}); });
  return ds.sort(function(a, b){ return a.so < b.so ? -1 : a.so > b.so ? 1 : 0; }); }
// KHSX 14 (Bali, 22/12) bị sửa thẳng trước khi có chức năng điều chỉnh; bản ra ban đầu đã chụp lại sáng 24/12.
// Chạy một lần khi nâng cấp SCHEMA 50: bản chụp = lần 1, bản hiện tại = lần 2 (chưa ghi lý do).
var SX_LAN_GOC_ = {'Bali|KHSX 14|2026-12-22': [{"ma":"BL26-12B084","so":"12B084","bon":"Bồn 1","btp":"BTPNGI607","tenBtp":"Túi nước giặt Bali Victoria hương Dnee","m3":10,"phoi":0,"tps":[{"tp":"TP3NGI1102","ten":"Túi nước giặt bali victoria nhãn quyến rũ 3l ( hương dnee)","thung":825,"can":1650,"giao":"24.12","pl":"PL03"}]},{"ma":"BL26-12B085","so":"12B085","bon":"Bồn 2","btp":"BTPNGI358","tenBtp":"Nước giặt xả cao cấp Baliogo hương NTC 724-Tulip","m3":10,"phoi":0,"tps":[{"tp":"TP3NGI0718X6","ten":"Nước giặt xả cao cấp BALI nhãn hoa Tulip 2 lít (tem đỏ, can đỏ) (6 can/thùng)","thung":825,"can":4950,"giao":"24.12","pl":"PL CŨ BALI HƯNG YÊN"}]},{"ma":"BL26-12B086","so":"12B086","bon":"Bồn 3","btp":"BTPNGI431","tenBtp":"Túi nước giặt xả cao cấp Bali Gold Plus xanh","m3":10,"phoi":0,"tps":[{"tp":"TP3NGI1044","ten":"Túi nước giặt xả cao cấp Bali Gold Plus xanh _hương hoa cỏ gỗ 3,0lit X 4 TÚI/ THÙNG","thung":825,"can":3300,"giao":"24.12","pl":"PL CŨ BALI HƯNG YÊN"}]},{"ma":"BL26-12B087","so":"12B087","bon":"Bồn 8","btp":"BTPNGI170","tenBtp":"Nước giặt xả xanh FAMY","m3":3,"phoi":0,"tps":[{"tp":"TP3NGI0460","ten":"Nước giặt xả Famy nhãn Đại Dương 10kg can trần","thung":309,"can":309,"giao":"24.12","pl":"PL37"}]},{"ma":"BL26-12B088","so":"12B088","bon":"Bồn 9","btp":"BTPNGI532","tenBtp":"Túi nước giặt xả cao cấp  Bomi-Xtra nhãn hương hoa Quyến rũ (túi hồng-CNN)","m3":3,"phoi":0,"tps":[{"tp":"TP3NGI0993","ten":"Túi nước giặt xả cao cấp Bomi-Xtra nhãn hương hoa Quyến rũ 2,0lit (túi hồng-CNN) x 2 túi/ thùng","thung":742,"can":1484,"giao":"24.12","pl":"PL18 BOMI"}]},{"ma":"BL26-12B089","so":"12B089","bon":"Bồn 10","btp":"BTPNGI613","tenBtp":"Nước giặt LACIR MATIC nhãn Cô Tấm","m3":3,"phoi":0,"tps":[{"tp":"TP3NGI1104","ten":"Nước giặt xả Lacir Matic linh lan ( nhà của tấm ) 3,6 kg","thung":146,"can":876,"giao":"24.12","pl":"PL01"}]}]};
function sxLanGoc_(){ var LN = sxDoc_('KHSX_LAN'), L = sxDoc_('LENH_SX'), T = sxDoc_('LSX_TP'), iID = LN.h.indexOf('ID'), them = [];
  Object.keys(SX_LAN_GOC_).forEach(function(k){ var p = k.split('|'), du = SX_LAN_GOC_[k], nay, doi, x = {NHA_MAY:p[0], SO_KHSX:p[1], NGAY_KH:p[2]};
    if(LN.v.some(function(r){ return String(r[iID]).indexOf(k + '|') === 0; })) return;
    nay = sxKhChup_(L, T, sxKhNhom_(L, p[0], p[1], p[2])); doi = sxKhSo_(du, nay);
    them.push(rowOut_(LN.h, Object.assign({ID:k + '|1', LAN:1, LUC:p[2], LY_DO:'Ra kế hoạch', GHI_CHU:'Bản chụp lại sáng 24/12', DU_LIEU:JSON.stringify(du)}, x), null));
    if(doi.length) them.push(rowOut_(LN.h, Object.assign({ID:k + '|2', LAN:2, LUC:'2026-12-24', LY_DO:'Chưa ghi lý do', GHI_CHU:'Sửa thẳng trên kế hoạch, trước khi có chức năng điều chỉnh', THAY_DOI:doi.join('\n'), DU_LIEU:JSON.stringify(nay)}, x), null)); });
  if(them.length) sxGhi_(LN, LN.v.concat(them)); }
// So hai lần: chỉ tính thay đổi kế hoạch (bồn, BTP, khối, thành phẩm, số lượng, ngày giao); phụ lục, bồn khuấy, giờ không tính
function sxKhSo_(a, b){ var o = [], A = {}, B = {}; a.forEach(function(x){ A[x.ma] = x; }); b.forEach(function(x){ B[x.ma] = x; });
  a.forEach(function(x){ if(!B[x.ma]) o.push('Bỏ bồn ' + x.so + ' (' + (x.btp || '') + ', ' + x.m3 + ' m³)'); });
  b.forEach(function(y){ var x = A[y.ma]; if(!x){ o.push('Thêm bồn ' + y.so + ' (' + (y.btp || '') + ', ' + y.m3 + ' m³, ' + y.tps.map(function(t){ return t.tp + ' ' + t.thung + ' thùng'; }).join('; ') + ')'); return; }
    var d = []; if(x.btp !== y.btp) d.push('BTP ' + x.btp + ' → ' + y.btp); if(x.m3 !== y.m3) d.push(x.m3 + ' → ' + y.m3 + ' m³'); if(x.phoi !== y.phoi) d.push('phối ' + x.phoi + ' → ' + y.phoi + ' m³');
    var TA = {}, TB = {}; x.tps.forEach(function(t){ TA[t.tp] = t; }); y.tps.forEach(function(t){ TB[t.tp] = t; });
    x.tps.forEach(function(t){ if(!TB[t.tp]) d.push('bỏ ' + t.tp + ' (' + t.thung + ' thùng)'); });
    y.tps.forEach(function(t){ var u = TA[t.tp]; if(!u) d.push('thêm ' + t.tp + ' ' + t.thung + ' thùng'); else { if(u.thung !== t.thung || u.can !== t.can) d.push(t.tp + ' ' + u.thung + ' → ' + t.thung + ' thùng'); if(u.giao !== t.giao) d.push(t.tp + ' giao ' + (u.giao || '–') + ' → ' + (t.giao || '–')); } });
    if(d.length) o.push('Bồn ' + y.so + ': ' + d.join(', ')); });
  return o; }
SRV.sxLuuKH = function(o){
  var me = can_('LENH_SX', 'Sửa'); if(!o || !o.ngay) throw new Error('Thiếu ngày ra kế hoạch.'); if(!o.bons || !o.bons.length) throw new Error('Kế hoạch chưa có bồn nào.');
  var nm = o.nm === 'Bawin' ? 'Bawin' : 'Bali', lock = lock_();
  try{
    var L = sxDoc_('LENH_SX'), T = sxDoc_('LSX_TP'), co = {}, ds = []; L.v.forEach(function(r, i){ co[String(r[0])] = i; });
    var soKH = String(o.soKH || '').trim(), mKH = /(\d+)/.exec(soKH);
    var LN = sxDoc_('KHSX_LAN'), lh = function(c){ return LN.h.indexOf(c); }, cu = o.cu || {soKH:soKH, ngay:o.ngay}, cuS = String(cu.soKH || ''), cuD = String(cu.ngay || '').slice(0, 10);
    var cuaKH = function(r){ return String(r[lh('NHA_MAY')]) === nm && String(r[lh('SO_KHSX')]) === cuS && String(sxS_(r[lh('NGAY_KH')]) || '').slice(0, 10) === cuD; };
    var lans = LN.v.filter(cuaKH).sort(function(a, b){ return Number(a[lh('LAN')]) - Number(b[lh('LAN')]); }), idx0 = sxKhNhom_(L, nm, cuS, cuD), truoc = sxKhChup_(L, T, idx0);
    var SLm = {}, PKm = {}; sxDoc_('SX_SAN_LUONG').v.forEach(function(r){ SLm[String(r[2])] = 1; }); (function(D){ var j = D.h.indexOf('MA_LSX'); D.v.forEach(function(r){ if(r[j]) PKm[String(r[j])] = 1; }); })(sxDoc_('DONG_PHIEU'));
    var daChay = truoc.some(function(x){ return SLm[x.ma] || PKm[x.ma]; });
    // 26/12: quy cách, dung tích lấy từ danh mục; bồn hoàn thành khoá; chặn vượt dung tích bồn
    var trBy = {}; truoc.forEach(function(x){ trBy[x.ma] = x; });
    var HD = sxDoc_('DM_HANG'), DMH = {}; (function(){ var a = HD.h.indexOf('MA_HANG'), b2 = HD.h.indexOf('TEN_HANG'), c = HD.h.indexOf('DVT'), d = HD.h.indexOf('QUY_CACH'), e = HD.h.indexOf('DUNG_TICH_L');
      HD.v.forEach(function(r){ DMH[String(r[a]).trim().toUpperCase()] = {ten:String(r[b2] || ''), dvt:String(r[c] || ''), qc:Number(r[d]) || 0, lit:Number(r[e]) || 0}; }); })();
    var iTT0 = L.h.indexOf('TRANG_THAI');
    o.bons.forEach(function(b){
      var k = sxMaBon_(nm, b.so, o.ngay), tps = (b.tps || []).filter(function(t){ return t.tp; }); if(!tps.length) throw new Error('Bồn ' + k.so + ' chưa có thành phẩm.');
      var tr0 = trBy[k.ma], tt0 = co[k.ma] != null ? String(L.v[co[k.ma]][iTT0] || '') : '';
      var doiB = !tr0 || sxKhSo_([tr0], [{ma:k.ma, so:k.so, btp:String(b.btp || '').toUpperCase(), m3:Number(b.m3) || 0, phoi:Number(b.phoi) || 0, tps:tps.map(function(t){ return {tp:String(t.tp), thung:Number(t.thung) || 0, can:Number(t.can) || 0, giao:String(t.giao || '')}; })}]).length > 0;
      if(tt0 === 'Hoàn thành'){
        if(doiB && !me.admin) throw new Error('Bồn ' + k.so + ' đã hoàn thành nên khoá, không điều chỉnh được. Cần sửa số liệu thì báo Quản lý.');
        if(!doiB){ var rH = L.v[co[k.ma]], jS = L.h.indexOf('SO_KHSX'), jN = L.h.indexOf('NGAY'), jK = L.h.indexOf('MA_KHSX'); rH[jS] = soKH; rH[jN] = o.ngay; if(jK >= 0) rH[jK] = mKH ? (k.ma.slice(0, 4) + '-KH' + ('0' + mKH[1]).slice(-2)) : rH[jK]; ds.push(k.ma); return; }
      }
      var litB = 0, thieuDM = '';
      tps.forEach(function(t){ var h = DMH[String(t.tp).trim().toUpperCase()]; if(!h) return; var qc = h.qc, lit = litChuan_(h.ten, qc, h.lit);
        if(qc > 0 && lit > 0){ t.ct = qc; t.lit = lit; t.qc = qc + ' ' + (h.dvt || 'can').toLowerCase() + '/thùng';
          var th = Number(t.thung) || 0, cn = Number(t.can) || 0; if(th > 0 && Math.abs(cn - th * qc) > qc * 0.01 + 1) t.can = Math.round(th * qc); else if(!(th > 0) && cn > 0) t.thung = Math.round(cn / qc * 100) / 100; }
        else if(doiB && tt0 !== 'Huỷ') thieuDM = thieuDM || (t.tp + ' chưa có ' + (!(qc > 0) ? 'quy cách (số can/chai/túi một thùng)' : 'dung tích (lít một can/chai/túi)'));
        litB += (Number(t.can) || 0) * (Number(t.lit) || 0); });
      if(thieuDM) throw new Error('Bồn ' + k.so + ': thành phẩm ' + thieuDM + ' trong danh mục hàng. Vào Kho vận › Danh mục › Hàng hoá nhập rồi lưu lại kế hoạch.');
      var capB = ((Number(b.m3) || 0) + (Number(b.phoi) || 0)) * 1000;
      if(doiB && tt0 !== 'Huỷ' && capB > 0 && litB > capB * 1.1) throw new Error('Bồn ' + k.so + ': thành phẩm ' + Math.round(litB) + ' lít, vượt dung tích bồn ' + capB + ' lít quá 10%. Kiểm tra lại số thùng, số can hoặc số khối.');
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
    // Bồn của kế hoạch cũ không còn trong bản điều chỉnh: chuyển Huỷ (không xoá) để giữ lịch sử
    var iTT = L.h.indexOf('TRANG_THAI'), iSo = L.h.indexOf('SO_KHSX'), iNg = L.h.indexOf('NGAY'), iKH = L.h.indexOf('MA_KHSX');
    if(o.cu) idx0.forEach(function(i){ var r = L.v[i], ma = String(r[0]); if(ds.indexOf(ma) >= 0) return;
      if(String(r[iTT]) !== 'Huỷ'){ if(SLm[ma] || PKm[ma]) throw new Error('Bồn ' + (r[L.h.indexOf('SO_BON')] || ma) + ' đã có sản lượng hoặc phiếu kho, không bỏ khỏi kế hoạch được.'); r[iTT] = 'Huỷ'; }
      r[iSo] = soKH; r[iNg] = o.ngay; if(iKH >= 0) r[iKH] = mKH ? (ma.slice(0, 4) + '-KH' + ('0' + mKH[1]).slice(-2)) : ''; });
    var sau = sxKhChup_(L, T, sxKhNhom_(L, nm, soKH, String(o.ngay).slice(0, 10))), me2 = meNow_(), luc = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm');
    LN.v.forEach(function(r){ if(cuaKH(r)){ r[lh('SO_KHSX')] = soKH; r[lh('NGAY_KH')] = o.ngay; r[lh('ID')] = nm + '|' + soKH + '|' + o.ngay + '|' + r[lh('LAN')]; } });
    var lan = function(n, x){ x.ID = nm + '|' + soKH + '|' + o.ngay + '|' + n; x.NHA_MAY = nm; x.SO_KHSX = soKH; x.NGAY_KH = o.ngay; x.LAN = n; var r = rowOut_(LN.h, x, null); LN.v.push(r); return r; };
    if(!lans.length && truoc.length) lans = [lan(1, {LUC:'', NGUOI:'', LY_DO:'Ra kế hoạch', GHI_CHU:'Bản trước điều chỉnh, ghi lại khi điều chỉnh lần đầu', SAU_CHOT:'', THAY_DOI:'', DU_LIEU:JSON.stringify(truoc)})];
    if(!lans.length) lan(1, {LUC:luc, NGUOI:me2.ten || '', LY_DO:'Ra kế hoạch', GHI_CHU:'', SAU_CHOT:'', THAY_DOI:'', DU_LIEU:JSON.stringify(sau)});
    else { var cuoi = lans[lans.length-1], doi = sxKhSo_(JSON.parse(cuoi[lh('DU_LIEU')] || '[]'), sau);
      if(doi.length){ var lyDo = String(o.lyDo || '').trim(); if(!lyDo) throw new Error('Kế hoạch có thay đổi (' + doi[0] + (doi.length > 1 ? '...' : '') + '). Chọn lý do điều chỉnh rồi lưu lại.');
        lan(Number(cuoi[lh('LAN')]) + 1, {LUC:luc, NGUOI:me2.ten || '', LY_DO:lyDo, GHI_CHU:String(o.ghiChu || '').trim(), SAU_CHOT:daChay ? 'Có' : '', THAY_DOI:doi.join('\n'), DU_LIEU:JSON.stringify(sau)}); } }
    sxGhi_(L, L.v); sxGhi_(T, T.v); sxGhi_(LN, LN.v); bust_();
    try{ nkGhi_([{hd:'Lưu', ph:'sx', bang:'LENH_SX', dt:(soKH || '') + ' · ' + ds.length + ' bồn'}]); }catch(e){}
    var r = sxOut_(['LENH_SX','LSX_TP','KHSX_LAN']); r.ds = ds; return r;
  } finally { lock.releaseLock(); }
};
SRV.sxXoaBon = function(ma){
  can_('LENH_SX', 'Xoá'); var lock = lock_();
  try{
    var S = sxDoc_('SX_SAN_LUONG'); if(S.v.some(function(r){ return String(r[2]) === String(ma); })) throw new Error('Bồn này đã có sản lượng chiết rót, không xoá được. Chuyển trạng thái Huỷ nếu cần.');
    var D = sxDoc_('DONG_PHIEU'), j = D.h.indexOf('MA_LSX'); if(D.v.some(function(r){ return String(r[j]) === String(ma); })) throw new Error('Bồn này đã có phiếu kho, không xoá được.');
    var L = sxDoc_('LENH_SX'), T = sxDoc_('LSX_TP'), iS = L.h.indexOf('SO_KHSX');
    if(L.v.some(function(r){ return String(r[0]) === String(ma) && String(r[iS] || '').trim(); })) throw new Error('Bồn này thuộc kế hoạch sản xuất. Vào Kế hoạch sản xuất, bấm "Điều chỉnh" rồi bỏ bồn để giữ lịch sử.');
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

// 26/12: sửa Danh mục hàng ghi rõ giá trị cũ → mới vào nhật ký; thành phẩm phải có quy cách và dung tích
var NK_DOI_ = '';
(function(){
  var g = SRV.saveRow;
  SRV.saveRow = function(table, obj, isNew){
    if(table !== 'DM_HANG' || !obj) return g.apply(this, arguments);
    var n = function(x){ return x == null ? '' : String(x).trim(); }, so = function(x){ return Number(n(x)) || 0; };
    if(n(obj.LOAI_HANG) === 'Thành phẩm' && (!(so(obj.QUY_CACH) > 0) || !(so(obj.DUNG_TICH_L) > 0))) throw new Error('Thành phẩm ' + n(obj.MA_HANG) + ' phải có Quy cách (số can/chai/túi một thùng) và Dung tích (lít một can/chai/túi).');
    var doi = [];
    if(!isNew){ var H = sxDoc_('DM_HANG'), iM = H.h.indexOf('MA_HANG'), cu = null; H.v.forEach(function(r){ if(n(r[iM]).toUpperCase() === n(obj.MA_HANG).toUpperCase()) cu = r; });
      if(cu) Object.keys(obj).forEach(function(c){ var j = H.h.indexOf(c); if(j < 0) return; var a = cu[j] instanceof Date ? sxS_(cu[j]) : n(cu[j]), b = n(obj[c]);
        if(a === b || (a !== '' && b !== '' && !isNaN(Number(a)) && !isNaN(Number(b)) && Number(a) === Number(b))) return; doi.push(c + ': ' + (a === '' ? '(trống)' : a) + ' → ' + (b === '' ? '(trống)' : b)); }); }
    NK_DOI_ = isNew ? '' : (doi.length ? doi.join('; ') : 'không đổi giá trị');
    try{ return g.apply(this, arguments); } finally { NK_DOI_ = ''; }
  };
})();
