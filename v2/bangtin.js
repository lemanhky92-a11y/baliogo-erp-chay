// Bảng tin nội bộ (28/12/2026, anh Kỳ chốt): mạng xã hội công ty trong ERP.
// Chỉ người có tài khoản ERP (đăng nhập như chat). Đăng là hiện, không duyệt trước; BLĐ + HCNS + quản trị viên đăng Thông báo ghim và ẩn bài vi phạm.
// Không xoá hẳn bài/bình luận: chỉ đánh dấu ẩn (an, an_boi) để tra lại được. Ảnh lưu riêng bảng bt_anh (không bị dọn 6 tháng như tệp chat).
module.exports=function(pool,R,chat){
 const sql=`
 create table if not exists bt_bai(id bigserial primary key,tu text not null,tu_ten text,kenh text not null default 'cty',noi_dung text,anh jsonb default '[]',thong_bao boolean default false,ghim boolean default false,
  an timestamptz,an_boi text,an_ly_do text,sua_luc timestamptz,luc timestamptz default now());
 create index if not exists bt_bai_luc on bt_bai(id desc);
 create table if not exists bt_anh(id bigserial primary key,ma text,loai text,du_lieu bytea,luc timestamptz default now());
 create table if not exists bt_bl(id bigserial primary key,bai_id bigint references bt_bai(id) on delete cascade,tu text,tu_ten text,noi_dung text,tra_loi bigint,an timestamptz,an_boi text,luc timestamptz default now());
 create index if not exists bt_bl_bai on bt_bl(bai_id,id);
 create table if not exists bt_cx(bai_id bigint references bt_bai(id) on delete cascade,ma text,bt text,luc timestamptz default now(),primary key(bai_id,ma));
 create table if not exists bt_doc(bai_id bigint references bt_bai(id) on delete cascade,ma text,luc timestamptz default now(),primary key(bai_id,ma));
 create table if not exists bt_bao_cao(bai_id bigint references bt_bai(id) on delete cascade,ma text,ly_do text,luc timestamptz default now(),primary key(bai_id,ma));`;
 let san=null;const khoiTao=()=>san||(san=pool.query(sql).catch(e=>{san=null;throw e}));
 const q=(t,p)=>pool.query(t,p).then(r=>r.rows);
 const PB_QUYEN=['BAN_LANH_DAO','PHONG_HCNS'];
 // danh sách nhân viên đang làm: mã, tên, phòng (MA_PB + tên bộ phận), nhà máy (trống = Bali)
 const nv=()=>{const s=R.sheets.get('NHAN_VIEN');if(!s)return[];const h=s.data[0],i=n=>h.indexOf(n);
  return s.data.slice(1).filter(r=>r[i('MA_NV')]&&!/nghỉ|thôi/i.test(String(r[i('TRANG_THAI')]||''))).map(r=>({ma:String(r[i('MA_NV')]),ten:String(r[i('HO_TEN')]||''),pb:String(r[i('MA_PB')]||''),bp:String(r[i('BO_PHAN')]||r[i('CHUC_VU')]||''),nm:String(r[i('NHA_MAY')]||'')||'Bali'}));};
 // người có tài khoản ERP (NGUOI_DUNG có MA_NV): dùng để đếm "chưa đọc" Thông báo và gửi thông báo đẩy
 const coTk=()=>{const s=R.sheets.get('NGUOI_DUNG');if(!s)return new Set();const h=s.data[0],i=h.indexOf('MA_NV');return new Set(s.data.slice(1).map(r=>String(r[i]||'').trim()).filter(Boolean));};
 const phongBan=()=>{const s=R.sheets.get('DM_PHONG_BAN');const m={};if(s){const h=s.data[0],a=h.indexOf('MA_PB'),b=h.indexOf('TEN_PB');s.data.slice(1).forEach(r=>{if(r[a])m[String(r[a])]=String(r[b]||r[a])})}
  nv().forEach(x=>{if(x.pb&&!m[x.pb])m[x.pb]=x.bp||x.pb});return m;};
 const quyen=me=>{if(me.admin)return true;const x=nv().find(n=>n.ma===me.ma);return !!(x&&PB_QUYEN.includes(x.pb));};
 // kênh: cty | Bali | Bawin | pb:<MA_PB>
 const kenhHopLe=k=>{k=String(k||'cty');if(k==='cty'||k==='Bali'||k==='Bawin')return k;if(/^pb:[A-Z0-9_]{1,60}$/.test(k))return k;throw new Error('Kênh không hợp lệ.');};
 const trongKenh=(k,x)=>k==='cty'?true:k==='Bali'||k==='Bawin'?x.nm===k:k.startsWith('pb:')?x.pb===k.slice(3):false;
 // người được nhắc bằng @Tên trong nội dung
 const nhacDen=text=>{const lc=String(text||'').toLowerCase();if(lc.indexOf('@')<0)return[];return nv().filter(x=>x.ten&&lc.indexOf('@'+x.ten.toLowerCase())>=0).map(x=>x.ma);};
 const day=(ds,t,b,id)=>{if(!chat||!chat.day)return;chat.day(ds,{t,b:String(b||'').slice(0,140),g:'bt-'+id,u:'/bang-tin?b='+id}).catch(e=>console.error('bt push',e.message));};
 async function luuAnh(me,ds){const ids=[];for(const a of (ds||[]).slice(0,10)){const buf=Buffer.from(String(a.b64||''),'base64');if(!buf.length)continue;if(buf.length>3e6)throw new Error('Mỗi ảnh tối đa 3 MB.');
   const loai=/^image\/(jpeg|png|webp|gif)$/.test(a.loai)?a.loai:'image/jpeg';ids.push((await q('insert into bt_anh(ma,loai,du_lieu) values($1,$2,$3) returning id',[me.ma,loai,buf]))[0].id);}return ids;}
 async function bai(id){const r=(await q('select * from bt_bai where id=$1',[id]))[0];if(!r)throw new Error('Bài viết không còn.');return r;}
 const COT=`b.id,b.tu,b.tu_ten,b.kenh,case when b.an is null then b.noi_dung else null end as noi_dung,case when b.an is null then b.anh else '[]' end as anh,b.thong_bao,b.ghim,b.an,b.an_boi,b.an_ly_do,b.sua_luc,b.luc,
  (select coalesce(json_object_agg(bt,n),'{}'::json) from (select bt,count(*) n from bt_cx where bai_id=b.id group by bt) z) as cx,
  (select bt from bt_cx where bai_id=b.id and ma=$1) as cx_toi,
  (select count(*) from bt_bl where bai_id=b.id and an is null) as so_bl,
  (select json_agg(x order by x.id) from (select id,tu,tu_ten,noi_dung,tra_loi,luc from bt_bl where bai_id=b.id and an is null order by id desc limit 2) x) as bl2,
  (select count(*) from bt_doc where bai_id=b.id) as so_doc,exists(select 1 from bt_doc where bai_id=b.id and ma=$1) as da_doc,
  (select count(*) from bt_bao_cao where bai_id=b.id) as so_bc`;
 const H={
  async toi(me){const x=nv().find(n=>n.ma===me.ma)||{};const pb=phongBan();
   return{ma:me.ma,ten:me.ten,admin:!!me.admin,quyen:quyen(me),pb:x.pb||'',nm:x.nm||'',kenh:Object.keys(pb).sort((a,b)=>pb[a].localeCompare(pb[b],'vi')).map(k=>({k:'pb:'+k,ten:pb[k]}))};},
  // dòng bài: mới nhất trước; trang đầu kèm Thông báo đang ghim. loc: '' | 'tb' (chỉ Thông báo) | 'toi' (bài của tôi)
  async ds(me,b){const mod=quyen(me),truoc=Number(b.truoc)||0,kenh=b.kenh?kenhHopLe(b.kenh):'',loc=String(b.loc||'');
   const w=['($2=0 or b.id<$2)'],v=[me.ma,truoc];if(kenh){v.push(kenh);w.push('b.kenh=$'+v.length)}if(loc==='tb')w.push('b.thong_bao');if(loc==='toi'){w.push('b.tu=$1')}
   if(!mod)w.push('(b.an is null)');if(b.chi)w.push('b.id='+Number(b.chi));
   const tachGhim=!b.chi&&!loc;if(tachGhim)w.push('not (b.ghim and b.an is null)'); // Thông báo đang ghim hiện riêng ở đầu trang
   const ds=await q(`select ${COT} from bt_bai b where ${w.join(' and ')} order by b.id desc limit 15`,v);
   const ghim=(!truoc&&tachGhim)?await q(`select ${COT} from bt_bai b where b.ghim and b.an is null ${kenh?"and b.kenh in ($2,'cty')":''} order by b.id desc limit 10`,kenh?[me.ma,kenh]:[me.ma]):[];
   return{ghim,ds,het:ds.length<15,moi:(await q('select coalesce(max(id),0) m from bt_bai where an is null'))[0].m};},
  async dang(me,b){if(me.ma==='BOT')throw new Error('Tài khoản này không đăng bài.');const text=String(b.noi_dung||'').trim().slice(0,8000),kenh=kenhHopLe(b.kenh),tb=!!b.thong_bao;
   if(tb&&!quyen(me))throw new Error('Chỉ Ban lãnh đạo và HCNS được đăng Thông báo.');
   const anh=await luuAnh(me,b.anh);if(!text&&!anh.length)throw new Error('Bài viết trống.');
   const r=(await q('insert into bt_bai(tu,tu_ten,kenh,noi_dung,anh,thong_bao,ghim) values($1,$2,$3,$4,$5,$6,$6) returning id',[me.ma,me.ten,kenh,text,JSON.stringify(anh),tb]))[0];
   const tk=coTk(),nhac=new Set(nhacDen(text));
   if(tb)day(nv().filter(x=>x.ma!==me.ma&&tk.has(x.ma)&&trongKenh(kenh,x)&&!nhac.has(x.ma)).map(x=>x.ma),'📣 Thông báo · '+me.ten,text||'[Ảnh]',r.id);
   nhac.delete(me.ma);if(nhac.size)day([...nhac],'📣 '+me.ten+' đã nhắc đến bạn trong một bài viết',text,r.id);
   return{id:r.id};},
  async sua(me,b){const x=await bai(b.id);if(x.tu!==me.ma)throw new Error('Chỉ sửa được bài của mình.');if(x.an)throw new Error('Bài đã bị ẩn.');
   const text=String(b.noi_dung||'').trim().slice(0,8000);if(!text&&!(x.anh||[]).length)throw new Error('Bài viết trống.');await pool.query('update bt_bai set noi_dung=$2,sua_luc=now() where id=$1',[b.id,text]);return{ok:true};},
  // người đăng tự xoá: thực chất là ẩn, ghi lại lý do
  async xoa(me,b){const x=await bai(b.id);if(x.tu!==me.ma)throw new Error('Chỉ xoá được bài của mình.');await pool.query("update bt_bai set an=now(),an_boi=$2,an_ly_do='Người đăng tự xoá',ghim=false where id=$1",[b.id,me.ma]);return{ok:true};},
  async an(me,b){if(!quyen(me))throw new Error('Chỉ Ban lãnh đạo, HCNS hoặc quản trị viên được ẩn bài.');await bai(b.id);
   await pool.query('update bt_bai set an=now(),an_boi=$2,an_ly_do=$3,ghim=false where id=$1',[b.id,me.ma,String(b.ly_do||'Không phù hợp quy tắc đăng bài').slice(0,300)]);return{ok:true};},
  async hien(me,b){if(!quyen(me))throw new Error('Chỉ Ban lãnh đạo, HCNS hoặc quản trị viên được hiện lại bài.');await pool.query('update bt_bai set an=null,an_boi=null,an_ly_do=null where id=$1',[b.id]);return{ok:true};},
  async ghim(me,b){if(!quyen(me))throw new Error('Chỉ Ban lãnh đạo và HCNS được ghim bài.');const x=await bai(b.id);if(x.an)throw new Error('Bài đã bị ẩn.');
   await pool.query('update bt_bai set ghim=$2 where id=$1',[b.id,!x.ghim]);return{ghim:!x.ghim};},
  // cảm xúc: mỗi người 1 cảm xúc/bài, bấm lại đúng cảm xúc cũ là bỏ
  async cx(me,b){const x=await bai(b.id);if(x.an)throw new Error('Bài đã bị ẩn.');const bt=String(b.bt||'👍').slice(0,8);
   const d=await pool.query('delete from bt_cx where bai_id=$1 and ma=$2 and bt=$3',[b.id,me.ma,bt]);
   if(!d.rowCount)await pool.query('insert into bt_cx(bai_id,ma,bt) values($1,$2,$3) on conflict(bai_id,ma) do update set bt=excluded.bt,luc=now()',[b.id,me.ma,bt]);return{ok:true};},
  async 'cx-ds'(me,b){const ten=Object.fromEntries(nv().map(x=>[x.ma,x.ten]));return (await q('select ma,bt from bt_cx where bai_id=$1 order by luc',[b.id])).map(r=>({ma:r.ma,ten:ten[r.ma]||r.ma,bt:r.bt}));},
  async 'bl-ds'(me,b){const x=await bai(b.id);if(x.an&&!quyen(me))throw new Error('Bài đã bị ẩn.');return q('select id,tu,tu_ten,noi_dung,tra_loi,luc from bt_bl where bai_id=$1 and an is null order by id',[b.id]);},
  async 'bl-gui'(me,b){const x=await bai(b.id);if(x.an)throw new Error('Bài đã bị ẩn.');const text=String(b.noi_dung||'').trim().slice(0,3000);if(!text)throw new Error('Bình luận trống.');
   let tl=Number(b.tra_loi)||null;if(tl){const g=(await q('select bai_id,tra_loi from bt_bl where id=$1',[tl]))[0];if(!g||Number(g.bai_id)!==Number(b.id))tl=null;else if(g.tra_loi)tl=Number(g.tra_loi);}
   const r=(await q('insert into bt_bl(bai_id,tu,tu_ten,noi_dung,tra_loi) values($1,$2,$3,$4,$5) returning id',[b.id,me.ma,me.ten,text,tl]))[0];
   const nhac=new Set(nhacDen(text));nhac.delete(me.ma);if(nhac.size)day([...nhac],'📣 '+me.ten+' đã nhắc đến bạn trong một bình luận',text,b.id);
   if(x.tu!==me.ma&&!nhac.has(x.tu))day([x.tu],'💬 '+me.ten+' đã bình luận bài viết của bạn',text,b.id);
   if(tl){const g=(await q('select tu from bt_bl where id=$1',[tl]))[0];if(g&&g.tu!==me.ma&&g.tu!==x.tu&&!nhac.has(g.tu))day([g.tu],'💬 '+me.ten+' đã trả lời bình luận của bạn',text,b.id);}
   return{id:r.id};},
  async 'bl-xoa'(me,b){const r=(await q('select tu from bt_bl where id=$1',[b.id]))[0];if(!r)throw new Error('Bình luận không còn.');if(r.tu!==me.ma&&!quyen(me))throw new Error('Chỉ xoá được bình luận của mình.');
   await pool.query('update bt_bl set an=now(),an_boi=$2 where id=$1',[b.id,me.ma]);return{ok:true};},
  async doc(me,b){const x=await bai(b.id);if(!x.thong_bao)return{ok:true};await pool.query('insert into bt_doc(bai_id,ma) values($1,$2) on conflict do nothing',[b.id,me.ma]);return{ok:true};},
  // ai đã đọc / chưa đọc một Thông báo (tính trên người có tài khoản ERP thuộc kênh của bài)
  async 'doc-ds'(me,b){const x=await bai(b.id);if(x.tu!==me.ma&&!quyen(me))throw new Error('Chỉ người đăng, Ban lãnh đạo và HCNS xem được danh sách này.');
   const da=new Map((await q('select ma,luc from bt_doc where bai_id=$1',[b.id])).map(r=>[r.ma,r.luc])),tk=coTk();
   const ds=nv().filter(n=>tk.has(n.ma)&&trongKenh(x.kenh,n)&&n.ma!==x.tu);
   return{da:ds.filter(n=>da.has(n.ma)).map(n=>({ma:n.ma,ten:n.ten,bp:n.bp,luc:da.get(n.ma)})),chua:ds.filter(n=>!da.has(n.ma)).map(n=>({ma:n.ma,ten:n.ten,bp:n.bp}))};},
  async 'bao-cao'(me,b){const x=await bai(b.id);await pool.query('insert into bt_bao_cao(bai_id,ma,ly_do) values($1,$2,$3) on conflict(bai_id,ma) do update set ly_do=excluded.ly_do,luc=now()',[b.id,me.ma,String(b.ly_do||'').slice(0,300)]);
   const mod=nv().filter(n=>PB_QUYEN.includes(n.pb)&&n.ma!==me.ma).map(n=>n.ma);day(mod,'⚠️ Có bài viết bị báo cáo trên Bảng tin','Bài của '+(x.tu_ten||x.tu)+': '+String(b.ly_do||''),b.id);return{ok:true};},
  async anh(me,b){const r=(await q('select loai,du_lieu from bt_anh where id=$1',[b.id]))[0];if(!r)throw new Error('Ảnh không còn.');return{loai:r.loai,b64:r.du_lieu.toString('base64')};},
  // số bài mới kể từ bài cuối cùng người dùng đã xem (hiện chấm đỏ ở nút Bảng tin trong chat)
  async moi(me,b){const r=(await q('select count(*) n from bt_bai where an is null and id>$1 and tu<>$2',[Number(b.sau)||0,me.ma]))[0];return{n:Number(r.n)};}
 };
 return async function(h,tok,b){await khoiTao();const f=H[h];if(!f)throw new Error('Không có lệnh này.');return f(await chat.toi(tok),b||{},tok);};
};
