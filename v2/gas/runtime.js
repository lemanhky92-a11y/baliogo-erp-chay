// Chạy NGUYÊN mã máy chủ ERP cũ (srv.js, viết cho Google Apps Script) trên Node + Postgres.
// "Bảng tính" giả nằm trong bộ nhớ, nạp từ Postgres; ghi xong thì đồng bộ ngược từng dòng (theo khoá chính).
require('pg').types.setTypeParser(1082,x=>x); // DATE giữ nguyên chuỗi, tránh lệch múi giờ
const fs=require('fs'),zlib=require('zlib'),crypto=require('crypto');
const TZ=7*3600e3,pad=n=>String(n).padStart(2,'0');
const ymd=d=>{const x=new Date(d.getTime()+TZ);return x.getUTCFullYear()+'-'+pad(x.getUTCMonth()+1)+'-'+pad(x.getUTCDate())};
const vnDate=s=>new Date(s.slice(0,10)+'T00:00:00+07:00');
const isEmpty=x=>x===''||x==null;

function taoRuntime(pool,srvFiles,opt){
 opt=opt||{};
 const sheets=new Map();           // TÊN_BẢNG(HOA) -> {name,data:[[header],[row]...],types:[],pk:[],snap:Map,dirty,newTable,hidden}
 const log=opt.log||(()=>{});
 let email='';
 // ---------- nạp từ Postgres ----------
 async function nap(){
  sheets.clear();
  const tb=(await pool.query("select table_name from information_schema.tables where table_schema='public' and table_name not like 'chat\_%' order by 1")).rows;
  for(const {table_name:t} of tb){
   const cols=(await pool.query("select column_name,data_type from information_schema.columns where table_schema='public' and table_name=$1 order by ordinal_position",[t])).rows;
   const pk=(await pool.query("select a.attname from pg_index i join pg_attribute a on a.attrelid=i.indrelid and a.attnum=any(i.indkey) where i.indrelid=('public.\"'||$1||'\"')::regclass and i.indisprimary",[t])).rows.map(r=>r.attname);
   const types=cols.map(c=>/numeric|integer|double|real/.test(c.data_type)?'n':c.data_type==='date'?'d':'t');
   const rs=await pool.query({text:`select ${cols.map(c=>'"'+c.column_name+'"').join(',')} from "${t}"`,rowMode:'array'});
   const data=[cols.map(c=>c.column_name.toUpperCase())];
   for(const r of rs.rows)data.push(r.map((v,j)=>v==null?'':types[j]==='n'?Number(v):types[j]==='d'?vnDate(String(v)):String(v)));
   const sh={name:t.toUpperCase(),data,types,pk:pk.map(k=>k.toUpperCase()),dirty:false,newTable:false,hidden:false};
   chup(sh);sheets.set(sh.name,sh);
  }
 }
 function key(sh,row){return sh.pk.map(k=>{const i=sh.data[0].indexOf(k);return i<0?'':String(row[i]??'')}).join('\u0001')}
 function chup(sh){sh.snap=new Map();if(sh.pk.length)for(let i=1;i<sh.data.length;i++)if(!sh.data[i].every(isEmpty))sh.snap.set(key(sh,sh.data[i]),JSON.stringify(sh.data[i]));sh.snapH=sh.data[0].slice();}
 // ---------- đồng bộ ngược ----------
 const toDb=(v,t)=>{if(isEmpty(v))return null;if(v instanceof Date)return t==='d'?ymd(v):(t==='n'?null:v.toISOString());if(t==='n'){const n=Number(String(v).replace(',','.'));return isNaN(n)?null:n;}return String(v);};
 async function flush(){
  for(const sh of sheets.values()){
   if(!sh.dirty)continue;
   const t=sh.name.toLowerCase(),H=sh.data[0].filter(h=>h!==''&&h!=null).map(h=>String(h).toUpperCase());
   const c=await pool.connect();
   try{
    await c.query('begin');
    if(sh.newTable){
     const defs=H.map((h,i)=>`"${h.toLowerCase()}" TEXT`).join(',');
     await c.query(`create table if not exists "${t}" (${defs})`);sh.types=H.map(()=>'t');sh.newTable=false;
    }else{
     const ex=(await c.query("select column_name from information_schema.columns where table_schema='public' and table_name=$1",[t])).rows.map(r=>r.column_name);
     for(const h of H)if(!ex.includes(h.toLowerCase())){await c.query(`alter table "${t}" add column "${h.toLowerCase()}" text`);}
     const cols=(await c.query("select column_name,data_type from information_schema.columns where table_schema='public' and table_name=$1 order by ordinal_position",[t])).rows;
     sh.types=H.map(h=>{const x=cols.find(y=>y.column_name===h.toLowerCase());return !x?'t':/numeric|integer|double|real/.test(x.data_type)?'n':x.data_type==='date'?'d':'t'});
    }
    const rows=sh.data.slice(1).filter(r=>!r.every(isEmpty));
    const ins=(r)=>{const vals=H.map((h,j)=>toDb(r[j],sh.types[j]));return {vals};};
    const ql=H.map(h=>'"'+h.toLowerCase()+'"').join(',');
    if(sh.pk.length&&sh.pk.every(k=>H.includes(k))){
     const cur=new Map();rows.forEach(r=>cur.set(key(sh,r),r));
     for(const k of sh.snap.keys())if(!cur.has(k)){ // dòng đã xoá
      const parts=k.split('\u0001');await c.query(`delete from "${t}" where ${sh.pk.map((p,i)=>`"${p.toLowerCase()}"=$${i+1}`).join(' and ')}`,parts);}
     const upd=[...cur].filter(([k,r])=>sh.snap.get(k)!==JSON.stringify(r)).map(x=>x[1]);
     for(const r of upd){const {vals}=ins(r);
      const set=H.filter(h=>!sh.pk.includes(h)).map(h=>`"${h.toLowerCase()}"=EXCLUDED."${h.toLowerCase()}"`).join(',');
      await c.query(`insert into "${t}" (${ql}) values (${H.map((_,i)=>'$'+(i+1)).join(',')}) on conflict (${sh.pk.map(p=>'"'+p.toLowerCase()+'"').join(',')}) ${set?'do update set '+set:'do nothing'}`,vals);}
    }else{ // bảng không có khoá chính: thay toàn bộ
     await c.query(`delete from "${t}"`);
     for(let i=0;i<rows.length;i+=500){const ch=rows.slice(i,i+500),vals=[];
      const ph=ch.map(r=>'('+H.map((h,j)=>{vals.push(toDb(r[j],sh.types[j]));return '$'+vals.length}).join(',')+')').join(',');
      await c.query(`insert into "${t}" (${ql}) values ${ph}`,vals);}
    }
    await c.query('commit');sh.dirty=false;chup(sh);
   }catch(e){await c.query('rollback');throw e;}finally{c.release();}
  }
 }
 // ---------- bảng tính giả ----------
 const W=d=>Math.max(1,...d.map(r=>r.length));
 function Rng(sh,r,c,nr,nc){const d=sh.data,self={
  getValues(){const o=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++)row.push(((d[r-1+i]||[])[c-1+j])??'');o.push(row)}return o},
  getDisplayValues(){return self.getValues().map(x=>x.map(v=>v instanceof Date?ymd(v):String(v)))},getFormulas(){return self.getValues().map(x=>x.map(()=>''))},
  getValue(){return self.getValues()[0][0]},
  setValues(v){v.forEach((row,i)=>{while(d.length<r+i)d.push([]);row.forEach((x,j)=>{d[r-1+i][c-1+j]=x})});sh.dirty=true;return self},
  setValue(x){return self.setValues([[x]])},
  clearContent(){for(let i=0;i<nr;i++)for(let j=0;j<nc;j++)if(d[r-1+i])d[r-1+i][c-1+j]='';sh.dirty=true;return self},clear(){return self.clearContent()},
  getRow:()=>r,getColumn:()=>c,getNumRows:()=>nr,getNumColumns:()=>nc,
  sort(sp){const L=[].concat(sp),body=d.slice(r-1,r-1+nr).map(x=>x.slice());body.sort((a,b)=>{for(const s of L){const k=(s.column||s)-c,asc=s.ascending!==false;const x=a[k],y=b[k];if(x<y)return asc?-1:1;if(x>y)return asc?1:-1}return 0});body.forEach((row,i)=>{d[r-1+i]=row});sh.dirty=true;return self}};
  for(const m of['setFontWeight','setBackground','setNumberFormat','setNumberFormats','setFontColor','setFontSize','setHorizontalAlignment','setWrap','setNote','setDataValidation','setFormulas'])self[m]=()=>self;
  return self}
 function Sh(sh){
  const last=()=>{let i=sh.data.length;while(i>0&&!sh.data[i-1].some(x=>!isEmpty(x)))i--;return i};
  const o={getName:()=>sh.name,setName:n=>{throw new Error('Đổi tên bảng chưa hỗ trợ trên nền mới: '+n)},getSheetId:()=>1,
  getLastRow:last,getLastColumn:()=>{const h=sh.data[0]||[];let i=h.length;while(i>0&&isEmpty(h[i-1]))i--;return i||1},getMaxRows:()=>Math.max(sh.data.length,1000),getMaxColumns:()=>Math.max(W(sh.data),26),
  getRange:(r,c,nr,nc)=>{if(typeof r==='string'){const m=r.match(/^([A-Z]+)(\d*)(?::([A-Z]+)(\d*))?$/);const ci=s=>s.split('').reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0);const c1=ci(m[1]),c2=m[3]?ci(m[3]):c1;return Rng(sh,+m[2]||1,c1,(+m[4]||sh.data.length)-(+m[2]||1)+1,c2-c1+1)}return Rng(sh,r,c,nr||1,nc||1)},
  getDataRange:()=>Rng(sh,1,1,Math.max(1,last()),W(sh.data)),
  appendRow:x=>{let i=last();sh.data.length=i;sh.data.push(x.slice());sh.dirty=true;return o},
  deleteRow:n=>{sh.data.splice(n-1,1);sh.dirty=true;return o},deleteRows:(n,k)=>{sh.data.splice(n-1,k);sh.dirty=true;return o},
  insertRowsAfter(){return o},insertRowAfter(){return o},setFrozenRows(){},setFrozenColumns(){},hideSheet(){sh.hidden=true;return o},showSheet(){return o},
  protect:()=>({setWarningOnly(){return this},setDescription(){return this},addEditor(){return this},removeEditors(){return this},setUnprotectedRanges(){return this}}),
  setColumnWidth(){},setRowHeight(){},setTabColor(){return o},activate(){return o},
  createTextFinder:()=>({findNext:()=>null,findAll:()=>[],matchEntireCell(){return this},matchCase(){return this}})};
  return o}
 const ss={getSheetByName:n=>sheets.has(String(n).toUpperCase())?Sh(sheets.get(String(n).toUpperCase())):null,
  insertSheet:n=>{const N=String(n).toUpperCase();const sh={name:N,data:[[]],types:[],pk:[],dirty:true,newTable:true,hidden:false};chup(sh);sheets.set(N,sh);return Sh(sh)},
  getSheets:()=>[...sheets.values()].map(Sh),getId:()=>'X',getActiveSheet:()=>null};
 // ---------- các dịch vụ Google khác ----------
 const G={};
 G.SpreadsheetApp={openById:()=>ss,flush(){},ProtectionType:{SHEET:'SHEET',RANGE:'RANGE'}};
 G.Utilities={formatDate:(d,tz,p)=>{const x=new Date(d.getTime()+TZ);const m={yyyy:x.getUTCFullYear(),yy:String(x.getUTCFullYear()).slice(2),MM:pad(x.getUTCMonth()+1),dd:pad(x.getUTCDate()),HH:pad(x.getUTCHours()),mm:pad(x.getUTCMinutes()),ss:pad(x.getUTCSeconds())};return p.replace(/yyyy|yy|MM|dd|HH|mm|ss/g,k=>m[k])},
  getUuid:()=>crypto.randomUUID(),newBlob:s=>({getBytes:()=>Buffer.from(s),getDataAsString:()=>String(s)}),
  gzip:b=>{const z=zlib.gzipSync(b.getBytes());return{getBytes:()=>z}},ungzip:b=>{const z=zlib.gunzipSync(b.getBytes());return{getDataAsString:()=>z.toString('utf8')}},
  base64Encode:b=>Buffer.from(b).toString('base64'),base64Decode:s=>Buffer.from(s,'base64'),base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),
  computeDigest:(a,s)=>crypto.createHash('sha256').update(s).digest(),computeHmacSha256Signature:(p,k)=>crypto.createHmac('sha256',k).update(p).digest(),
  DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1}};
 const store=new Map(),han=new Map();
 const hetHan=k=>{const h=han.get(k);if(h!==undefined&&h<=Date.now()){store.delete(k);han.delete(k);return true}return false};
 const dat=(k,v,sec)=>{store.set(k,String(v));han.set(k,Date.now()+Math.min(Math.max(Number(sec)||600,1),21600)*1000)};
 G.CacheService={getScriptCache:()=>({get:k=>{hetHan(k);return store.has(k)?store.get(k):null},put:(k,v,sec)=>{dat(k,v,sec)},remove:k=>{store.delete(k);han.delete(k)},removeAll:ks=>ks.forEach(k=>{store.delete(k);han.delete(k)}),getAll:ks=>Object.fromEntries(ks.filter(k=>{hetHan(k);return store.has(k)}).map(k=>[k,store.get(k)])),putAll:(o,sec)=>Object.entries(o).forEach(([k,v])=>dat(k,v,sec))})};
 const props=new Map();
 G.PropertiesService={getScriptProperties:()=>({getProperty:k=>props.has(k)?props.get(k):null,setProperty:(k,v)=>{props.set(k,String(v))},deleteProperty:k=>{props.delete(k)}})};
 G.LockService={getScriptLock:()=>({waitLock(){},tryLock:()=>true,releaseLock(){}})};
 G.ContentService={createTextOutput:t=>({setMimeType(){return this},getContent:()=>t}),MimeType:{JSON:'json'}};
 G.Session={getActiveUser:()=>({getEmail:()=>email}),getEffectiveUser:()=>({getEmail:()=>email}),getScriptTimeZone:()=>'Asia/Ho_Chi_Minh'};
 G.ScriptApp={getService:()=>({getUrl:()=>''}),getProjectTriggers:()=>[],newTrigger:()=>({timeBased(){return this},everyMinutes(){return this},atHour(){return this},everyDays(){return this},inTimezone(){return this},create(){}}),deleteTrigger(){}};
 const khongHoTro=n=>()=>{throw new Error('Chức năng '+n+' chưa có trên nền tảng mới.')};
 G.DriveApp={getFileById:khongHoTro('Drive'),getFilesByName:khongHoTro('Drive'),getFoldersByName:khongHoTro('Drive'),getRootFolder:khongHoTro('Drive'),createFolder:khongHoTro('Drive'),Permission:{},Access:{}};
 // Gọi mạng đồng bộ (như UrlFetchApp): chạy một tiến trình Node con, chờ kết quả
 G.UrlFetchApp={fetch:(u,o)=>{o=o||{};const cp=require('child_process');
  const code="let s='';process.stdin.on('data',c=>s+=c).on('end',async()=>{const a=JSON.parse(s);try{const r=await fetch(a.u,{method:(a.o.method||'get').toUpperCase(),headers:Object.assign(a.o.contentType?{'content-type':a.o.contentType}:{},a.o.headers||{}),body:a.o.payload,signal:AbortSignal.timeout(25000)});process.stdout.write(JSON.stringify({c:r.status,t:await r.text()}))}catch(e){process.stdout.write(JSON.stringify({c:0,t:String(e.message)}))}})";
  const out=cp.spawnSync(process.execPath,['-e',code],{input:JSON.stringify({u,o:{method:o.method,contentType:o.contentType,payload:o.payload,headers:o.headers}}),encoding:'utf8',timeout:30000,maxBuffer:50e6});
  const r=JSON.parse(out.stdout||'{"c":0,"t":"không có phản hồi"}');return {getResponseCode:()=>r.c,getContentText:()=>r.t};}};
 G.Logger={log:log};G.console=console;
 const src=srvFiles.map(f=>fs.readFileSync(f,'utf8')).join('\n');
 const names=Object.keys(G);
 const KQ=new Function(...names,src+";return {SRV:SRV,zaloTick:typeof zaloTick_==='function'?zaloTick_:null,noiBo:{choDuyetDs:choDuyetDs_,npChoGuiNhom:npChoGuiNhom_,npDaGuiNhom:npDaGuiNhom_,plChoGuiNhom:plChoGuiNhom_,psChoGuiNhom:psChoGuiNhom_}};")(...names.map(n=>G[n]));
 const SRV=KQ.SRV;
 // hàng đợi: mỗi lệnh chạy tuần tự (thay cho LockService), ghi xong mới trả lời
 let chain=Promise.resolve();
 function goi(tok,name,args,mail){
  const p=chain.then(async()=>{email=mail||'';const kq=SRV._t(tok,name,args);await flush();return kq;});
  chain=p.catch(()=>{});return p;
 }
 // chạy một hàm nội bộ (vd tác vụ định kỳ) trong cùng hàng đợi
 function chay(fn){const p=chain.then(async()=>{email='';const kq=fn();await flush();return kq;});chain=p.catch(()=>{});return p;}
 return {nap,goi,chay,flush,SRV,zaloTick:KQ.zaloTick,noiBo:KQ.noiBo,sheets,G};
}
module.exports=taoRuntime;
