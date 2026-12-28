// Máy chủ ERP mới: phục vụ giao diện cũ + chạy NGUYÊN mã máy chủ cũ (srv.js) trên Postgres.
const http=require('http'),fs=require('fs'),path=require('path'),{Pool}=require('pg'),rt=require('./gas/runtime.js');
const url=process.env.DATABASE_URL,TOKEN=process.env.ADMIN_TOKEN||'';
if(!url){console.error('Thiếu DATABASE_URL');process.exit(1);}
const pool=new Pool({connectionString:url,ssl:/localhost|127\.0\.0\.1/.test(url)?false:{rejectUnauthorized:false},max:5});
const W=path.join(__dirname,'..');
const R=rt(pool,['srv.js','sx_srv.js','da_srv.js','antoan_srv.js','nk_srv.js'].map(f=>path.join(W,f)).concat([path.join(__dirname,'gas','chat_srv.js')]));
const nhan=require('./gas/napnhanh.js')(pool);
const zcn=require('./zalo-cn.js')(pool,TOKEN||url);
const chat=require('./chat.js')(pool,R);
const bangtin=require('./bangtin.js')(pool,R,chat);
const qAdmin=new Map();
const laAdmin=async tok=>{if(!tok)return false;const c=qAdmin.get(tok);if(c&&c>Date.now())return true;try{await R.goi(tok,'zaloTrangThai',[],'');qAdmin.set(tok,Date.now()+60e3);return true;}catch(e){return false;}};
const shim=fs.readFileSync(path.join(__dirname,'gas','shim-client.js'),'utf8');
let html=null;const nutChat=fs.readFileSync(path.join(__dirname,'public','chat-nut.js'),'utf8');
const trang=()=>{if(html)return html;const f=path.join(__dirname,'public','index.html');let s=fs.readFileSync(f,'utf8');s=s.replace(/<head[^>]*>/i,m=>m+'<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/i180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="ERP Baliogo"><meta name="theme-color" content="#2b1d17"><script>'+shim+'</script>');return html=s.replace(/<\/body>/i,'<script>'+nutChat+'</script></body>');};
let san=false;
const send=(res,code,obj)=>{res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(obj));};
const doc=req=>new Promise((ok,no)=>{let b=[],n=0;req.on('data',c=>{n+=c.length;if(n>60e6){no(new Error('Quá lớn'));req.destroy();}else b.push(c)});req.on('end',()=>ok(Buffer.concat(b).toString('utf8')));req.on('error',no)});
http.createServer(async(req,res)=>{
 try{
  const u=req.url.split('?')[0];
  if(u==='/healthz')return send(res,san?200:503,{ok:san});
  if(req.method==='GET'&&(u==='/'||u==='/index.html')){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});return res.end(trang());}
  if(req.method==='POST'&&u==='/rpc'){
   if(!san)return send(res,503,{loi:'Máy chủ đang khởi động, thử lại sau ít giây.'});
   const b=JSON.parse(await doc(req)),fn=b.fn,args=b.args||[];
   if(fn!=='api'||args[0]!=='_t')return send(res,400,{loi:'Lệnh không hợp lệ.'});
   try{const kq=await R.goi(args[1][0],args[1][1],args[1][2]||[],'');return send(res,200,{kq:kq===undefined?null:kq});}
   catch(e){return send(res,200,{loi:String(e&&e.message||e)});}
  }
  if(req.method==='POST'&&(u==='/nap'||u==='/nap/xong')){
   if(!TOKEN||req.headers.authorization!=='Bearer '+TOKEN)return send(res,401,{loi:'Chưa xác thực'});
   if(u==='/nap/xong'){san=false;try{await R.nap();}finally{san=true;}return send(res,200,{ok:true,bang:R.sheets.size});}
   try{return send(res,200,await nhan.lo(JSON.parse(await doc(req))));}catch(e){return send(res,200,{loi:String(e.message||e)});}
  }
  if(req.method==='POST'&&u==='/admin/cap-pin'){ // cấp PIN trực tiếp trên máy mới (chủ app), cần ADMIN_TOKEN
   if(!TOKEN||req.headers.authorization!=='Bearer '+TOKEN)return send(res,401,{loi:'Chưa xác thực'});
   if(!san)return send(res,503,{loi:'Máy chủ đang khởi động.'});
   try{const ma=String(JSON.parse(await doc(req)).ma||'').trim();if(!ma)return send(res,200,{loi:'Thiếu mã NV'});
    const nd=R.sheets.get('NGUOI_DUNG').data,iE=nd[0].indexOf('EMAIL'),mail=nd.slice(1).map(r=>r[iE]).find(x=>x);
    const r=await R.goi('','capPin',[ma],mail);const tk=R.sheets.get('TAI_KHOAN');
    return send(res,200,{ok:true,ma:r.ma,pin:r.pin,soTaiKhoan:tk?tk.data.length-1:0});
   }catch(e){return send(res,200,{loi:String(e.message||e)});}
  }
  if(u==='/vendor/html2canvas.js'&&req.method==='GET'){res.writeHead(200,{'content-type':'application/javascript','cache-control':'public,max-age=86400'});return res.end(fs.readFileSync(path.join(__dirname,'node_modules','html2canvas','dist','html2canvas.min.js')));}
  {const m=u.match(/^\/anh\/(ERPANH_[\w]+)\.png$/);if(m&&req.method==='GET'){const f=path.join(__dirname,'public','anh',m[1]+'.png');if(fs.existsSync(f)){res.writeHead(200,{'content-type':'image/png','cache-control':'public,max-age=3600'});return res.end(fs.readFileSync(f));}}}
  if(req.method==='GET'&&(u==='/manifest.webmanifest'||/^\/icons\/i(192|512|180)\.png$/.test(u))){const f=path.join(__dirname,'public',u);res.writeHead(200,{'content-type':u.endsWith('.png')?'image/png':'application/manifest+json','cache-control':'public,max-age=3600'});return res.end(fs.readFileSync(f));}
  if(u==='/xlsx_lib.js'&&req.method==='GET'){res.writeHead(200,{'content-type':'application/javascript; charset=utf-8','cache-control':'no-cache'});return res.end(fs.readFileSync(path.join(__dirname,'public','xlsx_lib.js'),'utf8'));}
  if(u==='/sw.js'&&req.method==='GET'){res.writeHead(200,{'content-type':'application/javascript','cache-control':'no-cache','service-worker-allowed':'/'});return res.end(fs.readFileSync(path.join(__dirname,'public','sw.js')));}
  if(u==='/chat'&&req.method==='GET'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});return res.end(fs.readFileSync(path.join(__dirname,'public','chat.html'),'utf8'));}
  if(u==='/bang-tin'&&req.method==='GET'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});return res.end(fs.readFileSync(path.join(__dirname,'public','bang-tin.html'),'utf8'));}
  if(req.method==='POST'&&u.startsWith('/bang-tin/api/')){
   if(!san)return send(res,503,{loi:'Máy chủ đang khởi động, thử lại sau ít giây.'});
   try{const b=JSON.parse(await doc(req)||'{}');return send(res,200,await bangtin(u.slice(14),decodeURIComponent(String(req.headers['x-erp-token']||'')),b));}catch(e){return send(res,200,{loi:String(e&&e.message||e)});}
  }
  if(req.method==='POST'&&u.startsWith('/chat/api/')){
   if(!san)return send(res,503,{loi:'Máy chủ đang khởi động.'});
   try{const b=JSON.parse(await doc(req)||'{}');const kq=await chat(u.slice(10),decodeURIComponent(String(req.headers['x-erp-token']||'')),b);return send(res,200,kq);}
   catch(e){return send(res,200,{loi:String(e&&e.message||e)});}
  }
  if(u==='/zalo'&&req.method==='GET'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});return res.end(fs.readFileSync(path.join(__dirname,'public','zalo.html'),'utf8'));}
  if(req.method==='POST'&&u.startsWith('/zalo/api/')){ // Zalo cá nhân (bản thử): chỉ quản trị ERP, xác thực bằng phiên đăng nhập ERP
   if(!san)return send(res,503,{loi:'Máy chủ đang khởi động.'});
   if(!await laAdmin(decodeURIComponent(String(req.headers['x-erp-token']||''))))return send(res,401,{loi:'Cần đăng nhập ERP bằng tài khoản quản trị.'});
   const h=u.slice(10),b=JSON.parse(await doc(req)||'{}');
   try{
    if(h==='trang-thai')return send(res,200,zcn.trangThai());
    if(h==='qr-bat-dau'){await zcn.dangNhapQR();return send(res,200,zcn.trangThai());}
    if(h==='ngat'){await zcn.ngat(!!b.xoa);return send(res,200,zcn.trangThai());}
    if(h==='danh-ba')return send(res,200,{ds:await zcn.danhBa()});
    if(h==='hoi-thoai')return send(res,200,{ds:await zcn.hoiThoai()});
    if(h==='tin-nhan')return send(res,200,{ds:await zcn.tinNhan(b.id,b.n)});
    if(h==='gui')return send(res,200,await zcn.gui(b.id,b.loai,b.text,b.tep));
    return send(res,404,{loi:'Không có lệnh này.'});
   }catch(e){return send(res,200,{loi:String(e&&e.message||e)});}
  }
  if(u==='/api/tong-quan'){
   if(!TOKEN||req.headers.authorization!=='Bearer '+TOKEN)return send(res,401,{loi:'Chưa xác thực'});
   return send(res,200,{bang:R.sheets.size,dong:[...R.sheets.values()].reduce((s,x)=>s+x.data.length-1,0)});
  }
  send(res,404,{loi:'Không có'});
 }catch(e){console.error(e);send(res,500,{loi:'Lỗi máy chủ'});}
}).listen(process.env.PORT||3000,()=>console.log('ERP v2 lắng nghe, đang nạp dữ liệu...'));
(async()=>{ // lần đầu (CSDL trống): tạo 74 bảng rồi chờ nhận dữ liệu qua /nap
 const co=(await pool.query("select 1 from information_schema.tables where table_schema='public' and table_name='nhan_vien'")).rowCount;
 if(!co){await pool.query(fs.readFileSync(path.join(__dirname,'db','schema.sql'),'utf8'));console.log('Đã tạo schema lần đầu');}
 await R.nap();})().then(()=>{san=true;console.log('ERP v2 sẵn sàng:',R.sheets.size,'bảng');
  // Bot Zalo 5 phút/lần: MẶC ĐỊNH TẮT, chỉ bật (ZALO_TICK=1) đúng đêm chuyển, sau khi đã tắt bộ hẹn giờ bên Google, kẻo hai nơi cùng gửi tin.
  if(process.env.ZALO_CN!=='0')zcn.khoiPhuc().then(ok=>ok&&console.log('Zalo cá nhân đã nối lại')).catch(e=>console.error('Zalo cá nhân',e.message));
  {const bd=require('./duyet-bao.js')(pool,R,chat);setTimeout(bd,30e3);setInterval(bd,60e3);} // báo + nhắc người phê duyệt
  if(process.env.ZALO_TICK==='1'&&R.zaloTick)setInterval(()=>R.chay(R.zaloTick).catch(e=>console.error('Zalo',e.message)),5*60e3);
 }).catch(e=>{console.error('Nạp dữ liệu lỗi',e);process.exit(1);});
