// Chat nội bộ trong ERP: 1-1, nhóm, gửi file, gắn chứng từ. Dữ liệu nằm trong Postgres (bảng chat_*).
module.exports=function(pool,R){
 const sql=`
 create table if not exists chat_phong(id serial primary key,loai text not null,ten text,khoa text unique,tao_boi text,luc timestamptz default now());
 create table if not exists chat_tv(phong_id int references chat_phong(id) on delete cascade,ma text,doc_den bigint default 0,primary key(phong_id,ma));
 create table if not exists chat_tep(id bigserial primary key,ten text,loai text,du_lieu bytea);
 alter table chat_tep add column if not exists luc timestamptz default now();
 create table if not exists chat_ava(ma text primary key,loai text,du_lieu bytea,v bigint);
 create table if not exists chat_tin(id bigserial primary key,phong_id int references chat_phong(id) on delete cascade,tu text,tu_ten text,noi_dung text,ref text,tep_id bigint,tep_ten text,tep_loai text,luc timestamptz default now());
 alter table chat_tin add column if not exists tra_loi bigint;
 alter table chat_tin add column if not exists chuoi bigint;
 alter table chat_tin add column if not exists sua_luc timestamptz;
 alter table chat_tin add column if not exists thu_hoi boolean default false;
 create table if not exists chat_pu(tin_id bigint references chat_tin(id) on delete cascade,ma text,bt text,primary key(tin_id,ma,bt));
 create index if not exists chat_tin_phong on chat_tin(phong_id,id);`;
 let san=null;const khoiTao=()=>san||(san=pool.query(sql));
 const nv=()=>{const s=R.sheets.get('NHAN_VIEN');if(!s)return[];const h=s.data[0],i=n=>h.indexOf(n);
  return s.data.slice(1).filter(r=>r[i('MA_NV')]&&!/nghỉ|thôi/i.test(String(r[i('TRANG_THAI')]||''))).map(r=>({ma:String(r[i('MA_NV')]),ten:String(r[i('HO_TEN')]||''),pb:String(r[i('BO_PHAN')]||r[i('CHUC_VU')]||'')}));};
 const cache=new Map();
 async function toi(tok){if(!tok)throw new Error('Chưa đăng nhập ERP.');const c=cache.get(tok);if(c&&c.h>Date.now())return c.u;
  const u=await R.goi(tok,'chatToi',[],'');cache.set(tok,{u,h:Date.now()+60e3});return u;}
 const q=(t,p)=>pool.query(t,p).then(r=>r.rows);
 async function lamThanhVien(p,me){const r=await q('select 1 from chat_tv where phong_id=$1 and ma=$2',[p,me.ma]);if(!r.length)throw new Error('Bạn không ở trong cuộc trò chuyện này.');}
 const COT=`t.id,t.tu,t.tu_ten,case when t.thu_hoi then '' else t.noi_dung end as noi_dung,t.ref,case when t.thu_hoi then null else t.tep_id end as tep_id,t.tep_ten,t.tep_loai,t.luc,t.tra_loi,t.chuoi,t.sua_luc,t.thu_hoi,q.tu_ten as q_ten,q.noi_dung as q_nd,q.tep_ten as q_tep,
  (select count(*) from chat_tin r where r.chuoi=t.id) as so_tl,(select json_agg(x order by x.id) from (select id,tu,tu_ten,case when thu_hoi then '' else noi_dung end as noi_dung,thu_hoi,tep_ten from chat_tin r where r.chuoi=t.id order by id desc limit 2) x) as tl2,(select max(r.tu_ten) from chat_tin r where r.id=(select max(id) from chat_tin where chuoi=t.id)) as tl_cuoi,
  (select coalesce(json_object_agg(bt,mm),'{}'::json) from (select bt,json_agg(ma) mm from chat_pu where tin_id=t.id group by bt) z) as pu`;
 const TU=`from chat_tin t left join chat_tin q on q.id=t.tra_loi and q.phong_id=t.phong_id`;
 const H={
  async toi(me){return me;},
  async nguoi(me){return nv().filter(x=>x.ma!==me.ma);},
  async phong(me){
   const ten=Object.fromEntries(nv().map(x=>[x.ma,x.ten]));
   const rs=await q(`select p.id,p.loai,p.ten,
     (select string_agg(ma,',') from chat_tv where phong_id=p.id and ma<>$1) as khac,
     (select count(*) from chat_tin t where t.phong_id=p.id and t.id>m.doc_den and t.tu<>$1) as chua,
     (select row_to_json(x) from (select tu_ten,noi_dung,tep_ten,luc,id from chat_tin where phong_id=p.id order by id desc limit 1) x) as cuoi
     from chat_phong p join chat_tv m on m.phong_id=p.id and m.ma=$1`,[me.ma]);
   return rs.map(r=>({id:r.id,loai:r.loai,ten:r.loai==='nhom'?r.ten:(ten[r.khac]||r.khac||'(đã nghỉ)'),voi:r.loai==='dm'?r.khac:null,chua:Number(r.chua),cuoi:r.cuoi,sx:r.cuoi?r.cuoi.id:0})).sort((a,b)=>b.sx-a.sx);},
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
  async tin(me,b){await lamThanhVien(b.phong,me);const sau=Number(b.sau||0);
   const ds=await q(`select ${COT} ${TU} where t.phong_id=$1 and t.id>$2 and t.chuoi is null order by t.id desc limit 200`,[b.phong,sau]);ds.reverse();
   await pool.query('update chat_tv set doc_den=greatest(doc_den,(select coalesce(max(id),0) from chat_tin where phong_id=$1)) where phong_id=$1 and ma=$2',[b.phong,me.ma]);
   const tt=sau?await q(`select ${COT} ${TU} where t.phong_id=$1 and t.chuoi is null and t.id<=$2 order by t.id desc limit 60`,[b.phong,sau]):[];
   const tv=await q('select ma,doc_den from chat_tv where phong_id=$1',[b.phong]);const ten=Object.fromEntries(nv().map(x=>[x.ma,x.ten]));
   return{ds,tt,tv:tv.length,doc:tv.map(x=>({ma:x.ma,ten:ten[x.ma]||x.ma,d:Number(x.doc_den)}))};},
  async chuoi(me,b){await lamThanhVien(b.phong,me);
   const g=await q(`select ${COT} ${TU} where t.phong_id=$1 and t.id=$2`,[b.phong,b.goc]);
   const ds=await q(`select ${COT} ${TU} where t.phong_id=$1 and t.chuoi=$2 order by t.id`,[b.phong,b.goc]);return{goc:g[0]||null,ds};},
  async sua(me,b){const r=await q('select tu,thu_hoi from chat_tin where id=$1',[b.id]);if(!r.length||r[0].tu!==me.ma)throw new Error('Chỉ sửa được tin của mình.');if(r[0].thu_hoi)throw new Error('Tin đã thu hồi.');
   const t=String(b.text||'').trim().slice(0,5000);if(!t)throw new Error('Nội dung trống.');await pool.query('update chat_tin set noi_dung=$2,sua_luc=now() where id=$1',[b.id,t]);return{ok:true};},
  async 'thu-hoi'(me,b){const r=await q('select tu from chat_tin where id=$1',[b.id]);if(!r.length||(r[0].tu!==me.ma&&!me.admin))throw new Error('Chỉ thu hồi được tin của mình.');await pool.query('update chat_tin set thu_hoi=true where id=$1',[b.id]);return{ok:true};},
  async 'phan-ung'(me,b){const r=await q('select phong_id from chat_tin where id=$1',[b.id]);if(!r.length)throw new Error('Không có tin.');await lamThanhVien(r[0].phong_id,me);
   const bt=String(b.bt||'').slice(0,8);const d=await pool.query('delete from chat_pu where tin_id=$1 and ma=$2 and bt=$3',[b.id,me.ma,bt]);
   if(!d.rowCount)await pool.query('insert into chat_pu(tin_id,ma,bt) values($1,$2,$3) on conflict do nothing',[b.id,me.ma,bt]);return{ok:true};},
  async gui(me,b){await lamThanhVien(b.phong,me);const text=String(b.text||'').slice(0,5000).trim(),ref=String(b.ref||'').slice(0,100).trim();let tid=null,tn=null,tl=null;
   if(b.tep&&b.tep.b64){const buf=Buffer.from(b.tep.b64,'base64');if(buf.length>10e6)throw new Error('File quá 10 MB.');tn=String(b.tep.ten||'tep').slice(0,200);tl=String(b.tep.loai||'application/octet-stream').slice(0,100);
    tid=(await q('insert into chat_tep(ten,loai,du_lieu) values($1,$2,$3) returning id',[tn,tl,buf]))[0].id;}
   if(!text&&!tid)throw new Error('Tin nhắn trống.');
   const r=await q('insert into chat_tin(phong_id,tu,tu_ten,noi_dung,ref,tep_id,tep_ten,tep_loai,tra_loi,chuoi) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id',[b.phong,me.ma,me.ten,text,ref||null,tid,tn,tl,b.tra_loi?Number(b.tra_loi):null,b.chuoi?Number(b.chuoi):null]);
   await pool.query('update chat_tv set doc_den=greatest(doc_den,$3) where phong_id=$1 and ma=$2',[b.phong,me.ma,r[0].id]);return{id:r[0].id};},
  async 'ava-dat'(me,b){const buf=Buffer.from(String(b.b64||''),'base64');if(!buf.length||buf.length>300e3)throw new Error('Ảnh quá lớn (tối đa 300 KB sau khi thu nhỏ).');
   await pool.query('insert into chat_ava(ma,loai,du_lieu,v) values($1,$2,$3,$4) on conflict(ma) do update set loai=excluded.loai,du_lieu=excluded.du_lieu,v=excluded.v',[me.ma,String(b.loai||'image/jpeg').slice(0,40),buf,Date.now()]);return{ok:true};},
  async 'ava-xoa'(me){await pool.query('delete from chat_ava where ma=$1',[me.ma]);return{ok:true};},
  async 'ava-ds'(me,b){const co=b.co||{};const rs=await q('select ma,loai,v,encode(du_lieu,\'base64\') as d from chat_ava where true',[]);
   return{ds:rs.filter(r=>String(co[r.ma])!==String(r.v)).map(r=>({ma:r.ma,v:Number(r.v),d:'data:'+r.loai+';base64,'+r.d})),co:rs.map(r=>r.ma)};},
  async tep(me,b){const r=await q('select t.ten,t.loai,t.du_lieu from chat_tep t join chat_tin g on g.tep_id=t.id join chat_tv m on m.phong_id=g.phong_id and m.ma=$2 where t.id=$1 limit 1',[b.id,me.ma]);
   if(!r.length)throw new Error('Không có quyền xem file này.');return{ten:r[0].ten,loai:r[0].loai,b64:r[0].du_lieu.toString('base64')};}
 };
 let don=false;const doDon=()=>pool.query("update chat_tin set tep_id=null,tep_ten=coalesce(tep_ten,'')||' (file đã xoá do quá 6 tháng)' where tep_id in (select id from chat_tep where luc<now()-interval '180 days')").then(()=>pool.query("delete from chat_tep where luc<now()-interval '180 days'")).catch(e=>console.error('dọn chat',e.message));
 return async function(h,tok,b){await khoiTao();if(!don){don=true;setTimeout(doDon,60e3);setInterval(doDon,24*3600e3);}const f=H[h];if(!f)throw new Error('Không có lệnh này.');return f(await toi(tok),b||{});};
};
