// Báo người phê duyệt bằng thông báo đẩy: có việc mới chờ duyệt thì báo ngay, sau 1 tiếng chưa duyệt thì nhắc lại 1 lần.
// Đơn từ duyệt xong thì gửi tin vào nhóm chat TRUYỀN THÔNG của nhà máy.
module.exports=function(pool,R,chat){
 const NHOM={Bali:[12,'Quản lý Baliago'],Bawin:[45,'Cán bộ BAWIN']}; // 28/12 anh Kỳ: đơn Bali vào nhóm Quản lý Baliago, đơn Bawin vào nhóm Cán bộ BAWIN
 const NHOM_DON={Bali:[79,'TRUYỀN THÔNG - BALI'],Bawin:[44,'TRUYỀN THÔNG - BAWIN']}; // 30/12 anh Kỳ: thông báo đơn đã duyệt vào nhóm TRUYỀN THÔNG của nhà máy (phụ lục vẫn vào nhóm Quản lý)
 const N=R.noiBo,mo=x=>'/?pd=1'+(x.pk?'&k='+encodeURIComponent(x.pk):''); // bấm thông báo mở thẳng phiếu để Duyệt/Từ chối
 const gio=()=>new Date(Date.now()+7*3600e3).toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+:\d+).*/,'$3/$2/$1 $4');
 // 30/12 anh Kỳ: nhân sự mới (Đang làm/Thử việc) tự vào nhóm TRUYỀN THÔNG của nhà máy và nhóm chức năng theo bộ phận; người đang có giữ nguyên
 const NHOM_BP={Bali:{'hcns':10,'kế toán':2,'kho':13,'kinh doanh':20,'mua hàng':3,'sản xuất':16,'pha chế':16,'thống kê':16,'cơ điện':22,'chất lượng':27},
  Bawin:{'hcns':56,'kho':54,'sản xuất':57,'pha chế':57,'thống kê':43,'chất lượng':46}};
 async function themNv(){const sh=R.sheets.get('NHAN_VIEN');if(!sh)return;const h=sh.data[0],i=n=>h.indexOf(n);
  await pool.query('create table if not exists chat_nv_biet(ma text primary key,luc timestamptz default now())');
  const dau=!(await pool.query("select 1 from chat_cfg where k='nv_tu_them_bat'")).rows.length,biet=new Set((await pool.query('select ma from chat_nv_biet')).rows.map(r=>r.ma));
  for(const r of sh.data.slice(1)){const ma=String(r[i('MA_NV')]||'').trim();if(!ma||biet.has(ma)||/nghỉ|thôi/i.test(String(r[i('TRANG_THAI')]||'')))continue;
   if(!dau){const nm=r[i('NHA_MAY')]==='Bawin'?'Bawin':'Bali',bp=NHOM_BP[nm][String(r[i('BO_PHAN')]||'').trim().toLowerCase()];
    for(const g of [NHOM_DON[nm][0],bp].filter(Boolean))await pool.query('insert into chat_tv(phong_id,ma) values($1,$2) on conflict do nothing',[g,ma]);}
   await pool.query('insert into chat_nv_biet(ma) values($1) on conflict do nothing',[ma]);}
  if(dau)await pool.query("insert into chat_cfg(k,v) values('nv_tu_them_bat',now()::text) on conflict do nothing");}
 let dang=false;
 return async function vong(){if(dang)return;dang=true;try{await themNv()}catch(e){console.error('Tự thêm nhân sự vào nhóm',e.message)}try{
  await pool.query('create table if not exists chat_duyet_bao(k text primary key,luc timestamptz default now(),nhac timestamptz)');
  const ds=await R.chay(()=>N.choDuyetDs());
  const cu=new Map((await pool.query('select k,luc,nhac from chat_duyet_bao')).rows.map(r=>[r.k,r]));
  const lanDau=!(await pool.query("select 1 from chat_cfg where k='duyet_bao_bat'")).rows.length; // lần đầu bật: việc đang chờ sẵn không báo
  for(const x of ds){const c=cu.get(x.k);
   if(!c){await pool.query('insert into chat_duyet_bao(k,nhac) values($1,$2) on conflict do nothing',[x.k,lanDau?new Date():null]);
    if(!lanDau)await chat.day(x.nhan,{t:'📝 Phê duyệt mới: '+x.tieu,b:(x.gui?x.gui+' gửi. ':'')+x.buoc+'. Bấm để mở phiếu và duyệt.',g:'pd-'+x.k,u:mo(x)});}
   else if(!c.nhac&&Date.now()-new Date(c.luc).getTime()>=3600e3){await pool.query('update chat_duyet_bao set nhac=now() where k=$1',[x.k]);
    await chat.day(x.nhan,{t:'⏰ Nhắc phê duyệt: '+x.tieu,b:'Đã chờ hơn 1 tiếng ('+x.buoc+'). Bấm để mở phiếu và duyệt.',g:'pd-'+x.k,u:mo(x)});}
  }
  const con=new Set(ds.map(x=>x.k)),xoa=[...cu.keys()].filter(k=>!con.has(k)); // duyệt/thu hồi rồi thì bỏ, gửi lại sẽ báo lại
  if(xoa.length)await pool.query('delete from chat_duyet_bao where k=any($1)',[xoa]);
  if(lanDau)await pool.query("insert into chat_cfg(k,v) values('duyet_bao_bat',now()::text) on conflict do nothing");
  for(const d of await R.chay(()=>N.npChoGuiNhom())){const g=NHOM_DON[d.nm]||NHOM_DON.Bali;await chat.guiHeThong(g[0],d.text);await R.chay(()=>N.npDaGuiNhom(d.so,'Đã gửi nhóm '+g[1]+' · '+gio()));}
  // 29/12: phụ lục KD vừa gửi sản xuất → tin vào nhóm Quản lý của nhà máy, mỗi phụ lục 1 lần; lần đầu bật chỉ đánh dấu phụ lục đã gửi từ trước
  await pool.query('create table if not exists chat_pl_bao(so text primary key,luc timestamptz default now())');
  const plDau=!(await pool.query("select 1 from chat_cfg where k='pl_bao_bat'")).rows.length,plCu=new Set((await pool.query('select so from chat_pl_bao')).rows.map(r=>r.so));
  for(const d of await R.chay(()=>N.plChoGuiNhom())){if(plCu.has(d.so))continue;
   if(!plDau){const g=NHOM[d.nm]||NHOM.Bali;await chat.guiHeThong(g[0],d.text);}
   await pool.query('insert into chat_pl_bao(so) values($1) on conflict do nothing',[d.so]);}
  if(plDau)await pool.query("insert into chat_cfg(k,v) values('pl_bao_bat',now()::text) on conflict do nothing");
  // 30/12: Kho xin xuất thêm ngoài phụ lục → tin nhóm Quản lý tag Kinh doanh; Kinh doanh duyệt xong → tin báo Kho. Lần đầu bật chỉ đánh dấu.
  if(N.psChoGuiNhom){await pool.query('create table if not exists chat_ps_bao(k text primary key,luc timestamptz default now())');
   const psDau=!(await pool.query("select 1 from chat_cfg where k='ps_bao_bat'")).rows.length,psCu=new Set((await pool.query('select k from chat_ps_bao')).rows.map(r=>r.k));
   for(const d of await R.chay(()=>N.psChoGuiNhom())){if(psCu.has(d.k))continue;
    if(!psDau){const g=NHOM[d.nm]||NHOM.Bali;await chat.guiHeThong(g[0],d.text);}
    await pool.query('insert into chat_ps_bao(k) values($1) on conflict do nothing',[d.k]);}
   if(psDau)await pool.query("insert into chat_cfg(k,v) values('ps_bao_bat',now()::text) on conflict do nothing");}
 }catch(e){console.error('Báo phê duyệt',e.message)}finally{dang=false}};
};
