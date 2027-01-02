// Chat nội bộ trong ERP: 1-1, nhóm, gửi file, gắn chứng từ. Dữ liệu nằm trong Postgres (bảng chat_*).
module.exports=function(pool,R){
 const wp=require('web-push');let vapid=null;
 const sql=`
 create table if not exists chat_bot(h text primary key,luc timestamptz default now());
 create table if not exists chat_phong(id serial primary key,loai text not null,ten text,khoa text unique,tao_boi text,luc timestamptz default now());
 create table if not exists chat_tv(phong_id int references chat_phong(id) on delete cascade,ma text,doc_den bigint default 0,primary key(phong_id,ma));
 create table if not exists chat_ghim(phong_id int,tin_id bigint,boi text,luc timestamptz default now(),primary key(phong_id,tin_id));
 create table if not exists chat_co(ma text,tin_id bigint,phong_id int,luc timestamptz default now(),primary key(ma,tin_id));
 create table if not exists chat_tep(id bigserial primary key,ten text,loai text,du_lieu bytea);
 alter table chat_tep add column if not exists luc timestamptz default now();
 create table if not exists chat_ava(ma text primary key,loai text,du_lieu bytea,v bigint);
 create table if not exists chat_tin(id bigserial primary key,phong_id int references chat_phong(id) on delete cascade,tu text,tu_ten text,noi_dung text,ref text,tep_id bigint,tep_ten text,tep_loai text,luc timestamptz default now());
 alter table chat_tin add column if not exists tra_loi bigint;
 alter table chat_tin add column if not exists chuoi bigint;
 alter table chat_tin add column if not exists lk text;
 alter table chat_tin add column if not exists lk_tieu text;
 alter table chat_tin add column if not exists lk_loai text;
 alter table chat_tin add column if not exists lk_tom text;
 alter table chat_tin add column if not exists sua_luc timestamptz;
 alter table chat_tin add column if not exists thu_hoi boolean default false;
 create table if not exists chat_pu(tin_id bigint references chat_tin(id) on delete cascade,ma text,bt text,primary key(tin_id,ma,bt));
 create table if not exists chat_cfg(k text primary key,v text);
 create table if not exists chat_push(endpoint text primary key,ma text,p256dh text,auth text,luc timestamptz default now());
 create table if not exists chat_mk(ma text primary key,salt text,h text,luc timestamptz default now());
 create table if not exists chat_khoa(phong_id int references chat_phong(id) on delete cascade,ma text,luc timestamptz default now(),primary key(phong_id,ma));
 create index if not exists chat_tin_phong on chat_tin(phong_id,id);
 alter table chat_phong add column if not exists giai_tan timestamptz;alter table chat_phong add column if not exists giai_tan_boi text;
 create table if not exists chat_tv_giai_tan(phong_id int,ma text,doc_den bigint,primary key(phong_id,ma));`;
 let san=null;const khoiTao=()=>san||(san=pool.query(sql).then(async()=>{
  let r=await pool.query("select v from chat_cfg where k='vapid'");
  if(!r.rows.length){const k=wp.generateVAPIDKeys();await pool.query("insert into chat_cfg(k,v) values('vapid',$1) on conflict do nothing",[JSON.stringify(k)]);r=await pool.query("select v from chat_cfg where k='vapid'");}
  vapid=JSON.parse(r.rows[0].v);wp.setVapidDetails('mailto:erp@erp-baliogo.com',vapid.publicKey,vapid.privateKey);}));
 async function bao(phong,me,text,tepTen,chuoi,tinId){try{
  const p=(await pool.query('select loai,ten from chat_phong where id=$1',[phong])).rows[0]||{};
  const subs=(await pool.query('select s.endpoint,s.p256dh,s.auth,s.ma from chat_push s join chat_tv m on m.ma=s.ma where m.phong_id=$1 and s.ma<>$2',[phong,me.ma])).rows;
  const tx=String(text||''),lc=tx.toLowerCase(),tatca=/@(tất cả|tat ca|all|everyone)(\s|$|[.,!?])/i.test(tx);
  const ten={};nv().forEach(x=>{ten[x.ma]=String(x.ten||'')});
  const nhac=ma=>tatca||(ten[ma]&&lc.indexOf('@'+ten[ma].toLowerCase())>=0);
  const tit=p.loai==='nhom'?(p.ten+' · '+me.ten):me.ten,body=(chuoi?'↩ ':'')+(text||('[File] '+(tepTen||''))).slice(0,140);
  let lienQuan=new Set();if(chuoi){const lq=await pool.query('select tu from chat_tin where id=$1 union select tu from chat_tin where chuoi=$1',[chuoi]);lq.rows.forEach(x=>lienQuan.add(x.tu))}
  const pl3=JSON.stringify({t:'💬 '+me.ten+' đã trả lời trong chuỗi của bạn'+(p.loai==='nhom'?' · '+p.ten:''),b:(text||('[File] '+(tepTen||''))).slice(0,140),p:phong,m:tinId||0});
  const pl1=JSON.stringify({t:tit,b:body,p:phong,m:tinId||0}),pl2=JSON.stringify({t:'📣 '+me.ten+' đã nhắc đến bạn'+(p.loai==='nhom'?' trong '+p.ten:''),b:body,p:phong,m:tinId||0});
  const khoaSet=new Set((await pool.query('select ma from chat_khoa where phong_id=$1',[phong])).rows.map(x=>x.ma));
  const plK=JSON.stringify({t:'🔒 '+(p.loai==='nhom'?p.ten:me.ten),b:'Có tin nhắn mới trong cuộc trò chuyện đã khoá.',p:phong,m:tinId||0});
  await Promise.all(subs.map(x=>wp.sendNotification({endpoint:x.endpoint,keys:{p256dh:x.p256dh,auth:x.auth}},khoaSet.has(x.ma)?plK:(nhac(x.ma)?pl2:(lienQuan.has(x.ma)?pl3:pl1)),{TTL:3600}).catch(e=>{if(e.statusCode===404||e.statusCode===410)return pool.query('delete from chat_push where endpoint=$1',[x.endpoint])})));
 }catch(e){console.error('push',e.message)}}
 const nv=()=>{const s=R.sheets.get('NHAN_VIEN');if(!s)return[];const h=s.data[0],i=n=>h.indexOf(n);
  return s.data.slice(1).filter(r=>r[i('MA_NV')]&&!/nghỉ|thôi/i.test(String(r[i('TRANG_THAI')]||''))).map(r=>({ma:String(r[i('MA_NV')]),ten:String(r[i('HO_TEN')]||''),pb:String(r[i('BO_PHAN')]||r[i('CHUC_VU')]||'')}));};
 const cache=new Map();
 async function toi(tok){if(!tok)throw new Error('Chưa đăng nhập ERP.');
  if(String(tok).startsWith('BOT:')){ // tài khoản Trợ lý: khoá nằm trong biến môi trường CHAT_BOT_KEY trên máy chủ
   const cr=require('crypto'),k=process.env.CHAT_BOT_KEY||'',t=String(tok).slice(4),x=Buffer.from(t),y=Buffer.from(k);
   let ok=!!k&&k.length>=24&&x.length===y.length&&cr.timingSafeEqual(x,y);
   if(!ok&&t.length>=32){const h=cr.createHash('sha256').update(t).digest('hex');ok=(await pool.query('select 1 from chat_bot where h=$1',[h])).rows.length>0}
   if(!ok)throw new Error('Chưa đăng nhập ERP.');
   await pool.query("insert into chat_tv(phong_id,ma) select id,'BOT' from chat_phong where loai='nhom' and giai_tan is null on conflict do nothing");
   return{ma:'BOT',ten:'Mạnh Kỳ',admin:false};}
const c=cache.get(tok);if(c&&c.h>Date.now())return c.u;
  const u=await R.goi(tok,'chatToi',[],'');cache.set(tok,{u,h:Date.now()+60e3});return u;}
 const q=(t,p)=>pool.query(t,p).then(r=>r.rows);
 const NHOM_HE_THONG=[12,45,44,79]; // nhóm ERP tự gửi thông báo (xem duyet-bao.js): Quản lý Baliago, Cán bộ BAWIN, TRUYỀN THÔNG - BAWIN, TRUYỀN THÔNG - BALI
 async function lamThanhVien(p,me){const r=await q('select 1 from chat_tv where phong_id=$1 and ma=$2',[p,me.ma]);if(!r.length)throw new Error('Bạn không ở trong cuộc trò chuyện này.');}
 // KHOÁ MẬT KHẨU: mỗi người tự đặt 1 mật khẩu chat, rồi khoá những cuộc trò chuyện mình muốn. Khoá chỉ có hiệu lực với chính người đó.
 // Mở khoá được 1 "vé" ngắn hạn giữ trong bộ nhớ máy chủ (30 phút không dùng thì hết, tải lại trang phải nhập lại).
 const cr=require('crypto'),VE=new Map(),SAI=new Map();
 const bam=(mk,salt)=>cr.scryptSync(String(mk),salt,32).toString('hex');
 async function daKhoa(p,ma){return (await q('select 1 from chat_khoa where phong_id=$1 and ma=$2',[p,ma])).length>0;}
 function veOk(me,p,ve){const v=VE.get(String(ve||''));if(!v||v.ma!==me.ma||v.p!==Number(p)||v.h<Date.now())return false;v.h=Date.now()+30*60e3;return true;}
 async function choXem(p,me,b){if(await daKhoa(p,me.ma)&&!veOk(me,p,b.ve)){const e=new Error('🔒 Cuộc trò chuyện này đã khoá. Nhập mật khẩu để xem.');e.khoa=true;throw e;}}
 async function kiemMk(me,mk){const n=SAI.get(me.ma)||{n:0,h:0};if(n.n>=5&&n.h>Date.now())throw new Error('Nhập sai mật khẩu 5 lần. Vui lòng thử lại sau '+Math.ceil((n.h-Date.now())/60e3)+' phút.');
  const r=(await q('select salt,h from chat_mk where ma=$1',[me.ma]))[0];if(!r)throw new Error('Bạn chưa đặt mật khẩu chat.');
  const a=Buffer.from(bam(mk,r.salt),'hex'),c=Buffer.from(r.h,'hex');
  if(a.length!==c.length||!cr.timingSafeEqual(a,c)){const m={n:(n.h<Date.now()&&n.n>=5?0:n.n)+1,h:Date.now()+5*60e3};SAI.set(me.ma,m);throw new Error('Mật khẩu không đúng'+(m.n>=5?'. Đã sai 5 lần, vui lòng thử lại sau 5 phút.':' (còn '+(5-m.n)+' lần thử).'));}
  SAI.delete(me.ma);}
 function capVe(me,p){const v=cr.randomBytes(18).toString('hex');VE.set(v,{ma:me.ma,p:Number(p),h:Date.now()+30*60e3});if(VE.size>5000)for(const [k,x] of VE)if(x.h<Date.now())VE.delete(k);return v;}
 const mkHopLe=mk=>{mk=String(mk||'');if(mk.length<4||mk.length>32)throw new Error('Mật khẩu cần từ 4 đến 32 ký tự.');return mk;};
 const COT=`t.id,t.tu,t.tu_ten,case when t.thu_hoi then '' else t.noi_dung end as noi_dung,t.ref,case when t.thu_hoi then null else t.tep_id end as tep_id,t.tep_ten,t.tep_loai,t.luc,t.tra_loi,t.chuoi,t.sua_luc,t.thu_hoi,case when t.thu_hoi then null else t.lk end as lk,t.lk_tieu,t.lk_loai,t.lk_tom,q.tu_ten as q_ten,q.noi_dung as q_nd,q.tep_ten as q_tep,
  (select count(*) from chat_tin r where r.chuoi=t.id) as so_tl,(select json_agg(x order by x.id) from (select id,tu,tu_ten,case when thu_hoi then '' else noi_dung end as noi_dung,thu_hoi,tep_ten from chat_tin r where r.chuoi=t.id order by id desc limit 2) x) as tl2,(select max(r.tu_ten) from chat_tin r where r.id=(select max(id) from chat_tin where chuoi=t.id)) as tl_cuoi,
  (select coalesce(json_object_agg(bt,mm),'{}'::json) from (select bt,json_agg(ma) mm from chat_pu where tin_id=t.id group by bt) z) as pu`;
 const TU=`from chat_tin t left join chat_tin q on q.id=t.tra_loi and q.phong_id=t.phong_id`;
 const H={
  async toi(me){return me;},
  async 'khoa-tt'(me){const r=await q('select 1 from chat_mk where ma=$1',[me.ma]);return{co_mk:r.length>0};},
  async 'khoa-dat-mk'(me,b){if(me.ma==='BOT')throw new Error('Tài khoản này không dùng khoá.');const mk=mkHopLe(b.mk);
   const co=(await q('select 1 from chat_mk where ma=$1',[me.ma])).length>0;if(co)await kiemMk(me,b.mk_cu);
   const salt=cr.randomBytes(16).toString('hex');await pool.query('insert into chat_mk(ma,salt,h,luc) values($1,$2,$3,now()) on conflict(ma) do update set salt=excluded.salt,h=excluded.h,luc=now()',[me.ma,salt,bam(mk,salt)]);
   for(const [k,x] of VE)if(x.ma===me.ma)VE.delete(k);return{ok:true};},
  async 'khoa-bat'(me,b){await lamThanhVien(b.phong,me);await kiemMk(me,b.mk);await pool.query('insert into chat_khoa(phong_id,ma) values($1,$2) on conflict do nothing',[b.phong,me.ma]);return{ok:true,ve:capVe(me,b.phong)};},
  async 'khoa-tat'(me,b){await lamThanhVien(b.phong,me);await kiemMk(me,b.mk);await pool.query('delete from chat_khoa where phong_id=$1 and ma=$2',[b.phong,me.ma]);return{ok:true};},
  async 'khoa-mo'(me,b){await lamThanhVien(b.phong,me);await kiemMk(me,b.mk);return{ve:capVe(me,b.phong)};},
  // Quên mật khẩu chat: xác minh lại bằng mã PIN đăng nhập ERP, xoá mật khẩu cũ để đặt mới (các cuộc trò chuyện vẫn giữ khoá).
  async 'khoa-quen'(me,b,tok){if(String(me.ma).startsWith('CHU:')||me.ma==='BOT')throw new Error('Tài khoản này không đăng nhập bằng PIN. Vui lòng nhờ quản trị viên hỗ trợ.');
   try{await R.goi('','dangNhap',[me.ma,String(b.pin||'')],'');}catch(e){throw new Error(e.message||'Mã PIN không đúng.');}
   await pool.query('delete from chat_mk where ma=$1',[me.ma]);for(const [k,x] of VE)if(x.ma===me.ma)VE.delete(k);SAI.delete(me.ma);return{ok:true};},
  async 'bot-khoa'(me){if(!me.admin)throw new Error('Chỉ quản trị viên được tạo khoá Trợ lý.');const cr=require('crypto'),k=cr.randomBytes(24).toString('hex');await pool.query('delete from chat_bot');await pool.query('insert into chat_bot(h) values($1)',[cr.createHash('sha256').update(k).digest('hex')]);return{khoa:k};},
  // CHỈ ĐỌC cho khoá Trợ lý (anh Kỳ duyệt 18/12): đơn mua của một NCC + phiếu nhập kho theo ngày. Không giá, không lương.
  async 'bot-don-mua'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const ncc=String(b.ncc||'').trim();if(ncc.length<2)throw new Error('Thiếu tên nhà cung cấp.');
   const ngay=/^\d{4}-\d{2}-\d{2}$/.test(String(b.ngay||''))?b.ngay:new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
   const dt=(await pool.query("select ma_doi_tac,ten_doi_tac from dm_doi_tac where ten_doi_tac ilike $1 or ma_doi_tac ilike $1",['%'+ncc+'%'])).rows;
   const ma=dt.map(x=>x.ma_doi_tac);if(!ma.length)return{ncc:[],don:[],nhap:[]};
   const don=(await pool.query("select so_don,min(ngay)::text as ngay,min(ngay_giao)::text as ngay_giao,max(trang_thai) as trang_thai,json_agg(json_build_object('ma_hang',ma_hang,'sl_dat',sl_dat) order by id) as dong from don_mua where ma_doi_tac=any($1) group by so_don order by min(ngay) desc limit 60",[ma])).rows;
   const sd=don.map(x=>x.so_don);
   const nhap=(await pool.query("select p.id_phieu,p.so_phieu,p.ngay::text as ngay,p.kho,p.ma_ct_goc,p.trang_thai,p.nguoi_lap,p.ma_doi_tac,(select json_agg(json_build_object('ma_hang',d.ma_hang,'sl_nhap',d.sl_nhap)) from dong_phieu d where d.id_phieu=p.id_phieu) as dong from phieu p where p.ngay=$1::date and p.loai ilike 'nh%' and coalesce(p.trang_thai,'')<>'Huỷ' and (p.ma_doi_tac=any($2) or p.ma_ct_goc=any($3)) order by p.id_phieu",[ngay,ma,sd])).rows;
   return{ngay,ncc:dt,don,nhap};},
  // CHỈ ĐỌC, mọi bảng nghiệp vụ như admin (anh Kỳ duyệt 18/12), TRỪ bảng bí mật (PIN, khoá, token, chat).
  // Trợ lý nhắn riêng 1-1 THAY anh Kỳ (LĐ03): tin nằm trong cuộc trò chuyện riêng của anh Kỳ với người nhận, anh Kỳ thấy và trả lời tiếp được. Chỉ gửi, không đọc chat 1-1.
  async 'bot-rieng'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const ds=nv(),ky=ds.find(x=>x.ma==='LĐ03'),voi=ds.find(x=>x.ma===String(b.voi||''));
   if(!ky||!voi||voi.ma===ky.ma)throw new Error('Không tìm thấy người nhận.');
   const p=(await H['mo-dm'](ky,{voi:voi.ma})).id;return H.gui({ma:ky.ma,ten:ky.ten},{phong:p,text:b.text});},
  // 30/12 anh Kỳ cho phép: Trợ lý CHỈ ĐỌC riêng cuộc trò chuyện của anh Kỳ (LĐ03) với Phương HCNS Bawin (00088), kể cả tải file (b.tep = id tệp). Không đánh dấu đã đọc.
  // 31/12 anh Kỳ cho đọc TẤT CẢ chat riêng của anh Kỳ: b.voi = mã người kia (mặc định 00088); b.ds = true trả danh sách các chat riêng của anh Kỳ. Chat riêng giữa nhân sự với nhau vẫn không đọc được.
  async 'bot-rieng-doc'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   if(b.ds)return{ds:await q(`select p.id,p.khoa,(select max(luc) from chat_tin where phong_id=p.id) as cuoi from chat_phong p where p.loai='dm' and p.khoa like 'dm:%' and 'LĐ03'=any(string_to_array(substr(p.khoa,4),'|')) order by cuoi desc nulls last`,[])};
   const p=(await q('select id from chat_phong where khoa=$1',['dm:'+['LĐ03',String(b.voi||'00088')].sort().join('|')]))[0];if(!p)return{ds:[]};
   if(b.tep){const r=await q('select t.ten,t.loai,t.du_lieu from chat_tep t join chat_tin g on g.tep_id=t.id where t.id=$1 and g.phong_id=$2 limit 1',[b.tep,p.id]);
    if(!r.length)throw new Error('File không nằm trong cuộc trò chuyện này.');return{ten:r[0].ten,loai:r[0].loai,b64:r[0].du_lieu.toString('base64')};}
   return{phong:p.id,ds:await q(`select ${COT} ${TU} where t.phong_id=$1 order by t.id desc limit 200`,[p.id])};},
  // 31/12 anh Kỳ duyệt: Trợ lý nạp bảng lương Excel của nhân viên nhà máy Bawin. Ghi đè theo ID = KY-MA_NV, dòng khác giữ nguyên; không đè dòng do app tính. b.thu = chỉ xem trước.
  async 'bot-nap-luong'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const ds=Array.isArray(b.dong)?b.dong:[];if(!ds.length)throw new Error('Không có dòng lương.');
   return R.chay(()=>{
    const sh=R.sheets.get('BANG_LUONG'),H=sh.data[0],nvS=R.sheets.get('NHAN_VIEN'),nh=nvS.data[0];
    const bawin=new Set(nvS.data.slice(1).filter(r=>String(r[nh.indexOf('NHA_MAY')])==='Bawin').map(r=>String(r[nh.indexOf('MA_NV')])));
    const iId=H.indexOf('ID'),iNg=H.indexOf('NGUON'),cu=new Map();sh.data.forEach((r,i)=>{if(i)cu.set(String(r[iId]),i)});
    const moi=ds.map(o=>{o=Object.fromEntries(Object.entries(o).map(([k,v])=>[k.toUpperCase(),v]));const ky=String(o.KY||''),ma=String(o.MA_NV||'');
     if(!/^\d{4}-\d{2}$/.test(ky))throw new Error('Kỳ không hợp lệ: '+ky);if(!bawin.has(ma))throw new Error('Mã '+ma+' không phải nhân viên Bawin.');
     o.ID=ky+'-'+ma;const j=cu.get(o.ID);if(j&&!/^Excel/.test(String(sh.data[j][iNg])))throw new Error('Dòng '+o.ID+' do app tính, không ghi đè.');return o;});
    const kq={thu:!!b.thu,them:moi.filter(o=>!cu.has(o.ID)).length,ghiDe:moi.filter(o=>cu.has(o.ID)).length};
    if(b.thu)return kq;
    moi.forEach(o=>{const r=H.map(h=>o[h]===undefined||o[h]===null?'':o[h]),j=cu.get(o.ID);if(j)sh.data[j]=r;else{sh.data.push(r);cu.set(o.ID,sh.data.length-1)}});
    sh.dirty=true;return kq;});},
  // 01/01/2027 anh Kỳ duyệt: Trợ lý nạp tồn đầu nhà máy Bawin vào TON_DAU (kỳ đầu của hệ thống để được tính, NHA_MAY = Bawin, ID = KY-BW-MA_HANG).
  // Mỗi lần nạp thay toàn bộ tồn đầu Bawin cũ; không đụng dòng Bali. b.dong=[{kho,ma_hang,sl}]; b.thu = chỉ xem trước; b.xoa = gỡ hết tồn đầu Bawin.
  async 'bot-nap-ton-dau'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const ds=Array.isArray(b.dong)?b.dong:[];if(!ds.length&&!b.xoa)throw new Error('Không có dòng tồn.');
   return R.chay(()=>{
    const sh=R.sheets.get('TON_DAU'),H=sh.data[0],iId=H.indexOf('ID'),iKy=H.indexOf('KY'),iNm=H.indexOf('NHA_MAY');
    if(iNm<0)throw new Error('TON_DAU chưa có cột NHA_MAY.');
    const col=(t,c)=>{const x=R.sheets.get(t),j=x.data[0].indexOf(c);return new Set(x.data.slice(1).map(r=>String(r[j])))},hang=col('DM_HANG','MA_HANG'),kho=col('DM_KHO','MA_KHO');
    const laBw=r=>String(r[iNm])==='Bawin'&&/-BW-/.test(String(r[iId]));
    const ky=sh.data.slice(1).filter(r=>!laBw(r)).map(r=>String(r[iKy]||'')).filter(Boolean).sort()[0];if(!ky)throw new Error('Chưa có kỳ tồn đầu.');
    const moi=b.xoa?[]:ds.map(o=>{const ma=String(o.ma_hang||''),k=String(o.kho||''),sl=Number(o.sl);
     if(!hang.has(ma))throw new Error('Mã '+ma+' không có trong danh mục.');if(!kho.has(k))throw new Error('Kho '+k+' không có.');if(!isFinite(sl))throw new Error('Số lượng mã '+ma+' không hợp lệ.');
     return H.map(h=>({ID:ky+'-BW-'+ma,KY:ky,KHO:k,MA_HANG:ma,SL:sl,NHA_MAY:'Bawin'})[h]??'');});
    if(new Set(moi.map(r=>r[iId])).size!==moi.length)throw new Error('Có mã trùng trong danh sách.');
    const cu=sh.data.filter((r,i)=>i&&laBw(r)).length,kq={thu:!!b.thu,ky,xoaCu:cu,them:moi.length};
    if(b.thu)return kq;
    for(let i=sh.data.length-1;i>0;i--)if(laBw(sh.data[i]))sh.data.splice(i,1);
    moi.forEach(r=>sh.data.push(r));sh.dirty=true;return kq;});},
  // 02/01/2027 anh Kỳ duyệt ("Sửa và gửi"): Trợ lý chỉnh PO/lô trên dòng phiếu nhập mua và phiếu QC gắn kèm khi QC–Kho ghi lệch PO (vụ SLES). Không đổi số lượng.
  // b.dong=[{id:ID_DONG,so_po,so_lo}], b.qc=[{id,id_phieu,ghi}] (ghi nối vào GHI_CHU + LICH_SU); b.thu = chỉ xem trước.
  async 'bot-sua-po-nhap'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const dong=Array.isArray(b.dong)?b.dong:[],qc=Array.isArray(b.qc)?b.qc:[];if(!dong.length&&!qc.length)throw new Error('Không có gì để sửa.');
   return R.chay(()=>{
    const D=R.sheets.get('DONG_PHIEU'),DH=D.data[0],Q=R.sheets.get('QC_KIEM'),QH=Q.data[0],P=R.sheets.get('PHIEU'),PH=P.data[0],kq={thu:!!b.thu,dong:[],qc:[]};
    const mua=new Set(R.sheets.get('DON_MUA').data.slice(1).map(r=>String(r[R.sheets.get('DON_MUA').data[0].indexOf('SO_DON')])+'|'+String(r[R.sheets.get('DON_MUA').data[0].indexOf('MA_HANG')])));
    const phieu=new Set(P.data.slice(1).filter(r=>r[PH.indexOf('TRANG_THAI')]!=='Huỷ').map(r=>String(r[PH.indexOf('ID_PHIEU')])));
    const ghi=[];
    dong.forEach(o=>{const i=D.data.findIndex((r,k)=>k&&String(r[DH.indexOf('ID_DONG')])===String(o.id));if(i<0)throw new Error('Không thấy dòng '+o.id);const r=D.data[i],ma=String(r[DH.indexOf('MA_HANG')]);
     if(o.so_po!=null&&!mua.has(String(o.so_po)+'|'+ma))throw new Error('PO '+o.so_po+' không có mã '+ma);
     kq.dong.push({id:o.id,ma,sl:r[DH.indexOf('SL_NHAP')],po:[r[DH.indexOf('SO_PO')],o.so_po??r[DH.indexOf('SO_PO')]],lo:[r[DH.indexOf('SO_LO')],o.so_lo??r[DH.indexOf('SO_LO')]]});
     ghi.push(()=>{if(o.so_po!=null)r[DH.indexOf('SO_PO')]=String(o.so_po);if(o.so_lo!=null)r[DH.indexOf('SO_LO')]=String(o.so_lo)})});
    const luc=new Date(Date.now()+7*3600e3).toISOString().slice(0,16).replace('T',' ');
    qc.forEach(o=>{const i=Q.data.findIndex((r,k)=>k&&String(r[0])===String(o.id));if(i<0)throw new Error('Không thấy phiếu QC '+o.id);const r=Q.data[i];
     if(o.id_phieu!=null&&o.id_phieu!==''&&!phieu.has(String(o.id_phieu)))throw new Error('Không thấy phiếu nhập '+o.id_phieu);
     kq.qc.push({id:o.id,id_phieu:[r[QH.indexOf('ID_PHIEU')],o.id_phieu??r[QH.indexOf('ID_PHIEU')]],ghi:o.ghi||''});
     ghi.push(()=>{const cu=r[QH.indexOf('ID_PHIEU')];if(o.id_phieu!=null)r[QH.indexOf('ID_PHIEU')]=String(o.id_phieu);
      if(o.ghi){const g=QH.indexOf('GHI_CHU');r[g]=(r[g]?r[g]+' · ':'')+o.ghi;const l=QH.indexOf('LICH_SU');if(l>=0){let ls=[];try{ls=JSON.parse(r[l]||'[]')||[]}catch(e){}ls.push({luc,nguoiSua:'Trợ lý',ly:o.ghi,nguoiDuyet:'Lê Mạnh Kỳ',loai:'Đã duyệt',de:{ID_PHIEU:[cu,r[QH.indexOf('ID_PHIEU')]]}});r[l]=JSON.stringify(ls)}}})});
    if(b.thu)return kq;ghi.forEach(f=>f());D.dirty=true;Q.dirty=true;R.G.CacheService.getScriptCache().removeAll(['erp_ver','rd_DONG_PHIEU','rd_QC_KIEM']);return kq;});},
  // 31/12 anh Kỳ duyệt: Trợ lý khoá tài khoản nhân viên Bawin chỉ xem, lập phiếu cho nhà máy Bawin (NGUOI_DUNG.NHA_MAY = Bawin). Chỉ nhận người có NHAN_VIEN.NHA_MAY = Bawin. b.ma = mã hoặc mảng mã; b.thu = chỉ xem trước.
  async 'bot-nha-may'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const ma=[].concat(b.ma||[]).map(String);if(!ma.length)throw new Error('Chưa có mã nhân viên.');
   return R.chay(()=>{
    const sh=R.sheets.get('NGUOI_DUNG'),H=sh.data[0],iM=H.indexOf('MA_NV'),iN=H.indexOf('NHA_MAY'),nvS=R.sheets.get('NHAN_VIEN'),nh=nvS.data[0];
    if(iM<0||iN<0)throw new Error('Bảng người dùng chưa có cột MA_NV/NHA_MAY.');
    const bawin=new Set(nvS.data.slice(1).filter(r=>String(r[nh.indexOf('NHA_MAY')])==='Bawin').map(r=>String(r[nh.indexOf('MA_NV')])));
    const nm=b.ca_hai?'':'Bawin';// 31/12 anh Kỳ: b.ca_hai = mở khoá cho xem cả hai nhà máy (vd Huấn QA Bali hỗ trợ chất lượng Bawin)
    const ds=ma.map(m=>{if(nm&&!bawin.has(m))throw new Error('Mã '+m+' không phải nhân viên Bawin.');const r=sh.data.find((x,i)=>i&&String(x[iM])===m);if(!r)throw new Error('Mã '+m+' chưa có dòng người dùng.');return{m,r,cu:String(r[iN]||'')};});
    if(!b.thu){ds.forEach(o=>{o.r[iN]=nm});sh.dirty=true;R.G.CacheService.getScriptCache().removeAll(['erp_ver','rd_NGUOI_DUNG','rd_PHAN_QUYEN','rd_NHAN_VIEN']);}
    return{thu:!!b.thu,ds:ds.map(o=>({ma:o.m,cu:o.cu,moi:nm||'Cả hai'}))};});},
  // 31/12: Trợ lý cấp tài khoản CHỈ XEM cho người chưa có dòng người dùng (anh Kỳ duyệt; không nâng quyền ai, không sửa dòng có sẵn)
  async 'bot-cap-xem'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const ma=String(b.ma||'').trim();if(!ma)throw new Error('Chưa có mã nhân viên.');
   const kt=b.kt==='Xem'?'Xem':'';
   return R.chay(()=>{
    const nvS=R.sheets.get('NHAN_VIEN'),nh=nvS.data[0],nv=nvS.data.find((x,i)=>i&&String(x[nh.indexOf('MA_NV')])===ma);
    if(!nv)throw new Error('Mã '+ma+' chưa có trong danh sách nhân sự.');
    const nd=R.sheets.get('NGUOI_DUNG'),H=nd.data[0],pq=R.sheets.get('PHAN_QUYEN'),P=pq.data[0];
    if(nd.data.some((x,i)=>i&&(String(x[H.indexOf('MA_NV')])===ma||String(x[H.indexOf('EMAIL')]).toLowerCase()===ma.toLowerCase())))throw new Error('Mã '+ma+' đã có tài khoản, lệnh này không sửa tài khoản có sẵn.');
    const o={EMAIL:ma,HO_TEN:nv[nh.indexOf('HO_TEN')],PHONG:nv[nh.indexOf('MA_PB')],VAI_TRO:'Xem',KHO:'Tất cả',MA_NV:ma,NHA_MAY:''};
    const q={EMAIL:ma,HO_TEN:o.HO_TEN,MA_NV:ma,KT:kt};
    if(!b.thu){nd.data.push(H.map(h=>o[h]===undefined?'':o[h]));nd.dirty=true;
     if(kt){const j=pq.data.findIndex((x,i)=>i&&String(x[P.indexOf('EMAIL')]).toLowerCase()===ma.toLowerCase());if(j>0)pq.data[j][P.indexOf('KT')]=kt;else pq.data.push(P.map(h=>q[h]===undefined?'':q[h]));pq.dirty=true;}
     R.G.CacheService.getScriptCache().removeAll(['erp_ver','rd_NGUOI_DUNG','rd_PHAN_QUYEN']);}
    return{thu:!!b.thu,ma,ten:o.HO_TEN,vai_tro:'Xem',ke_toan:kt||'Không'};});},
  async 'bot-bang'(me,b){if(me.ma!=='BOT')throw new Error('Lệnh này chỉ dành cho khoá Trợ lý.');
   const bang=String(b.bang||'').toLowerCase();
   if(!bang){const r=await pool.query("select table_name from information_schema.tables where table_schema='public' and table_name not like 'chat\\_%' and table_name not in ('he_thong','tai_khoan','nguoi_dung_pin') order by 1");return{bang:r.rows.map(x=>x.table_name)};}
   if(/^chat_|^he_thong$|^tai_khoan$|pin|token|khoa|secret/.test(bang))throw new Error('Bảng này không cho đọc.');
   const c=(await pool.query("select column_name from information_schema.columns where table_schema='public' and table_name=$1 order by ordinal_position",[bang])).rows.map(x=>x.column_name);
   if(!c.length)throw new Error('Không có bảng '+bang);
   const sel=(Array.isArray(b.cot)&&b.cot.length?b.cot.map(x=>String(x).toLowerCase()):c).filter(x=>c.includes(x));
   if(!sel.length)throw new Error('Cột không hợp lệ.');
   const w=[],v=[];Object.entries(b.loc||{}).forEach(([k,x])=>{k=k.toLowerCase();if(!c.includes(k))return;v.push(Array.isArray(x)?x.map(String):String(x));w.push(Array.isArray(x)?'"'+k+'"::text=any($'+v.length+')':'"'+k+'"::text ilike $'+v.length)});
   const cl=await pool.connect();try{await cl.query('begin read only');const r=await cl.query('select '+sel.map(x=>'"'+x+'"').join(',')+' from "'+bang+'"'+(w.length?' where '+w.join(' and '):'')+(c.includes(String(b.sx||'').toLowerCase())?' order by "'+String(b.sx).toLowerCase()+'" '+(b.giam?'desc':'asc'):'')+' limit '+Math.min(Number(b.gioi_han)||200,2000)+' offset '+Math.max(0,Math.floor(Number(b.bo_qua)||0)),v);await cl.query('rollback');return{cot:sel,so_dong:r.rows.length,ds:r.rows};}finally{cl.release();}},
  async nguoi(me){return nv().filter(x=>x.ma!==me.ma);},
  async 'tv-ql'(me,b){await lamThanhVien(b.phong,me);const p=(await q('select loai,ten,tao_boi from chat_phong where id=$1',[b.phong]))[0];if(!p||p.loai!=='nhom')throw new Error('Chỉ nhóm mới có danh sách thành viên.');
   const r=(await q('select ma from chat_tv where phong_id=$1',[b.phong])).map(x=>x.ma),n=Object.fromEntries(nv().map(x=>[x.ma,x]));
   return{ten:p.ten,chu:p.tao_boi,xoa:!!(me.admin||p.tao_boi===me.ma),toi:me.ma,ds:r.map(m=>({ma:m,ten:(n[m]||{}).ten||m,pb:(n[m]||{}).pb||''})).sort((x,y)=>String(x.ten).localeCompare(String(y.ten),'vi'))};},
  async 'xoa-tv'(me,b){await lamThanhVien(b.phong,me);const p=(await q('select loai,tao_boi from chat_phong where id=$1',[b.phong]))[0];if(!p||p.loai!=='nhom')throw new Error('Chỉ xoá được thành viên của nhóm.');
   const tuRoi=String(b.ma)===me.ma;if(!tuRoi&&!me.admin&&p.tao_boi!==me.ma)throw new Error('Chỉ quản trị viên hoặc người tạo nhóm mới xoá được thành viên.');
   await pool.query('delete from chat_tv where phong_id=$1 and ma=$2',[b.phong,String(b.ma)]);return{ok:true};},
  async 'doi-ten'(me,b){await lamThanhVien(b.phong,me);const p=(await q('select loai,tao_boi from chat_phong where id=$1',[b.phong]))[0];if(!p||p.loai!=='nhom')throw new Error('Chỉ đổi được tên nhóm.');
   if(!me.admin&&p.tao_boi!==me.ma)throw new Error('Chỉ quản trị viên hoặc người tạo nhóm mới đổi được tên nhóm.');
   const ten=String(b.ten||'').trim().slice(0,100);if(!ten)throw new Error('Nhập tên nhóm.');
   await pool.query('update chat_phong set ten=$1 where id=$2',[ten,b.phong]);return{ok:true,ten};},
  // Giải tán nhóm (28/12): không xoá tin/tệp; chuyển danh sách thành viên sang chat_tv_giai_tan nên nhóm biến mất với mọi người, khôi phục được bằng cách chép ngược lại.
  async 'giai-tan'(me,b){await lamThanhVien(b.phong,me);const p=(await q('select loai,tao_boi from chat_phong where id=$1',[b.phong]))[0];if(!p||p.loai!=='nhom')throw new Error('Chỉ giải tán được nhóm.');
   if(!me.admin&&p.tao_boi!==me.ma)throw new Error('Chỉ quản trị viên hoặc người tạo nhóm mới giải tán được nhóm.');
   if(NHOM_HE_THONG.includes(Number(b.phong)))throw new Error('Nhóm này đang nhận thông báo tự động của ERP (đơn từ duyệt xong), không giải tán được.');
   const cl=await pool.connect();try{await cl.query('begin');
    await cl.query('insert into chat_tv_giai_tan(phong_id,ma,doc_den) select phong_id,ma,doc_den from chat_tv where phong_id=$1 on conflict do nothing',[b.phong]);
    await cl.query('delete from chat_tv where phong_id=$1',[b.phong]);
    await cl.query('update chat_phong set giai_tan=now(),giai_tan_boi=$2 where id=$1',[b.phong,me.ma]);await cl.query('commit');}
   catch(e){await cl.query('rollback');throw e}finally{cl.release()}return{ok:true};},
  async 'tv-ds'(me,b){const r=(await pool.query('select ma from chat_tv where phong_id=$1',[b.phong])).rows.map(x=>x.ma);if(r.indexOf(me.ma)<0)throw new Error('Bạn không ở trong nhóm này.');return nv().filter(x=>r.indexOf(x.ma)>=0);},
  async phong(me){
   const ten=Object.fromEntries(nv().map(x=>[x.ma,x.ten]));
   const rs=await q(`select p.id,p.loai,p.ten,
     (select string_agg(ma,',') from chat_tv where phong_id=p.id and ma<>$1) as khac,
     (select count(*) from chat_tin t where t.phong_id=p.id and t.id>m.doc_den and t.tu<>$1) as chua,
     (select row_to_json(x) from (select tu_ten,case when thu_hoi then 'Tin nhắn đã thu hồi' else noi_dung end as noi_dung,tep_ten,lk_tieu,luc,id,chuoi from chat_tin where phong_id=p.id order by id desc limit 1) x) as cuoi,
     exists(select 1 from chat_khoa k where k.phong_id=p.id and k.ma=$1) as khoa
     from chat_phong p join chat_tv m on m.phong_id=p.id and m.ma=$1`,[me.ma]);
   return rs.map(r=>({khoa:!!r.khoa,id:r.id,loai:r.loai,ten:r.loai==='nhom'?r.ten:(ten[r.khac]||r.khac||'(đã nghỉ)'),voi:r.loai==='dm'?r.khac:null,chua:Number(r.chua),cuoi:r.khoa&&r.cuoi?{luc:r.cuoi.luc,id:r.cuoi.id,noi_dung:'🔒 Đã khoá bằng mật khẩu'}:r.cuoi,sx:r.cuoi?r.cuoi.id:0})).sort((a,b)=>b.sx-a.sx);},
  async 'chua-doc'(me){const r=await q(`select count(*) n from chat_tin t join chat_tv m on m.phong_id=t.phong_id and m.ma=$1 where t.id>m.doc_den and t.tu<>$1`,[me.ma]);return{n:Number(r[0].n)};},
  async 'mo-dm'(me,b){const voi=String(b.voi||'');if(!voi||voi===me.ma)throw new Error('Chọn người để nhắn.');
   const khoa='dm:'+[me.ma,voi].sort().join('|');
   let r=await q('select id from chat_phong where khoa=$1',[khoa]);
   if(!r.length){r=await q("insert into chat_phong(loai,khoa,tao_boi) values('dm',$1,$2) on conflict(khoa) do update set khoa=excluded.khoa returning id",[khoa,me.ma]);
    await pool.query('insert into chat_tv(phong_id,ma) values($1,$2),($1,$3) on conflict do nothing',[r[0].id,me.ma,voi]);}
   return{id:r[0].id};},
  async 'tao-nhom'(me,b){const ten=String(b.ten||'').trim();const tv=[...new Set([me.ma,...(b.tv||[]).map(String)])];
   if(!ten)throw new Error('Nhập tên nhóm.');if(tv.length<2)throw new Error('Chọn ít nhất một thành viên.');
   const r=await q("insert into chat_phong(loai,ten,tao_boi) values('nhom',$1,$2) returning id",[ten,me.ma]);
   for(const m of tv)await pool.query('insert into chat_tv(phong_id,ma) values($1,$2) on conflict do nothing',[r[0].id,m]);return{id:r[0].id};},
  async 'them-tv'(me,b){await lamThanhVien(b.phong,me);const p=(await q('select loai from chat_phong where id=$1',[b.phong]))[0];if(!p||p.loai!=='nhom')throw new Error('Chỉ thêm người vào nhóm.');
   for(const m of (b.tv||[]))await pool.query('insert into chat_tv(phong_id,ma) values($1,$2) on conflict do nothing',[b.phong,String(m)]);return{ok:true};},
  async tin(me,b){await lamThanhVien(b.phong,me);await choXem(b.phong,me,b);const sau=Number(b.sau||0);
   if(Number(b.truoc)>0){const cu=await q(`select ${COT} ${TU} where t.phong_id=$1 and t.id<$2 and t.chuoi is null order by t.id desc limit 50`,[b.phong,Number(b.truoc)]);cu.reverse();return{cu};} // 31/12 nút "Xem tin cũ hơn" (anh Hà): tải 50 tin gốc trước tin cũ nhất đang hiện
   const ds=await q(`select ${COT} ${TU} where t.phong_id=$1 and t.id>$2 and t.chuoi is null order by t.id desc limit 200`,[b.phong,sau]);ds.reverse();
   await pool.query('update chat_tv set doc_den=greatest(doc_den,(select coalesce(max(id),0) from chat_tin where phong_id=$1)) where phong_id=$1 and ma=$2',[b.phong,me.ma]);
   const tt=sau?await q(`select ${COT} ${TU} where t.phong_id=$1 and t.chuoi is null and t.id<=$2 order by t.id desc limit 60`,[b.phong,sau]):[];
   const tv=await q('select ma,doc_den from chat_tv where phong_id=$1',[b.phong]);const ten=Object.fromEntries(nv().map(x=>[x.ma,x.ten]));
   return{ds,tt,tv:tv.length,doc:tv.map(x=>({ma:x.ma,ten:ten[x.ma]||x.ma,d:Number(x.doc_den)}))};},
  async 'tin-chuoi'(me,b){const r=await q('select phong_id,chuoi from chat_tin where id=$1',[b.id]);if(!r.length)throw new Error('Không có tin.');await lamThanhVien(r[0].phong_id,me);return{phong:r[0].phong_id,chuoi:r[0].chuoi||null};},
  async chuoi(me,b){await lamThanhVien(b.phong,me);await choXem(b.phong,me,b);
   const g=await q(`select ${COT} ${TU} where t.phong_id=$1 and t.id=$2`,[b.phong,b.goc]);
   const ds=await q(`select ${COT} ${TU} where t.phong_id=$1 and t.chuoi=$2 order by t.id`,[b.phong,b.goc]);return{goc:g[0]||null,ds};},
  async sua(me,b){const r=await q('select tu,thu_hoi from chat_tin where id=$1',[b.id]);if(!r.length||r[0].tu!==me.ma)throw new Error('Chỉ sửa được tin của mình.');if(r[0].thu_hoi)throw new Error('Tin đã thu hồi.');
   const t=String(b.text||'').trim().slice(0,5000);if(!t)throw new Error('Nội dung trống.');await pool.query('update chat_tin set noi_dung=$2,sua_luc=now() where id=$1',[b.id,t]);return{ok:true};},
  async 'thu-hoi'(me,b){const r=await q('select tu from chat_tin where id=$1',[b.id]);if(!r.length||(r[0].tu!==me.ma&&!me.admin))throw new Error('Chỉ thu hồi được tin của mình.');await pool.query('update chat_tin set thu_hoi=true where id=$1',[b.id]);return{ok:true};},
  async 'phan-ung'(me,b){const r=await q('select phong_id from chat_tin where id=$1',[b.id]);if(!r.length)throw new Error('Không có tin.');await lamThanhVien(r[0].phong_id,me);
   const bt=String(b.bt||'').slice(0,8);const d=await pool.query('delete from chat_pu where tin_id=$1 and ma=$2 and bt=$3',[b.id,me.ma,bt]);
   if(!d.rowCount)await pool.query('insert into chat_pu(tin_id,ma,bt) values($1,$2,$3) on conflict do nothing',[b.id,me.ma,bt]);return{ok:true};},
  async 'chuyen-tiep'(me,b){const g=(await q('select * from chat_tin where id=$1',[b.id]))[0];if(!g)throw new Error('Không có tin.');await lamThanhVien(g.phong_id,me);await choXem(g.phong_id,me,b);if(g.thu_hoi)throw new Error('Tin đã thu hồi.');
   const gp=(await q('select loai,ten from chat_phong where id=$1',[g.phong_id]))[0]||{};const nguon=gp.loai==='nhom'?gp.ten:'trò chuyện riêng';
   const den=[];for(const i of (b.phong||[]).slice(0,20)){await lamThanhVien(Number(i),me);den.push(Number(i));}
   for(const m of (b.den_ma||[]).slice(0,20)){const voi=String(m);if(voi===me.ma)continue;const dm=await H['mo-dm'](me,{voi});den.push(dm.id);}
   const ds=[...new Set(den)];if(!ds.length)throw new Error('Chọn nơi cần chuyển.');
   const nd=('↪ Chuyển tiếp từ '+(g.tu_ten||g.tu)+' ('+nguon+')'+(g.noi_dung?'\n'+g.noi_dung:'')).slice(0,5000);
   for(const pid of ds){const r=await q('insert into chat_tin(phong_id,tu,tu_ten,noi_dung,tep_id,tep_ten,tep_loai,lk,lk_tieu,lk_loai,lk_tom) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id',[pid,me.ma,me.ten,nd,g.tep_id,g.tep_ten,g.tep_loai,g.lk,g.lk_tieu,g.lk_loai,g.lk_tom]);
    await pool.query('update chat_tv set doc_den=greatest(doc_den,$3) where phong_id=$1 and ma=$2',[pid,me.ma,r[0].id]);bao(pid,me,nd,g.tep_ten,null);}
   return{ok:true,n:ds.length};},
  async ghim(me,b){const g=(await q('select phong_id,thu_hoi from chat_tin where id=$1',[b.id]))[0];if(!g)throw new Error('Không có tin.');await lamThanhVien(g.phong_id,me);
   const c=await q('select 1 from chat_ghim where phong_id=$1 and tin_id=$2',[g.phong_id,b.id]);
   if(c.length){await pool.query('delete from chat_ghim where phong_id=$1 and tin_id=$2',[g.phong_id,b.id]);return{ghim:false};}
   if(g.thu_hoi)throw new Error('Tin đã thu hồi.');await pool.query('insert into chat_ghim(phong_id,tin_id,boi) values($1,$2,$3)',[g.phong_id,b.id,me.ma]);return{ghim:true};},
  async 'ghim-ds'(me,b){await lamThanhVien(b.phong,me);await choXem(b.phong,me,b);return q(`select t.id,t.tu_ten,t.noi_dung,t.tep_ten,t.lk_tieu,t.luc from chat_ghim g join chat_tin t on t.id=g.tin_id where g.phong_id=$1 and not t.thu_hoi order by g.luc desc`,[b.phong]);},
  async co(me,b){const g=(await q('select phong_id from chat_tin where id=$1',[b.id]))[0];if(!g)throw new Error('Không có tin.');await lamThanhVien(g.phong_id,me);
   const c=await q('select 1 from chat_co where ma=$1 and tin_id=$2',[me.ma,b.id]);
   if(c.length){await pool.query('delete from chat_co where ma=$1 and tin_id=$2',[me.ma,b.id]);return{co:false};}
   await pool.query('insert into chat_co(ma,tin_id,phong_id) values($1,$2,$3)',[me.ma,b.id,g.phong_id]);return{co:true};},
  async 'co-ds'(me){return q(`select c.tin_id as id,c.phong_id,p.loai,p.ten,t.tu_ten,t.noi_dung,t.tep_ten,t.lk_tieu,t.luc from chat_co c join chat_tin t on t.id=c.tin_id join chat_tv m on m.phong_id=c.phong_id and m.ma=c.ma join chat_phong p on p.id=c.phong_id where c.ma=$1 and not t.thu_hoi and not exists(select 1 from chat_khoa k where k.phong_id=c.phong_id and k.ma=c.ma) order by c.luc desc`,[me.ma]);},
  async 'nv-giao'(me,b,tok){const o={TIEU_DE:String(b.tieu||'').slice(0,200),NOI_DUNG:String(b.nd||'').slice(0,2000),MA_NV_NHAN:String(b.nhan||''),HAN:String(b.han||''),MUC_DO:['Thường','Quan trọng','Gấp'].includes(b.muc)?b.muc:'Thường'};
   await R.goi(tok,'giaoNhiemVu',[o],'');return{ok:true};},
  async gui(me,b){await lamThanhVien(b.phong,me);const text=String(b.text||'').slice(0,5000).trim(),ref=String(b.ref||'').slice(0,100).trim();let tid=null,tn=null,tl=null;
   if(b.tep&&b.tep.b64){const buf=Buffer.from(b.tep.b64,'base64');if(buf.length>10e6)throw new Error('File quá 10 MB.');tn=String(b.tep.ten||'tep').slice(0,200);tl=String(b.tep.loai||'application/octet-stream').slice(0,100);
    tid=(await q('insert into chat_tep(ten,loai,du_lieu) values($1,$2,$3) returning id',[tn,tl,buf]))[0].id;}
   const lkx=b.lk&&b.lk.x?String(b.lk.x).slice(0,200):'';
   if(!text&&!tid&&!lkx)throw new Error('Tin nhắn trống.');
   const r=await q('insert into chat_tin(phong_id,tu,tu_ten,noi_dung,ref,tep_id,tep_ten,tep_loai,tra_loi,chuoi,lk,lk_tieu,lk_loai,lk_tom) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) returning id',[b.phong,me.ma,me.ten,text,ref||null,tid,tn,tl,b.tra_loi?Number(b.tra_loi):null,b.chuoi?Number(b.chuoi):null,lkx||null,lkx?String(b.lk.tieu||'').slice(0,300):null,lkx?String(b.lk.loai||'').slice(0,60):null,lkx?String(b.lk.tom||'').slice(0,900):null]);
   await pool.query('update chat_tv set doc_den=greatest(doc_den,$3) where phong_id=$1 and ma=$2',[b.phong,me.ma,r[0].id]);bao(b.phong,me,text||(lkx?'📄 '+String(b.lk.tieu||'phiếu').slice(0,100):''),tn,b.chuoi,r[0].id);return{id:r[0].id};},
  async 'ava-dat'(me,b){let ma=me.ma;if(b.phong){await lamThanhVien(b.phong,me);ma='g'+Number(b.phong)}const buf=Buffer.from(String(b.b64||''),'base64');if(!buf.length||buf.length>300e3)throw new Error('Ảnh quá lớn (tối đa 300 KB sau khi thu nhỏ).');
   await pool.query('insert into chat_ava(ma,loai,du_lieu,v) values($1,$2,$3,$4) on conflict(ma) do update set loai=excluded.loai,du_lieu=excluded.du_lieu,v=excluded.v',[ma,String(b.loai||'image/jpeg').slice(0,40),buf,Date.now()]);return{ok:true};},
  async 'ava-xoa'(me,b){let ma=me.ma;if(b.phong){await lamThanhVien(b.phong,me);ma='g'+Number(b.phong)}await pool.query('delete from chat_ava where ma=$1',[ma]);return{ok:true};},
  async 'ava-ds'(me,b){const co=b.co||{};const rs=await q('select ma,loai,v,replace(encode(du_lieu,\'base64\'),E\'\\n\',\'\') as d from chat_ava where true',[]);
   rs.slice().forEach(r=>{if(r.ma==='LĐ03'&&!rs.some(x=>x.ma==='BOT'))rs.push(Object.assign({},r,{ma:'BOT'}))}); // bot dùng chung ảnh với anh Kỳ
   return{ds:rs.filter(r=>String(co[r.ma])!==String(r.v)).map(r=>({ma:r.ma,v:Number(r.v),d:'data:'+r.loai+';base64,'+r.d})),co:rs.map(r=>r.ma)};},
  async goi(me,b){const den=String(b.den||'');if(!den||!b.m||!b.m.t)throw new Error('Thiếu thông tin cuộc gọi.');const G=global.__goi||(global.__goi={});const m=Object.assign({},b.m,{tu:me.ma,ten:me.ten,ts:Date.now()});(G[den]=G[den]||[]).push(m);
   if(m.t==='offer'){try{const subs=(await pool.query('select endpoint,p256dh,auth from chat_push where ma=$1',[den])).rows;const pl=JSON.stringify({t:'📞 Cuộc gọi đến',b:me.ten+' đang gọi cho anh/chị. Mở ERP để nghe máy.',p:0});await Promise.all(subs.map(x=>wp.sendNotification({endpoint:x.endpoint,keys:{p256dh:x.p256dh,auth:x.auth}},pl,{TTL:30}).catch(()=>{})))}catch(e){}}return{ok:true};},
  async 'goi-poll'(me){const G=global.__goi||(global.__goi={});const e=(G[me.ma]||[]).filter(x=>Date.now()-x.ts<90000);G[me.ma]=[];return{e};},
  async 'push-khoa'(me){return{key:vapid.publicKey};},
  async 'push-dk'(me,b){const x=b.sub||{};if(!x.endpoint||!x.keys)throw new Error('Thiếu thông tin đăng ký.');await pool.query('insert into chat_push(endpoint,ma,p256dh,auth) values($1,$2,$3,$4) on conflict(endpoint) do update set ma=excluded.ma,p256dh=excluded.p256dh,auth=excluded.auth',[x.endpoint,me.ma,x.keys.p256dh,x.keys.auth]);return{ok:true};},
  async 'push-huy'(me,b){await pool.query('delete from chat_push where endpoint=$1 and ma=$2',[String(b.endpoint||''),me.ma]);return{ok:true};},
  async tim(me,b){const k=String(b.q||'').trim(),ph=Number(b.phong)||0,chiTep=!!b.tep;if(k.length<2&&!(ph&&chiTep))return{ds:[]};if(ph)await choXem(ph,me,b);
   const rs=await q(`select t.id,t.phong_id,t.chuoi,t.tu_ten,t.noi_dung,t.tep_ten,t.lk_tieu,t.luc,p.loai,p.ten as ptc,(select string_agg(ma,',') from chat_tv where phong_id=p.id and ma<>$1) as khac
     from chat_tin t join chat_tv m on m.phong_id=t.phong_id and m.ma=$1 join chat_phong p on p.id=t.phong_id
     where not t.thu_hoi and ($3=0 or t.phong_id=$3) and ($3<>0 or not exists(select 1 from chat_khoa k where k.phong_id=t.phong_id and k.ma=$1)) and (not $4 or t.tep_id is not null) and ($5='' or t.noi_dung ilike $2 or t.tep_ten ilike $2 or t.lk_tieu ilike $2) order by t.id desc limit ${ph?200:60}`,[me.ma,'%'+k.replace(/[%_\\]/g,'\\$&')+'%',ph,chiTep,k]);
   const ten=Object.fromEntries(nv().map(x=>[x.ma,x.ten]));
   return{ds:rs.map(r=>({id:r.id,phong:r.phong_id,chuoi:r.chuoi,tu:r.tu_ten,tep:r.tep_ten||null,nd:r.noi_dung||(r.lk_tieu?'📄 '+r.lk_tieu:'[File] '+r.tep_ten),luc:r.luc,loai:r.loai,voi:r.loai==='dm'?r.khac:null,phong_ten:r.loai==='nhom'?r.ptc:(ten[r.khac]||r.khac)}))};},
  async tep(me,b){const r=await q('select t.ten,t.loai,t.du_lieu,g.phong_id from chat_tep t join chat_tin g on g.tep_id=t.id join chat_tv m on m.phong_id=g.phong_id and m.ma=$2 where t.id=$1 limit 1',[b.id,me.ma]);
   if(!r.length)throw new Error('Không có quyền xem file này.');await choXem(r[0].phong_id,me,b);return{ten:r[0].ten,loai:r[0].loai,b64:r[0].du_lieu.toString('base64')};}
 };
 let don=false;const doDon=()=>pool.query("update chat_tin set tep_id=null,tep_ten=coalesce(tep_ten,'')||' (file đã xoá do quá 6 tháng)' where tep_id in (select id from chat_tep where luc<now()-interval '180 days')").then(()=>pool.query("delete from chat_tep where luc<now()-interval '180 days'")).catch(e=>console.error('dọn chat',e.message));
 const api=async function(h,tok,b){await khoiTao();if(!don){don=true;setTimeout(doDon,60e3);setInterval(doDon,24*3600e3);}const f=H[h];if(!f)throw new Error('Không có lệnh này.');return f(await toi(tok),b||{},tok);};
 // dùng cho báo phê duyệt (v2/duyet-bao.js): đẩy thông báo tới danh sách mã NV; tin hệ thống vào một nhóm
 api.day=async(dsMa,pl)=>{await khoiTao();const ma=[...new Set(dsMa.filter(Boolean).map(String))];if(!ma.length)return 0;
  const subs=(await pool.query('select endpoint,p256dh,auth from chat_push where ma=any($1)',[ma])).rows,s=JSON.stringify(pl);
  await Promise.all(subs.map(x=>wp.sendNotification({endpoint:x.endpoint,keys:{p256dh:x.p256dh,auth:x.auth}},s,{TTL:3600}).catch(e=>{if(e.statusCode===404||e.statusCode===410)return pool.query('delete from chat_push where endpoint=$1',[x.endpoint])})));return subs.length;};
 api.toi=async tok=>{await khoiTao();return toi(tok);}; // Bảng tin (bangtin.js) dùng chung đăng nhập với chat
 api.guiHeThong=async(phong,text)=>{await khoiTao();const me={ma:'ERP',ten:'Thông báo ERP'};
  const r=await q('insert into chat_tin(phong_id,tu,tu_ten,noi_dung) values($1,$2,$3,$4) returning id',[phong,me.ma,me.ten,text]);await bao(phong,me,text,null,null,r[0].id);return r[0].id;};
 return api;
};
