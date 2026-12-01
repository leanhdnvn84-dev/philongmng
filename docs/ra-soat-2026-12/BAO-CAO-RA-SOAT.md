# Báo cáo tổng rà soát hệ thống — PHI LONG HR

- Ngày rà soát: 01/12/2026. Nhánh: `claude/read-attached-file-u4w9j5`, commit `65ee320`.
- Giai đoạn này chỉ rà soát và lập báo cáo. **Không sửa mã nguồn ứng dụng.** Báo cáo không chép bất kỳ khóa bí mật hay mật khẩu nào.
- Bảng tổng hợp ở mục 4 cũng có bản Excel: `bang-tong-hop-van-de.xlsx` (lọc được theo mức độ và trạng thái).
- Bộ kiểm thử và kết quả để kiểm thử lại sau khi sửa: thư mục `kiem-thu/`.

## 1. Kết luận nhanh

| Mức | Số vấn đề | Ý nghĩa |
|---|---|---|
| P0 | 1 | Khóa quản trị Supabase thật nằm trong repo. Cần thu hồi ngay. |
| P1 | 13 | Lộ dữ liệu cá nhân, sai quyền ở máy chủ, có thể mất dữ liệu khi ghi đồng thời, nhiều chức năng chính mới là khung |
| P2 | 20 | Lỗi quy trình nghiệp vụ, leo quyền ROLE-IT, chưa có sao lưu, chưa có CI/CD, thư viện có lỗ hổng |
| P3 | 20 | Giao diện điện thoại, chính sách mật khẩu, hiệu suất đọc Sheet, tài liệu |
| P4 | 4 | Dọn mã, chuẩn hóa CSS, khả năng tiếp cận, hạn mức nền tảng |
| **Tổng** | **58** | 36 đã kiểm thử thực tế, 20 chỉ kiểm tra mã nguồn, 2 chưa xác minh được |

Những phần đã kiểm thử và **đạt**:
- API từ chối khi không có token hoặc token giả. Token hết hiệu lực ngay sau khi đăng xuất.
- Cấp bảo mật hoạt động đúng. Chỉ xem không nhận CCCD và lương. Quản lý nhận CCCD nhưng không nhận lương.
- ROLE-IT không gán được vai trò Quản trị và không sửa được ma trận quyền.
- Cả 34 màn hình mở được, không có lỗi console hay lỗi mạng. Khổ 1600px không bị tràn ngang.
- Dữ liệu chứa mã XSS hiển thị như chữ thường, không bị thực thi.
- Bộ lọc HTML của "Soạn tự do" chặn được 12/12 mẫu tấn công.
- Cú pháp `Code.gs` và JS phía trình duyệt hợp lệ. Không trùng `id`.
- Dự án Next.js build thành công.

## 2. Phạm vi và sơ đồ hệ thống

Repo đang chứa **hai dự án không liên quan đến nhau**:

```
philongmng/
├── (gốc) Dự án Next.js "Phi Long Building Management"   ← mẫu khởi tạo, chỉ có API buildings
│   ├── src/app/api/buildings/*  ──(service role)──►  Supabase PostgreSQL (src/db/schema.sql)
│   ├── .env.local.example  ⚠ chứa khóa thật
│   └── Dockerfile, docker-compose.yml, README.md (mô tả Next.js)
├── Code.gs, index.html          ← bản R73 CŨ của HR (84 KB / 337 KB), không còn dùng
└── versions/R73-lich-su/        ← PHI LONG HR đang phát triển
    ├── Code.gs   (3.414 dòng, 174 hàm, 52 hàm gọi được từ trình duyệt)
    ├── Index.html (4.476 dòng, 1,15 MB: HTML + 20 khối CSS + 591 hàm JS)
    ├── web/index.html  (trang bọc: iframe tới URL /exec của Apps Script)
    ├── R73-lich-su.zip (bản sao cũ ngày 03/10), tai-lieu/ (CSV mẫu, logo, phân tích pháp lý)
```

Luồng hoạt động của PHI LONG HR:

```
Trình duyệt (Index.html) ──google.script.run + _sessionToken──► Code.gs (Web App, chạy với quyền chủ script)
   │ sessionStorage/localStorage: token                        │ requireAuth_/requirePermission_ (PHAN_QUYEN)
   │ cdnjs: html2canvas, jsPDF (tải khi cần)                   │ Phiên: Script Properties · Cache: CacheService
   ▼                                                           ▼
Giao diện 10 phân hệ                         Google Sheets (1 bảng tính): DM_NHAN_VIEN, PHIEU_BIEU_MAU,
(Tổng quan, Nhân sự, Hồ sơ, Chấm công,       CC_*, TUYEN_DUNG_*, NGUOI_DUNG, VAI_TRO, PHAN_QUYEN, NHAT_KY_*
 Tuyển dụng, Biểu mẫu, Báo cáo, Danh mục,    Google Drive: ảnh nhân viên, PDF/HTML văn bản · MailApp: email nhắc
 Hệ thống)                                   Trigger: nhắc hạn biểu mẫu, lưu trữ nhật ký hằng tháng
```

Danh sách chức năng, gồm cả phần ẩn và phần chưa xong:
- **Đã có:** đăng nhập/phiên/ghi nhớ, quản lý tài khoản–vai trò–phân quyền–nhật ký, danh sách và hồ sơ nhân viên, nhập/xuất Excel, văn bản nhân sự (quyết định, hợp đồng, cấp số), lịch sử công việc và đề xuất điều chuyển, đơn nghỉ phép (tạo, duyệt), tuyển dụng (nhu cầu, ứng viên, phỏng vấn, thư mời, tiếp nhận), biểu mẫu (289 mẫu, soạn tự do, bảng tính, in, PDF, Word, Excel, lưu Drive, nhắc hạn), sinh nhật.
- **Mới là khung:** Chấm công, Tăng ca, Ca làm việc, Bảng công tháng; 4 trang Báo cáo (nội dung giống hệt nhau); 5 trang Danh mục (giống nhau, chỉ đọc).
- **Chưa có:** xóa hoặc lưu trữ dữ liệu, sao lưu và phục hồi, phạm vi dữ liệu theo phòng ban, đăng ký tài khoản và khôi phục mật khẩu tự phục vụ (chỉ có quản trị reset).

## 3. Phương pháp và mức độ kiểm chứng

1. **Phân tích tĩnh** (`kiem-thu/static.py`):
   - Kiểm tra cú pháp bằng `node --check`.
   - Tìm hàm trùng lặp và hàm thừa, `id` trùng.
   - Thống kê CSS, nút thiếu `type`, ô nhập thiếu nhãn.
   - Đối chiếu 34 hàm máy chủ mà giao diện gọi với 52 hàm công khai.
   - Kiểm tra từng hàm công khai có chốt xác thực hay không.
2. **Kiểm thử tích hợp máy chủ.** Chạy **Code.gs thật** trong Node trên bộ giả lập dịch vụ Apps Script (`kiem-thu/gasmock.js`: Sheets, Drive, Properties, Cache, Lock, Mail). Bộ giả lập chỉ chạy trong máy kiểm tra, không chạm vào hệ thống thật. Tạo 5 vai trò, dữ liệu mẫu, rồi thử tấn công quyền:
   - `sec-test.js`: 30 kiểm tra.
   - `sec-test2.js`: kiểm tra vai trò tự tạo và tài khoản không gắn mã nhân viên.
3. **Kiểm thử E2E** (`harness.js`, `e2e-smoke.js`). Index.html thật chạy trên Chromium, nối `google.script.run` tới Code.gs giả lập. Đăng nhập, đổi mật khẩu bắt buộc, mở cả 34 màn hình ở khổ 1600×900 và 390×844. Dữ liệu được gài mã XSS, đồng thời theo dõi lỗi console và lỗi mạng.
4. **Kiểm thử bộ lọc HTML** (`ffc-test.js`): 12 mẫu XSS kinh điển.
5. **Dự án Next.js:** `npm ci`, `next build`, `npm audit`.

Cột "Trạng thái kiểm tra" có 3 giá trị:
- **Đã kiểm thử thực tế:** chạy được và có kết quả lưu trong `kiem-thu/`.
- **Chỉ kiểm tra mã nguồn:** suy ra từ đọc mã, chưa tái hiện được, ví dụ lỗi tranh chấp ghi đồng thời.
- **Chưa xác minh:** cần quyền hoặc thông tin ngoài repo.

## 4. Bảng tổng hợp vấn đề (sắp theo mức độ và thứ tự ưu tiên)

| STT | Mã vấn đề | Phân hệ | Chức năng | Tên tập tin | Vị trí dòng code | Hiện trạng | Nội dung lỗi | Nguyên nhân | Bằng chứng phát hiện | Mức độ nghiêm trọng | Mức độ ảnh hưởng | Phương án xử lý | Thứ tự ưu tiên | Trạng thái kiểm tra | Trạng thái xử lý | Kết quả kiểm thử lại | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | SEC-01 | Hạ tầng / Next.js | Cấu hình môi trường | .env.local.example | 3 | Đang có trong repo và lịch sử git từ commit 5a5abfd (19/09/2026) | Tệp mẫu chứa khóa SUPABASE_SERVICE_ROLE_KEY thật (JWT vai trò service_role, hạn đến năm 2105) và mật khẩu admin mặc định. | Dùng tệp .example chứa giá trị thật thay vì giá trị giả. | Đọc tệp: biến SUPABASE_SERVICE_ROLE_KEY có giá trị dạng JWT, phần payload ghi role=service_role (không chép giá trị vào báo cáo). | P0 | Ai đọc được repo có toàn quyền cơ sở dữ liệu Supabase (bỏ qua RLS): đọc/sửa/xóa mọi bảng. | Thu hồi (rotate) khóa service_role và JWT secret trên Supabase ngay; thay tệp bằng giá trị giả; xóa khỏi lịch sử git (git filter-repo) nếu repo từng công khai; bật secret scanning. | 1 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại | Không thử dùng khóa để kết nối (ngoài phạm vi cho phép). |
| 2 | DB-01 | Dữ liệu | Ghi dòng mới không khóa | versions/R73-lich-su/Code.gs | 1694-1700; 1911-1968; 2311-2329; 2566-2598 | Đang hoạt động | saveFormRequest, saveTransferProposal, ghi lịch sử nâng lương dùng getLastRow()+1 rồi setValues mà KHÔNG có LockService → 2 người lưu cùng lúc ghi đè cùng một dòng. | Thiếu khóa (các hàm khác như writeEmployee_, saveLeaveRequest đã có). | Đọc mã (giả lập chạy đơn luồng nên không tái hiện được). | P1 | Mất phiếu/lịch sử công việc âm thầm. | Bọc bằng LockService hoặc dùng appendRow (nguyên tử). | 2 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 3 | SEC-02 | Next.js | API /api/buildings | src/app/api/buildings/route.ts; src/app/api/buildings/[id]/route.ts; src/lib/supabase.ts | 5-60; 5-90; 10 | Mã nguồn build được | API GET/POST/PUT/DELETE tòa nhà không kiểm tra đăng nhập/phân quyền, chạy bằng supabaseAdmin (service role); POST/PUT nhận nguyên body (mass assignment). | Thiếu middleware xác thực; dùng service role cho mọi request. | Đọc mã: không có kiểm tra session; supabaseAdmin bỏ qua RLS. | P1 | Nếu triển khai: bất kỳ ai cũng thêm/sửa/xóa dữ liệu tòa nhà. | Nếu còn dùng dự án: xác thực bằng Supabase Auth, dùng client theo người dùng + RLS, kiểm tra/lọc trường đầu vào. Nếu không dùng: tách/xóa dự án khỏi repo. | 2 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại | Không rõ dự án có đang chạy hay không (không có thông tin triển khai). |
| 4 | SEC-05 | Toàn hệ thống / Google Sheets | Ghi dữ liệu người dùng nhập | versions/R73-lich-su/Code.gs | 1694-1700; 2191-2237; 2311-2329; 2729 | Đang hoạt động | Chèn công thức (formula injection): chuỗi bắt đầu "=" (vd. =IMPORTXML(...), =HYPERLINK(...)) trong tiêu đề phiếu, lý do nghỉ, đề xuất điều chuyển… được ghi thành CÔNG THỨC trên Sheet. | setValues ghi thẳng chuỗi; chỉ Tuyển dụng (recruitText_) và Sổ lao động có chặn; hồ sơ nhân viên chỉ chặn "=" (bỏ sót + - @). | sec-test.js SEC-FORMULA-FORM và SEC-FORMULA-LEAVE: ô PHIEU_BIEU_MAU/CC_NGHI_PHEP nhận =HYPERLINK(...)/=IMPORTXML("https://evil..."). | P1 | Dữ liệu bị gửi ra ngoài khi người quản trị mở Sheet; sai lệch dữ liệu hiển thị. | Một hàm chung safeCell_() thêm dấu nháy đơn cho chuỗi bắt đầu = + - @ (trừ số), áp cho mọi lệnh ghi; hoặc setNumberFormat("@") trước khi ghi. | 2 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 5 | SEC-03 | Nhân sự / Sinh nhật | Ảnh nhân viên (getEmployeePhotoData) | versions/R73-lich-su/Code.gs | 2052-2066 | Đang hoạt động | Mọi tài khoản đã đăng nhập (kể cả Chỉ xem) đọc được BẤT KỲ tệp ảnh nào trong Drive của chủ script nếu biết ID tệp (vd. ảnh scan CCCD). | Chỉ requireAuth_; không kiểm tra ID ảnh có thuộc hồ sơ nhân viên mà người gọi được xem. | sec-test.js SEC-PHOTO-IDOR: ROLE-VIEW nhận data:image của tệp "scan-cccd-giam-doc.jpg" không gắn với nhân viên nào. | P1 | Rò rỉ dữ liệu cá nhân/ảnh nội bộ. | Chỉ trả ảnh khi ID trùng cột ANH_DAI_DIEN của nhân viên người gọi được xem (áp cùng bộ lọc getAppData). | 3 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 6 | SEC-04 | Nhân sự | Lưu ảnh đại diện (normalizeEmployeeImage_) | versions/R73-lich-su/Code.gs | 1535-1554 | Đang hoạt động | Khi lưu hồ sơ, ứng dụng tự chia sẻ "Bất kỳ ai có liên kết" cho tệp ảnh được nhập; người có quyền SỬA nhân sự nhập ID tệp ảnh bất kỳ của chủ script → tệp đó bị công khai. | setSharing(ANYONE_WITH_LINK) trên tệp do người dùng chỉ định. | sec-test.js SEC-PHOTO-PUBLIC: tệp bí mật chuyển sang ANYONE_WITH_LINK sau updateEmployee của Quản lý. | P1 | Ảnh cá nhân/ảnh nội bộ bị công khai trên Internet. | Không đổi quyền chia sẻ; lưu ảnh vào thư mục riêng của ứng dụng (upload qua server) và phục vụ qua getEmployeePhotoData đã kiểm quyền. | 3 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 7 | SEC-06 | Phân quyền | Lọc dữ liệu theo người dùng (getAppData) | versions/R73-lich-su/Code.gs | 2446-2453 | Đang hoạt động | Lọc "chỉ thấy dữ liệu của mình" chỉ áp cho mã vai trò đúng "ROLE-USER". Vai trò tự tạo (vd. Nhân viên văn phòng) thấy toàn bộ đơn nghỉ, chấm công, phiếu… của mọi người. | Mã vai trò bị viết cứng trong điều kiện lọc; không có thuộc tính "phạm vi dữ liệu" theo vai trò. | sec-test2.js: vai trò ROLE-NHAN-VIEN-VAN-PHONG gắn NV003 thấy đơn "Nghỉ ốm – Bệnh riêng tư" của NV001 và 3/3 nhân viên. | P1 | Lộ thông tin nghỉ ốm, chấm công, phiếu của người khác. | Thêm cột PHAM_VI_DU_LIEU cho VAI_TRO (Bản thân / Phòng ban / Toàn công ty) và lọc theo đó ở mọi API đọc/ghi. | 3 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 8 | SEC-07 | Phân quyền | Lọc dữ liệu ROLE-USER | versions/R73-lich-su/Code.gs | 2446 | Đang hoạt động | Tài khoản ROLE-USER không gắn mã nhân viên (dữ liệu cũ/sửa tay Sheet) KHÔNG bị lọc → thấy toàn bộ dữ liệu (mở khi thiếu điều kiện – fail-open). | Điều kiện "&& auth.employeeCode". | sec-test2.js: ROLE-USER bỏ trống MA_NHAN_VIEN thấy 3 nhân viên và mọi đơn nghỉ. | P1 | Lộ dữ liệu toàn công ty. | Đảo logic: ROLE-USER không có mã nhân viên thì trả rỗng (fail-closed). | 3 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 9 | SEC-08 | Chấm công – Nghỉ phép | Tạo đơn nghỉ (saveLeaveRequest) | versions/R73-lich-su/Code.gs | 2191-2237 | Đang hoạt động | Người sử dụng (ROLE-USER) tạo đơn nghỉ đứng tên nhân viên khác. | Không đối chiếu MA_NHAN_VIEN với nhân viên của tài khoản. | sec-test.js SEC-LEAVE-OTHER: user1 (NV001) tạo đơn cho NV003 thành công. | P1 | Giả mạo đơn nghỉ, sai chấm công/lương. | Với phạm vi "Bản thân" chỉ cho tạo đơn của chính mình. | 3 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 10 | SEC-09 | Biểu mẫu | Lưu PDF lên Drive (saveFormPdf) | versions/R73-lich-su/Code.gs | 2107-2134 | Đang hoạt động | Bất kỳ ai có quyền THÊM biểu mẫu ghi đè LINK_PDF của phiếu NGƯỜI KHÁC bằng tệp PDF tự dựng (chỉ kiểm tra 4 byte %PDF). | Không kiểm tra chủ phiếu/phạm vi; PDF do trình duyệt gửi lên. | sec-test.js SEC-FORMPDF-IDOR: user1 ghi PDF giả lên phiếu của manager1. | P1 | Hồ sơ lưu trữ pháp lý bị thay bằng văn bản giả. | Chỉ người lập/người duyệt/quản trị được lưu PDF; giữ lịch sử, không ghi đè link cũ. | 3 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 11 | BIZ-01 | Chấm công – Nghỉ phép | Duyệt đơn nghỉ | versions/R73-lich-su/Code.gs | 2239-2258 | Đang hoạt động | Quản lý tự duyệt đơn nghỉ của chính mình. | Không so người duyệt với người nghỉ. | sec-test.js BIZ-LEAVE-SELF. | P1 | Sai quy chế, gian lận ngày nghỉ. | Cấm tự duyệt; yêu cầu cấp trên/HR. | 4 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 12 | FUN-01 | Chấm công – Nghỉ phép | Chấm công, Tăng ca, Ca làm việc, Bảng công tháng | versions/R73-lich-su/Index.html | 2996 | Chưa hoàn thiện | Các nút "+ Chấm công", "Đăng ký tăng ca", "Thêm ca", "Lập bảng công", "Chốt tháng", "Xuất Excel" chỉ hiện khung chữ "Biểu mẫu chi tiết của tác vụ này được triển khai…"; máy chủ không có API ghi các sheet CC_CHAM_CONG/CC_TANG_CA/CC_CA_LAM_VIEC/CC_BANG_CONG_THANG. | Chức năng chưa phát triển. | Mã renderAttendanceProcessing; danh sách hàm Code.gs chỉ có saveLeaveRequest/updateLeaveRequestStatus cho nhóm này. | P1 | Không có chấm công → không có dữ liệu cho bảng lương/báo cáo chấm công. | Lập kế hoạch phát triển hoặc ẩn các nút chưa dùng. | 7 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 13 | FUN-02 | Báo cáo | 4 trang báo cáo | versions/R73-lich-su/Index.html | 1012 | Chưa hoàn thiện | "Báo cáo nhân sự", "biến động", "chấm công", "lương" hiển thị cùng một nội dung (4 thẻ số + biểu đồ theo phòng ban). | Một khung view duy nhất, không phân nhánh theo trang. | Ảnh anh/bao-cao-danh-muc.png (22–25 giống hệt nhau). | P1 | Người dùng tưởng có báo cáo lương/chấm công. | Xây từng báo cáo hoặc ẩn mục chưa có. | 7 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 14 | FUN-03 | Danh mục | 5 trang danh mục | versions/R73-lich-su/Index.html | 988 | Chưa hoàn thiện | "Phòng ban", "Chức vụ", "Chi nhánh – địa điểm", "Loại hợp đồng", "Chính sách phép" cùng hiển thị 2 danh sách Phòng ban + Chức vụ, chỉ đọc; không có API thêm/sửa danh mục. | Chưa phát triển. | Ảnh anh/bao-cao-danh-muc.png (26–30). | P1 | Phải sửa danh mục trực tiếp trên Sheet (dễ sai mã, phá liên kết). | Xây màn quản lý danh mục có kiểm tra ràng buộc. | 8 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 15 | BIZ-05 | Biểu mẫu | Phiếu của tôi (ROLE-USER) | versions/R73-lich-su/Code.gs | 2446-2453; 1981 | Đang hoạt động | Người sử dụng lập văn bản không gắn nhân viên → tải lại không thấy phiếu của chính mình, không mở được bản lưu Drive. | Lọc theo MA_NHAN_VIEN thay vì người lập (NGUOI_TAO). | sec-test.js BIZ-ROLEUSER-OWNFORM: thấy 0 phiếu. | P2 | Mất dấu văn bản đã soạn. | Cho phép thấy phiếu có NGUOI_TAO = chính mình. | 4 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 16 | SEC-10 | Biểu mẫu | Đổi trạng thái phiếu (updateFormRequestStatus) | versions/R73-lich-su/Code.gs | 2068-2104 | Đang hoạt động | Người có quyền THÊM hủy/trình phiếu của người khác; không khóa ghi (LockService). | Không kiểm tra NGUOI_TAO/phạm vi. | sec-test.js SEC-FORMSTATUS-IDOR: user1 hủy phiếu "Nháp" do manager1 lập. | P2 | Phá quy trình phiếu của người khác. | Kiểm tra người lập hoặc quyền DUYET; thêm lock. | 4 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 17 | SEC-11 | Biểu mẫu | Lập phiếu (saveFormRequest) | versions/R73-lich-su/Code.gs | 1911-1968 | Đang hoạt động | ROLE-USER lập phiếu gắn tên nhân viên khác (vd. quyết định giả cho NV003). | Không kiểm phạm vi MA_NHAN_VIEN. | sec-test.js SEC-FORM-OTHER. | P2 | Văn bản giả danh nhân viên khác. | Áp phạm vi dữ liệu như SEC-06. | 4 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 18 | SEC-12 | Nhân sự | API getEmployeeByKey | versions/R73-lich-su/Code.gs | 2474-2482 | Không còn được giao diện sử dụng | API thừa vẫn gọi được; bỏ qua lọc ROLE-USER → đọc hồ sơ (mức 0) của mọi nhân viên. | Mã cũ chưa xóa. | sec-test.js SEC-EMPKEY-IDOR: user1 đọc hồ sơ NV003; static: không có lời gọi từ Index.html. | P2 | Lộ thông tin cá nhân. | Xóa hàm (hoặc đổi tên có hậu tố _). | 4 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 19 | BIZ-02 | Chấm công – Nghỉ phép | Trạng thái đơn nghỉ | versions/R73-lich-su/Code.gs | 2239-2258 | Đang hoạt động | Không có máy trạng thái: đơn đã Từ chối/Đã hủy vẫn chuyển sang Đã duyệt; không lock khi ghi. | Chỉ kiểm giá trị đích hợp lệ. | sec-test.js BIZ-LEAVE-STATE. | P2 | Sai lịch sử duyệt. | Bảng chuyển trạng thái như biểu mẫu (Chờ duyệt→Đã duyệt/Từ chối; Chờ duyệt→Đã hủy). | 5 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 20 | BIZ-06 | Hồ sơ nhân sự | Cấp số quyết định (issueHrDocuments) | versions/R73-lich-su/Code.gs | 2498-2564 | Đang hoạt động | Vai trò Kỹ thuật (mặc định có XUẤT FILE mọi chức năng) cấp số Quyết định chấm dứt HĐLĐ. | Dùng quyền XUAT_FILE để cấp số văn bản. | sec-test.js BIZ-HRDOC-IT: nhận số 1/2026/QĐ-PL. | P2 | Nhảy số văn bản, quyết định không đúng thẩm quyền. | Yêu cầu quyền THÊM ở HO_SO (hoặc quyền riêng "Ban hành"); gỡ XUAT_FILE mặc định của ROLE-IT. | 5 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 21 | DB-03 | Dữ liệu | Sao lưu – phục hồi | versions/R73-lich-su/Code.gs | - | Chưa có | Không có cơ chế sao lưu định kỳ/khôi phục ngoài lịch sử phiên bản của Google Sheets. | Chưa thiết kế. | Không có hàm/trigger sao lưu trong mã. | P2 | Mất dữ liệu khi xóa nhầm sheet/ghi đè hàng loạt. | Trigger hằng ngày makeCopy bảng tính vào thư mục sao lưu (giữ 30 bản) + quy trình khôi phục. | 5 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 22 | SEC-13 | Hệ thống | Reset mật khẩu / sửa tài khoản bởi ROLE-IT | versions/R73-lich-su/Code.gs | 1204-1272 | Đang hoạt động | Vai trò Kỹ thuật (SỬA Hệ thống) reset mật khẩu tài khoản Quản lý rồi đăng nhập thay → dùng quyền Quản lý (xem CCCD/BHXH, duyệt nghỉ). | Chỉ chặn tài khoản Quản trị; không chặn tài khoản có cấp cao hơn người thao tác. | sec-test.js SEC-IT-TAKEOVER: nhận mật khẩu tạm và đăng nhập manager1 thành công. (Gán vai trò Quản trị và sửa ma trận quyền đã bị chặn đúng.) | P2 | Leo quyền. | Không cho reset/sửa tài khoản có CAP_BAO_MAT hoặc quyền cao hơn người thao tác; bắt xác nhận 2 người hoặc gửi mật khẩu tạm qua email chủ tài khoản. | 5 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 23 | SEC-24 | Dữ liệu | Quyền truy cập trực tiếp Google Sheet | versions/R73-lich-su/Code.gs | 2 | Chưa xác minh | Toàn bộ dữ liệu (kể cả NGUOI_DUNG chứa hash mật khẩu, lương, CCCD) nằm trong một bảng tính; ai được chia sẻ Sheet sẽ bỏ qua mọi phân quyền của ứng dụng. | Kiến trúc 1 bảng tính. | Đọc mã; không truy cập được cấu hình chia sẻ thực tế. | P2 | Lộ toàn bộ dữ liệu nếu chia sẻ sai. | Rà soát danh sách chia sẻ Sheet/Drive; tách bảng xác thực ra bảng tính riêng; bật cảnh báo truy cập. | 5 | Chưa xác minh | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại | Cần chủ hệ thống kiểm tra thủ công. |
| 24 | BIZ-03 | Chấm công – Nghỉ phép | Kiểm tra quỹ phép, loại nghỉ | versions/R73-lich-su/Code.gs | 2191-2237 | Đang hoạt động | Không kiểm số ngày phép còn lại (đơn 365 ngày được nhận); loại nghỉ nhận chuỗi tùy ý; không trừ ngày lễ/chủ nhật. | Chưa nối DM_CHINH_SACH_PHEP. | sec-test.js BIZ-LEAVE-BALANCE, BIZ-LEAVE-TYPE. | P2 | Số liệu phép sai. | Đối chiếu chính sách phép, lịch nghỉ lễ; tính số ngày làm việc thực. | 6 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 25 | BIZ-04 | Biểu mẫu | Quy trình trình/duyệt phiếu | versions/R73-lich-su/Code.gs | 1935; 2072-2077 | Không dùng được | Phiếu mới lưu ở trạng thái "Đã lập", nhưng bảng chuyển trạng thái chỉ nhận Nháp/Chờ duyệt/Từ chối → không trình, duyệt, hủy được phiếu mới. Email nhắc duyệt không bao giờ gửi. | Đổi trạng thái mặc định mà chưa cập nhật quy trình (mã chết). | sec-test.js BIZ-FORM-WORKFLOW: "Phiếu đang ở trạng thái Đã lập, không thể chuyển sang Chờ duyệt". | P2 | Không có quy trình phê duyệt văn bản. | Quyết định nghiệp vụ: bỏ hẳn quy trình duyệt, hoặc thêm "Đã lập" vào các trạng thái nguồn. | 6 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại | Cần chủ nghiệp vụ quyết định. |
| 26 | SEC-14 | Đăng nhập | Khóa tài khoản sau 5 lần sai | versions/R73-lich-su/Code.gs | 1438-1452 | Đang hoạt động | Người lạ nhập sai 5 lần là khóa được tài khoản admin 15 phút (lặp lại liên tục = khóa vĩnh viễn). | Khóa theo tài khoản, không theo nguồn/không có CAPTCHA. | sec-test.js SEC-LOCKOUT-DOS. | P2 | Từ chối dịch vụ với quản trị viên. | Tăng dần thời gian chờ, giới hạn theo thiết bị; cho quản trị mở khóa nhanh. | 6 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 27 | SEC-17 | Đăng nhập | Băm mật khẩu | versions/R73-lich-su/Code.gs | 425; 545-570 | Đang hoạt động | Băm HMAC-SHA256 lặp 300 vòng – quá ít nếu sheet NGUOI_DUNG bị lộ (người có quyền sửa Sheet xem được hash). | Giới hạn thời gian chạy Apps Script. | Đọc mã; khuyến nghị OWASP cho PBKDF2-SHA256 là hàng trăm nghìn vòng. | P2 | Bẻ khóa offline nhanh. | Tăng số vòng ở mức Apps Script chịu được (đo thời gian), băm lại dần khi đăng nhập; tách NGUOI_DUNG sang bảng tính riêng chỉ chủ script truy cập. | 6 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 28 | FUN-04 | Toàn hệ thống | Xóa dữ liệu | versions/R73-lich-su/Code.gs | 469 | Chưa có | Quyền XÓA có trong ma trận phân quyền nhưng không có API nào dùng; không xóa/lưu trữ được nhân viên, phiếu, đơn nhập sai. | Chưa phát triển. | grep: 'XOA' chỉ xuất hiện trong khai báo; chỉ có deleteRow ở dọn tuyển dụng/lưu trữ nhật ký. | P2 | Dữ liệu rác tích tụ; người dùng sửa tay Sheet. | Thêm "hủy/lưu trữ" (xóa mềm) có nhật ký, dùng quyền XOA. | 9 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 29 | UI-02 | Giao diện | Menu chính trên điện thoại | versions/R73-lich-su/Index.html | CSS .links | Đang hoạt động | Thanh menu thu còn một mục bị cắt chữ ("Tổng qu…"), không thấy các menu khác. | Bố cục header khi hẹp. | Ảnh anh/dien-thoai.png. | P2 | Khó điều hướng trên điện thoại. | Dùng nút ☰ mở ngăn menu. | 9 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại | Chưa xác minh thao tác vuốt ngang menu. |
| 30 | ARC-04 | Triển khai | CI/CD, kiểm thử tự động | - | - | Chưa có | Không có CI, không có bộ kiểm thử trong repo, không có clasp/.clasp.json; triển khai bằng sao chép tay vào trình soạn thảo Apps Script; không có quy trình rollback ghi thành văn bản. | Quy trình thủ công. | Không có .github/, không có test, không có cấu hình clasp. | P2 | Dễ triển khai nhầm, khó quay lui. | Dùng clasp + GitHub Actions; đưa bộ kiểm thử của báo cáo này (kiem-thu/) vào repo; ghi lại số phiên bản triển khai. | 10 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 31 | ARC-01 | Kiến trúc | Cấu trúc repo | README.md; src/; package.json | - | Đang tồn tại | Repo chứa 2 dự án không liên quan: Next.js "Building Management" (gốc, README mô tả endpoint tenants/contracts… không tồn tại) và PHI LONG HR (Apps Script, versions/R73-lich-su). README không nói gì về hệ thống HR. | Lịch sử khởi tạo. | Cây thư mục; README. | P2 | Nhầm lẫn khi bàn giao/triển khai. | Tách Next.js sang repo khác hoặc thư mục legacy/; viết README cho PHI LONG HR. | 11 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 32 | ARC-02 | Kiến trúc | Tệp trùng lặp, bản cũ | Code.gs; index.html; versions/R73-lich-su/R73-lich-su.zip | - | Đang tồn tại | Code.gs/index.html ở gốc là bản R73 cũ (84 KB/337 KB) khác hẳn bản đang phát triển (360 KB/1,15 MB); tệp zip nhị phân ngày 03/10 nằm trong repo. | Lưu bản sao thủ công. | So sánh kích thước, dòng đầu, nội dung zip. | P2 | Dán nhầm bản cũ lên Apps Script. | Xóa/di chuyển vào archive/, quản lý phiên bản bằng tag git. | 11 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 33 | PERF-01 | Hiệu suất | Tải trang | versions/R73-lich-su/Index.html | toàn tệp | Đang hoạt động | Index.html 1,15 MB (JS nội tuyến 949 KB, CSS 138 KB, ảnh data URI 69 KB) tải lại toàn bộ mỗi lần mở, không cache. | Ứng dụng một tệp HtmlService. | static.py. | P2 | Mở chậm trên 3G/máy yếu. | Tách phần ít dùng (bảng tính, soạn thảo, nhập Word/Excel) thành tệp nạp khi cần; nén/rút gọn. | 11 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 34 | SEC-23 | Next.js | Thư viện phụ thuộc | package.json; package-lock.json | - | Build được | npm audit: 5 lỗ hổng (1 critical next 14.2.35, 3 high: postcss, follow-redirects, source-map-js; 1 moderate). | Phiên bản cũ. | npm audit --omit=dev (kiem-thu/npm-audit.json). | P2 | Tùy việc triển khai. | Nâng next/axios/postcss hoặc gỡ dự án nếu không dùng. | 11 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 35 | SEC-15 | Đăng nhập | Thông báo lỗi đăng nhập | versions/R73-lich-su/Code.gs | 1436-1446 | Đang hoạt động | Thông báo "Tài khoản đang bị khóa…" chỉ xuất hiện với tài khoản có thật → dò được tên đăng nhập. | Thông báo khác nhau theo trạng thái tài khoản. | sec-test.js SEC-USER-ENUM. | P3 | Hỗ trợ tấn công dò mật khẩu. | Dùng một thông báo chung. | 7 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 36 | SEC-16 | Đăng nhập | Chính sách mật khẩu | versions/R73-lich-su/Code.gs | 412; 1490-1494 | Đang hoạt động | Chỉ yêu cầu ≥ 8 ký tự; "aaaaaaaa" được chấp nhận. | Thiếu kiểm tra độ mạnh/danh sách mật khẩu phổ biến. | sec-test.js SEC-PASS-POLICY. | P3 | Dễ đoán mật khẩu. | Yêu cầu ≥ 10 ký tự, có chữ+số, chặn mật khẩu phổ biến và trùng tên đăng nhập. | 7 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 37 | SEC-18 | Triển khai | doGet | versions/R73-lich-su/Code.gs | 1513-1518 | Đang hoạt động | XFrameOptionsMode.ALLOWALL: mọi website nhúng được ứng dụng (clickjacking). | Cần cho trang bọc web/index.html. | Đọc mã. | P3 | Lừa người dùng bấm thao tác. | Giữ ALLOWALL nhưng kiểm tra window.top là tên miền của công ty (frame-busting có danh sách trắng) hoặc bỏ trang bọc. | 8 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 38 | SEC-19 | Biểu mẫu | Thư viện PDF tải từ CDN | versions/R73-lich-su/Index.html | 3188-3192 | Đang hoạt động | html2canvas 1.4.1 và jsPDF 2.5.1 tải động từ cdnjs không có SRI (integrity); jsPDF 2.5.1 có các CVE DoS đã công bố (đã sửa ở 3.x). | Thêm thẻ script động không kèm integrity. | Đọc mã; danh sách CVE jsPDF công khai. | P3 | Rủi ro chuỗi cung ứng; treo trình duyệt với dữ liệu độc. | Thêm integrity + crossorigin; nâng jsPDF lên bản 3.x đã kiểm tra. | 8 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại | Phiên bản CVE cụ thể cần đối chiếu lại khi nâng cấp. |
| 39 | SEC-20 | Đăng nhập | Ghi nhớ đăng nhập | versions/R73-lich-su/Index.html; versions/R73-lich-su/Code.gs | I:1581-1583; G:745-750 | Đang hoạt động | Chọn "Ghi nhớ" → token lưu localStorage 30 ngày, không hết hạn khi không hoạt động. | Thiết kế theo yêu cầu. | Đọc mã. | P3 | Máy dùng chung/bị XSS → chiếm phiên lâu dài. | Thêm hạn không hoạt động (vd. 7 ngày) cho phiên ghi nhớ; trang Tài khoản cho xem/thu hồi phiên. | 9 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 40 | UI-01 | Giao diện | Điện thoại 390px | versions/R73-lich-su/Index.html | CSS | Đang hoạt động | Trang bị cuộn ngang: Danh sách nhân viên (rộng 477px), Hồ sơ nhân viên/Nhân viên nghỉ việc/Sổ quản lý lao động (1009px); nút "+ Thêm nhân viên" bị cắt. | Bảng/thanh công cụ không co theo màn hình. | e2e-smoke.js khổ 390×844; ảnh anh/dien-thoai.png. | P3 | Khó dùng trên điện thoại. | Bọc bảng trong vùng cuộn riêng; thanh công cụ xuống dòng. | 9 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 41 | UI-03 | Giao diện | Sổ quản lý lao động – điện thoại | versions/R73-lich-su/Index.html | CSS | Đang hoạt động | Chữ cột "Phòng ban" đè lên cột "Họ và tên". | Độ rộng cột cố định. | Ảnh anh/dien-thoai.png. | P3 | Khó đọc. | Cho phép xuống dòng/ẩn cột phụ trên điện thoại. | 9 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 42 | FUN-05 | Giao diện | Popup sinh nhật | versions/R73-lich-su/Index.html | 1033; 4313 | Đang hoạt động | Popup sinh nhật tự mở ĐÈ lên hộp "Đổi mật khẩu bắt buộc" lần đăng nhập đầu. | Không kiểm tra modal bắt buộc đang mở. | Ảnh anh/popup-sinh-nhat-de-doi-mat-khau.png (E2E). | P3 | Người dùng bối rối, có thể bỏ qua đổi mật khẩu. | Hoãn popup khi đang có modal bắt buộc. | 10 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 43 | SEC-21 | Hệ thống | Mật khẩu tạm trong Execution log | versions/R73-lich-su/Code.gs | 629-632 | Đang hoạt động | setupLocalAuth/resetLocalAdminPassword ghi mật khẩu tạm vào nhật ký thực thi. | Thiết kế để chủ script lấy mật khẩu. | sec-test.js SEC-LOG-TEMP. | P3 | Người có quyền xem dự án Apps Script đọc được. | Chấp nhận được nếu chỉ chủ dự án xem log; bắt đổi mật khẩu ngay (đã có). | 10 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 44 | SEC-22 | Biểu mẫu | Lưu văn bản soạn tự do | versions/R73-lich-su/Code.gs | 1926-1942 | Đang hoạt động | Máy chủ lưu FREE_HTML nguyên văn (không lọc); an toàn hiện dựa vào bộ lọc phía trình duyệt. | Lọc chỉ ở client. | ffc-test.js: bộ lọc formFreeClean chặn 12/12 payload XSS; nhưng gọi thẳng API vẫn lưu HTML thô. | P3 | Nếu sau này có chỗ hiển thị không qua bộ lọc → XSS lưu trữ. | Lọc lại phía máy chủ (danh sách thẻ/thuộc tính như client). | 10 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 45 | PERF-02 | Hiệu suất | Đọc Sheet | versions/R73-lich-su/Code.gs | 825-833; 2014-2020; 2359 | Đang hoạt động | requirePermission_ đọc lại sheet PHAN_QUYEN ở mỗi lệnh; tìm phiếu/đơn đọc toàn sheet bằng getDisplayValues; getAppData đọc toàn bộ sheet. | Không dùng quyền trong phiên/ TextFinder/ cache. | Đọc mã. | P3 | Chậm dần khi dữ liệu tăng (vài nghìn dòng). | Dùng auth.permissions có sẵn trong phiên; TextFinder theo cột ID; phân trang dữ liệu lớn. | 11 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 46 | ARC-08 | Vận hành | Giám sát lỗi | versions/R73-lich-su/Code.gs | - | Chưa có | Không có nhật ký lỗi tập trung/cảnh báo; lỗi chỉ hiện toast cho người dùng và console.log máy chủ. | Chưa thiết kế. | Đọc mã. | P3 | Không biết sự cố cho tới khi người dùng báo. | Ghi lỗi vào sheet NHAT_KY_LOI + email tổng hợp hằng ngày. | 12 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 47 | DB-02 | Dữ liệu | Ràng buộc & toàn vẹn | versions/R73-lich-su/Code.gs | nhiều vị trí | Thiết kế | Không có khóa ngoại thật: HO_VA_TEN/TEN_BIEU_MAU được sao chép vào từng bảng; đổi tên nhân viên không cập nhật nơi khác; sửa tay Sheet có thể phá mã liên kết; không kiểm tra trùng ID khi nhập tay. | Google Sheets không hỗ trợ ràng buộc. | Đọc mã các hàm ghi. | P3 | Báo cáo lệch dữ liệu. | Chỉ lưu mã, tra tên khi hiển thị; khóa (protect) các sheet hệ thống; viết hàm kiểm tra toàn vẹn định kỳ. | 12 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 48 | DB-04 | Hệ thống | Lưu phiên trong Script Properties | versions/R73-lich-su/Code.gs | 756-768; 1460-1463 | Đang hoạt động | Mỗi phiên ~800 byte; giới hạn 500 KB → tối đa ~600 phiên cho cả hệ thống; mỗi lần đăng nhập đọc toàn bộ Properties. | Thiết kế. | sec-test.js PERF-SESSION-SIZE: 798 byte/phiên. | P3 | Đầy bộ nhớ khi nhiều người dùng (đã có cảnh báo ở trang Cấu hình). | Thu gọn dữ liệu phiên (chỉ lưu id + quyền mã hóa), dọn phiên theo trigger. | 12 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 49 | DB-05 | Dữ liệu | Kiểu dữ liệu ngày/số | versions/R73-lich-su/Code.gs | 2359-2376; 638-644 | Đang hoạt động | Đọc bằng getDisplayValues nên ngày/số là chuỗi theo định dạng ô; phân tích lại dd/MM/yyyy ở nhiều nơi → phụ thuộc định dạng do người sửa Sheet đặt. | Thiết kế. | Đọc mã. | P3 | Sai lọc/tính toán khi định dạng ô bị đổi. | Đọc getValues cho cột ngày/số và chuẩn hóa ISO khi trả về. | 12 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 50 | PERF-03 | Hiệu suất | Đăng nhập đồng thời | versions/R73-lich-su/Code.gs | 1425-1468 | Đang hoạt động | loginLocal giữ khóa toàn script và quét toàn bộ Properties → đăng nhập xếp hàng tuần tự. | Thiết kế. | Đọc mã. | P3 | Đầu giờ nhiều người đăng nhập bị chờ/timeout 15 giây. | Thu hẹp vùng khóa chỉ quanh ghi SO_LAN_SAI. | 12 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 51 | ARC-03 | Triển khai | Dockerfile (Next.js) | Dockerfile | 30 | Lỗi | COPY --from=builder /app/public nhưng dự án không có thư mục public → docker build thất bại; healthcheck dùng curl không có trong node:18-alpine; node 18 đã hết hỗ trợ. | Mẫu Dockerfile chưa chỉnh. | Đọc tệp; next build chạy được (kiem-thu/next-build.log). | P3 | Không triển khai được bằng Docker. | Sửa nếu còn dùng dự án. | 13 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại | Không chạy docker trong môi trường kiểm tra. |
| 52 | ARC-05 | Kiến trúc | Mã nguồn nguyên khối | versions/R73-lich-su/Index.html; versions/R73-lich-su/Code.gs | - | Đang hoạt động | Index.html 4.476 dòng (dòng dài tới 25.605 ký tự), 591 hàm trong 1 phạm vi; Code.gs 3.414 dòng chứa luôn ~300 mẫu biểu khởi tạo. | Phát triển dồn một tệp. | static.py. | P3 | Khó đọc, khó review, dễ xung đột. | Tách theo phân hệ (HtmlService include; nhiều tệp .gs); đưa dữ liệu mẫu ra sheet/tệp JSON. | 13 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 53 | ARC-06 | Kiến trúc | Giá trị viết cứng | versions/R73-lich-su/Code.gs; versions/R73-lich-su/web/index.html | G:2; web:44 | Đang hoạt động | SPREADSHEET_ID, URL triển khai /exec, mã vai trò "role-user"/"role-admin" viết cứng trong mã. | Thiết kế ban đầu. | Đọc mã. | P3 | Đổi môi trường (test/prod) phải sửa mã. | Đưa vào Script Properties; phạm vi dữ liệu theo cấu hình vai trò. | 13 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 54 | DOC-01 | Tài liệu | Tài liệu kỹ thuật & hướng dẫn | README.md; SETUP_INSTRUCTIONS.md; tai-lieu/ | - | Thiếu | Không có hướng dẫn sử dụng, tài liệu cài đặt/triển khai, sơ đồ dữ liệu cho PHI LONG HR; chú thích AUTH_SHEET_HEADERS còn ghi "lưu mật khẩu dạng text" (đã băm). | Chưa biên soạn. | Rà soát tệp. | P3 | Khó bàn giao. | Viết README HR, sơ đồ sheet, quy trình triển khai/khôi phục. | 13 | Chỉ kiểm tra mã nguồn | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 55 | PERF-04 | Hạ tầng | Hạn mức Apps Script | versions/R73-lich-su/Code.gs | - | Chưa xác minh | Giới hạn 6 phút/lần chạy, ~30 lần chạy đồng thời, hạn mức email/ngày, kích thước Properties. | Nền tảng. | Tài liệu nền tảng; chưa đo tải thực. | P4 | Giới hạn số người dùng đồng thời. | Đo tải thực tế; theo dõi Executions; lên phương án chuyển nền tảng nếu > ~50 người dùng đồng thời. | 13 | Chưa xác minh | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 56 | ARC-07 | Mã nguồn | Mã thừa | versions/R73-lich-su/Index.html; versions/R73-lich-su/Code.gs | I:1597, 2966; G:2121-2124 | Đang tồn tại | Hàm driveImageId định nghĩa 2 lần; 4 hàm client không được gọi (formPrintLegalHtml, formTabLabel, hierarchySelectField, setFormsTab); nhánh HTML→PDF cũ trong saveFormPdf; getEmployeeByKey (SEC-12). | Dọn dẹp chưa hết. | static.py. | P4 | Tăng dung lượng, gây nhầm. | Xóa sau khi xác nhận không dùng. | 14 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 57 | UI-04 | Giao diện | CSS | versions/R73-lich-su/Index.html | 20 khối <style> | Đang hoạt động | 1.460 luật CSS trong 20 khối, 82 !important, z-index lên tới 600001, 24 bộ chọn lặp ≥ 3 lần (vd. .nav-button 5 lần). | Vá chồng qua nhiều phiên bản. | static.py. | P4 | Khó bảo trì, dễ xung đột. | Gộp về một bảng biến (token) màu/khoảng cách, thang z-index chuẩn. | 14 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
| 58 | UI-05 | Giao diện | Khả năng tiếp cận | versions/R73-lich-su/Index.html | markup | Đang hoạt động | 41 nút trong markup không khai báo type; ~9 ô nhập không có nhãn/aria-label. | Thiếu quy ước. | static.py. | P4 | Đọc màn hình kém; nút có thể submit nhầm form. | Thêm type="button", aria-label. | 14 | Đã kiểm thử thực tế | Chưa xử lý (giai đoạn rà soát) | Chưa kiểm thử lại |  |
## 5. Ghi chú theo từng hạng mục kiểm tra

- **I. Kiến trúc:**
  - Ứng dụng nguyên khối: 1 tệp giao diện và 1 tệp máy chủ, dữ liệu nằm trên 1 bảng tính. Cách này đơn giản, chi phí bằng 0, nhưng giới hạn về số người dùng đồng thời, phân quyền dữ liệu và ràng buộc toàn vẹn (ARC-01, 02, 05, 06; PERF-04).
  - Thiếu phạm vi dữ liệu theo vai trò (SEC-06) là điểm yếu kiến trúc lớn nhất.
- **II. Mã nguồn:**
  - Không có lỗi cú pháp.
  - Không có lời gọi máy chủ nào trỏ tới hàm không tồn tại (34/34 khớp).
  - 1 API thừa (SEC-12), 1 hàm định nghĩa hai lần và 4 hàm client không được gọi (ARC-07).
  - Thiếu khóa ghi ở 3 luồng (DB-01).
- **III. Chức năng:**
  - Chạy được trên cả 34 màn hình.
  - Chưa hoàn thiện: FUN-01 đến FUN-04.
  - Sai quy trình: BIZ-01 đến BIZ-06.
- **IV. Dữ liệu:**
  - Chưa có khóa ngoại, chưa có sao lưu, dữ liệu đọc dưới dạng chuỗi hiển thị (DB-02, DB-03, DB-05).
  - Có thể chèn công thức vào Sheet (SEC-05).
  - Chưa kiểm tra dữ liệu thật (trùng lặp, thiếu, sai định dạng) vì không truy cập được bảng tính thật.
- **V. Giao diện:**
  - Desktop ổn.
  - Điện thoại: tràn ngang, menu bị cắt, chữ đè (UI-01 đến UI-03).
  - Popup sinh nhật đè hộp đổi mật khẩu (FUN-05). CSS chồng chéo (UI-04).
  - Chưa thử Firefox/Safari/Edge; chỉ chạy Chromium.
- **VI. Tài khoản và phân quyền:**
  - Phân quyền theo chức năng được kiểm ở máy chủ, đạt.
  - Phân quyền theo bản ghi còn thiếu (SEC-06 đến SEC-11, BIZ-05).
  - ROLE-IT leo được quyền (SEC-13).
  - Có nhật ký đăng nhập và nhật ký thao tác. Có vô hiệu hóa tài khoản, và phiên bị hủy ngay khi khóa.
- **VII. Bảo mật:**
  - Không có SQL (dùng Sheets). Không có CSRF theo nghĩa cookie, vì token được gửi trong tham số.
  - XSS ở danh sách và bộ lọc đạt.
  - Nguy cơ IDOR, lộ khóa bí mật, CDN không có SRI, khóa tài khoản dùng để từ chối dịch vụ (SEC-01 đến SEC-24).
  - Không thực hiện tấn công vào hệ thống thật hay dịch vụ bên ngoài.
- **VIII. API:**
  - 52 hàm công khai: 13 hàm cài đặt được chặn bằng `requireEditorRun_`; các hàm còn lại kiểm tra phiên và quyền.
  - Lỗi trả về dạng exception (không có mã trạng thái HTTP).
  - Mất mạng hoặc timeout: giao diện có `busyStart` và báo lỗi, nhưng không tự gọi lại. Phần này chưa kiểm thử mất mạng.
- **IX. Hiệu suất:**
  - PERF-01 đến PERF-03 và DB-04.
  - Thời gian phản hồi thật chưa đo được, cần xem mục Executions của Apps Script (`getAppData` đã có ghi thời gian).
- **X. Hạ tầng:**
  - Không có môi trường dev/test/prod riêng: dùng chung 1 `SPREADSHEET_ID`.
  - Không có CI/CD và giám sát (ARC-04, ARC-08). Dockerfile của Next.js lỗi (ARC-03).
  - Chưa so được bản đang chạy với mã nguồn, vì không truy cập được dự án Apps Script.
- **XI. Nghiệp vụ:**
  - Nghỉ phép: chưa kiểm tra quỹ phép, cho phép tự duyệt, chưa có máy trạng thái.
  - Biểu mẫu: quy trình duyệt không dùng được.
  - Văn bản nhân sự: thẩm quyền cấp số chưa chặt.
  - Báo cáo lương và chấm công chưa có dữ liệu nguồn.
- **XIII. Bảo trì:**
  - Thiếu tài liệu (DOC-01), mã nguyên khối, giá trị viết cứng.
  - Tích hợp AI và tự động hóa: nên làm sau khi có API sạch và phạm vi dữ liệu rõ ràng.
  - Chuyển nền tảng: dữ liệu dạng bảng chuyển sang PostgreSQL được. Có thể tận dụng Supabase sẵn có, sau khi thu hồi khóa.

## 6. Kế hoạch sửa theo ưu tiên và phụ thuộc

| Đợt | Nội dung | Mã vấn đề | Phụ thuộc |
|---|---|---|---|
| 0 (ngay trong ngày) | Thu hồi khóa Supabase, gỡ tệp và lịch sử; rà soát danh sách chia sẻ Google Sheet/Drive | SEC-01, SEC-24 | — |
| 1 (tuần 1) | Hàm ghi an toàn chung (chặn công thức) + khóa ghi; sửa ảnh Drive (không công khai, chỉ trả ảnh hợp lệ); xóa getEmployeeByKey | SEC-05, DB-01, SEC-03, SEC-04, SEC-12 | — |
| 2 (tuần 2) | **Phạm vi dữ liệu theo vai trò** (Bản thân/Phòng ban/Toàn công ty), fail-closed; áp vào getAppData, đơn nghỉ, phiếu, PDF, trạng thái | SEC-06, 07, 08, 09, 10, 11, BIZ-05 | Đợt 1 |
| 3 (tuần 3) | Quy trình: cấm tự duyệt, máy trạng thái đơn nghỉ, quỹ phép; quyết định quy trình duyệt biểu mẫu; thẩm quyền cấp số; giới hạn ROLE-IT | BIZ-01→04, 06, SEC-13 | Đợt 2 |
| 4 | Đăng nhập: thông báo chung, khóa thông minh, chính sách mật khẩu, tăng vòng băm, hạn phiên ghi nhớ | SEC-14→17, 20 | — |
| 5 | Sao lưu tự động + quy trình khôi phục; nhật ký lỗi; clasp + CI chạy bộ kiem-thu/ | DB-03, ARC-08, ARC-04 | — |
| 6 | Giao diện điện thoại, popup sinh nhật, SRI và nâng jsPDF | UI-01→03, FUN-05, SEC-19 | — |
| 7 (theo kế hoạch nghiệp vụ) | Chấm công/tăng ca/bảng công → báo cáo chấm công, lương; danh mục CRUD; xóa mềm | FUN-01→04 | Đợt 2–3 |
| 8 | Dọn repo (tách Next.js, bỏ bản cũ), tài liệu, tách mã theo phân hệ, chuẩn hóa CSS, hiệu suất | ARC-01,02,05,06,07, DOC-01, UI-04,05, PERF-01→03 | Sau khi ổn định |

Mỗi đợt sửa xong cần chạy lại `kiem-thu/sec-test.js`, `sec-test2.js` và `e2e-smoke.js`. Mục tiêu: mọi dòng "⚠ LỖI" chuyển thành "✓ OK", rồi cập nhật cột "Kết quả kiểm thử lại".

## 7. Giới hạn của đợt rà soát (nội dung chưa kiểm tra được)

- Không truy cập được bảng tính thật, dự án Apps Script thật và bản triển khai `/exec`. Vì vậy chưa kiểm tra được:
  - chất lượng dữ liệu thật (trùng lặp, thiếu, sai định dạng);
  - danh sách chia sẻ Sheet/Drive;
  - bản đang chạy có khớp mã nguồn hay không;
  - nhật ký lỗi thật;
  - thời gian phản hồi và hạn mức thật.
- Bộ giả lập Apps Script chạy đơn luồng. Lỗi ghi đồng thời (DB-01) chỉ kết luận từ đọc mã. Định dạng hiển thị của Sheets được mô phỏng gần đúng.
- Chỉ chạy trình duyệt Chromium. Chưa thử Safari/iOS, Firefox, Edge, và chưa thử mất mạng giữa chừng.
- Chưa kiểm thử chức năng xuất/nhập Excel, Word, PDF với dữ liệu lớn. Chưa kiểm tra công thức chèn vào tệp Excel xuất ra.
- Chưa kiểm tra Supabase thật (RLS, dữ liệu). Chưa chạy Docker.
- Tệp CSV danh sách mẫu có 296 dòng, trong khi giao diện hiển thị 289 mẫu. Có thể do các mẫu đã ngừng dùng (FORM_TEMPLATE_RETIRED); chưa đối chiếu từng dòng.

## 8. Danh sách tập tin

**Đã kiểm tra:**
- `versions/R73-lich-su/Code.gs`: toàn bộ hàm công khai, xác thực, phiên, phân quyền, các hàm ghi; các phần còn lại kiểm bằng phân tích tĩnh và chạy thử.
- `versions/R73-lich-su/Index.html`: phân tích tĩnh toàn tệp, chạy E2E 34 màn hình, đọc chi tiết các vùng nhạy cảm (lưu token, thư viện ngoài, bộ lọc HTML, chấm công, báo cáo, danh mục).
- `versions/R73-lich-su/web/index.html`, `web/site.webmanifest`.
- `versions/R73-lich-su/R73-lich-su.zip`: liệt kê nội dung.
- `versions/R73-lich-su/tai-lieu/*.csv`: chỉ kiểm cấu trúc.
- Các tệp gốc: `Code.gs`, `index.html` (so sánh phiên bản), `.env.local.example`, `.gitignore`, `Dockerfile`, `docker-compose.yml`, `README.md`, `SETUP_INSTRUCTIONS.md`, `package.json`, `package-lock.json` (npm audit), `next.config.js`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `next-env.d.ts`.
- `src/app/*`, `src/lib/*`, `src/db/schema.sql`.

**Chưa kiểm tra chi tiết:**
- `tai-lieu/phan-tich-phap-ly-va-luu-tru.md`: nội dung pháp lý, ngoài chuyên môn kỹ thuật.
- Các tệp ảnh (logo, favicon): chỉ kiểm tra có tồn tại.
- Từng dòng trong 289 mẫu biểu và 174 điều khoản mẫu: chưa rà nội dung pháp lý từng mẫu.

## 9. Ảnh bằng chứng

- `anh/popup-sinh-nhat-de-doi-mat-khau.jpg` (FUN-05)
- `anh/bao-cao-danh-muc.jpg`: các trang Báo cáo giống nhau, các trang Danh mục giống nhau (FUN-02, FUN-03)
- `anh/dien-thoai.jpg`: khổ 390px (UI-01 đến UI-03)
- `anh/man-hinh-1.jpg`, `anh/man-hinh-2.jpg`: 24 màn hình desktop; dữ liệu gài mã XSS hiển thị như chữ thường
