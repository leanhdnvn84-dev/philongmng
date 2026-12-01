# Bộ kiểm thử của đợt rà soát 12/2026

Chạy trên máy có Node 18+ và Playwright (Chromium). Đường dẫn mã nguồn được ghi cứng là `/home/user/philongmng`. Nếu đặt repo ở chỗ khác, sửa trong `gasmock.js`, `harness.js` và `static.py`.

| Tệp | Việc làm | Lệnh |
|---|---|---|
| gasmock.js, boot.js | Giả lập dịch vụ Apps Script, chạy Code.gs thật trong Node, tạo dữ liệu mẫu và 5 vai trò | (thư viện) |
| sec-test.js | 30 kiểm tra bảo mật, phân quyền và nghiệp vụ phía máy chủ | `node sec-test.js` |
| sec-test2.js | Vai trò tự tạo; ROLE-USER không gắn mã nhân viên | `node sec-test2.js` |
| harness.js, e2e-smoke.js | Index.html thật trên Chromium nối với Code.gs giả lập; mở 34 màn hình, gài XSS, chụp ảnh | `npm i jspdf@2.5.1 html2canvas@1.4.1 --prefix libs` rồi `node e2e-smoke.js shots 390x844` |
| ffc-test.js | 12 payload XSS vào bộ lọc Soạn tự do | `python3 static.py` trước để sinh client.js, sau đó `node ffc-test.js` |
| static.py | Cú pháp, hàm trùng hoặc thừa, id trùng, thống kê CSS | `python3 static.py` |
| *.out.txt, next-build.log, npm-audit.json | Kết quả của lần chạy ngày 01/12/2026 | — |

Sau khi sửa lỗi, chạy lại các bài trên. Mọi dòng `⚠ LỖI` phải chuyển thành `✓ OK`.

Lưu ý: bộ giả lập chạy hoàn toàn trên máy, **không** kết nối tới Google hay Supabase thật.
