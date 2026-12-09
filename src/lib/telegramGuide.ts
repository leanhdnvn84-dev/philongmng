/**
 * Hướng dẫn lệnh Telegram hiển thị trong Cài đặt hệ thống.
 * Khi thêm hoặc đổi lệnh trong telegramBot.ts, phải cập nhật danh sách này. Test sẽ báo nếu lệnh thiếu trong hướng dẫn.
 * File không import server-only nên dùng được cả ở trình duyệt.
 */
export interface LenhTelegram { lenh: string; cu_phap: string; mo_ta: string; quyen: string }

export const LENH_TELEGRAM: LenhTelegram[] = [
  { lenh: 'lienket', cu_phap: '/lienket MÃ', mo_ta: 'Liên kết tài khoản của bạn với Telegram. Lấy mã 6 số bằng "Tạo mã" trong mục Liên kết Telegram của tôi, mã hết hạn sau 10 phút.', quyen: 'Mọi tài khoản' },
  { lenh: 'tiendo', cu_phap: '/tiendo MÃ_CV nội dung', mo_ta: 'Ghi thêm một dòng tiến độ cho công việc.', quyen: 'Sửa công việc' },
  { lenh: 'hoanthanh', cu_phap: '/hoanthanh MÃ_CV', mo_ta: 'Đánh dấu công việc hoàn thành. Bot hỏi xác nhận bằng nút, chỉ người gửi lệnh bấm được.', quyen: 'Sửa công việc' },
  { lenh: 'duyet', cu_phap: '/duyet MÃ_ĐX', mo_ta: 'Duyệt đề xuất. Đề xuất có số tiền thì phải duyệt trên web.', quyen: 'Duyệt đề xuất' },
  { lenh: 'tuchoi', cu_phap: '/tuchoi MÃ_ĐX lý do', mo_ta: 'Từ chối đề xuất, bắt buộc có lý do. Đề xuất có số tiền thì xử lý trên web.', quyen: 'Duyệt đề xuất' },
  { lenh: 'nhapkho', cu_phap: '/nhapkho MÃ_VT SỐ_LƯỢNG ghi chú', mo_ta: 'Nhập kho vật tư. Không nhập đơn giá qua Telegram.', quyen: 'Sửa kho vật tư' },
  { lenh: 'xuatkho', cu_phap: '/xuatkho MÃ_VT SỐ_LƯỢNG ghi chú', mo_ta: 'Xuất kho vật tư. Không được xuất quá tồn kho.', quyen: 'Sửa kho vật tư' },
]

export const TIN_TU_DONG: string[] = [
  'Khi có công việc, việc hằng ngày, ghi nhận bảo trì hoặc đề xuất mới.',
  'Khi công việc hoặc việc hằng ngày đổi trạng thái, kể cả hoàn thành.',
  'Khi đề xuất được duyệt, chuyển cấp 2 hoặc bị từ chối.',
  'Khi có nhập hoặc xuất kho.',
  'Lúc 08:00 mỗi sáng: việc quá hạn, việc đến hạn hôm nay và việc sắp đến hạn trong 3 ngày.',
]

export const GHI_CHU_TELEGRAM: string[] = [
  'Lệnh chỉ chạy trong nhóm chung đã cấu hình. Tin nhắn riêng với bot không xử lý.',
  'Không gõ số tiền hoặc đơn giá trong lệnh. Đề xuất có số tiền làm trên web.',
  'Tìm mã công việc hoặc đề xuất trên web (mục Công việc, Đề xuất) hoặc trong tin tóm tắt 08:00.',
]
