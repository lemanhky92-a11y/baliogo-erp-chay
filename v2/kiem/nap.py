"""Chép bản sao dữ liệu thật từ erp-baliogo.com (chỉ đọc, qua khoá Trợ lý) vào Postgres cục bộ để chạy bộ kiểm.
Dữ liệu chỉ nằm trong CSDL cục bộ, KHÔNG ghi ra file trong repo (repo công khai).
Dùng: Chat_bot_key=... python3 v2/kiem/nap.py "postgres://postgres@localhost:5433/kiem?host=/tmp/pg"
"""
import json, os, sys, urllib.request, subprocess, io, csv
K = os.environ['Chat_bot_key']
DB = sys.argv[1]
# Bảng không cần cho bộ kiểm (lương, hồ sơ cá nhân, nhật ký lớn): không chép
BO = {'kt_nkc', 'kt_nkc_ct', 'kt_nkc_th', 'zalo_cn_tin', 'zalo_cn_phien', 'nghi_phep', 'nhat_ky', 'bang_luong', 'co_cau_luong', 'duyet_luong', 'cham_cong', 'tang_ca', 'ho_so_giay_to', 'hop_dong', 'nguoi_dung_pin'}
# Bảng chỉ tạo khung cột, không chép dòng (bộ kiểm tự tạo dữ liệu thử): đơn từ
RONG = {'nghi_phep'}

def B(b):
    r = urllib.request.Request('https://erp-baliogo.com/chat/api/bot-bang', data=json.dumps(b).encode(),
                               headers={'x-erp-token': 'BOT:' + K, 'content-type': 'application/json'})
    return json.load(urllib.request.urlopen(r, timeout=180))

def psql(sql, data=None):
    p = subprocess.run(['psql', DB, '-q', '-v', 'ON_ERROR_STOP=1', '-c', sql], input=data, capture_output=True, text=True)
    if p.returncode: raise SystemExit(p.stderr)

tong = 0
for t in B({})['bang']:
    if t in BO and t not in RONG: continue
    d = B({'bang': t, 'gioi_han': 1})
    if 'cot' not in d: print('bỏ qua', t, d.get('loi') or d); continue
    cot = d['cot']; ds = []
    # bảng nhỏ giữ đúng thứ tự dòng như bản thật (máy chủ có chỗ lấy "dòng đầu tiên", vd cấp PIN theo người dùng đầu)
    ds = [] if t in RONG else B({'bang': t, 'gioi_han': 2000})['ds']
    if len(ds) == 2000:
        ds = []
        while True:
            p = B({'bang': t, 'gioi_han': 2000, 'bo_qua': len(ds), 'sx': cot[0]})['ds']
            ds += p
            if len(p) < 2000: break
    psql(f'drop table if exists "{t}"; create table "{t}" (' + ','.join(f'"{c}" text' for c in cot) + ')')
    if ds:
        f = io.StringIO(); w = csv.writer(f)
        for r in ds: w.writerow(['\\N' if r[c] is None else r[c] for c in cot])
        psql(f'\\copy "{t}" from stdin with (format csv, null \'\\N\')', f.getvalue())
    tong += len(ds); print(t, len(ds), flush=True)
print('Xong', tong, 'dòng')
