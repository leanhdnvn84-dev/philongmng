# Bản mẫu quản lý tòa nhà (sample-web)

Bản mẫu đầy đủ giao diện và luồng nghiệp vụ của hệ thống quản lý tòa nhà Phi Long. Chạy hoàn toàn trên trình duyệt, không cần máy chủ hay Supabase.

**Đây là bản mẫu để xem và thử, không phải ứng dụng sản xuất.** Dữ liệu là hư cấu và lưu trong `localStorage` của trình duyệt. Phân quyền chỉ mô phỏng trên giao diện.

## Chạy thử

```bash
cd sample-web
npm install
npm run dev        # http://localhost:3000
```

Đóng gói tĩnh để đưa lên hosting tĩnh (Cloudflare Pages, Netlify, GitHub Pages...):

```bash
npm run build      # tạo thư mục out/
```

Với Cloudflare Pages: thư mục gốc `sample-web`, lệnh build `npm run build`, thư mục đầu ra `out`.

## Tính năng

| Khu vực | Nội dung |
|---|---|
| Tổng quan | Chỉ số: số tòa, tỷ lệ phòng đang thuê, hợp đồng hiệu lực, tổng tiền thuê/tháng, bảo trì chưa xong, thiết bị dưới mức tối thiểu. Hợp đồng sắp hết hạn trong 60 ngày. |
| Tòa nhà, Phòng | Danh sách, tìm kiếm, thêm, sửa, xóa. Phòng liên kết với tòa nhà. |
| Khách thuê | Số CCCD/CMND được che, chỉ hiện 4 số cuối trong danh sách. |
| Hợp đồng | Liên kết khách thuê và phòng. Cảnh báo sắp hết hạn và đã quá hạn. Lọc theo trạng thái. |
| Bảo trì | Mức độ ưu tiên, tiến độ, người phụ trách. Cảnh báo ưu tiên cao chưa xong. |
| Thiết bị & kho | Cảnh báo khi tồn dưới mức tối thiểu. Lọc theo loại. |
| Nhân sự & người dùng | Vai trò: quản trị, quản lý, nhân viên, chỉ xem. |
| Hệ thống & nhật ký | Ma trận phân quyền. Nhật ký thao tác (thêm, sửa, xóa, xuất). Sao lưu và khôi phục bằng file JSON. Đặt lại dữ liệu mẫu. |
| Xuất CSV | Mọi danh sách, có BOM để Excel đọc đúng tiếng Việt. |

Đổi người dùng ở góc dưới thanh bên để xem giao diện theo từng vai trò.

## Cấu trúc

```
src/
  lib/
    schema.ts    định nghĩa module, trường dữ liệu, vai trò (nguồn sự thật duy nhất)
    rbac.ts      quyền theo vai trò
    seed.ts      dữ liệu mẫu hư cấu
    store.tsx    trạng thái dùng chung, lưu trình duyệt, nhật ký, kiểm tra file sao lưu
    format.ts    định dạng hiển thị, CSV, tiện ích ngày
  components/
    ModulePage.tsx   danh sách + biểu mẫu + cảnh báo dùng chung cho mọi module
    Dashboard.tsx    trang tổng quan
    SystemPage.tsx   phân quyền, nhật ký, sao lưu
    Shell.tsx        khung điều hướng
  app/               mỗi thư mục là một trang
```

Thêm một module mới: khai báo trong `schema.ts`, thêm dữ liệu mẫu vào `seed.ts`, thêm quyền trong `rbac.ts`, rồi tạo một file `page.tsx` trong `app/` gọi `ModulePage`.

## Giới hạn cần biết

- **Phân quyền chỉ là giao diện.** Ai mở được trình duyệt đều có thể đổi người dùng trong thanh bên. Ứng dụng thật phải kiểm tra quyền ở máy chủ và qua RLS.
- **Dữ liệu lưu trên trình duyệt.** Xóa bộ nhớ trình duyệt là mất dữ liệu. Dùng nút "Tải file sao lưu" để giữ lại.
- **File sao lưu chứa thông tin cá nhân mẫu** (số CCCD hư cấu). Khi dùng dữ liệu thật, phải mã hóa file trước khi lưu, và tuân thủ luật bảo vệ dữ liệu cá nhân.
- **Không có đăng nhập thật, không có máy chủ, không có thanh toán, không có gửi email.**
- Đã kiểm tra: typecheck, build tĩnh, và kiểm thử trình duyệt các luồng chính (thêm, sửa, xóa, tìm kiếm, cảnh báo, phân quyền theo vai trò, sao lưu, lưu sau khi tải lại, không tràn ngang trên mobile).
