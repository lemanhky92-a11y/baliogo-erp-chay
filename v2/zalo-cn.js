// Zalo cá nhân trong ERP (bản thử, chỉ quản trị): đăng nhập bằng mã QR như Zalo Web, nhận/gửi tin, gửi file từ ERP.
// Dùng thư viện không chính thức zca-js. Phiên đăng nhập lưu trong CSDL, mã hoá AES-256-GCM.
const crypto = require('crypto');
module.exports = function (pool, secret) {
  let Z = null;
  const nap = () => { if (!Z) Z = require('zca-js'); return Z; };
  const khoa = crypto.createHash('sha256').update('zalo-cn|' + secret).digest();
  const ma = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', khoa, iv); const b = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64'); };
  const giai = s => { const b = Buffer.from(s, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', khoa, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); };
  const st = { tt: 'chua', qr: '', ten: '', avatar: '', loi: '', uid: '' };
  let api = null, thuLai = 0, huy = null, dangNoi = false;
  const bang = async () => {
    await pool.query("create table if not exists zalo_cn_phien(id text primary key, du_lieu text not null, cap_nhat timestamptz default now())");
    await pool.query("create table if not exists zalo_cn_tin(id bigserial primary key, luc timestamptz not null, thread_id text not null, loai int not null, tu text, ten text, la_minh boolean default false, noi_dung text, mid text, unique(mid))");
  };
  const luuTin = async (m) => {
    try {
      const d = m.data || {}, loai = m.type, ts = Number(d.ts) || Date.now();
      let nd = typeof d.content === 'string' ? d.content : (d.content && (d.content.title || d.content.description || d.content.href)) ? '[Tệp/ảnh] ' + (d.content.title || d.content.description || d.content.href) : '[Tin không phải văn bản]';
      await pool.query('insert into zalo_cn_tin(luc,thread_id,loai,tu,ten,la_minh,noi_dung,mid) values(to_timestamp($1/1000.0),$2,$3,$4,$5,$6,$7,$8) on conflict do nothing',
        [ts, String(m.threadId), loai === nap().ThreadType.Group ? 1 : 0, String(d.uidFrom || ''), String(d.dName || ''), !!m.isSelf, nd, 'm' + String(d.msgId || ts) + '_' + String(m.threadId)]);
    } catch (e) { console.error('Zalo cá nhân: lưu tin lỗi', e.message); }
  };
  const batNghe = () => {
    try {
      api.listener.on('message', luuTin);
      api.listener.on('closed', (code, why) => {
        st.tt = 'mat_ket_noi'; st.loi = 'Mất kết nối (' + code + ')';
        if (code === 1000 || !dangNoi) return;
        thuLai++; if (thuLai > 8) return;
        setTimeout(() => khoiPhuc().catch(() => {}), Math.min(60e3, 5e3 * thuLai));
      });
      api.listener.on('error', e => { st.loi = String(e && e.message || e); });
      api.listener.start({ retryOnClose: true });
    } catch (e) { st.loi = 'Không bật được nhận tin: ' + e.message; }
  };
  const xong = async (a, ten, avatar) => { api = a; st.tt = 'online'; st.loi = ''; st.qr = ''; thuLai = 0; dangNoi = true;
    try { st.uid = String(a.getOwnId()); } catch (e) {}
    if (ten) st.ten = ten; if (avatar) st.avatar = avatar; batNghe(); };
  async function khoiPhuc() {
    await bang();
    const r = await pool.query("select du_lieu from zalo_cn_phien where id='chinh'");
    if (!r.rowCount) { st.tt = 'chua'; return false; }
    const p = giai(r.rows[0].du_lieu), z = new (nap().Zalo)({ selfListen: true, checkUpdate: false, logging: false });
    st.tt = 'dang_nhap';
    try { const a = await z.login({ cookie: p.cookie, imei: p.imei, userAgent: p.userAgent }); await xong(a, p.ten, p.avatar); return true; }
    catch (e) { st.tt = 'loi'; st.loi = 'Đăng nhập lại không được: ' + e.message + ' (cần quét lại mã QR)'; return false; }
  }
  async function dangNhapQR() {
    if (st.tt === 'cho_qr' || st.tt === 'da_quet') return;
    await bang(); const E = nap().LoginQRCallbackEventType, z = new (nap().Zalo)({ selfListen: true, checkUpdate: false, logging: false });
    st.tt = 'cho_qr'; st.qr = ''; st.loi = '';
    let info = null;
    z.loginQR({}, ev => {
      if (ev.type === E.QRCodeGenerated) { st.qr = ev.data.image; st.tt = 'cho_qr'; huy = ev.actions.abort; }
      else if (ev.type === E.QRCodeExpired) { st.qr = ''; ev.actions.retry(); }
      else if (ev.type === E.QRCodeScanned) { st.tt = 'da_quet'; st.ten = ev.data.display_name; st.avatar = ev.data.avatar; }
      else if (ev.type === E.QRCodeDeclined) { st.tt = 'loi'; st.loi = 'Đã từ chối trên điện thoại.'; }
      else if (ev.type === E.GotLoginInfo) { info = ev.data; }
    }).then(async a => {
      if (!a) { st.tt = 'loi'; st.loi = 'Đăng nhập bằng QR không thành công.'; return; }
      if (info) await pool.query("insert into zalo_cn_phien(id,du_lieu) values('chinh',$1) on conflict(id) do update set du_lieu=$1, cap_nhat=now()", [ma({ cookie: info.cookie, imei: info.imei, userAgent: info.userAgent, ten: st.ten, avatar: st.avatar })]);
      await xong(a, st.ten, st.avatar);
    }).catch(e => { st.tt = 'loi'; st.loi = String(e && e.message || e); });
  }
  async function ngat(xoaPhien) {
    dangNoi = false; try { if (huy) huy(); } catch (e) {} try { api && api.listener.stop(); } catch (e) {}
    api = null; st.tt = 'chua'; st.qr = ''; st.ten = ''; st.avatar = ''; st.loi = '';
    if (xoaPhien) await pool.query("delete from zalo_cn_phien where id='chinh'");
  }
  const can = () => { if (!api) throw new Error('Chưa kết nối Zalo cá nhân. Quét mã QR trước.'); return api; };
  return {
    khoiPhuc, dangNhapQR, ngat,
    trangThai: () => ({ tt: st.tt, qr: st.qr, ten: st.ten, avatar: st.avatar, loi: st.loi, uid: st.uid }),
    async danhBa() {
      const a = can(), ds = [];
      try { (await a.getAllFriends()).forEach(u => ds.push({ id: String(u.userId), ten: u.displayName || u.zaloName || u.userId, avatar: u.avatar || '', loai: 0 })); } catch (e) { st.loi = 'Danh bạ: ' + e.message; }
      try { const g = await a.getAllGroups(); const ids = Object.keys(g.gridVerMap || {}).slice(0, 200);
        if (ids.length) { const inf = await a.getGroupInfo(ids); Object.values(inf.gridInfoMap || {}).forEach(x => ds.push({ id: String(x.groupId), ten: x.name || x.groupId, avatar: x.avt || '', loai: 1 })); } } catch (e) { st.loi = 'Nhóm: ' + e.message; }
      return ds;
    },
    async hoiThoai() {
      const r = await pool.query("select distinct on (thread_id) thread_id, loai, ten, noi_dung, la_minh, luc from zalo_cn_tin order by thread_id, luc desc");
      return r.rows.sort((x, y) => y.luc - x.luc).slice(0, 100);
    },
    async tinNhan(id, soLuong) {
      const r = await pool.query("select luc, la_minh, ten, noi_dung from zalo_cn_tin where thread_id=$1 order by luc desc limit $2", [String(id), Math.min(Number(soLuong) || 60, 200)]);
      return r.rows.reverse();
    },
    async gui(id, loai, text, tep) {
      const a = can(), T = nap().ThreadType, kieu = Number(loai) === 1 ? T.Group : T.User, nd = { msg: String(text || '') };
      if (tep && tep.base64) { const buf = Buffer.from(tep.base64, 'base64'); let ten = String(tep.ten || 'tep.dat').replace(/[^\w.\- ]/g, '_'); if (!/\.\w+$/.test(ten)) ten += '.dat'; nd.attachments = [{ data: buf, filename: ten, metadata: { totalSize: buf.length } }]; }
      if (!nd.msg && !nd.attachments) throw new Error('Chưa có nội dung để gửi.');
      const kq = await a.sendMessage(nd, String(id), kieu); return { ok: true, tep: kq.attachment ? kq.attachment.length : 0 };
    }
  };
};
