// Báo người phê duyệt bằng thông báo đẩy: có việc mới chờ duyệt thì báo ngay, sau 1 tiếng chưa duyệt thì nhắc lại 1 lần.
// Đơn từ duyệt xong thì gửi tin vào nhóm chat "Quản lý Baliago".
module.exports=function(pool,R,chat){
 const NHOM={Bali:[12,'Quản lý Baliago'],Bawin:[45,'Cán bộ BAWIN']}; // 28/12 anh Kỳ: đơn Bali vào nhóm Quản lý Baliago, đơn Bawin vào nhóm Cán bộ BAWIN
 const NHOM_DON={Bali:NHOM.Bali,Bawin:[44,'TRUYỀN THÔNG - BAWIN']}; // 30/12 anh Kỳ: thông báo đơn đã duyệt của Bawin vào nhóm TRUYỀN THÔNG - BAWIN (phụ lục vẫn vào nhóm Quản lý)
 const N=R.noiBo,mo=x=>'/?pd=1'+(x.pk?'&k='+encodeURIComponent(x.pk):''); // bấm thông báo mở thẳng phiếu để Duyệt/Từ chối
 const gio=()=>new Date(Date.now()+7*3600e3).toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+:\d+).*/,'$3/$2/$1 $4');
 let dang=false;
 return async function vong(){if(dang)return;dang=true;try{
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
 }catch(e){console.error('Báo phê duyệt',e.message)}finally{dang=false}};
};
