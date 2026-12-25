var rowsGoc=null;
var nmChon=()=>(st.sxnm==='Bali'||st.sxnm==='Bawin')?st.sxnm:'';
var nmLoc=r=>!nmChon()||nmDong(r)===nmChon();
var nmNV=n=>!nmChon()||(!!n&&nmOf(n.NHA_MAY)===nmChon());
var _nmPo=null,_nmPoK=null;
function vhSX(ky){const A=SX(),nm=nmChon(),okNm=b=>!nm||(b&&b.nm===nm);
 const SL=A.SL.filter(s=>vhTrong(s.ngay,ky)&&okNm(A.by[s.MA_LSX]));
 const chiet=SL.filter(s=>s.chiet),can=chiet.reduce((a,s)=>a+s.can,0),lit=chiet.reduce((a,s)=>a+s.lit,0);
 const trongKy={};chiet.forEach(s=>trongKy[s.MA_LSX]=(trongKy[s.MA_LSX]||0)+s.can);
 const dau={};A.SL.forEach(s=>{if(s.chiet&&s.ngay&&(!dau[s.MA_LSX]||s.ngay<dau[s.MA_LSX]))dau[s.MA_LSX]=s.ngay});
 const B=A.B.filter(b=>okNm(b)&&b.tt!=='Huỷ'&&(trongKy[b.MA_LSX]||b.tt==='Đang chạy'));
 const xong=A.B.filter(b=>okNm(b)&&b.tt==='Hoàn thành'&&b.khCan>0&&vhTrong(String(b.NGAY_HOAN_THANH||'').slice(0,10)||b.ngaySX,ky));
 const khX=xong.reduce((a,b)=>a+b.khCan,0),ttX=xong.reduce((a,b)=>a+Math.min(b.ttCan,b.khCan*1.5),0);
 const chay=A.B.filter(b=>okNm(b)&&b.tt==='Đang chạy'),lau=chay.filter(b=>dau[b.MA_LSX]&&vhNgay(dau[b.MA_LSX],NOW)>7);
 // năng suất theo tổ (mọi công đoạn, kể cả dán tem)
 const T={};let thieuGio=0;SL.forEach(s=>{const k=(s.TO_SX||'').trim()||('('+(s.CONG_DOAN||'chưa ghi tổ')+')');const o=T[k]=T[k]||{k,n:0,can:0,lit:0,gc:0,canGc:0,kd:0,r:[]};
  o.n++;o.r.push(s);o.can+=s.can;o.lit+=s.lit;o.kd+=vhN(s.KHONG_DAT);const a=vhGio(s.TU_GIO),b=vhGio(s.DEN_GIO),ng=vhN(s.SO_NGUOI);
  if(a!=null&&b!=null&&ng>0){let h=b-a;if(h<=0)h+=24;o.gc+=h*ng;o.canGc+=s.can}else thieuGio++});
 const to=Object.values(T).sort((a,b)=>b.can-a.can);const gc=to.reduce((a,o)=>a+o.gc,0),canGc=to.reduce((a,o)=>a+o.canGc,0);
 const ngay={};chiet.forEach(s=>ngay[s.ngay]=(ngay[s.ngay]||0)+s.can);
 return {A,SL,can,lit,trongKy,B,xong,khX,ttX,kpi1:vhPct(ttX,khX),chay,lau,to,gc,canGc,ns:gc?canGc/gc:null,thieuGio,ngay,dau}}
function vhCL(ky){const Q=rows('QC_KIEM').filter(q=>vhTrong(q.NGAY,ky)&&q.KET_QUA&&q.KET_QUA!=='Chưa kiểm'&&nmLoc(q));
 const dat=Q.filter(q=>q.KET_QUA==='Đạt').length,dk=Q.filter(q=>q.KET_QUA==='Đạt có điều kiện').length,kd=Q.filter(q=>q.KET_QUA==='Không đạt').length;
 const N={};Q.forEach(q=>{const k=q.MA_DOI_TAC||'(chưa gắn NCC)',o=N[k]=N[k]||{k,lo:0,dat:0,dk:0,kd:0,mau:0,loi:0,r:[]};o.lo++;o.r.push(q);if(q.KET_QUA==='Đạt')o.dat++;else if(q.KET_QUA==='Không đạt')o.kd++;else o.dk++;o.mau+=vhN(q.SL_MAU);o.loi+=vhN(q.SL_LOI)});
 const S=rows('QC_SX').filter(q=>vhTrong(q.NGAY,ky)&&nmLoc(q)),mau=S.reduce((a,q)=>a+vhN(q.SL_MAU),0),loi=S.reduce((a,q)=>a+vhN(q.SL_LOI),0);
 const TS={};S.forEach(q=>{const k=q.TO_SX||q.CHUYEN||'(chưa ghi tổ)',o=TS[k]=TS[k]||{k,lan:0,dat:0,mau:0,loi:0,r:[]};o.lan++;o.r.push(q);if(q.KET_QUA==='Đạt')o.dat++;o.mau+=vhN(q.SL_MAU);o.loi+=vhN(q.SL_LOI)});
 const L=rows('QC_LOI').filter(q=>vhTrong(q.NGAY,ky)&&nmLoc(q)),LL={};L.forEach(q=>{const k=q.LOAI_LOI||'(chưa ghi loại lỗi)',o=LL[k]=LL[k]||{k,cd:new Set(),kiem:0,loi:0,lan:0,r:[]};o.lan++;o.r.push(q);o.kiem+=vhN(q.SL_KIEM);o.loi+=vhN(q.SL_LOI);if(q.CONG_DOAN)o.cd.add(q.CONG_DOAN)});
 const V=rows('QC_VAN_DE').filter(nmLoc),mo=V.filter(v=>v.TRANG_THAI!=='Đã đóng'),qh=mo.filter(v=>v.HAN&&String(v.HAN).slice(0,10)<NOW);
 const moi=V.filter(v=>vhTrong(v.NGAY,ky)),dong=V.filter(v=>v.TRANG_THAI==='Đã đóng'&&vhTrong(v.NGAY_DUYET||v.NGAY,ky)),dongDung=dong.filter(v=>!v.HAN||String(v.NGAY_DUYET||v.NGAY).slice(0,10)<=String(v.HAN).slice(0,10));
 return {Q,dat,dk,kd,kpi5:vhPct(dat+dk,Q.length),ncc:Object.values(N).sort((a,b)=>b.kd-a.kd||b.lo-a.lo),S,mau,loi,kpi6:mau?vhPct(mau-loi,mau):null,to:Object.values(TS).sort((a,b)=>b.loi-a.loi),
  loiTop:Object.values(LL).sort((a,b)=>b.loi-a.loi),V,mo,qh,moi,dong,dongDung,kpi7:vhPct(dongDung.length,dong.length),khongHan:mo.filter(v=>!v.HAN).length,
  kxd:nmChon()?['QC_KIEM','QC_SX','QC_LOI'].reduce((a,t)=>a+rows(t).filter(q=>vhTrong(q.NGAY,ky)&&!nmDong(q)).length,0)+rows('QC_VAN_DE').filter(q=>!nmDong(q)).length:0}}
function vhKV(ky){const nm=nmChon(),P=M.phieu.filter(p=>p.tt!=='Huỷ'&&vhTrong(p.ngay,ky)&&(!nm||p.nm===nm)),K={};
 P.forEach(p=>{const k=KN(p.kho)||p.kho||'(chưa ghi kho)',o=K[k]=K[k]||{k,pn:0,px:0,dn:0,dx:0,r:[]};o.r.push(p);const nhap=p.lines.some(l=>l.n),xuat=p.lines.some(l=>l.x);if(nhap)o.pn++;if(xuat)o.px++;p.lines.forEach(l=>{if(l.n)o.dn++;if(l.x)o.dx++})});
 const it=M.items.filter(i=>i.ten!=='(chưa có trong danh mục)'&&(!nm||(i.s&&i.s[nm]))),coMin=it.filter(i=>+i.min>0),duoi=coMin.filter(i=>i.ton<+i.min),am=it.filter(i=>i.ton<0);
 const ngoaiDM=M.items.filter(i=>i.ten==='(chưa có trong danh mục)').length;
 return {P,kho:Object.values(K).sort((a,b)=>(b.pn+b.px)-(a.pn+a.px)),it,coMin,duoi,am,ngoaiDM,pn:P.filter(p=>p.lines.some(l=>l.n)).length,px:P.filter(p=>p.lines.some(l=>l.x)).length}}
function vhMH(ky){const nm=nmChon(),U=MU().L.filter(d=>d.tt!=='Huỷ'&&(!nm||d.nm===(nm==='Bawin'?'NM2':'NM1'))),nhapCuoi={};
 M.phieu.forEach(p=>{if(p.tt==='Huỷ')return;p.lines.forEach(l=>{const so=String(l.po||p.ct||'').toUpperCase();if(so&&l.n&&(!nhapCuoi[so]||p.ngay>nhapCuoi[so]))nhapCuoi[so]=p.ngay})});
 const ngayVe=d=>{const a=d.cuoi||'',b=nhapCuoi[String(d.so).toUpperCase()]||'';return a>b?a:b};
 const den=U.filter(d=>d.giao&&vhTrong(d.giao,ky)),dung=den.filter(d=>d.tt==='Đã nhập kho đủ'&&(!ngayVe(d)||ngayVe(d)<=d.giao)),khongRo=den.filter(d=>d.tt==='Đã nhập kho đủ'&&!ngayVe(d)).length;
 const N={};den.forEach(d=>{const k=d.ncc||'(chưa gắn NCC)',o=N[k]=N[k]||{k,den:0,dung:0,du:0,r:[]};o.den++;o.r.push(d);if(d.tt==='Đã nhập kho đủ')o.du++;if(dung.includes(d))o.dung++});
 const tre=U.filter(d=>d.tre).map(d=>Object.assign({},d,{ngTre:vhNgay(d.giao,NOW)})).sort((a,b)=>b.ngTre-a.ngTre);
 return {U,den,dung,khongRo,ngayVe,kpi12:vhPct(dung.length,den.length),ncc:Object.values(N).sort((a,b)=>b.den-a.den),tre,khongHen:U.filter(d=>!d.giao&&d.tt!=='Đã nhập kho đủ').length}}
function vhNS(ky){const N=NS(),NV=N.nv.filter(nmNV),lam=NV.filter(n=>n.lam),P={};
 lam.forEach(n=>{const o=P[n.pbTen]=P[n.pbTen]||{k:n.pbTen,ng:0,vao:0,nghi:0,ot:0,don:0};o.ng++});
 const nvPb={};NV.forEach(n=>{if(n.lam||vhTrong(n.NGAY_NGHI,ky)||vhTrong(n.NGAY_VAO,ky))(nvPb[n.pbTen]=nvPb[n.pbTen]||[]).push(n)});
 const vao=NV.filter(n=>vhTrong(n.NGAY_VAO,ky)),nghi=NV.filter(n=>vhTrong(n.NGAY_NGHI,ky));
 vao.forEach(n=>{const o=P[n.pbTen]=P[n.pbTen]||{k:n.pbTen,ng:0,vao:0,nghi:0,ot:0,don:0};o.vao++});nghi.forEach(n=>{const o=P[n.pbTen]=P[n.pbTen]||{k:n.pbTen,ng:0,vao:0,nghi:0,ot:0,don:0};o.nghi++});
 let ot=0;rows('TANG_CA').forEach(r=>{const k=String(r.KY||'').slice(0,7);if(!/^\d{4}-\d{2}$/.test(k))return;const n=N.byNV[String(r.MA_NV)];if(!nmNV(n))return;
  for(let d=1;d<=31;d++){const h=vhN(r['D'+String(d).padStart(2,'0')]);if(!h)continue;if(!vhTrong(k+'-'+String(d).padStart(2,'0'),ky))continue;ot+=h;const pb=n?n.pbTen:'(không rõ phòng)',o=P[pb]=P[pb]||{k:pb,ng:0,vao:0,nghi:0,ot:0,don:0};o.ot+=h}});
 const D=rows('NGHI_PHEP').filter(r=>vhTrong(r.TU_NGAY,ky)&&nmNV(N.byNV[String(r.MA_NV)])),LD={};D.forEach(r=>{const l=r.LOAI_DON||'Nghỉ phép';LD[l]=(LD[l]||0)+1;const n=N.byNV[String(r.MA_NV)],pb=n?n.pbTen:'(không rõ phòng)',o=P[pb]=P[pb]||{k:pb,ng:0,vao:0,nghi:0,ot:0,don:0};o.don++});
 // ngày làm việc trong kỳ (thứ Hai – thứ Bảy, tính đến hôm nay)
 let nlv=0;const [a,b]=ky,den=b<NOW?b:NOW;for(let d=new Date(a+'T00:00:00');vhIso(d)<=den;d.setDate(d.getDate()+1))if(d.getDay()!==0)nlv++;
 const gioChuan=lam.length*nlv*8;
 return {nvPb,lam,vao,nghi,ot,D,LD,pb:Object.values(P).sort((x,y)=>y.ng-x.ng),nlv,kpi18:gioChuan?vhPct(ot,gioChuan):null,thieuPb:lam.filter(n=>!n.MA_PB).length}}
function vhCV(ky){const ai=String(ME.manv||'');let R=rows('NHIEM_VU').filter(r=>r.TRANG_THAI!=='Đã huỷ');
 if(!ME.admin)R=R.filter(r=>String(r.MA_NV_GIAO)===ai||String(r.MA_NV_NHAN)===ai);
 if(nmChon())R=R.filter(r=>nmNV(NS().byNV[String(r.MA_NV_NHAN)]));
 const h=r=>String(r.HAN||'').slice(0,10),x=r=>String(r.NGAY_XONG||'').slice(0,10),xong=r=>r.TRANG_THAI==='Hoàn thành';
 const den=R.filter(r=>vhTrong(h(r),ky)),dung=den.filter(r=>xong(r)&&x(r)&&x(r)<=h(r)),qh=R.filter(r=>!xong(r)&&h(r)&&h(r)<NOW);
 const P={};den.concat(qh.filter(r=>!den.includes(r))).forEach(r=>{const k=r.TEN_NHAN||r.MA_NV_NHAN||'(chưa giao ai)',o=P[k]=P[k]||{k,den:0,dung:0,qh:0,r:[]};o.r.push(r);if(den.includes(r)){o.den++;if(dung.includes(r))o.dung++}if(qh.includes(r))o.qh++});
 let DU=rows('DUYET');if(!ME.admin)DU=DU.filter(r=>String(r.MA_NV_GUI)===ai);if(nmChon())DU=DU.filter(r=>nmNV(NS().byNV[String(r.MA_NV_GUI)]));
 const cho=DU.filter(r=>/^Chờ/.test(String(r.TRANG_THAI||''))),gio=[];DU.forEach(r=>{const xg=r.GD_LUC||r.TP_LUC;if(r.LUC_GUI&&xg&&vhTrong(xg,ky)){const t=(new Date(String(xg).replace(' ','T'))-new Date(String(r.LUC_GUI).replace(' ','T')))/36e5;if(t>=0&&t<24*90)gio.push(t)}});
 return {R,den,dung,qh,kpi20:vhPct(dung.length,den.length),nguoi:Object.values(P).sort((a,b)=>b.qh-a.qh||b.den-a.den),cho,tbDuyet:gio.length?gio.reduce((a,b)=>a+b,0)/gio.length:null,nDuyet:gio.length,khongHan:R.filter(r=>!xong(r)&&!h(r)).length}}
function vhLoc(sx){return `<div class="vhbar"><div class="seg">${VH_KY.map(([k,t])=>`<button data-vhk="${k}" class="${vhK()===k?'lv2':''}">${t}</button>`).join('')}</div>
 ${nmSeg()}
 <span class="meta">${esc(vhNhanKy())}</span></div>`}
function vhSec(ma,ten,nguoi,body){return `<section class="vhsec"><h3><span class="vhma">${ma}</span>${esc(ten)}</h3><div class="meta">Người đọc: ${esc(nguoi)} · ${esc(vhNhanKy())}${nmChon()?' · Nhà máy '+esc(nmChon()):''}</div>${body}</section>`}
function vhVCL(){const ky=vhKhoang(vhK()),C=vhCL(ky),dt=k=>M.DT[k]||k;
 return `${vhLoc(false)}${C.kxd?`<div class="vhdq" style="margin-bottom:12px">⚠️ ${fmt(C.kxd)} phiếu QC không gắn bồn hoặc PO nên chưa biết của nhà máy nào, không tính vào số của ${esc(nmChon())}. Xem ở "Cả hai nhà máy".</div>`:''}
 ${vhSec('CL01','Chất lượng đầu vào theo nhà cung cấp','TP Chất lượng, TP Mua hàng',vhThe([['% lô đạt',vhPctS(C.kpi5),'Đạt + đạt có điều kiện / lô đã kiểm',C.kpi5==null?'na':''],['Lô đã kiểm',fmt(C.Q.length),''],['Đạt có điều kiện',fmt(C.dk),''],['Không đạt',fmt(C.kd),'',C.kd?'warn':'']])
  +`<div style="margin-top:12px"></div>`+vhBang('cl01',[['Nhà cung cấp','t'],['Số lô','n'],['Đạt','n'],['Có điều kiện','n'],['Không đạt','n'],['% mẫu lỗi','n']],
   C.ncc.map(o=>({ct:vhCT('Lô kiểm của '+dt(o.k),[['Ngày','t'],['Số PO','t'],['Mã hàng','t'],['Tên hàng','t'],['SL giao','n'],['Mẫu','n'],['Lỗi','n'],['Kết quả','t'],['Xử lý','t'],['Người kiểm','t']],o.r.map(q=>({mo:q.SO_PO?'po:'+q.SO_PO:(q.MA_HANG?'hang:'+q.MA_HANG:null),c:[dmy(q.NGAY),q.SO_PO||'',q.MA_HANG||'',sxTen(q.MA_HANG||''),vhN(q.SL_GIAO),vhN(q.SL_MAU),vhN(q.SL_LOI),q.KET_QUA||'',q.XU_LY||'',q.NGUOI_KIEM||'']}))),c:[dt(o.k),o.lo,o.dat,o.dk,o.kd,o.mau?o.loi/o.mau*100:0],h:{5:o.mau?vhPctS(vhPct(o.loi,o.mau)):'—'}})),{ten:'CL01 QC dau vao'})
  +vhDQ([C.Q.filter(q=>!q.MA_DOI_TAC).length?`${C.Q.filter(q=>!q.MA_DOI_TAC).length} lô chưa gắn nhà cung cấp`:''])) }
 ${vhSec('CL02','Chất lượng trong sản xuất','QC ca, Tổ trưởng, TP Chất lượng',vhThe([['% đạt lần đầu',vhPctS(C.kpi6),'1 − mẫu lỗi / mẫu kiểm (phiếu kiểm SX)',C.kpi6==null?'na':''],['Lượt kiểm SX',fmt(C.S.length),''],['Mẫu lỗi',fmt(C.loi),'',C.loi?'warn':'']])
  +`<h4 style="margin:12px 0 6px">Theo tổ</h4>`+vhBang('cl02a',[['Tổ / chuyền','t'],['Lượt kiểm','n'],['Lượt đạt','n'],['Mẫu','n'],['Mẫu lỗi','n'],['% đạt','n']],
   C.to.map(o=>({ct:vhCT('Phiếu kiểm SX của '+o.k,[['Ngày','t'],['Khung giờ','t'],['Loại','t'],['Bồn','t'],['Mã hàng','t'],['Mẫu','n'],['Lỗi','n'],['Kết quả','t'],['Người kiểm','t'],['Ghi chú','t']],o.r.map(q=>({mo:q.MA_LSX?'lsx:'+q.MA_LSX:null,c:[dmy(q.NGAY),q.KHUNG_GIO||'',q.LOAI||'',q.MA_LSX||'',sxTen(q.MA_HANG||''),vhN(q.SL_MAU),vhN(q.SL_LOI),q.KET_QUA||'',q.NGUOI_KIEM||'',q.GHI_CHU||'']}))),c:[o.k,o.lan,o.dat,o.mau,o.loi,o.mau?(o.mau-o.loi)/o.mau*100:0],h:{5:o.mau?vhPctS(vhPct(o.mau-o.loi,o.mau)):'—'}})),{ten:'CL02 QC trong SX theo to'})
  +`<h4 style="margin:12px 0 6px">Lỗi gặp nhiều nhất</h4>`+vhBang('cl02b',[['Loại lỗi','t'],['Công đoạn','t'],['Lượt ghi','n'],['SL kiểm','n'],['SL lỗi','n']],
   C.loiTop.map(o=>({ct:vhCT('Lỗi: '+o.k,[['Ngày','t'],['Công đoạn','t'],['Tổ','t'],['Bồn','t'],['Mã hàng','t'],['SL kiểm','n'],['SL lỗi','n'],['Người ghi','t'],['Ghi chú','t']],o.r.map(q=>({mo:q.MA_LSX?'lsx:'+q.MA_LSX:null,c:[dmy(q.NGAY),q.CONG_DOAN||'',q.TO_SX||'',q.MA_LSX||'',sxTen(q.MA_HANG||''),vhN(q.SL_KIEM),vhN(q.SL_LOI),q.NGUOI_GHI||'',q.GHI_CHU||'']}))),c:[o.k,[...o.cd].join(', '),o.lan,o.kiem,o.loi]})),{ten:'CL02 Loi gap nhieu',max:10,trong:'Chưa ghi lỗi nào trong kỳ.'}))}
 ${vhSec('CL03','Sự cố chất lượng và khắc phục','TP Chất lượng, PGĐ Sản xuất',vhThe([['Đang mở',fmt(C.mo.length),''],['Quá hạn',fmt(C.qh.length),'',C.qh.length?'warn':''],['Mới trong kỳ',fmt(C.moi.length),''],['% đóng đúng hạn',vhPctS(C.kpi7),`${C.dong.length} sự cố đóng trong kỳ`,C.kpi7==null?'na':'']])
  +`<h4 style="margin:12px 0 6px">Sự cố đang mở</h4>`+vhBang('cl03',[['Ngày','t'],['Loại','t'],['Nguồn','t'],['Mặt hàng / bồn','t'],['Người phụ trách','t'],['Hạn','t'],['Trạng thái','t']],
   C.mo.slice().sort((a,b)=>String(a.HAN||'9').localeCompare(String(b.HAN||'9'))).map(v=>({ct:{ten:'Sự cố '+(v.LOAI||'')+' ngày '+dmy(v.NGAY),kv:[['Nguồn',v.NGUON],['Mặt hàng',[v.MA_HANG,sxTen(v.MA_HANG||'')].filter(Boolean).join(' · ')],['Bồn / số lô',[v.MA_LSX,v.SO_LO].filter(Boolean).join(' · ')],['Nhà cung cấp',v.MA_DOI_TAC?dt(v.MA_DOI_TAC):''],['Số lượng',v.SL],['Mô tả (5W1H)',v.MO_TA_5W1H],['Nguyên nhân (4M)',v.NGUYEN_NHAN_4M],['Nguyên nhân gốc',v.NGUYEN_NHAN_GOC],['Xử lý',v.XU_LY],['Khắc phục',v.KHAC_PHUC],['Phòng ngừa',v.PHONG_NGUA],['Hạn',dmy(v.HAN)],['Người phụ trách',v.NGUOI_PT],['Người lập',v.NGUOI_LAP],['Trạng thái',v.TRANG_THAI],['Ghi chú',v.GHI_CHU]].map(([k,x])=>[k,String(x==null?'':x)])},c:[dmy(v.NGAY),v.LOAI||'',v.NGUON||'',[sxTen(v.MA_HANG||''),v.MA_LSX].filter(Boolean).join(' · '),v.NGUOI_PT||'',dmy(v.HAN),v.TRANG_THAI||''],h:{5:v.HAN&&String(v.HAN).slice(0,10)<NOW?`<b style="color:#E2231F">${esc(dmy(v.HAN))}</b>`:null}})),{ten:'CL03 Su co dang mo',trong:'Không có sự cố nào đang mở.'})
  +vhDQ([C.khongHan?`${C.khongHan} sự cố đang mở chưa đặt hạn xử lý`:'']))}`}
function vQcTq(){const Q=QC().L,ky=NOW.slice(0,7),T=Q.filter(q=>q.ngay.slice(0,7)===ky),dat=T.filter(q=>q.KET_QUA==='Đạt').length,kd=T.filter(q=>q.KET_QUA==='Không đạt').length,cho=qcCho().filter(x=>!nmChon()||(x.d.nm==='NM2'?'Bawin':'Bali')===nmChon()).length;
 const thang=[];for(let i=5;i>=0;i--){const d=new Date(NOW+'T12:00:00');d.setMonth(d.getMonth()-i);thang.push(d.toISOString().slice(0,7))}
 const loi={};Q.forEach(q=>q.ct.forEach(c=>{if(c.dat===false)loi[c.ten]=(loi[c.ten]||0)+1}));
 const nccKd={};Q.filter(q=>q.KET_QUA==='Không đạt').forEach(q=>nccKd[q.MA_DOI_TAC]=(nccKd[q.MA_DOI_TAC]||0)+1);
 return `<div class="hbar"><h2>Chất lượng đầu vào</h2><button class="btn sm" data-qcmoi="1">+ Phiếu kiểm</button></div>
 ${tiles([tile('Lô kiểm tháng này',fmt(T.length),'lần giao'),tile('Tỷ lệ đạt',T.length?pct(dat,T.length)+'%':'—',`${dat}/${T.length} lô`,T.length&&dat/T.length<0.95?'bad':'ok'),tile('Không đạt',fmt(kd),'lô tháng này',kd?'bad':'ok','qc.kiem'),tile('Dòng PO chờ kiểm',fmt(cho),'đang giao / sắp giao',cho?'warn':'ok','qc.ck'),tile('Bắt buộc QC trước nhập',qcBB()?'Đang bật':'Đang tắt',qcBB()?'Kho không nhập được lô chưa đạt':'Chỉ cảnh báo',qcBB()?'ok':'warn','qc.ct')])}
 ${Q.length?dash([card('Kết quả kiểm 6 tháng',cols(thang.map(t=>'T'+(+t.slice(5))),[{l:'Đạt',v:thang.map(t=>Q.filter(q=>q.ngay.slice(0,7)===t&&q.KET_QUA==='Đạt').length),c:'#2F7D4F'},{l:'Có điều kiện',v:thang.map(t=>Q.filter(q=>q.ngay.slice(0,7)===t&&q.KET_QUA==='Đạt có điều kiện').length),c:'#F7A01A'},{l:'Không đạt',v:thang.map(t=>Q.filter(q=>q.ngay.slice(0,7)===t&&q.KET_QUA==='Không đạt').length),c:'#E2231F'}]),true),
  card('Chỉ tiêu hay lỗi nhất',bars(Object.entries(loi).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([l,v])=>({l,v,c:'#E2231F'})))),
  card('NCC có lô không đạt',bars(Object.entries(nccKd).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([l,v])=>({l:M.DT[l]||l,v,c:'#E2231F'}))))]):`<div class="empty">Chưa có phiếu kiểm nào. Vào "Chờ kiểm" để kiểm các lần giao đang về, hoặc bấm "+ Phiếu kiểm".</div>`}`}
function vQcTq2(){const T=q2TK(NOW.slice(0,7)),all=q2R('QC_VAN_DE'),mo=all.filter(q2Mo),tre=all.filter(q2Tre),han=q2d(60),hc=QC().L.filter(q=>q.NHOM==='HC'&&q.HSD&&q2n(q.HSD)<=han&&q2n(q.HSD)>=NOW).length,lk=q2R('QC_LUU_KHO').filter(r=>r.KET_QUA==='Kiểm lại sau'&&r.HAN_KIEM_LAI&&q2n(r.HAN_KIEM_LAI)<=NOW).length;
 const ngay=[];for(let i=13;i>=0;i--)ngay.push(q2d(-i));const A=q2R('QC_LOI');
 const kxd=nmChon()?['QC_KIEM','QC_SX','QC_LOI','QC_VAN_DE'].reduce((a,t)=>a+rowsGoc(t).filter(r=>!nmDong(r)).length,0):0;
 return `<div class="hbar"><h2>Tổng quan chất lượng <span class="hint">· tháng ${NOW.slice(5,7)}/${NOW.slice(0,4)}${nmChon()?' · '+esc(nmChon()):''}</span></h2></div>
 <div class="vhbar" style="display:flex;gap:8px;align-items:center;margin:0 0 12px">${nmSeg()}</div>${kxd?`<div class="note" style="margin-bottom:10px">${fmt(kxd)} phiếu QC không gắn bồn hoặc PO nên chưa biết của nhà máy nào, không tính vào số của ${esc(nmChon())}. Xem ở "Cả hai nhà máy".</div>`:''}
 ${tiles([tile('Đầu vào đạt',T.iq.length?pct(T.iqDat,T.iq.length)+'%':'—',`${T.iqDat}/${T.iq.length} lô`,T.iq.length&&T.iqDat/T.iq.length<0.95?'bad':'ok','qc.kiem'),tile('Kiểm SX đạt',T.sx.length?pct(T.sxDat,T.sx.length)+'%':'—',`${T.sxDat}/${T.sx.length} phiếu`,T.sx.length&&T.sxDat/T.sx.length<0.95?'bad':'ok','qc.sx'),tile('Tỷ lệ lỗi',T.tk.kiem?T.tk.tl+'%':'—',`${fmt(T.tk.loi)} lỗi / ${fmt(T.tk.kiem)} kiểm`,T.tk.tl>1?'bad':'ok','qc.loi'),tile('Vấn đề đang mở',fmt(mo.length),tre.length?`${tre.length} quá hạn`:'không quá hạn',tre.length?'bad':mo.length?'warn':'ok','qc.vd'),tile('Hoá chất sắp hết HSD',fmt(hc),'trong 60 ngày',hc?'warn':'ok','qc.lo'),tile('Hàng tồn lâu cần kiểm lại',fmt(lk),'đến hạn',lk?'warn':'ok','qc.luu')])}
 ${dash([card('Lỗi theo ngày (14 ngày)',cols(ngay.map(d=>d.slice(8)+'/'+d.slice(5,7)),[{l:'SL lỗi',v:ngay.map(d=>A.filter(r=>q2n(r.NGAY)===d).reduce((s,r)=>s+(+r.SL_LOI||0),0)),c:'#E2231F'}]),true),
  card('Vấn đề chất lượng theo loại',bars(q2Nhom(all,'LOAI').map(([l,v])=>({l,v,c:'#F7A01A'})))),
  card('Vấn đề đang mở theo nguồn',bars(q2Nhom(mo,'NGUON').map(([l,v])=>({l,v,c:'#E2231F'}))))])}
 <h3 style="margin:18px 0 8px">Chất lượng đầu vào</h3>${vQcTq().replace(/<div class="hbar">.*?<\/div>/,'')}`}
function QC(){const k=(DB.t.QC_KIEM||{}).v,n=(k?k.length+':'+JSON.stringify(k[k.length-1]||'').length:0)+'|'+(st.mod==='qc'&&typeof nmChon==='function'?nmChon():'');if(_qc&&_qcK===k&&_qcN===n)return _qc;_qcK=k;_qcN=n;
 const L=rows('QC_KIEM').map(r=>{let ct=[];try{ct=JSON.parse(r.CHI_TIET||'[]')}catch(e){}let lan=[];try{lan=JSON.parse(r.LAN_GIAO||'[]')||[]}catch(e){}return Object.assign({},r,{lan,ngay:String(r.NGAY||'').slice(0,10),ct,giao:+r.SL_GIAO||0,mau:+r.SL_MAU||0,loi:+r.SL_LOI||0})}).sort((a,b)=>b.ngay.localeCompare(a.ngay)||String(b.ID).localeCompare(String(a.ID)));
 const by={};L.forEach(q=>{const k=String(q.SO_PO||'').toUpperCase()+'|'+q.MA_HANG;(by[k]=by[k]||[]).push(q)});
 return _qc={L,by}}
function vQcCho(){const A=qcCho().filter(x=>!nmChon()||(x.d.nm==='NM2'?'Bawin':'Bali')===nmChon()),f=(st.qcq||'').toLowerCase(),nh=st.qcn||'';const L=A.filter(x=>(!nh||x.d.nhom===nh)&&(!f||[x.d.so,M.DT[x.d.ncc],x.l.ma,(M.byMa[x.l.ma]||{}).ten].join(' ').toLowerCase().includes(f)));
 return `<div class="hbar"><h2>Chờ kiểm <span class="hint">· ${L.length} dòng PO hẹn giao từ 60 ngày trước đến 7 ngày tới (bỏ tiền cọc bản in)</span></h2><button class="btn sm" data-qcmoi="1">+ Phiếu kiểm không theo PO</button></div>
 <div class="zact" style="margin-bottom:10px"><button type="button" class="chip" data-qcn="" aria-pressed="${!nh}">Tất cả</button>${Object.entries(QC_NHOM).map(([k,t])=>`<button type="button" class="chip" data-qcn="${k}" aria-pressed="${nh===k}">${t}</button>`).join('')}<input id="qcq" value="${esc(st.qcq||'')}" placeholder="Tìm PO, NCC, mã hàng…" style="max-width:240px"></div>
 ${L.length?`<div style="overflow-x:auto"><table class="bct"><thead><tr><th>PO</th><th>NCC</th><th>Mặt hàng</th><th style="text-align:right">Còn phải giao</th><th>Hẹn giao</th><th>Lần kiểm trước</th><th></th></tr></thead><tbody>
 ${L.slice(0,300).map(x=>`<tr><td class="code">${esc(x.d.so)}</td><td>${esc(M.DT[x.d.ncc]||x.d.ncc||'')}</td><td>${esc((M.byMa[x.l.ma]||{}).ten||x.l.ma)}<div class="meta code">${esc(x.l.ma)}</div></td><td class="n">${fmt(x.l.con)}</td><td>${x.d.giao?dmy(x.d.giao):'—'}${x.d.tre?' <span class="pill bad" title="Nhà cung cấp chưa giao đủ so với hẹn giao. Không phải QC xử lý trễ.">NCC trễ giao</span>':''}</td><td>${x.q?kqPill(x.q.KET_QUA)+' <span class="meta">'+dmy(x.q.ngay)+'</span>':'<span class="meta">chưa</span>'}${x.q&&x.q.XU_LY==='Chờ giao đủ PO'?'<div style="margin-top:3px"><span class="pill warn">QC đã xử lý, chờ NCC giao đủ</span></div>':''}</td>
 <td>${qcSua()?`<button class="btn sm" data-qcpo="${esc(x.d.so)}" data-qcma="${esc(x.l.ma)}">Kiểm</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Không có dòng PO nào chờ kiểm.</div>'}`}
function kpoVe(){const q=(st.kpq||'').trim().toLowerCase(),f=st.kpf||'mo';
 const all=MU().L.filter(d=>d.tt!=='Huỷ'&&(!nmChon()||d.nm===(nmChon()==='Bawin'?'NM2':'NM1'))),dem={mo:0,chua:0,mot:0,du:0,tre:0,all:all.length};
 all.forEach(d=>{if(d.tt==='Đã nhập kho đủ')dem.du++;else{dem.mo++;if(d.tt==='Đã đặt')dem.chua++;else dem.mot++;if(d.tre)dem.tre++}});
 let R=all.filter(d=>f==='all'||(f==='mo'&&d.tt!=='Đã nhập kho đủ')||(f==='chua'&&d.tt==='Đã đặt')||(f==='mot'&&d.tt==='Nhập kho một phần')||(f==='du'&&d.tt==='Đã nhập kho đủ')||(f==='tre'&&d.tre));
 if(q)R=R.filter(d=>[d.so,muNcc(d.ncc),d.L.map(l=>l.ma+' '+muHang(l.ma)).join(' ')].join(' ').toLowerCase().includes(q));
 R.sort((a,b)=>(b.tre-a.tre)||String(a.giao||'9').localeCompare(String(b.giao||'9'))||String(b.ngay).localeCompare(String(a.ngay)));
 const ch=(k,t,n)=>`<button type="button" class="chip" data-kpf="${k}" aria-pressed="${f===k}">${t} <b>${n}</b></button>`;
 const tt=d=>d.tt==='Đã nhập kho đủ'?'<span class="pill ok">Đã về đủ</span>':d.tt==='Nhập kho một phần'?'<span class="pill warn">Về một phần</span>':'<span class="pill bad">Chưa về</span>';
 const rows=R.slice(0,st.kpl||120).map(d=>{const con=d.L.filter(l=>!l.du);
  return `<details class="panel" style="margin-bottom:8px"><summary style="cursor:pointer;display:flex;gap:10px;flex-wrap:wrap;align-items:center"><b class="code">${esc(d.so)}</b><span>${esc(muNcc(d.ncc))}</span>${tt(d)}<span class="meta">đặt ${dmy(d.ngay)}</span>${d.giao?`<span class="meta" style="${d.tre?'color:var(--bad);font-weight:700':''}">hẹn ${dmy(d.giao)}${d.tre?' · trễ':''}</span>`:'<span class="meta">chưa có ngày hẹn</span>'}<span class="meta">đã về ${Math.floor(d.pt*100)}%</span></summary>
  <div style="overflow-x:auto;margin-top:8px"><table class="bct"><thead><tr><th>Mã hàng</th><th class="n">Đặt</th><th class="n">Đã về</th><th class="n">Còn phải về</th><th>Tình trạng</th></tr></thead><tbody>${d.L.map(l=>`<tr><td><span class="code">${esc(l.ma)}</span> ${esc(muHang(l.ma))}</td><td class="n">${fmt(l.dat)}</td><td class="n">${fmt(Math.min(l.nhan,l.dat))}</td><td class="n">${l.du?'':fmt(l.con)}</td><td>${l.du?'<span class="pill ok">Đã về</span>':l.nhan>0?'<span class="pill warn">Về một phần</span>':'<span class="pill bad">Chưa về</span>'}</td></tr>`).join('')}</tbody></table></div>
  ${d.lan.length?`<div class="meta" style="margin-top:6px">Các lần giao: ${d.lan.map(g=>dmy(g.NGAY)+' · '+esc(g.MA_HANG)+' '+fmt(g.SL)).join('; ')}</div>`:''}${con.length&&!d.giao?'<div class="meta" style="margin-top:6px">Chưa có ngày dự kiến về, hỏi phòng Mua.</div>':''}</details>`}).join('');
 return `<div class="hbar"><h2>Hàng theo đơn mua (PO) <span class="hint">· ${fmt(R.length)} PO</span></h2></div>
 <div class="note" style="margin-bottom:10px">Cho Kho biết PO nào hàng chưa về, về một phần hay đã về đủ, và ngày hẹn giao của phòng Mua (nếu có). Số đã về lấy từ phiếu Nhập mua theo số PO và ghi nhận giao của phòng Mua. Muốn Kho thấy hàng đã về, nhập phiếu kho kèm đúng số PO. Bấm vào PO để xem từng mã hàng.</div>
 <div class="chips" style="margin-bottom:10px">${ch('mo','Chưa về đủ',dem.mo)}${ch('chua','Chưa về',dem.chua)}${ch('mot','Về một phần',dem.mot)}${ch('tre','Trễ hẹn',dem.tre)}${ch('du','Đã về đủ',dem.du)}${ch('all','Tất cả',dem.all)}</div>
 <div class="tools" style="margin-bottom:10px"><input id="kpq" type="search" value="${esc(st.kpq||'')}" placeholder="Tìm số PO, nhà cung cấp, mã hoặc tên hàng" style="width:100%;max-width:420px"></div>
 ${rows||'<div class="empty">Không có PO nào khớp.</div>'}${R.length>(st.kpl||120)?`<button class="btn ghost" data-kpmore="1">Xem thêm</button>`:''}`}
function vtlTinh(){const A=SX(),out=[];
 A.B.forEach(b=>{if(!b.mo||(nmChon()&&b.nm!==nmChon()))return;const g={};
  const them=(ma,ten,loai,dvt,yc)=>{const it=M.byMa[ma]||{};if(st.kho!=='ALL'&&it.kho&&it.kho!==st.kho)return;const o=g[ma]=g[ma]||{ma,ten:ten||it.ten||ma,loai,dvt:dvt||it.dvt||'',yc:0,xuat:b.xuat[ma]||0,ton:Math.max(0,it.ton||0),kho:it.kho||''};o.yc+=yc};
  sxPha(b).forEach(p=>them(p.ma,p.ten,'Hoá chất','kg',p.yc));
  sxBaoBi(b).forEach(p=>them(p.ma,p.ten,p.loai||'Bao bì',p.dvt,p.yc));
  const L=Object.values(g).map(o=>Object.assign(o,{con:Math.max(0,o.yc-o.xuat)}));L.forEach(o=>{o.thieu=Math.max(0,o.con-o.ton)});
  const can=L.filter(o=>o.con>0.5);
  out.push({b,L,can,coYc:L.length>0,thieu:can.filter(o=>o.thieu>0.5).length})});
 return out}
function vMuaDc(){const NMc=nmChon()==='Bawin'?'NM2':'NM1',P=M.phieu.filter(p=>p.lnv==='NHAP_MUA'&&(!nmChon()||p.nm===nmChon())),G=rows('DON_MUA_GIAO'),poNm={};MU().L.forEach(d=>poNm[d.so]=d);
 const kys=[...new Set(P.map(p=>p.ngay.slice(0,7)).concat(G.map(g=>String(g.NGAY).slice(0,7))).filter(k=>/^\d{4}-\d{2}$/.test(k)))].sort().reverse();
 const ky=st.mdky&&kys.includes(st.mdky)?st.mdky:(kys.find(k=>P.some(p=>p.ngay.startsWith(k)))||kys[0]||NOW.slice(0,7)),theo=st.mdt||'ncc';
 const R={};const add=(k,f,v)=>{const o=R[k]=R[k]||{k,mua:0,kho:0,po:new Set(),ph:new Set()};o[f]+=v;return o};
 G.forEach(g=>{const d=poNm[g.SO_DON];if(!d||d.nm!==NMc||String(g.NGAY).slice(0,7)!==ky)return;const k=theo==='ncc'?d.ncc:g.MA_HANG;add(k,'mua',+g.SL||0).po.add(g.SO_DON)});
 P.filter(p=>p.ngay.startsWith(ky)).forEach(p=>p.lines.forEach(l=>{const k=theo==='ncc'?p.dt:l.ma;add(k,'kho',l.n).ph.add(p.so)}));
 const L=Object.values(R).map(o=>Object.assign(o,{d:o.kho-o.mua})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)),lech=L.filter(o=>Math.abs(o.d)>0.5);
 const tm=L.reduce((s,o)=>s+o.mua,0),tk=L.reduce((s,o)=>s+o.kho,0);
 return `<div class="hbar"><h2>Đối chiếu Mua ↔ Kho</h2><select id="mdky" aria-label="Tháng">${kys.map(k=>`<option value="${k}" ${k===ky?'selected':''}>Tháng ${k.slice(5)}/${k.slice(0,4)}</option>`).join('')}</select></div>
 <div class="note">So số lượng phòng Mua ghi nhận NCC giao (theo PO của nhà máy ${NMc==='NM2'?'Bawin':'Bali'}) với số lượng Kho nhập mua trong cùng tháng. Lệch thường do: kho nhập chưa ghi số PO, giao cuối tháng nhập đầu tháng sau, hoặc ghi nhầm mã.</div>
 <div class="zact" style="margin:8px 0">${[['ncc','Theo nhà cung cấp'],['hang','Theo mã hàng']].map(([k,t])=>`<button type="button" class="chip" data-mdt="${k}" aria-pressed="${theo===k}">${t}</button>`).join('')}</div>
 <div class="kpis"><div class="kpi"><div class="l">Mua ghi nhận giao</div><div class="v">${fmt(tm)}</div></div><div class="kpi"><div class="l">Kho nhập mua</div><div class="v">${fmt(tk)}</div></div><div class="kpi ${lech.length?'alert':''}"><div class="l">${theo==='ncc'?'NCC':'Mã'} lệch</div><div class="v">${fmt(lech.length)}</div><div class="s">/${fmt(L.length)}</div></div></div>
 <div style="overflow-x:auto"><table><thead><tr><th>${theo==='ncc'?'Nhà cung cấp':'Mã hàng'}</th><th style="text-align:right">Mua ghi nhận</th><th style="text-align:right">Kho nhập</th><th style="text-align:right">Chênh (Kho − Mua)</th><th>PO / phiếu</th></tr></thead><tbody>
 ${L.map(o=>`<tr><td>${theo==='ncc'?esc(muNcc(o.k)):`<span class="code">${esc(o.k)}</span><div class="meta">${esc(muHang(o.k))}</div>`}</td><td class="n">${fmt(o.mua)}</td><td class="n">${fmt(o.kho)}</td><td class="n"><span class="diff ${Math.abs(o.d)<=0.5?'ok':'bad'}">${Math.abs(o.d)<=0.5?'khớp':(o.d>0?'+':'')+fmt(o.d)}</span></td><td class="meta">${o.po.size} PO · ${o.ph.size} phiếu</td></tr>`).join('')||'<tr><td colspan="5" class="nod">Tháng này chưa có số liệu.</td></tr>'}</tbody></table></div>`}

function vGanPO(){const P=M.phieu.filter(p=>p.lnv==='NHAP_MUA'&&(!nmChon()||p.nm===nmChon())&&!p.ct&&!LTkey(p)&&!String(p.gc||'').startsWith(KHONG_PO)).sort((a,b)=>b.ngay.localeCompare(a.ngay));
 if(!P.length)return `<div class="note ok" style="margin-bottom:12px">✓ Mọi phiếu nhập mua đều đã gắn PO.</div>`;const ed=canEdit('PHIEU')||ME.admin;
 return `<details class="panel" open style="margin-bottom:14px"><summary style="cursor:pointer;font-weight:700">🔗 ${P.length} phiếu nhập mua chưa gắn PO <span class="hint">· app gợi ý PO khớp nhất (cùng NCC, cùng mã hàng, ngày gần nhất)</span></summary>
 <div style="overflow-x:auto;margin-top:8px"><table class="bct"><thead><tr><th>Phiếu</th><th>NCC</th><th>Hàng nhập</th><th>PO gợi ý</th><th></th></tr></thead><tbody>
 ${P.map(p=>{const G=goiYPO(p);return `<tr><td><b class="code">${esc(p.so)}</b><div class="meta">${dmy(p.ngay)} · ${esc(KN(p.kho))}</div></td><td>${esc(M.DT[p.dt]||p.dt||'')}</td>
  <td style="min-width:200px">${p.lines.map(l=>`${esc((M.byMa[l.ma]||{}).ten||l.ma)} <b>${fmt(l.n)}</b>`).join('<br>')}</td>
  <td>${G.length?`<select data-gpsel="${esc(p.id)}">${G.map(g=>`<option value="${esc(g.d.so)}">${esc(g.d.so)} · ${dmy(g.d.ngay)}${g.cungNcc?'':' · khác NCC'}${g.du?'':' · thiếu SL'} · khớp ${g.khop}/${new Set(p.lines.map(l=>l.ma)).size} mã</option>`).join('')}<option value="">— Không theo PO —</option></select>`:'<span class="pill warn">Không có PO nào chứa các mã này</span>'}</td>
  <td>${ed?`<button class="btn sm" data-gpgan="${esc(p.id)}">${G.length?'Gắn':'Đánh dấu không PO'}</button>`:''}</td></tr>`}).join('')}
 </tbody></table></div><div class="meta" style="margin-top:6px">Gắn xong: tiến độ giao của PO tự cập nhật, dòng phiếu tự lấy đơn giá PO (nếu đang trống), đối chiếu Mua–Kho–Kế toán khớp số.</div></details>`}
function vGanLSX(){const DP=rows('DONG_PHIEU'),ph=M.byPh,A=DP.filter(r=>{const p=ph[r.ID_PHIEU];return p&&LSX_BB.includes(p.lnv)&&!r.MA_LSX&&!p.lsx&&(!nmChon()||p.nm===nmChon())}).map(r=>({r,p:ph[r.ID_PHIEU]})).sort((a,b)=>b.p.ngay.localeCompare(a.p.ngay));
 const ed=canEdit('PHIEU')||ME.admin;
 return `<div class="hbar"><h2>Gắn lệnh sản xuất <span class="hint">· ${A.length} dòng phiếu chưa có lệnh SX</span></h2>${ed&&A.length?'<button class="btn sm" data-glall="1">Gắn tất cả theo gợi ý đầu</button>':''}</div>
 <div class="meta" style="margin-bottom:10px">Từ nay phiếu nhập thành phẩm, xuất NVL cho SX và hoàn nhập đều bắt buộc chọn lệnh SX. Dưới đây là các dòng cũ chưa gắn; app gợi ý lệnh có NVL cùng tên sản phẩm, ngày gần nhất. Gắn thành phẩm cũng ghi luôn thành phẩm cho lệnh nếu lệnh đang trống.</div>
 ${A.length?`<div style="overflow-x:auto"><table class="bct"><thead><tr><th>Phiếu</th><th>Loại</th><th>Mặt hàng</th><th style="text-align:right">SL</th><th>Lệnh SX gợi ý</th><th></th></tr></thead><tbody>
 ${A.slice(0,200).map(({r,p})=>{const G=goiYLSX(r.MA_HANG,p.ngay,p.lnv);return `<tr><td class="code">${esc(p.so)}<div class="meta">${dmy(p.ngay)}</div></td><td>${esc((M.LOAI[p.lnv]||{}).TEN||p.lnv)}</td><td>${esc((M.byMa[r.MA_HANG]||{}).ten||r.MA_HANG)}<div class="meta code">${esc(r.MA_HANG)}</div></td><td class="n">${fmt(+r.SL_NHAP||+r.SL_XUAT||0)}</td>
 <td><input data-glsel="${esc(r.ID_DONG)}" list="gl_${esc(r.ID_DONG)}" value="${esc(G[0]?G[0].l.MA_LSX:'')}" style="width:150px" placeholder="mã lệnh"><datalist id="gl_${esc(r.ID_DONG)}">${G.map(g=>`<option value="${esc(g.l.MA_LSX)}">khớp ${g.d} từ · ${g.lech} ngày</option>`).join('')}</datalist></td>
 <td>${ed?`<button class="btn sm" data-glgan="${esc(r.ID_DONG)}">Gắn</button>`:''}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="note ok">✓ Mọi dòng phiếu sản xuất đều đã có lệnh SX.</div>'}`}
function nmDong(r){if(!r)return '';
 if(r.MA_LSX){const b=SX().by[r.MA_LSX];if(b&&b.nm)return nmOf(b.nm)}
 if(r.SO_PO){const U=MU();if(_nmPoK!==U){_nmPoK=U;_nmPo={};U.L.forEach(d=>_nmPo[String(d.so).toUpperCase()]=d.nm==='NM2'?'Bawin':'Bali')}const k=_nmPo[String(r.SO_PO).toUpperCase()];if(k)return k}
 if(r.ID_KIEM){const q=(rowsGoc||rows)('QC_KIEM').find(x=>x.ID===r.ID_KIEM);if(q&&q!==r)return nmDong(q)}
 return ''}
function nmSeg(){const kh=ME&&(ME.nm==='Bali'||ME.nm==='Bawin'),cur=st.nm||'ALL',L=kh?[[ME.nm,ME.nm==='Bali'?'Bali – Hưng Yên':'Bawin – Long An']]:[['ALL','Cả hai nhà máy'],['Bali','Bali – Hưng Yên'],['Bawin','Bawin – Long An']];
 return `<div class="seg">${L.map(([k,t])=>`<button data-nmk="${k}" class="${cur===k?'lv2':''}">${t}</button>`).join('')}</div>`}
{const _r=rows,QCB={QC_KIEM:1,QC_SX:1,QC_LOI:1,QC_VAN_DE:1};rowsGoc=_r;
 rows=function(n){const L=_r(n);if(st.mod!=='qc'||!QCB[n]||!nmChon())return L;return L.filter(r=>nmDong(r)===nmChon())}}