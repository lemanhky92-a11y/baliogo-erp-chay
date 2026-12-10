-- ERP Nhà máy Khoái Châu · lược đồ PostgreSQL sinh tự động 2026-12-07 01:02
-- Nạp CSV cùng thư mục: \copy <bảng> FROM '<bảng>.csv' CSV HEADER

CREATE TABLE "dm_kho" (
  "ma_kho" TEXT PRIMARY KEY,
  "ten_kho" TEXT,
  "thu_kho" TEXT
);
CREATE TABLE "dm_hang" (
  "ma_hang" TEXT PRIMARY KEY,
  "ten_hang" TEXT,
  "loai_hang" TEXT,
  "kho_mac_dinh" TEXT,
  "nhom" TEXT,
  "nhan" TEXT,
  "dvt" TEXT,
  "quy_cach" TEXT,
  "dung_tich_l" NUMERIC(18,4),
  "hang_loi" TEXT,
  "vi_tri" TEXT,
  "hsd" DATE,
  "quan_ly_lo" TEXT,
  "ton_toi_thieu" NUMERIC(18,4),
  "dang_dung" TEXT,
  "ma_goc" TEXT
);
CREATE TABLE "dm_loai_nv" (
  "ma_loai_nv" TEXT PRIMARY KEY,
  "ten" TEXT,
  "chieu" TEXT,
  "bat_buoc_lsx" TEXT
);
CREATE TABLE "ton_dau" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "kho" TEXT,
  "ma_hang" TEXT,
  "sl" NUMERIC(18,4)
);
CREATE TABLE "phieu" (
  "id_phieu" TEXT PRIMARY KEY,
  "so_phieu" TEXT,
  "kho" TEXT,
  "loai" TEXT,
  "ma_loai_nv" TEXT,
  "ngay" DATE,
  "ma_doi_tac" TEXT,
  "ma_lsx" TEXT,
  "ma_ct_goc" TEXT,
  "so_ct_kt" TEXT,
  "trang_thai_kt" TEXT,
  "nguoi_lap" TEXT,
  "trang_thai" TEXT,
  "nguon" TEXT,
  "ghi_chu" TEXT,
  "ly_do_huy" TEXT,
  "nguoi_huy" TEXT,
  "ngay_huy" DATE,
  "nguoi_sua" TEXT,
  "ngay_sua" DATE,
  "bo_phan" TEXT
);
CREATE TABLE "dong_phieu" (
  "id_dong" TEXT PRIMARY KEY,
  "id_phieu" TEXT,
  "ma_hang" TEXT,
  "sl_nhap" NUMERIC(18,4),
  "sl_xuat" NUMERIC(18,4),
  "don_gia" NUMERIC(18,4),
  "ma_lsx" TEXT,
  "so_lo" TEXT,
  "hsd" DATE,
  "ghi_chu" TEXT,
  "sl_nhap_goc" NUMERIC(18,4),
  "sl_xuat_goc" NUMERIC(18,4),
  "so_po" TEXT
);
CREATE TABLE "loi_du_lieu" (
  "id" TEXT,
  "kho" TEXT,
  "muc_do" TEXT,
  "nhom_loi" TEXT,
  "ma" TEXT,
  "mo_ta" TEXT,
  "de_xuat" TEXT
);
CREATE TABLE "dm_doi_tac" (
  "ma_doi_tac" TEXT PRIMARY KEY,
  "ten_doi_tac" TEXT,
  "loai" TEXT,
  "kenh" TEXT,
  "dien_thoai" TEXT,
  "dia_chi" TEXT,
  "ma_ncc_mua" TEXT,
  "nguoi_lien_he" TEXT,
  "mst" TEXT,
  "viet_tat" TEXT,
  "ma_kh_goc" TEXT,
  "ten_goi" TEXT,
  "loai_kh" TEXT,
  "ghi_chu_kh" TEXT
);
CREATE TABLE "don_mua" (
  "id" TEXT PRIMARY KEY,
  "so_don" TEXT,
  "ngay" DATE,
  "ma_doi_tac" TEXT,
  "ma_hang" TEXT,
  "sl_dat" NUMERIC(18,4),
  "don_gia" NUMERIC(18,4),
  "ngay_giao" DATE,
  "trang_thai" TEXT,
  "ghi_chu" TEXT,
  "nha_may" TEXT,
  "nhom_hang" TEXT,
  "dung_sai" TEXT,
  "phu_luc" TEXT,
  "nhan_hang" TEXT,
  "van_de" TEXT,
  "so_po_goc" TEXT,
  "nguon" TEXT
);
CREATE TABLE "don_mua_giao" (
  "id" TEXT PRIMARY KEY,
  "so_don" TEXT,
  "id_dong" TEXT,
  "ma_hang" TEXT,
  "lan" TEXT,
  "ngay" DATE,
  "sl" NUMERIC(18,4),
  "nguon" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "dm_hang_mua" (
  "ma_hang" TEXT PRIMARY KEY,
  "nhom_hang" TEXT,
  "ten_mua" TEXT,
  "dvt_mua" TEXT,
  "quy_cach_dg" TEXT,
  "chat_lieu" TEXT,
  "dung_tich" TEXT,
  "trong_luong" TEXT,
  "kich_thuoc" TEXT,
  "dinh_luong" TEXT,
  "song" TEXT,
  "do_nen" TEXT,
  "do_buc" TEXT,
  "dung_sai" TEXT,
  "ma_ncc_chinh" TEXT,
  "don_gia_ht" TEXT,
  "ngay_gia" DATE
);
CREATE TABLE "don_ban" (
  "id" TEXT PRIMARY KEY,
  "so_don" TEXT,
  "ngay" DATE,
  "ma_kh" TEXT,
  "kenh" TEXT,
  "ma_hang" TEXT,
  "sl" NUMERIC(18,4),
  "don_gia" NUMERIC(18,4),
  "ck_pt" NUMERIC(18,4),
  "ngay_giao_hen" DATE,
  "trang_thai" TEXT,
  "ngay_giao" DATE,
  "nv_kd" TEXT,
  "dia_chi" TEXT,
  "ghi_chu" TEXT,
  "so_pl" TEXT,
  "so_hd" TEXT,
  "nhom_dong" TEXT,
  "ten_in" TEXT,
  "quy_cach_in" TEXT,
  "dvt_in" TEXT,
  "sl_thung" NUMERIC(18,4),
  "don_gia_dvt" TEXT,
  "thanh_tien" NUMERIC(18,4),
  "ghi_chu_dong" TEXT,
  "gui_sx" TEXT,
  "nguoi_gui_sx" TEXT,
  "pl_json" TEXT,
  "so_lit" TEXT
);
CREATE TABLE "dm_kenh" (
  "ma_kenh" TEXT PRIMARY KEY,
  "ten_kenh" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "zalo_nhan" (
  "chat_id" TEXT PRIMARY KEY,
  "ten" TEXT,
  "loai" TEXT,
  "bao_cao" TEXT,
  "gio_gui" TEXT,
  "trang_thai" TEXT,
  "ngay_dk" TEXT,
  "lan_gui" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "ke_hoach_sx" (
  "ma_khsx" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ngay" DATE,
  "ma_hang_tp" TEXT,
  "sl_ke_hoach" NUMERIC(18,4),
  "nguoi_lap" TEXT,
  "trang_thai" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "lenh_sx" (
  "ma_lsx" TEXT PRIMARY KEY,
  "ma_khsx" TEXT,
  "ngay" DATE,
  "ma_hang_tp" TEXT,
  "sl_ke_hoach" NUMERIC(18,4),
  "bon" TEXT,
  "trang_thai" TEXT,
  "ngay_bat_dau" DATE,
  "ngay_hoan_thanh" DATE,
  "sl_thuc_te" NUMERIC(18,4),
  "ghi_chu" TEXT,
  "nha_may" TEXT,
  "so_bon" TEXT,
  "so_khsx" TEXT,
  "ma_btp" TEXT,
  "ten_btp" TEXT,
  "m3" TEXT,
  "gio_giao_btp" TEXT
);
CREATE TABLE "dinh_muc" (
  "id_dm" TEXT PRIMARY KEY,
  "ma_hang_tp" TEXT,
  "ma_hang_nvl" TEXT,
  "sl_tren_1_dvt" NUMERIC(18,4),
  "ty_le_hao_hut" NUMERIC(18,4),
  "hieu_luc_tu" DATE,
  "ghi_chu" TEXT
);
CREATE TABLE "ky_khoa_so" (
  "ky" TEXT PRIMARY KEY,
  "tu_ngay" DATE,
  "den_ngay" DATE,
  "trang_thai" TEXT,
  "nguoi_khoa" TEXT,
  "ngay_khoa" TEXT
);
CREATE TABLE "kt_ton_kho" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ma_hang" TEXT,
  "sl_ton_kt" NUMERIC(18,4),
  "gia_tri_ton_kt" NUMERIC(18,4),
  "nguon" TEXT,
  "ngay_nhap_so" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "kt_chung_tu" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "so_ct_kt" TEXT,
  "ngay_ct" DATE,
  "loai_ct" TEXT,
  "ma_doi_tac" TEXT,
  "ma_hang" TEXT,
  "sl" NUMERIC(18,4),
  "thanh_tien" NUMERIC(18,4),
  "id_phieu_kho" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "kt_doanh_thu" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "so_hd" TEXT,
  "ma_doi_tac" TEXT,
  "kenh" TEXT,
  "ma_hang" TEXT,
  "sl" NUMERIC(18,4),
  "doanh_thu" NUMERIC(18,4),
  "thue_vat" NUMERIC(18,4),
  "da_thu" NUMERIC(18,4),
  "han_thu" DATE,
  "ghi_chu" TEXT
);
CREATE TABLE "kt_dong_tien" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "loai" TEXT,
  "ma_tk" TEXT,
  "ma_km" TEXT,
  "ma_doi_tac" TEXT,
  "so_tien" NUMERIC(18,4),
  "so_ct" TEXT,
  "dien_giai" TEXT,
  "ma_pb" TEXT,
  "nguoi_nhap" TEXT
);
CREATE TABLE "kt_ngan_sach" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ma_km" TEXT,
  "ma_pb" TEXT,
  "so_tien" NUMERIC(18,4),
  "ghi_chu" TEXT
);
CREATE TABLE "dm_khoan_muc" (
  "ma_km" TEXT PRIMARY KEY,
  "ten_km" TEXT,
  "nhom" TEXT,
  "loai" TEXT
);
CREATE TABLE "dm_tai_khoan_tien" (
  "ma_tk" TEXT PRIMARY KEY,
  "ten_tk" TEXT,
  "loai" TEXT,
  "so_du_dau" NUMERIC(18,4),
  "ngay_so_du_dau" DATE,
  "ghi_chu" TEXT
);
CREATE TABLE "kt_so_tai" (
  "id" TEXT PRIMARY KEY,
  "loai" TEXT,
  "ky" TEXT,
  "tu_ngay" DATE,
  "den_ngay" DATE,
  "ten_file" TEXT,
  "so_dong" TEXT,
  "tong_tien" TEXT,
  "nguoi_tai" TEXT,
  "luc" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "dm_phong_ban" (
  "ma_pb" TEXT PRIMARY KEY,
  "ten_pb" TEXT,
  "khoi" TEXT,
  "dinh_bien" NUMERIC(18,4),
  "truong_pb" TEXT,
  "thu_tu" NUMERIC(18,4),
  "ghi_chu" TEXT,
  "cap_tren" TEXT
);
CREATE TABLE "nhan_vien" (
  "ma_nv" TEXT PRIMARY KEY,
  "ho_ten" TEXT,
  "ma_pb" TEXT,
  "bo_phan" TEXT,
  "to_doi" TEXT,
  "chuc_vu" TEXT,
  "khoi" TEXT,
  "ngay_vao" DATE,
  "ngay_nghi" DATE,
  "trang_thai" TEXT,
  "loai_hd" TEXT,
  "gioi_tinh" TEXT,
  "ngay_sinh" DATE,
  "dien_thoai" TEXT,
  "email" TEXT,
  "luong_tu_ky" TEXT,
  "ghi_chu" TEXT,
  "so_tk" TEXT,
  "ngan_hang" TEXT
);
CREATE TABLE "ho_so_giay_to" (
  "ma_nv" TEXT PRIMARY KEY,
  "so_yeu_ly_lich" TEXT,
  "cccd" TEXT,
  "bang_cap" TEXT,
  "giay_kham_sk" TEXT,
  "anh_3x4" TEXT,
  "don_xin_viec" TEXT,
  "xac_nhan_cu_tru" TEXT,
  "cam_ket_noi_quy" TEXT,
  "so_bhxh" TEXT,
  "link_thu_muc" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "cham_cong" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ma_nv" TEXT,
  "cong_chuan" NUMERIC(18,4),
  "d01" TEXT,
  "d02" TEXT,
  "d03" TEXT,
  "d04" TEXT,
  "d05" TEXT,
  "d06" TEXT,
  "d07" TEXT,
  "d08" TEXT,
  "d09" TEXT,
  "d10" TEXT,
  "d11" TEXT,
  "d12" TEXT,
  "d13" TEXT,
  "d14" TEXT,
  "d15" TEXT,
  "d16" TEXT,
  "d17" TEXT,
  "d18" TEXT,
  "d19" TEXT,
  "d20" TEXT,
  "d21" TEXT,
  "d22" TEXT,
  "d23" TEXT,
  "d24" TEXT,
  "d25" TEXT,
  "d26" TEXT,
  "d27" TEXT,
  "d28" TEXT,
  "d29" TEXT,
  "d30" TEXT,
  "d31" TEXT
);
CREATE TABLE "nghi_phep" (
  "so_don" TEXT PRIMARY KEY,
  "ngay_tao" DATE,
  "ma_nv" TEXT,
  "loai_nghi" TEXT,
  "tu_ngay" DATE,
  "den_ngay" DATE,
  "so_ngay" NUMERIC(18,4),
  "ly_do" TEXT,
  "nguon" TEXT,
  "trang_thai" TEXT,
  "nguoi_duyet" TEXT,
  "nguoi_gui" TEXT,
  "ban_giao" TEXT,
  "tp_duyet" TEXT,
  "tp_luc" TEXT,
  "ns_duyet" TEXT,
  "ns_luc" TEXT,
  "gd_duyet" TEXT,
  "gd_luc" TEXT,
  "y_kien" TEXT,
  "loai_don" TEXT,
  "tu_gio" TEXT,
  "den_gio" TEXT,
  "so_gio" TEXT,
  "noi_den" TEXT,
  "bao_bld" TEXT
);
CREATE TABLE "tuyen_dung" (
  "ma_yc" TEXT PRIMARY KEY,
  "vi_tri" TEXT,
  "ma_pb" TEXT,
  "so_can" NUMERIC(18,4),
  "da_nhan" NUMERIC(18,4),
  "muc_luong" NUMERIC(18,4),
  "han_nop" DATE,
  "trang_thai" TEXT,
  "nguoi_de_xuat" TEXT,
  "ly_do" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "ung_vien" (
  "ma_uv" TEXT PRIMARY KEY,
  "ho_ten" TEXT,
  "ma_yc" TEXT,
  "dien_thoai" TEXT,
  "ngay_nop" DATE,
  "nguon" TEXT,
  "tinh_trang" TEXT,
  "ngay_pv" DATE,
  "ket_qua" TEXT,
  "viec_tiep" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "dm_ky_hieu_cong" (
  "ky_hieu" TEXT PRIMARY KEY,
  "y_nghia" TEXT,
  "tinh_cong" TEXT,
  "loai" TEXT
);
CREATE TABLE "viec_dinh_ky" (
  "ma_viec" TEXT PRIMARY KEY,
  "ten_viec" TEXT,
  "ngay_trong_thang" TEXT,
  "phu_trach" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "tang_ca" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ma_nv" TEXT,
  "d01" NUMERIC(6,2),
  "d02" NUMERIC(6,2),
  "d03" NUMERIC(6,2),
  "d04" NUMERIC(6,2),
  "d05" NUMERIC(6,2),
  "d06" NUMERIC(6,2),
  "d07" NUMERIC(6,2),
  "d08" NUMERIC(6,2),
  "d09" NUMERIC(6,2),
  "d10" NUMERIC(6,2),
  "d11" NUMERIC(6,2),
  "d12" NUMERIC(6,2),
  "d13" NUMERIC(6,2),
  "d14" NUMERIC(6,2),
  "d15" NUMERIC(6,2),
  "d16" NUMERIC(6,2),
  "d17" NUMERIC(6,2),
  "d18" NUMERIC(6,2),
  "d19" NUMERIC(6,2),
  "d20" NUMERIC(6,2),
  "d21" NUMERIC(6,2),
  "d22" NUMERIC(6,2),
  "d23" NUMERIC(6,2),
  "d24" NUMERIC(6,2),
  "d25" NUMERIC(6,2),
  "d26" NUMERIC(6,2),
  "d27" NUMERIC(6,2),
  "d28" NUMERIC(6,2),
  "d29" NUMERIC(6,2),
  "d30" NUMERIC(6,2),
  "d31" NUMERIC(6,2)
);
CREATE TABLE "hop_dong" (
  "so_hd" TEXT PRIMARY KEY,
  "ma_nv" TEXT,
  "loai_hd" TEXT,
  "ngay_ky" DATE,
  "hieu_luc" DATE,
  "het_han" DATE,
  "luong_hd" NUMERIC(18,4),
  "tinh_trang" TEXT,
  "link_ban_ky" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "co_cau_luong" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ma_nv" TEXT,
  "luong_bh" NUMERIC(18,4),
  "luong_cb" NUMERIC(18,4),
  "ht_chuyen_can" NUMERIC(18,4),
  "ht_di_lai" NUMERIC(18,4),
  "ht_nha_o" NUMERIC(18,4),
  "ht_dien_thoai" NUMERIC(18,4),
  "thuong_hq" NUMERIC(18,4),
  "nguoi_pt" NUMERIC(18,4),
  "ghi_chu" TEXT,
  "cach_tinh" TEXT,
  "gia_ot_thuong" NUMERIC(18,4),
  "gia_ot_cn" NUMERIC(18,4),
  "gia_ot_le" NUMERIC(18,4),
  "gia_ot_dem" NUMERIC(18,4),
  "ty_le_bh" NUMERIC(18,4),
  "cc_kieu" TEXT
);
CREATE TABLE "bang_luong" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ma_nv" TEXT,
  "cong_chuan" NUMERIC(18,4),
  "cong_thuc_te" NUMERIC(18,4),
  "cong_chinh_thuc" NUMERIC(18,4),
  "cong_thu_viec" NUMERIC(18,4),
  "cong_ngung_viec" NUMERIC(18,4),
  "phep" NUMERIC(18,4),
  "nghi_le" NUMERIC(18,4),
  "ot_ngay_thuong" NUMERIC(18,4),
  "ot_chu_nhat" NUMERIC(18,4),
  "ot_dem" NUMERIC(18,4),
  "ot_le" NUMERIC(18,4),
  "luong_ngay_cong" NUMERIC(18,4),
  "tien_lam_them" NUMERIC(18,4),
  "an_ca" NUMERIC(18,4),
  "tong_thu_nhap" NUMERIC(18,4),
  "bh_nld" NUMERIC(18,4),
  "kpcd" NUMERIC(18,4),
  "thue_tncn" NUMERIC(18,4),
  "tam_ung" NUMERIC(18,4),
  "truy_thu" NUMERIC(18,4),
  "truy_linh" NUMERIC(18,4),
  "thuc_linh" NUMERIC(18,4),
  "trang_thai" TEXT,
  "nguon" TEXT,
  "thuong_htsx" NUMERIC(18,4),
  "tn_tinh_thue" NUMERIC(18,4),
  "nguoi_pt" NUMERIC(18,4)
);
CREATE TABLE "tham_so_luong" (
  "khoa" TEXT PRIMARY KEY,
  "gia_tri" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "nguoi_dung" (
  "email" TEXT,
  "ho_ten" TEXT,
  "phong" TEXT,
  "vai_tro" TEXT,
  "kho" TEXT,
  "ma_nv" TEXT
);
CREATE TABLE "phan_quyen" (
  "email" TEXT,
  "ho_ten" TEXT,
  "kt" TEXT,
  "mua" TEXT,
  "kho" TEXT,
  "sx" TEXT,
  "ns" TEXT,
  "luong" TEXT,
  "ghi_chu" TEXT,
  "ma_nv" TEXT,
  "kd" TEXT,
  "gia_mua" TEXT,
  "gia_ban" TEXT,
  "qc" TEXT
);
CREATE TABLE "cau_hinh" (
  "khoa" TEXT PRIMARY KEY,
  "gia_tri" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "bao_cao" (
  "id" TEXT PRIMARY KEY,
  "phan_he" TEXT,
  "ten" TEXT,
  "cau_hinh" TEXT,
  "nguoi_tao" TEXT,
  "luc" TEXT,
  "chia_se" TEXT
);
CREATE TABLE "duyet" (
  "id" TEXT PRIMARY KEY,
  "loai" TEXT,
  "doi_tuong" TEXT,
  "tieu_de" TEXT,
  "trang_thai" TEXT,
  "nguoi_gui" TEXT,
  "ma_nv_gui" TEXT,
  "ma_pb" TEXT,
  "luc_gui" TEXT,
  "tp_duyet" TEXT,
  "tp_luc" TEXT,
  "gd_duyet" TEXT,
  "gd_luc" TEXT,
  "y_kien" TEXT,
  "tra_lai_cho" TEXT,
  "tra_lai_buoc" TEXT,
  "noi_dung" TEXT
);
CREATE TABLE "nhiem_vu" (
  "id" TEXT PRIMARY KEY,
  "tieu_de" TEXT,
  "noi_dung" TEXT,
  "nguoi_giao" TEXT,
  "ma_nv_giao" TEXT,
  "ma_nv_nhan" TEXT,
  "ten_nhan" TEXT,
  "han" TEXT,
  "muc_do" TEXT,
  "trang_thai" TEXT,
  "ngay_giao" DATE,
  "ngay_xong" DATE,
  "y_kien" TEXT,
  "ghi_chu" TEXT,
  "cha" TEXT,
  "theo_doi" TEXT
);
CREATE TABLE "qc_kiem" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "so_po" TEXT,
  "ma_hang" TEXT,
  "ma_doi_tac" TEXT,
  "nhom" TEXT,
  "sl_giao" NUMERIC(18,4),
  "sl_mau" NUMERIC(18,4),
  "sl_loi" NUMERIC(18,4),
  "ket_qua" TEXT,
  "xu_ly" TEXT,
  "chi_tiet" TEXT,
  "nguoi_kiem" TEXT,
  "id_phieu" TEXT,
  "ghi_chu" TEXT,
  "so_lo" TEXT,
  "nsx" TEXT,
  "hsd" DATE,
  "xuat_xu" TEXT,
  "coa" TEXT,
  "msds" TEXT,
  "shelf_pct" TEXT,
  "nguoi_pt" NUMERIC(18,4),
  "han_xl" TEXT,
  "huong_xl" TEXT,
  "ly_do_xl" TEXT,
  "nguoi_xl" TEXT,
  "ngay_xl" DATE,
  "sl_xl" NUMERIC(18,4),
  "sua_cho" TEXT,
  "sua_nguoi" TEXT,
  "sua_ngay" DATE,
  "sua_ly_do" TEXT,
  "lich_su" TEXT,
  "lan_giao" TEXT
);
CREATE TABLE "qc_chi_tieu" (
  "id" TEXT PRIMARY KEY,
  "nhom" TEXT,
  "ten_chi_tieu" TEXT,
  "yeu_cau" TEXT,
  "kieu" TEXT,
  "min" TEXT,
  "max" TEXT,
  "don_vi" TEXT,
  "thu_tu" NUMERIC(18,4),
  "ghi_chu" TEXT
);
CREATE TABLE "du_an" (
  "ma_da" TEXT PRIMARY KEY,
  "ten_da" TEXT,
  "ma_kh" TEXT,
  "so_don" TEXT,
  "ngay_nhan" DATE,
  "han_giao" TEXT,
  "uu_tien" TEXT,
  "ma_nv_pt" TEXT,
  "ten_pt" TEXT,
  "trang_thai" TEXT,
  "po_lien_quan" TEXT,
  "ngay_xong" DATE,
  "nguoi_tao" TEXT,
  "ghi_chu" TEXT,
  "nhat_ky" TEXT
);
CREATE TABLE "da_dong" (
  "id" TEXT PRIMARY KEY,
  "ma_da" TEXT,
  "ma_hang_tp" TEXT,
  "sl" NUMERIC(18,4),
  "ma_lsx" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "da_moc" (
  "id" TEXT PRIMARY KEY,
  "ma_da" TEXT,
  "ma_cd" TEXT,
  "ma_nv_pt" TEXT,
  "ten_pt" TEXT,
  "han" TEXT,
  "trang_thai" TEXT,
  "ngay_xong" DATE,
  "ma_nhiem_vu" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "da_4m" (
  "id" TEXT PRIMARY KEY,
  "ma_da" TEXT,
  "nhom_m" TEXT,
  "van_de" TEXT,
  "muc_do" TEXT,
  "nguyen_nhan" TEXT,
  "bien_phap" TEXT,
  "ma_nv_pt" TEXT,
  "ten_pt" TEXT,
  "han" TEXT,
  "trang_thai" TEXT,
  "ngay_tao" DATE,
  "nguoi_tao" TEXT,
  "ngay_xong" DATE,
  "ma_nhiem_vu" TEXT,
  "ma_cd" TEXT
);
CREATE TABLE "dm_cong_doan_da" (
  "ma_cd" TEXT PRIMARY KEY,
  "ten_cd" TEXT,
  "thu_tu" NUMERIC(18,4),
  "bo_phan" TEXT,
  "so_ngay_chuan" TEXT,
  "tu_dong" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "dm_thiet_bi" (
  "ma_tb" TEXT PRIMARY KEY,
  "ten_tb" TEXT,
  "loai" TEXT,
  "cong_suat" NUMERIC(18,4),
  "dvt_cs" TEXT,
  "trang_thai" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "lsx_tp" (
  "id" TEXT PRIMARY KEY,
  "ma_lsx" TEXT,
  "ma_hang_tp" TEXT,
  "ma_tp_sx" TEXT,
  "ten_tp" TEXT,
  "quy_cach" TEXT,
  "can_thung" TEXT,
  "lit_can" TEXT,
  "sl_thung_kh" NUMERIC(18,4),
  "sl_can_kh" NUMERIC(18,4),
  "giao_tp" TEXT
);
CREATE TABLE "sx_san_luong" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "ma_lsx" TEXT,
  "ma_hang_tp" TEXT,
  "cong_doan" NUMERIC(18,4),
  "may" TEXT,
  "to_sx" TEXT,
  "so_nguoi" TEXT,
  "tu_gio" TEXT,
  "den_gio" TEXT,
  "sl_thung" NUMERIC(18,4),
  "sl_can" NUMERIC(18,4),
  "lit" TEXT,
  "dau_voi_lit" TEXT,
  "khong_dat" TEXT,
  "ghi_chu" TEXT,
  "nguoi_nhap" TEXT,
  "nguon" TEXT
);
CREATE TABLE "sx_btp" (
  "ma_btp" TEXT PRIMARY KEY,
  "ten_btp" TEXT,
  "huong" TEXT,
  "khach" TEXT,
  "cap_nhat" TEXT,
  "ten_sheet" TEXT,
  "ghi_chu" TEXT,
  "mau_dd" TEXT
);
CREATE TABLE "sx_cong_thuc" (
  "id" TEXT PRIMARY KEY,
  "ma_btp" TEXT,
  "stt" TEXT,
  "ma_hc" TEXT,
  "ten_goi" TEXT,
  "ty_le" NUMERIC(18,4),
  "ghi_chu" TEXT
);
CREATE TABLE "sx_yeu_cau" (
  "id" TEXT PRIMARY KEY,
  "nha_may" TEXT,
  "ngay" DATE,
  "so_yc" TEXT,
  "khach" TEXT,
  "ma_hang_tp" TEXT,
  "sl_thung" NUMERIC(18,4),
  "sl_can" NUMERIC(18,4),
  "ngay_giao" DATE,
  "trang_thai" TEXT,
  "ghi_chu" TEXT,
  "nguon" TEXT
);
CREATE TABLE "pl_bon" (
  "id" TEXT PRIMARY KEY,
  "so_don" TEXT,
  "id_dong" TEXT,
  "ma_hang" TEXT,
  "ma_lsx" TEXT,
  "sl_thung" NUMERIC(18,4),
  "ngay" DATE,
  "nguoi" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "qc_sx" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "khung_gio" TEXT,
  "loai" TEXT,
  "chuyen" TEXT,
  "to_sx" TEXT,
  "ma_lsx" TEXT,
  "ma_hang" TEXT,
  "sl_mau" NUMERIC(18,4),
  "sl_loi" NUMERIC(18,4),
  "kq_5s" TEXT,
  "kq_mau" TEXT,
  "kq_huong" TEXT,
  "kq_khoi_luong" TEXT,
  "kq_quy_cach" TEXT,
  "kq_vat_tu" TEXT,
  "kl_min" TEXT,
  "kl_max" TEXT,
  "dau_voi_l" TEXT,
  "ket_qua" TEXT,
  "nguoi_kiem" TEXT,
  "ghi_chu" TEXT,
  "lan_kiem" TEXT
);
CREATE TABLE "qc_loi" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "cong_doan" NUMERIC(18,4),
  "to_sx" TEXT,
  "ma_lsx" TEXT,
  "ma_hang" TEXT,
  "loai_loi" TEXT,
  "sl_kiem" NUMERIC(18,4),
  "sl_loi" NUMERIC(18,4),
  "nguoi_ghi" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "qc_van_de" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "loai" TEXT,
  "nguon" TEXT,
  "ma_hang" TEXT,
  "ma_lsx" TEXT,
  "so_lo" TEXT,
  "ma_doi_tac" TEXT,
  "sl" NUMERIC(18,4),
  "mo_ta_5w1h" TEXT,
  "nguyen_nhan_4m" TEXT,
  "nguyen_nhan_goc" TEXT,
  "xu_ly" TEXT,
  "khac_phuc" TEXT,
  "phong_ngua" TEXT,
  "han" TEXT,
  "nguoi_pt" NUMERIC(18,4),
  "trang_thai" TEXT,
  "nguoi_lap" TEXT,
  "nguoi_duyet" TEXT,
  "ngay_duyet" DATE,
  "id_kiem" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "qc_luu_kho" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "loai" TEXT,
  "ma_hang" TEXT,
  "so_lo" TEXT,
  "kho" TEXT,
  "ton" TEXT,
  "ngay_nhap" DATE,
  "tinh_trang" TEXT,
  "ket_qua" TEXT,
  "han_kiem_lai" TEXT,
  "nguoi_kiem" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "qc_ke_hoach" (
  "id" TEXT PRIMARY KEY,
  "thang" TEXT,
  "hang_muc" TEXT,
  "noi_dung" TEXT,
  "nguoi_pt" NUMERIC(18,4),
  "han" TEXT,
  "trang_thai" TEXT,
  "ket_qua" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "qc_nang_luc" (
  "id" TEXT PRIMARY KEY,
  "nhan_vien" TEXT,
  "hang_muc" TEXT,
  "cap" TEXT,
  "ngay_danh_gia" DATE,
  "nguoi_danh_gia" TEXT,
  "ghi_chu" TEXT
);
CREATE TABLE "vi_tri" (
  "ma_vt" TEXT PRIMARY KEY,
  "ma_pb" TEXT,
  "ten_vt" TEXT,
  "ma_nv" TEXT,
  "thu_tu" NUMERIC(18,4),
  "ghi_chu" TEXT
);
CREATE TABLE "sx_kh_ngay" (
  "id" TEXT PRIMARY KEY,
  "ngay" DATE,
  "nha_may" TEXT,
  "ma_hang" TEXT,
  "loai" TEXT,
  "sl" NUMERIC(18,4),
  "ngay_goc" DATE,
  "ghi_chu" TEXT,
  "nguoi" TEXT,
  "luc" TEXT,
  "lich_su" TEXT
);
CREATE TABLE "sx_tp_btp" (
  "ma_hang_tp" TEXT PRIMARY KEY,
  "ma_btp" TEXT,
  "nguon" TEXT
);
CREATE TABLE "kt_cong_no" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "loai" TEXT,
  "tk" TEXT,
  "ma_doi_tuong" TEXT,
  "ten_doi_tuong" TEXT,
  "no_dau" TEXT,
  "co_dau" TEXT,
  "ps_no" TEXT,
  "ps_co" TEXT,
  "no_cuoi" TEXT,
  "co_cuoi" TEXT,
  "tu_ngay" DATE,
  "den_ngay" DATE,
  "lan_tai" TEXT
);
CREATE TABLE "kt_nkc" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ngay_ht" DATE,
  "ngay_ct" DATE,
  "so_ct" TEXT,
  "dien_giai" TEXT,
  "tk_no" TEXT,
  "tk_co" TEXT,
  "so_tien" NUMERIC(18,4),
  "ma_doi_tuong" TEXT,
  "ten_doi_tuong" TEXT,
  "ma_hang" TEXT,
  "sl" NUMERIC(18,4),
  "ma_kho" TEXT,
  "lan_tai" TEXT,
  "dg_chung" TEXT,
  "ma_kmcp" TEXT,
  "ten_kmcp" TEXT,
  "ma_nv" TEXT
);
CREATE TABLE "kt_nxt" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ma_kho" TEXT,
  "ma_hang" TEXT,
  "ten_hang" TEXT,
  "dvt" TEXT,
  "sl_dau" NUMERIC(18,4),
  "gt_dau" TEXT,
  "sl_nhap" NUMERIC(18,4),
  "gt_nhap" TEXT,
  "sl_xuat" NUMERIC(18,4),
  "gt_xuat" TEXT,
  "sl_cuoi" NUMERIC(18,4),
  "gt_cuoi" TEXT,
  "lan_tai" TEXT
);
CREATE TABLE "kt_nkc_ct" (
  "so_ct" TEXT PRIMARY KEY,
  "ky" TEXT,
  "ngay_ht" DATE,
  "hash" TEXT,
  "so_dong" TEXT,
  "tong_no" TEXT,
  "lan_tai" TEXT
);
CREATE TABLE "kt_nkc_th" (
  "id" TEXT PRIMARY KEY,
  "ky" TEXT,
  "tk_no" TEXT,
  "tk_co" TEXT,
  "ma_doi_tuong" TEXT,
  "ten_doi_tuong" TEXT,
  "ma_kmcp" TEXT,
  "ten_kmcp" TEXT,
  "so_tien" NUMERIC(18,4),
  "so_dong" TEXT
);

-- Khoá ngoại: chạy sau khi đã sửa hết lỗi "không có trong" ở báo cáo chuẩn dữ liệu
