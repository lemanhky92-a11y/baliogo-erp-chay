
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
    giuP.forEach(function(r){ giuId[String(r[iId])] = 1; });
    kq.phieuCu = P.v.length - giuP.length; kq.phieuApp = giuP.length; kq.phieuMoi = d.PHIEU.v.length;
    var iDtA = P.h.indexOf('MA_DOI_TAC'), bbhc = giuP.filter(function(r){ return /^(BB|HC)$/.test(String(r[iK])); }), conLai = giuP.filter(function(r){ return !/^(BB|HC)$/.test(String(r[iK])); }); kq.dsApp = bbhc.concat(conLai).slice(0, 120).map(function(r){ return String(r[iK]) + ' · ' + String(r[iSo]) + ' · ' + String(S(r[iNg])).slice(0,10) + (/^(BB|HC)$/.test(String(r[iK])) ? ' · ' + String(r[iDtA]) : ''); }); kq.soBBHC = bbhc.length;
    var trung = {}; d.PHIEU.v.forEach(function(r){ if(giuId[r[0]]) trung[r[0]] = 1; }); kq.trungId = Object.keys(trung).length;
    var D = doc('DONG_PHIEU'), jP = D.h.indexOf('ID_PHIEU');
    var giuD = D.v.filter(function(r){ return giuId[String(r[jP])]; });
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

// 17/12: tài khoản bị khoá một nhà máy (NGUOI_DUNG.NHA_MAY) chỉ nhận dữ liệu nhân sự, chấm công, lương của nhà máy đó, lọc ngay ở máy chủ
(function(){
  var f = SRV.boot;
  SRV.boot = function(force){
    var r = f(force);
    if(!r || !r.me || r.me.admin || !r.me.nm || !r.z) return r;
    var nmOf = function(v){ return String(v || '').trim() === 'Bawin' ? 'Bawin' : 'Bali'; }, want = nmOf(r.me.nm);
    var nv = readC_('NHAN_VIEN', tz_()), iM = nv.h.indexOf('MA_NV'), iN = nv.h.indexOf('NHA_MAY'), mp = {};
    nv.v.forEach(function(x){ mp[String(x[iM])] = nmOf(iN < 0 ? '' : x[iN]); });
    var t = unzip_(r.z), own = String(r.me.manv || '');
    Object.keys(t).forEach(function(n){
      var T = t[n]; if(!T || !T.h || !T.v) return; var j = T.h.indexOf('MA_NV'); if(j < 0) return;
      T.v = T.v.filter(function(x){ var m = String(x[j] == null ? '' : x[j]); return !m || m === own || mp[m] == null || mp[m] === want; });
    });
    // phiếu kho, tồn, bồn, đơn mua: chỉ giữ dòng của nhà máy được phép
    var ci = function(T, c){ return (T && T.h && T.v) ? T.h.indexOf(c) : -1; };
    var loc = function(name, fn){ var T = t[name]; if(!T || !T.h || !T.v) return null; T.v = T.v.filter(fn); return T; };
    var nmCot = function(name){ var T = t[name], j = ci(T, 'NHA_MAY'); if(j < 0) return null; return loc(name, function(x){ return nmOf(x[j]) === want; }); };
    var giuPh = {}, P = nmCot('PHIEU'); if(P){ var iP = ci(P, 'ID_PHIEU'); P.v.forEach(function(x){ giuPh[String(x[iP])] = 1; }); }
    ['DONG_PHIEU', 'QC_KIEM'].forEach(function(nme){ var T = t[nme], j = ci(T, 'ID_PHIEU'); if(P && j >= 0) loc(nme, function(x){ return !x[j] || giuPh[String(x[j])]; }); });
    nmCot('TON_DAU'); nmCot('SX_YEU_CAU'); nmCot('SX_KH_NGAY');
    var giuL = {}, Ls = t.LENH_SX, okL = Ls && ci(Ls, 'NHA_MAY') >= 0, allL = {};
    if(okL){ var iL = ci(Ls, 'MA_LSX'); Ls.v.forEach(function(x){ allL[String(x[iL])] = 1; }); nmCot('LENH_SX'); t.LENH_SX.v.forEach(function(x){ giuL[String(x[iL])] = 1; }); }
    ['LSX_TP', 'SX_SAN_LUONG', 'PL_BON', 'QC_SX', 'QC_LOI', 'QC_VAN_DE', 'DA_DONG'].forEach(function(nme){ var T = t[nme], j = ci(T, 'MA_LSX'); if(okL && j >= 0) loc(nme, function(x){ var m = String(x[j] || ''); return !m || giuL[m] || !allL[m]; }); });
    var Dm = t.DON_MUA, giuD = {};
    if(Dm && ci(Dm, 'NHA_MAY') >= 0){ var jN = ci(Dm, 'NHA_MAY'), jD = ci(Dm, 'SO_DON'); Dm.v = Dm.v.filter(function(x){ var v = (String(x[jN] || '').trim() === 'NM2') ? 'Bawin' : 'Bali'; return v === want; }); Dm.v.forEach(function(x){ giuD[String(x[jD])] = 1; });
      var G = t.DON_MUA_GIAO, jG = ci(G, 'SO_DON'); if(G && jG >= 0) G.v = G.v.filter(function(x){ return !x[jG] || giuD[String(x[jG])]; }); }
    r.z = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(t), 'application/json')).getBytes());
    return r;
  };
})();

// 17/12: tài khoản khoá nhà máy không ghi được dữ liệu của người thuộc nhà máy khác
(function(){
  function nmCua_(){ var me = meNow_(); if(!me || me.admin || !me.nm) return null; var nmOf = function(v){ return String(v || '').trim() === 'Bawin' ? 'Bawin' : 'Bali'; };
    var nv = readC_('NHAN_VIEN', tz_()), iM = nv.h.indexOf('MA_NV'), iN = nv.h.indexOf('NHA_MAY'), mp = {}; nv.v.forEach(function(x){ mp[String(x[iM])] = nmOf(iN < 0 ? '' : x[iN]); });
    return {want: nmOf(me.nm), mp: mp, own: String(me.manv || '')}; }
  function kiem_(k, ma){ ma = String(ma || ''); if(k && ma && ma !== k.own && k.mp[ma] != null && k.mp[ma] !== k.want) throw new Error('Tài khoản này chỉ được sửa dữ liệu của nhà máy ' + k.want + '.'); }
  var g = SRV.saveRow;
  SRV.saveRow = function(table, obj, isNew){ if(obj && obj.MA_NV && table !== 'NGUOI_DUNG'){ kiem_(nmCua_(), obj.MA_NV); } return g.apply(this, arguments); };
  var l = SRV.luuThang;
  SRV.luuThang = function(table, ky, objs, cheDo){ var k = nmCua_(); if(k && objs) objs.forEach(function(o){ kiem_(k, o && o.MA_NV); }); return l.apply(this, arguments); };
})();
