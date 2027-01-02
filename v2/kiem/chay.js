// Bộ kiểm tự động ERP (anh Kỳ chọn 30/12/2026): mỗi lỗi đã gặp là một bài kiểm, chạy trên bản sao dữ liệu thật
// trước MỖI lần đẩy lên main. Sai bài nào thì không đẩy.
// Dùng: node v2/kiem/chay.js "postgres://postgres@localhost:5433/kiem?host=/tmp/pg"
// (nạp bản sao trước bằng v2/kiem/nap.py). Thêm lỗi mới: thêm một mục vào BAI bên dưới.
const {spawn}=require('child_process'),path=require('path');
const DB=process.argv[2];if(!DB){console.error('Thiếu chuỗi kết nối CSDL bản sao');process.exit(2)}
const PORT=3998,TOKEN='kiem'+Date.now(),URL='http://localhost:'+PORT;
const pw=(()=>{for(const p of ['playwright','/opt/node-tools/node_modules/playwright'])try{return require(p)}catch(e){}throw new Error('Không có playwright')})();
const CHROME=['/usr/bin/google-chrome','/opt/pw-browsers/chromium'].find(p=>require('fs').existsSync(p));
const ngu=ms=>new Promise(r=>setTimeout(r,ms));

// Mỗi bài: tên, lỗi gốc (để nhớ vì sao có bài này), hàm chạy TRONG trang đã đăng nhập (trả mảng chỗ sai, rỗng = đạt)
const BAI=[
 {ten:'Mọi màn hình mở được ở Cả hai / Bali / Bawin',goc:'30/11 app sập vì lỗi cú pháp; 23/11 chữ CSS hiện ra trang',
  f:()=>{const sai=[],ce=console.error;let loi=null;console.error=(...a)=>{loi=a.map(String).join(' ')};
   try{for(const nm of ['ALL','Bali','Bawin'])for(const m of Object.keys(TABS))for(const [t] of TABS[m]){st.mod=m;st.tab[m]=t;nmApply(nm);loi=null;
    try{render()}catch(e){loi=e.message}const v=document.getElementById('view');
    if(loi)sai.push(`${nm} ${m}.${t}: ${loi.slice(0,120)}`);else if(v&&/<\/style>|\{display:|undefined<|NaN</.test(v.innerHTML.slice(0,20000)))sai.push(`${nm} ${m}.${t}: có chữ lạ (CSS/undefined/NaN)`)}}
   finally{console.error=ce}return sai}},
 {ten:'Theo dõi KH: chọn nhà máy nào chỉ hiện dòng nhà máy đó',goc:'30/12 anh Hà: chọn Bawin nhảy qua Bali',
  f:()=>{const sai=[];st.mod='sx';st.tab.sx='tdk';for(const nm of ['Bali','Bawin']){nmApply(nm);render();tkModel().L.forEach(o=>{if(o.nm!==nm)sai.push(`${nm}: ${o.tp} thuộc ${o.nm}`)})}return sai.slice(0,20)}},
 {ten:'Lập KHSX mới: đổi ngày sang tháng khác hoặc đổi nhà máy thì số KHSX đánh lại theo tháng và nhà máy đó',goc:'31/12 anh Hà lập KHSX Bawin ngày 02/01/2027 nhưng số nhảy KHSX 10 (nối tiếp tháng 12) thay vì KHSX 01',
  f:()=>{const sai=[],A=SX();st.mod='sx';st.tab.sx='kh';
   const tiep=(nm,ngay)=>{let t=0;A.B.forEach(b=>{if(b.nm===nm&&b.ky===ngay.slice(0,7)){const m=/(\d+)/.exec(b.SO_KHSX||'');if(m)t=Math.max(t,+m[1])}});return 'KHSX '+String(t+1).padStart(2,'0')};
   const thang=[...new Set(A.B.map(b=>b.ky).filter(Boolean))].sort(),ngs=[thang[thang.length-1]+'-15','2027-06-15'].concat(thang.slice(-3,-1).map(k=>k+'-15'));
   ['Bali','Bawin'].forEach(nm0=>{nmApply(nm0);render();
    ['Bali','Bawin'].forEach(nm=>ngs.forEach(ng=>{sxKhMoi();const fN=$('sxk_nm'),fD=$('sxk_ngay');if(!fN||!fD){sai.push('không mở được form lập KHSX');return}
     fN.value=nm;fN.dispatchEvent(new Event('change',{bubbles:true}));const d2=$('sxk_ngay');d2.value=ng;d2.dispatchEvent(new Event('change',{bubbles:true}));
     const so=$('sxk_so').value,mong=tiep(nm,ng);if(so!==mong)sai.push(`mở ở ${nm0}, chọn ${nm} ngày ${ng}: số ${so}, đúng phải ${mong}`);closeSheet&&closeSheet()}))});
   sxkh=null;return [...new Set(sai)].slice(0,20)}},
 {ten:'Theo dõi KH: ở Cả hai, mã có ở cả Bali và Bawin ghi rõ nhà máy trên từng dòng',goc:'30/12 anh Hà tưởng mã TP3NGI0121X2 bị lập trùng (một dòng Bali, một dòng Bawin)',
  f:()=>{const sai=[];st.mod='sx';st.tab.sx='tdk';st.tkq='';nmApply('ALL');render();const c={};tkModel().L.forEach(o=>{(c[o.tp]=c[o.tp]||[]).push(o.nm)});
   const nm={};document.querySelectorAll('[data-tknm]').forEach(e=>{const tr=e.closest('tr'),m=tr&&/(TP\w+)/.exec(tr.textContent);if(m)(nm[m[1]]=nm[m[1]]||new Set()).add(e.dataset.tknm)});
   Object.keys(c).filter(k=>c[k].length>1).forEach(k=>{if(!nm[k]||nm[k].size<new Set(c[k]).size)sai.push(`${k}: hiện ${c[k].length} dòng nhưng không ghi nhà máy`)});return sai.slice(0,20)}},
 {ten:'Theo dõi KH: Mã BTP lấy theo bồn của đúng nhà máy',goc:'30/12 TP3NGI1103 bên Bali hiện BTPNGI590LA của bồn Bawin',
  f:()=>{const sai=[],A=SX(),moi={};A.B.forEach(b=>{if(!b.MA_BTP||!b.ngay)return;b.tps.forEach(t=>{const k=b.nm+'|'+t.MA_HANG_TP;if(!moi[k]||b.ngay>moi[k].ngay)moi[k]={btp:b.MA_BTP,ngay:b.ngay}})});
   st.mod='sx';st.tab.sx='tdk';for(const nm of ['Bali','Bawin']){nmApply(nm);render();tkModel().L.forEach(o=>{const m=moi[o.nm+'|'+o.tp];if(m&&o.btp!==m.btp)sai.push(`${nm} ${o.tp}: hiện ${o.btp}, bồn mới nhất của ${nm} là ${m.btp}`)})}return sai.slice(0,20)}},
 {ten:'Theo dõi KH: mã có trong Báo cáo KHSX (Excel) giữ đúng nhóm nhãn của file',goc:'16/12 rồi tái phát 30/12: Balian-A Dương nhảy nhóm khi có phụ lục KD mới',
  f:()=>{const sai=[],nx={},chuan=x=>String(x||'').replace(/[\s\u200b]+/g,' ').trim();SX().yc.forEach(y=>{if(y.NGUON!=='Excel'||y.TRANG_THAI==='Huỷ'||!chuan(y.KHACH))return;const k=(y.NHA_MAY||'Bali')+'|'+y.MA_HANG_TP;(nx[k]=nx[k]||new Set()).add(chuan(y.KHACH))});
   st.mod='sx';st.tab.sx='tdk';for(const nm of ['Bali','Bawin']){nmApply(nm);render();tkModel().L.forEach(o=>{const x=nx[o.k];if(x&&!x.has(chuan(o.nhan)))sai.push(`${o.k}: nhóm "${o.nhan}", file ghi "${[...x].join(' / ')}"`)})}return sai.slice(0,20)}},
 {ten:'Theo dõi KH: Tồn PL = phụ lục đã gửi SX trừ phần đã lên bồn, không cộng đơn giao hàng',goc:'30/12 anh Hà: TP3NGI0594 hiện 1.332 (cộng cả đơn rút hàng), đúng là PL62 1.650 − bồn 12B100 1.155 = 495',
  f:()=>{const sai=[],can={},th={};nmApply('ALL');banList().forEach(o=>{if(!o.pl||!o.guiSx||['Huỷ','Đã giao','Trả hàng'].includes(o.tt))return;const nm=kdNm(o)||'Bali';plProg(o).L.forEach(x=>{const k=nm+'|'+x.l.ma;can[k]=(can[k]||0)+Math.min(x.chuaGan,x.chuaGiao);th[k]=(th[k]||0)+x.th})});
   st.mod='sx';st.tab.sx='tdk';render();const T=tkTay();tkModel().L.forEach(o=>{if(Math.abs(o.yc-(th[o.k]||0))>0.01)sai.push(`${o.k}: Yêu cầu ${o.yc}, phụ lục chỉ có ${th[o.k]||0} (đang cộng đơn bán giao hàng?)`);const c=can[o.k]||0;if(Math.abs(o.con-c)>0.01)sai.push(`${o.k}: Tồn PL ${o.con}, theo phụ lục còn ${c}`)});return sai.slice(0,20)}},
 {ten:'Vật tư theo lệnh SX: tồn và PO đang về lấy theo nhà máy của bồn',goc:'30/12 rà nhà máy: ở Cả hai, bồn Bali tính cả tồn và PO của Bawin',
  f:()=>{const sai=[],tonNm=(it,nm)=>{const o=(it.s||{})[nm];return o?o.dk+o.n-o.x:0};nmApply('ALL');st.mod='kho';render();
   vtlTinh().forEach(x=>x.L.forEach(o=>{const it=M.byMa[o.ma]||{},d=Math.max(0,tonNm(it,x.b.nm));if(Math.abs(o.ton-d)>0.01)sai.push(`${x.b.MA_LSX} ${o.ma}: tồn ${o.ton}, tồn ${x.b.nm} là ${d}`)}));
   const po={};MU().L.forEach(d=>{if(d.tt==='Huỷ'||d.tt==='Đã nhập kho đủ')return;d.L.forEach(l=>{if(l.con>0)(po[l.ma]=po[l.ma]||new Set()).add((d.nm==='NM2'?'Bawin':'Bali')+'|'+d.so)})});
   vtlTinh().forEach(x=>x.L.forEach(o=>{const t=vtlEtaTxt(o.ma,x.b.nm),m=/chưa có PO mở/.test(t)?null:/\(([^)]+)\)|PO (\S+)/.exec(t);if(m){const so=m[1]||m[2];if(po[o.ma]&&!po[o.ma].has(x.b.nm+'|'+so))sai.push(`${x.b.MA_LSX} ${o.ma}: hàng về theo PO ${so} của nhà máy khác`)}}));
   return [...new Set(sai)].slice(0,20)}},
 {ten:'Nhu cầu & đề xuất mua: PO đang về chỉ tính của nhà máy đang xem',goc:'30/12 rà nhà máy: xem Bali mà trừ cả PO đang về của Bawin',
  f:()=>{const sai=[];for(const nm of ['Bali','Bawin']){nmApply(nm);st.mod='mua';render();const ve={};MU().L.forEach(d=>{if(d.tt==='Huỷ'||(d.nm==='NM2'?'Bawin':'Bali')!==nm)return;d.L.forEach(l=>{if(l.con>0)ve[l.ma]=(ve[l.ma]||0)+l.con})});
   MRP().L.forEach(x=>{if(Math.abs(x.ve-(ve[x.ma]||0))>0.01)sai.push(`${nm} ${x.ma}: đang về ${x.ve}, PO của ${nm} là ${ve[x.ma]||0}`)})}return sai.slice(0,20)}},
 {ten:'Yêu cầu SX từ phụ lục ghi đúng nhà máy của phụ lục',goc:'30/12 rà nhà máy: phụ lục chọn Bawin (DB-2611-124) mà yêu cầu SX ghi Bali',
  f:()=>{const sai=[],bw={};rows('DON_BAN').forEach(r=>{try{if(r.PL_JSON&&JSON.parse(r.PL_JSON).nm==='NM2')bw[r.SO_DON]=1}catch(e){}});
   rows('SX_YEU_CAU').forEach(y=>{if(y.NGUON==='Kinh doanh'&&bw[y.SO_YC]&&y.NHA_MAY!=='Bawin')sai.push(`${y.ID}: ${y.SO_YC} phụ lục Bawin, yêu cầu ghi ${y.NHA_MAY}`)});return sai.slice(0,20)}},
 {ten:'Duyệt phiếu: người Bawin không về trưởng phòng Bali',goc:'30/12 anh Kiên: phiếu của thủ kho Bawin về anh Kiên duyệt',
  f:()=>{const sai=[];rows('NHAN_VIEN').forEach(n=>{const ma=String(n.MA_NV);if(!laBawinNV(ma))return;const p=rows('DM_PHONG_BAN').find(x=>x.MA_PB===n.MA_PB)||{};const t=truongCua(ma);
   if(t&&t!==String(p.TRUONG_BAWIN||''))sai.push(`${ma} (${n.MA_PB}): trưởng = ${t}, không phải TRUONG_BAWIN`)});return sai.slice(0,20)}},
 {ten:'Đơn nghỉ: trong ngày ≤ 4,5 giờ làm là nửa ngày',goc:'26/12 anh Hà: nghỉ 07:30–11:30 bị trừ 1 ngày phép',
  f:()=>{const sai=[];[['07:30','11:30',true],['13:00','17:00',true],['07:30','17:00',false],['07:30','13:00',true],['17:00','07:30',false]].forEach(([a,b,k])=>{if(npNua(a,b)!==k)sai.push(`${a}–${b}: npNua=${npNua(a,b)}, đúng là ${k}`)});return sai}},
 {ten:'Phê duyệt: bước đang chờ ghi rõ tên người phải duyệt',goc:'31/12 anh Kỳ: bước trưởng BP/HCNS không hiện tên người duyệt nên không ai dám duyệt',
  f:async()=>{const sai=[],m=await RUN('choDuyetTen'),cho=duyetRows().filter(r=>r.TRANG_THAI===DTT.TP||r.TRANG_THAI===DTT.GD);
   cho.forEach(r=>{const t=m['dt:'+r.ID];if(!t||!t.length||t.some(x=>!x))sai.push(`${r.ID} (${r.TRANG_THAI}): không có tên người duyệt`)});
   if(!cho.length){const da=new Set(duyetRows().map(r=>r.ID)),po=MU().L.find(d=>!da.has('po:'+d.so));if(!po)return['Không có đơn mua chưa gửi duyệt để thử']; // bản sao không có phiếu chờ: gửi thử 1 PO rồi thu hồi
    await RUN('guiDuyet','po',po.so,'Kiểm '+po.so);try{const t=(await RUN('choDuyetTen'))['dt:po:'+po.so];if(!t||!t.length||t.some(x=>!x))sai.push(`po:${po.so}: không có tên người duyệt`)}finally{await RUN('huyDuyet','po',po.so)}}
   return sai.slice(0,20)}},
 {ten:'Xuất vượt phụ lục: Kinh doanh phải duyệt TRƯỚC thì Kho mới lưu được phiếu',goc:'30/12 anh Kỳ: 27 dòng hàng phát sinh Kho đã xuất trước, Kinh doanh không xác nhận dòng nào',
  f:async()=>{const sai=[],tonBali=ma=>{const x=((M.byMa[ma]||{}).s||{}).Bali;return x?x.dk+x.n-x.x:0},du=l=>l.sl>(l.xuat||0)&&tonBali(l.ma)>=l.sl-(l.xuat||0)+3; // chọn mã đủ tồn Bali, để chỉ kiểm việc duyệt chứ không vướng chặn vượt tồn
   const o=banList().find(o=>['Mới','Chuẩn bị hàng'].includes(o.tt)&&o.lines.some(du));if(!o)return['Không có đơn bán mở có mã đủ tồn để thử'];
   const l=o.lines.find(du),kho=(rows('DM_HANG').find(r=>r.MA_HANG===l.ma)||{}).KHO_MAC_DINH||'TP';
   const p={kho,nm:'Bali',loainv:'XUAT_BAN',ngay:NOW,dt:o.kh,ct:o.so,psly:'kiểm tự động',ghichu:'',bophan:'',lines:[{ma:l.ma,sl:(l.sl-(l.xuat||0))+3,po:o.so}]};
   const luu=async()=>{try{return await RUN('savePhieu',p)}catch(e){return{loi:e.message}}};
   let r=await luu();if(!r.loi)sai.push('Lưu được phiếu vượt phụ lục khi chưa xin duyệt ('+r.so+')');else if(!/chưa được Kinh doanh duyệt/.test(r.loi))sai.push('Lỗi lạ khi chưa xin: '+r.loi);
   const x=await RUN('psXin',p);DB.t.PS_XUAT=x.t.PS_XUAT;const row=rows('PS_XUAT').find(z=>/^XIN-/.test(z.ID)&&z.SO_DON===o.so&&z.MA_HANG===l.ma&&z.TRANG_THAI==='Chờ Kinh doanh duyệt xuất');
   if(!row)return sai.concat('Xin duyệt không tạo dòng chờ cho '+o.so+' '+l.ma);
   if(Math.abs(+row.SL_PS-3)>1e-6)sai.push('Dòng xin ghi '+row.SL_PS+', đúng là 3');
   r=await luu();if(!r.loi)sai.push('Lưu được phiếu khi Kinh doanh đang chờ duyệt');
   await RUN('psXacNhan',row.ID,1000,'',false,false);r=await luu();if(r.loi)sai.push('Đã duyệt mà vẫn không lưu được: '+r.loi);
   else{const t=await RUN('psTai');DB.t.PS_XUAT=t.t.PS_XUAT;const z=rows('PS_XUAT').find(z=>z.ID===row.ID);if(!z||z.SO_PHIEU!==r.so)sai.push('Dòng đã duyệt không gắn số phiếu '+r.so);
    if(rows('PS_XUAT').some(z=>z.SO_PHIEU===r.so&&z.ID!==row.ID))sai.push('Lưu phiếu lại ghi thêm dòng phát sinh mới')}
   return sai}},
 {ten:'Ô chọn nhà máy: một khối duy nhất trong menu, nút sáng đúng nhà máy đang xem, người khoá chỉ thấy nhà máy của mình',goc:'31/12 anh Kỳ: màn chọn nhà máy rối (Kho vận có 2 hàng "Nhà máy:", chữ nhỏ, không biết đang xem nhà máy nào)',
  f:()=>{const sai=[],me0=ME.nm;try{for(const m of Object.keys(TABS))for(const nm of ['ALL','Bali','Bawin']){st.mod=m;nmApply(nm);render();
    const s=document.getElementById('side'),k=s.querySelectorAll('[data-nmk]'),on=s.querySelectorAll('#nmglob [aria-pressed="true"]');
    if(k.length!==3)sai.push(`${m} ${nm}: menu có ${k.length} nút nhà máy (phải đúng 3)`);if(on.length!==1||on[0].dataset.nmk!==nm)sai.push(`${m} ${nm}: nút sáng không khớp nhà máy đang xem`);
    const t=document.getElementById('nmNow');if(!t||!t.textContent.trim())sai.push(`${m} ${nm}: thanh trên điện thoại không ghi nhà máy`)}
   ME.nm='Bawin';st.mod='kho';render();const k=document.querySelectorAll('#nmglob [data-nmk]');if(k.length!==1||k[0].dataset.nmk!=='Bawin'||st.nm!=='Bawin')sai.push('Người khoá Bawin vẫn thấy/chọn được nhà máy khác')}
   finally{ME.nm=me0;nmApply('ALL');render()}return [...new Set(sai)].slice(0,20)}},
 {ten:'Chất lượng: phiếu kiểm không theo PO vẫn hiện ở nhà máy của người kiểm (người khoá một nhà máy thấy phiếu mình lập)',goc:'31/12 Vy QC Bawin bị khoá về Bawin thì mất 2 phiếu lon Hào Gia Phát lập bằng "Phiếu kiểm không theo PO", không vào sửa bổ sung PO được',
  f:()=>{const sai=[],NV={};rowsGoc('NHAN_VIEN').forEach(n=>{if(n.HO_TEN)NV[String(n.HO_TEN).trim().toLowerCase()]=nmOf(n.NHA_MAY)});
   const kp=rowsGoc('QC_KIEM').filter(r=>!r.SO_PO&&!r.MA_LSX&&NV[String(r.NGUOI_KIEM||'').trim().toLowerCase()]);if(!kp.length)sai.push('bản sao không có phiếu kiểm không theo PO nào để thử');
   try{st.mod='qc';st.tab.qc='kiem';for(const nm of ['Bali','Bawin']){nmApply(nm);render();const co=new Set(QC().L.map(q=>q.ID));
    kp.filter(r=>NV[String(r.NGUOI_KIEM).trim().toLowerCase()]===nm).forEach(r=>{if(!co.has(r.ID))sai.push(`${nm}: thiếu phiếu ${r.ID} (${r.NGUOI_KIEM})`)})}}
   finally{nmApply('ALL');render()}return sai.slice(0,20)}},
 {ten:'Đơn từ: HCNS sửa lại hoặc thu hồi được đơn đã duyệt/từ chối nhầm',goc:'31/12 Nam bấm nhầm xác nhận đơn tăng ca NP0332 (anh Hậu), không sửa được',
  f:async()=>{const sai=[],o=r=>{patchRow(r);return Object.fromEntries(r.h.map((k,i)=>[k,r.row[i]]))},ma=String((rows('NHAN_VIEN').find(n=>n.MA_NV&&String(n.MA_NV)!==String(ME.manv)&&!laBawinNV(String(n.MA_NV)))||{}).MA_NV||'');
   if(!ma)return['Không có nhân viên Bali để thử'];
   const moi=async()=>o(await RUN('guiDonNghi',{MA_NV:ma,LOAI_DON:'Tăng ca',LOAI_NGHI:'Ngày thường',TU_NGAY:NOW,TU_GIO:'07:00',DEN_GIO:'07:30',LY_DO:'kiểm tự động'}));
   const duyet=async(so,ok)=>o(await RUN('duyetDon',so,ok,ok?'':'kiểm tự động'));
   let d=await moi();while(d.TRANG_THAI!==NPT.OK&&buocCua(d))d=await duyet(d.SO_DON,true);
   if(d.TRANG_THAI!==NPT.OK)return['Không đưa được đơn thử tới Đã duyệt: '+d.TRANG_THAI];
   {const ad=ME.admin,q=ME.quyen,t=ME.ten,m0=st.mod,g0=st.pdg,o0=st.pdq,thay=(ns)=>{ME.admin=false;ME.ten='Người kiểm thử';ME.quyen=Object.assign({},q,{ns});st.mod='toi';st.tab.toi='pd';st.pdsub='tt';st.pdg='done';st.pdq='';render();return !!document.querySelector(`[data-pdk="np:${d.SO_DON}"]`)};
    try{if(!thay('Sửa'))sai.push('HCNS không thấy đơn đã duyệt do người khác duyệt ở Phê duyệt › Xong');if(thay('Xem'))sai.push('Người không phải HCNS thấy đơn người khác ở mục Xong')}finally{ME.admin=ad;ME.quyen=q;ME.ten=t;st.mod=m0;st.pdg=g0;st.pdq=o0;render()}}
   const r1=o(await RUN('rutDuyetDon',d.SO_DON));if(r1.TRANG_THAI!==NPT.NS||r1.NS_DUYET||r1.NGUOI_DUYET||r1.BAO_BLD)sai.push(`Sửa lại đơn đã duyệt: ${r1.TRANG_THAI}, NS_DUYET="${r1.NS_DUYET}", BAO_BLD="${r1.BAO_BLD}" (đúng: về Chờ HCNS xác nhận, xoá người duyệt)`);
   const r2=await duyet(d.SO_DON,false);if(r2.TRANG_THAI!==NPT.KO)sai.push('Sau khi sửa lại không từ chối được: '+r2.TRANG_THAI);
   const r3=o(await RUN('huyDon',d.SO_DON));if(r3.TRANG_THAI!==NPT.HUY)sai.push('Thu hồi đơn không về Đã huỷ: '+r3.TRANG_THAI);
   let e=await moi();if(buocCua(e)==='TP'){e=await duyet(e.SO_DON,false);const r4=o(await RUN('rutDuyetDon',e.SO_DON));if(r4.TRANG_THAI!==NPT.TP||r4.TP_DUYET)sai.push('Sửa lại đơn bị trưởng BP từ chối: '+r4.TRANG_THAI+' (đúng: về Chờ trưởng BP duyệt)');}
   await RUN('huyDon',e.SO_DON);
   const ad=ME.admin,q=ME.quyen;try{ME.admin=false;ME.quyen=Object.assign({},q,{ns:'Sửa'});if(!coTheRut(d)||!coTheRut(r2))sai.push('HCNS không thấy nút Sửa lại trên đơn đã xong');ME.quyen=Object.assign({},q,{ns:'Xem'});if(coTheRut(d))sai.push('Người không phải HCNS cũng thấy nút Sửa lại')}finally{ME.admin=ad;ME.quyen=q}
   return sai}},
 {ten:'Chat: bấm thông báo tin trả lời trong chuỗi mở đúng tin đó (không phải tin cuối nhóm)',goc:'31/12 anh Kỳ: bấm thông báo tin trả lời đề xuất của anh Lâm (sửa bàn đạp) chỉ ra tin cuối cùng trong nhóm',
  f:async()=>{const sai=[],ngu=ms=>new Promise(r=>setTimeout(r,ms)),H={'content-type':'application/json','x-erp-token':encodeURIComponent(localStorage.getItem('erpTok')||'')};
   const api=(h,b)=>fetch('/chat/api/'+h,{method:'POST',headers:H,body:JSON.stringify(b||{})}).then(r=>r.json()).then(j=>{if(j&&j.error)throw new Error(h+': '+j.error);return j});
   const ng=await api('nguoi'),khac=(ng.ds||ng).map(x=>x.ma).find(m=>m&&m!==ME.ma);if(!khac)return['Không có người thứ hai để tạo nhóm thử'];
   const ph=(await api('tao-nhom',{ten:'Kiểm thông báo '+Date.now(),tv:[khac]})).id,goc=(await api('gui',{phong:ph,text:'Tin gốc đề xuất'})).id;
   const tl=(await api('gui',{phong:ph,text:'Tin trả lời trong chuỗi',chuoi:goc})).id;for(let i=0;i<40;i++)await api('gui',{phong:ph,text:'Tin mới '+i});
   const fr=document.querySelector('#chatBox iframe');for(let i=0;i<40&&!(fr&&fr.contentDocument&&fr.contentDocument.getElementById('lst')&&fr.contentWindow.me);i++)await ngu(250);
   // chạy đúng mã notificationclick của sw.js với 2 cửa sổ như trên điện thoại: trang ERP chính + khung chat nhúng
   const L={},src=await (await fetch('/sw.js')).text(),toi=[];
   const cs=[{url:location.origin+'/chat?nhung=1',postMessage:x=>toi.push('khung nhúng'),focus:async()=>{}},{url:location.origin+'/',postMessage:x=>{toi.push('trang chính');navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:x}))},focus:async()=>{}}];
   Function('self',src)({addEventListener:(k,f)=>L[k]=f,clients:{matchAll:async()=>cs,openWindow:async u=>{toi.push('mở '+u)}},registration:{}});
   let w;L.notificationclick({notification:{close(){},data:{p:ph,m:tl}},waitUntil:x=>w=x});await w;
   if(toi[0]!=='trang chính')sai.push('Thông báo gửi tới: '+(toi.join(', ')||'không ai')+' (đúng: trang chính, kèm số tin)');
   let ok=false;for(let i=0;i<40&&!ok;i++){await ngu(250);const d=fr.contentDocument,ct=d&&d.getElementById('ct');ok=!!(ct&&ct.style.display==='flex'&&d.querySelector('#ctm .tm[data-id="'+tl+'"]'))}
   if(!ok)sai.push('Bấm thông báo không mở chuỗi có tin trả lời '+tl);if(!document.getElementById('chatBox').classList.contains('on'))sai.push('Khung chat không mở ra');
   document.getElementById('chatBox').classList.remove('on');return sai}},
 {ten:'Chat: tin mới nhất của nhóm nằm trong chuỗi cũ thì danh sách ghi ↩ và bấm vào mở đúng chuỗi, đúng tin',goc:'31/12 anh Kỳ: danh sách hiện tin nhắn anh Lâm (trả lời trong chuỗi đề xuất 14/12) nhưng bấm vào chỉ ra tin cuối nhóm, tìm rất khó',
  f:async()=>{const sai=[],ngu=ms=>new Promise(r=>setTimeout(r,ms)),H={'content-type':'application/json','x-erp-token':encodeURIComponent(localStorage.getItem('erpTok')||'')};
   const api=(h,b)=>fetch('/chat/api/'+h,{method:'POST',headers:H,body:JSON.stringify(b||{})}).then(r=>r.json());
   const khac=(await api('nguoi')).map(x=>x.ma).find(m=>m&&m!==ME.ma);
   const ph=(await api('tao-nhom',{ten:'Kiểm chuỗi cũ '+Date.now(),tv:[khac]})).id,goc=(await api('gui',{phong:ph,text:'Đề xuất cũ'})).id;
   for(let i=0;i<40;i++)await api('gui',{phong:ph,text:'Tin dòng chính '+i});const tl=(await api('gui',{phong:ph,text:'Trả lời mới trong chuỗi cũ',chuoi:goc})).id;
   document.getElementById('chatNut').click();const fr=document.querySelector('#chatBox iframe'),w=fr.contentWindow;for(let i=0;i<40&&!(w.me&&w.napDs);i++)await ngu(250);
   await w.napDs();const d=fr.contentDocument,it=d.querySelector('#lst .it[data-id="'+ph+'"]');if(!it)return['Không thấy nhóm thử trong danh sách'];
   if(!/↩/.test(it.textContent))sai.push('Dòng nhóm không ghi ↩ cho tin trả lời trong chuỗi: '+it.querySelector('.r2').textContent.slice(0,80));
   it.click();let ok=false;for(let i=0;i<40&&!ok;i++){await ngu(250);const ct=d.getElementById('ct');ok=!!(ct&&ct.style.display==='flex'&&d.querySelector('#ctm .tm[data-id="'+tl+'"]'))}
   if(!ok)sai.push('Bấm dòng nhóm không mở chuỗi có tin trả lời mới '+tl);
   const ph2=(await api('tao-nhom',{ten:'Kiểm dòng chính '+Date.now(),tv:[khac]})).id;await api('gui',{phong:ph2,text:'Tin thường'});await w.napDs();d.querySelector('#lst .it[data-id="'+ph2+'"]').click();await ngu(800);
   if(d.getElementById('ct').style.display==='flex')sai.push('Nhóm có tin cuối ở dòng chính mà vẫn bật khung chuỗi');
   document.getElementById('chatBox').classList.remove('on');return sai}},
 {ten:'Chat: xem được hết tin cũ (nút "Xem tin cũ hơn") khi mở nhóm thường lẫn mở từ thông báo/tìm kiếm',goc:'31/12 anh Hà: mở nhóm ERP cải tiến từ tin được tag chỉ thấy tin từ chiều hôm trước, không kéo lên xem tin cũ được; nhóm quá 200 tin cũng mất tin cũ',
  f:async()=>{const sai=[],ngu=ms=>new Promise(r=>setTimeout(r,ms)),H={'content-type':'application/json','x-erp-token':encodeURIComponent(localStorage.getItem('erpTok')||'')};
   const api=(h,b)=>fetch('/chat/api/'+h,{method:'POST',headers:H,body:JSON.stringify(b||{})}).then(r=>r.json());
   const khac=(await api('nguoi')).map(x=>x.ma).find(m=>m&&m!==ME.ma);const N=230;
   const ph=(await api('tao-nhom',{ten:'Kiểm tin cũ '+Date.now(),tv:[khac]})).id;let cuoi=0;
   for(let i=0;i<N;i++)cuoi=(await api('gui',{phong:ph,text:'Tin số '+i})).id;
   document.getElementById('chatNut').click();const fr=document.querySelector('#chatBox iframe'),w=fr.contentWindow;for(let i=0;i<40&&!(w.me&&w.napDs);i++)await ngu(250);
   await w.napDs();const d=fr.contentDocument;
   const kiem=async(cach)=>{for(let i=0;i<60&&!d.querySelector('#ms .row');i++)await ngu(250);await ngu(500);
    if(!d.getElementById('cu'))sai.push(cach+': không có nút Xem tin cũ hơn (đang hiện '+d.querySelectorAll('#ms .row').length+' tin)');
    for(let i=0;i<20&&d.getElementById('cu');i++){d.querySelector('#cu button').click();for(let k=0;k<40&&w.dangCu;k++)await ngu(150);await ngu(100)}
    const ids=[...d.querySelectorAll('#ms .row')].map(r=>Number(r.id.slice(1))),tx=[...d.querySelectorAll('#ms .row .bb')].map(x=>x.textContent);
    if(ids.length!==N)sai.push(cach+': sau khi bấm hết còn thấy '+ids.length+'/'+N+' tin');
    if(ids.some((x,i)=>i&&x<=ids[i-1]))sai.push(cach+': tin cũ chèn sai thứ tự');if(!tx[0]||!/Tin số 0$/.test(tx[0].trim()))sai.push(cach+': tin đầu tiên không phải "Tin số 0": '+(tx[0]||'').slice(0,40));
    if(d.querySelectorAll('#ms .ng').length!==1)sai.push(cach+': lặp dòng ngày ('+d.querySelectorAll('#ms .ng').length+')')};
   d.querySelector('#lst .it[data-id="'+ph+'"]').click();await kiem('Mở nhóm thường');
   w.moTin({phong:ph,id:cuoi});await kiem('Mở từ thông báo');
   document.getElementById('chatBox').classList.remove('on');return sai}},
 {ten:'Chất lượng – Kho: phiếu nhập mua chỉ nhập đúng PO, đúng số QC đã đếm; phiếu QC đã nhập kho bị khoá; không lập QC khi chưa đếm hàng',goc:'02/01/2027 SLES PO BL-SUN-26-012: lô 24/12 QC và Kho ghi PO lệch nhau, QC sửa đè phiếu đã nhập kho, phiếu QC thực đếm 0, Kho kẹt nhập cả buổi sáng',
  f:async()=>{const sai=[],thu=async(fn,...a)=>{try{return await RUN(fn,...a)}catch(e){return{loi:e.message}}},tag='KIEM'+Date.now().toString().slice(-6);
   const po=MU().L.filter(d=>d.nm!=='NM2'&&!['Huỷ','Đã nhập kho đủ'].includes(d.tt)&&d.ncc).flatMap(d=>d.L.filter(l=>!/COC|TRUCIN/i.test(l.ma)&&l.con>=40&&M.byMa[l.ma]).map(l=>({d,l})));
   if(po.length<2)return['Không đủ PO mở (còn ≥ 40) để thử'];
   const a=po.find(x=>po.some(y=>y.l.ma===x.l.ma&&y.d.so!==x.d.so));if(!a)return['Không có mã nào nằm ở hai PO mở để thử đổi PO'];const b=po.find(y=>y.l.ma===a.l.ma&&y.d.so!==a.d.so),kho=M.byMa[a.l.ma].kho,hsd='2030-01-01';
   const qc=(id,so,ma,sl,dem,xl)=>({ID:tag+id,NGAY:NOW,SO_PO:so,MA_HANG:ma,MA_DOI_TAC:a.d.ncc,NHOM:'HC',SL_GIAO:sl,SL_MAU:1,SL_LOI:0,KET_QUA:'Đạt',XU_LY:xl||'Nhập kho',CHI_TIET:JSON.stringify([{id:'CT020',ten:'Số lượng thực đếm',yc:'',tt:String(dem),dat:dem>0}]),NGUOI_KIEM:ME.ten||'',ID_PHIEU:'',GHI_CHU:'kiểm tự động',SO_LO:'LO'+tag,HSD:hsd});
   const ph=(lines)=>({kho,nm:'Bali',loainv:'NHAP_MUA',ngay:NOW,dt:a.d.ncc,ct:a.d.so,ghichu:'kiểm tự động',bophan:'',psly:'',lines});
   // ý 3: thực đếm 0 thì không lập được phiếu QC
   let r=await thu('saveRow','QC_KIEM',qc('-0',a.d.so,a.l.ma,10,0),true);if(!r.loi)sai.push('Lập được phiếu QC khi Số lượng thực đếm = 0');
   // ý 1: QC đếm 5 thì Kho không nhập 8
   r=await thu('saveRow','QC_KIEM',qc('-A',a.d.so,a.l.ma,5,5),true);if(r.loi)return sai.concat('Không lập được phiếu QC thử: '+r.loi);patchRow(r);
   r=await thu('savePhieu',ph([{ma:a.l.ma,sl:8,po:a.d.so,hsd}]));if(!r.loi)sai.push('Kho nhập được 8 khi QC chỉ đếm 5 ('+r.so+')');
   r=await thu('savePhieu',ph([{ma:a.l.ma,sl:5,po:a.d.so,hsd}]));if(r.loi)return sai.concat('Nhập đúng 5 theo QC mà bị chặn: '+r.loi);
   const idPh=r.id||(r.phieu&&r.phieu[0]);await reload();
   const dong=rows('DONG_PHIEU').find(x=>x.ID_PHIEU===idPh&&x.MA_HANG===a.l.ma);if(!dong)sai.push('Không thấy dòng phiếu nhập vừa lưu');else if(dong.SO_LO!=='LO'+tag)sai.push('Dòng nhập không lấy số lô từ phiếu QC (đang ghi "'+dong.SO_LO+'")');
   // ý 2: phiếu QC đã nhập kho không sửa được số lượng/ngày/lô; đổi PO phải Quản lý duyệt và phiếu kho đổi theo
   r=await thu('qcDeXuatSua',tag+'-A',{SL_GIAO:20060,CHI_TIET:JSON.stringify([{id:'CT020',ten:'Số lượng thực đếm',yc:'',tt:'20060',dat:true}])},'thử sửa số');if(!r.loi)sai.push('Sửa được số lượng trên phiếu QC đã nhập kho');
   r=await thu('qcDeXuatSua',tag+'-A',{NGAY:'2027-12-31'},'thử sửa ngày');if(!r.loi)sai.push('Sửa được ngày trên phiếu QC đã nhập kho');
   r=await thu('qcDeXuatSua',tag+'-A',{SO_PO:b.d.so},'đổi PO');if(r.loi)sai.push('Không đề xuất đổi PO được: '+r.loi);
   else{r=await thu('qcDuyetSua',tag+'-A',true,'');if(r.loi)sai.push('Quản lý không duyệt đổi PO được: '+r.loi);else{await reload();const d2=rows('DONG_PHIEU').find(x=>x.ID_PHIEU===idPh&&x.MA_HANG===a.l.ma);if(!d2||String(d2.SO_PO).toUpperCase()!==b.d.so.toUpperCase())sai.push('Đổi PO trên phiếu QC nhưng phiếu nhập kho vẫn ghi '+(d2&&d2.SO_PO))}}
   // ý 4: phiếu "Chờ giao đủ PO" chỉ trừ phần nhập chưa có phiếu QC khác (không trừ 2 lần)
   r=await thu('saveRow','QC_KIEM',qc('-B',a.d.so,a.l.ma,6,6),true);patchRow(r);r=await thu('savePhieu',ph([{ma:a.l.ma,sl:6,po:a.d.so,hsd}]));if(r.loi)sai.push('Nhập lô thứ hai theo QC bị chặn: '+r.loi);
   r=await thu('saveRow','QC_KIEM',qc('-C',a.d.so,a.l.ma,7,7,'Chờ giao đủ PO'),true);patchRow(r);r=await thu('savePhieu',ph([{ma:a.l.ma,sl:7,po:a.d.so,hsd}]));if(r.loi)sai.push('Phiếu QC chờ giao đủ PO đếm 7 mà Kho không nhập được 7: '+r.loi);
   await reload();return sai}},
];

(async()=>{
 const srv=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env:Object.assign({},process.env,{DATABASE_URL:DB,ADMIN_TOKEN:TOKEN,PORT:String(PORT),ZALO_CN:'0'}),stdio:['ignore','pipe','pipe']});
 let log='';srv.stdout.on('data',d=>log+=d);srv.stderr.on('data',d=>log+=d);
 const thoat=c=>{srv.kill();process.exit(c)};process.on('exit',()=>{try{srv.kill()}catch(e){}});['SIGINT','SIGTERM','SIGPIPE'].forEach(g=>process.on(g,()=>thoat(2)));
 let pin=null;for(let i=0;i<90&&!pin;i++){await ngu(2000);try{const r=await fetch(URL+'/admin/cap-pin',{method:'POST',headers:{authorization:'Bearer '+TOKEN,'content-type':'application/json'},body:JSON.stringify({ma:'LĐ03'})});const j=await r.json();if(j.pin)pin=j.pin}catch(e){}}
 if(!pin){console.error('Máy chủ không lên:\n'+log.slice(-2000));thoat(2)}
 const b=await pw.chromium.launch(Object.assign({args:['--no-proxy-server']},CHROME?{executablePath:CHROME}:{}));const p=await b.newPage({viewport:{width:1400,height:900}});
 const loiTrang=[];await p.goto(URL+'/');await p.waitForTimeout(2000);
 await p.fill('#lgma','LĐ03');await p.fill('#lgpin',pin);await p.keyboard.press('Enter');
 await p.waitForFunction(()=>typeof ME!=='undefined'&&ME&&M,null,{timeout:120000});p.on('pageerror',e=>loiTrang.push(e.message));
 let hong=0;
 for(const t of BAI){let sai;try{sai=await p.evaluate(`(${t.f})()`)}catch(e){sai=['Lỗi khi chạy bài: '+e.message.slice(0,200)]}
  if(sai.length){hong++;console.log(`✗ ${t.ten}\n   (vì: ${t.goc})\n   - `+sai.join('\n   - '))}else console.log('✓ '+t.ten)}
 if(loiTrang.length){hong++;console.log('✗ Lỗi trang trong lúc kiểm:\n   - '+[...new Set(loiTrang)].slice(0,10).join('\n   - '))}
 await b.close();console.log(hong?`\nKHÔNG ĐẠT: ${hong} bài sai. Không đẩy lên main.`:`\nĐẠT ${BAI.length}/${BAI.length} bài.`);thoat(hong?1:0)
})().catch(e=>{console.error(e);process.exit(2)});
