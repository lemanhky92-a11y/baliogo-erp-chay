// Nhận dữ liệu đẩy từ ERP cũ (Google Sheet) theo lô: POST /nap. Dùng đúng đêm chuyển để lấy số liệu mới nhất, gồm cả HE_THONG, TAI_KHOAN.
module.exports=function(pool){
 const tenBang=s=>String(s).toLowerCase().replace(/[^a-z0-9_]/g,'');
 async function lo(b){
  const t=tenBang(b.bang),H=b.cot.map(tenBang);if(!t||!H.length)throw new Error('Thiếu bảng hoặc cột');
  const c=await pool.connect();
  try{
   await c.query('begin');
   const ex=(await c.query("select column_name,data_type from information_schema.columns where table_schema='public' and table_name=$1 order by ordinal_position",[t])).rows;
   if(!ex.length)await c.query(`create table "${t}" (${H.map(h=>`"${h}" TEXT`).join(',')})`);
   else for(const h of H)if(!ex.some(x=>x.column_name===h))await c.query(`alter table "${t}" add column "${h}" text`);
   if(b.batDau)await c.query(`delete from "${t}"`);
   let cols=(await c.query("select column_name,data_type from information_schema.columns where table_schema='public' and table_name=$1",[t])).rows;
   const kieu=h=>{const x=cols.find(y=>y.column_name===h);return !x?'t':/numeric|integer|double|real/.test(x.data_type)?'n':x.data_type==='date'?'d':'t'};
   // cột số/ngày có giá trị không hợp lệ thì chuyển sang TEXT (giống tools/nap.js)
   for(let j=0;j<H.length;j++){const k=kieu(H[j]);if(k==='t')continue;
    const bad=b.dong.some(r=>{let v=r[j];if(v===''||v==null)return false;v=String(v);return k==='n'?!(/^-?\d+(\.\d+)?$/.test(v)||/^-?\d+,\d{1,2}$/.test(v)):!/^\d{4}-\d{2}-\d{2}/.test(v)});
    if(bad)await c.query(`alter table "${t}" alter column "${H[j]}" type text using "${H[j]}"::text`);}
   cols=(await c.query("select column_name,data_type from information_schema.columns where table_schema='public' and table_name=$1",[t])).rows;
   const K=H.map(kieu);
   const val=(v,k)=>{if(v===''||v==null)return null;v=String(v);if(k==='n')return v.replace(/^(-?\d+),(\d{1,2})$/,'$1.$2');return v;};
   const ql=H.map(h=>'"'+h+'"').join(',');
   const B=Math.max(1,Math.floor(30000/H.length));
   for(let i=0;i<b.dong.length;i+=B){const ch=b.dong.slice(i,i+B),vals=[];
    const ph=ch.map(r=>'('+H.map((h,j)=>{vals.push(val(r[j],K[j]));return '$'+vals.length}).join(',')+')').join(',');
    try{await c.query('savepoint sp');await c.query(`insert into "${t}" (${ql}) values ${ph}`,vals);}
    catch(e){if(e.code!=='23505')throw e;await c.query('rollback to savepoint sp');await c.query(`alter table "${t}" drop constraint if exists "${t}_pkey"`);await c.query(`insert into "${t}" (${ql}) values ${ph}`,vals);}
   }
   await c.query('commit');return {bang:t,them:b.dong.length};
  }catch(e){await c.query('rollback');throw e;}finally{c.release();}
 }
 return {lo};
};
