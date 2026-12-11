// Máy chủ ERP mới: phục vụ giao diện cũ + chạy NGUYÊN mã máy chủ cũ (srv.js) trên Postgres.
const http=require('http'),fs=require('fs'),path=require('path'),{Pool}=require('pg'),rt=require('./gas/runtime.js');
const url=process.env.DATABASE_URL,TOKEN=process.env.ADMIN_TOKEN||'';
if(!url){console.error('Thiếu DATABASE_URL');process.exit(1);}
const pool=new Pool({connectionString:url,ssl:/localhost|127\.0\.0\.1/.test(url)?false:{rejectUnauthorized:false},max:5});
const W=path.join(__dirname,'..');
const R=rt(pool,['srv.js','sx_srv.js','da_srv.js','antoan_srv.js','nk_srv.js'].map(f=>path.join(W,f)));
const nhan=require('./gas/napnhanh.js')(pool);
const shim=fs.readFileSync(path.join(__dirname,'gas','shim-client.js'),'utf8');
let html=null;const trang=()=>{if(html)return html;const f=path.join(__dirname,'public','index.html');let s=fs.readFileSync(f,'utf8');return html=s.replace(/<head[^>]*>/i,m=>m+'<script>'+shim+'</script>');};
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
  if(process.env.ZALO_TICK==='1'&&R.zaloTick)setInterval(()=>R.chay(R.zaloTick).catch(e=>console.error('Zalo',e.message)),5*60e3);
 }).catch(e=>{console.error('Nạp dữ liệu lỗi',e);process.exit(1);});
