// Xác định người đang chat từ phiên đăng nhập ERP (không cần quyền quản trị)
SRV.chatToi = function(){ var me = meNow_(); if(me.khach) throw new Error('Chưa đăng nhập ERP.'); return {ma: tokNV_() || ('CHU:' + (me.ten || '')), ten: me.ten || '', admin: !!me.admin}; };
