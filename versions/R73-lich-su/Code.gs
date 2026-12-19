/** PHI LONG HR — bản R73 (Lịch sử công việc gọn; dọn CSS trùng/chồng chéo; giữ toàn bộ thay đổi R72). */
const SPREADSHEET_ID = '11yGGO-mutg1y_0AE2Yyw_K6OglZdCWaiwsnYZoU-JKk';
const DATA_SHEETS = [
  'DM_NHAN_VIEN', 'DM_PHONG_BAN', 'DM_CHUC_VU',
  'DM_BO_PHAN', 'DM_NHOM',
  'DM_CHI_NHANH', 'DM_DIA_DIEM', 'DM_LOAI_HOP_DONG', 'DM_CHINH_SACH_PHEP',
  'DM_BIEU_MAU', 'PHIEU_BIEU_MAU', 'DM_DIEU_KHOAN', 'DM_CONG_TY',
  'LICH_SU_CONG_VIEC',
  'CC_CA_LAM_VIEC', 'CC_CHAM_CONG', 'CC_TANG_CA', 'CC_NGHI_PHEP', 'CC_BANG_CONG_THANG',
  'TUYEN_DUNG_NHU_CAU', 'TUYEN_DUNG_UNG_VIEN', 'TUYEN_DUNG_PHONG_VAN',
  'HOP_DONG_LAO_DONG', 'BANG_LUONG', 'LUONG_DIEU_CHINH'
];
const APP_BOOTSTRAP_SHEETS = [
  'DM_NHAN_VIEN', 'DM_PHONG_BAN', 'DM_CHUC_VU', 'DM_BO_PHAN', 'DM_NHOM'
];

const WORK_HISTORY_HEADERS = [
  'ID_LICH_SU', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'NGAY_HIEU_LUC', 'LOAI_BIEN_DONG',
  'MA_PHONG_BAN_CU', 'MA_BO_PHAN_CU', 'MA_NHOM_CU', 'MA_CHUC_VU_CU',
  'MA_PHONG_BAN_MOI', 'MA_BO_PHAN_MOI', 'MA_NHOM_MOI', 'MA_CHUC_VU_MOI',
  'TRANG_THAI_CU', 'TRANG_THAI_MOI', 'SO_QUYET_DINH', 'GHI_CHU',
  'NGUOI_TAO', 'NGAY_TAO', 'TRANG_THAI', 'LOAI_HD_CU', 'LOAI_HD_MOI', 'LUONG_CU', 'LUONG_MOI'
];

/** Các loại biến động cho danh sách chọn ở LICH_SU_CONG_VIEC (thêm loại mới tại đây). */
const WORK_HISTORY_TYPES = ['Điều chuyển phòng ban', 'Điều chuyển bộ phận', 'Điều chuyển nhóm', 'Thay đổi chức vụ', 'Bổ nhiệm', 'Miễn nhiệm', 'Nghỉ việc', 'Quay lại làm việc', 'Cập nhật trạng thái', 'Đề xuất điều chuyển', 'Nâng lương', 'Thay đổi loại hợp đồng', 'Cập nhật lương', 'Tiếp nhận'];

const FORM_TEMPLATE_HEADERS = [
  'ID_BIEU_MAU', 'MA_BIEU_MAU', 'TEN_BIEU_MAU', 'NHOM_BIEU_MAU',
  'MO_TA', 'TRANG_THAI', 'THU_TU', 'NGAY_CAP_NHAT', 'LOAI_MAU',
  'PHAM_VI_SU_DUNG', 'CAN_CU_PHAP_LY', 'MAU_CHUAN', 'LINK_MAU_GOC', 'PHAN_HE'
];

const FORM_REQUEST_HEADERS = [
  'ID_PHIEU', 'ID_BIEU_MAU', 'TEN_BIEU_MAU', 'MA_NHAN_VIEN', 'HO_VA_TEN',
  'NGAY_LAP', 'TIEU_DE', 'NOI_DUNG', 'TRANG_THAI', 'NGUOI_TAO', 'NGAY_TAO',
  'NGUOI_DUYET', 'NGAY_DUYET', 'GHI_CHU', 'DU_LIEU_MAU_JSON',
  'SO_VAN_BAN', 'LOAI_VAN_BAN', 'PHONG_BAN', 'DOI_TAC', 'NGAY_HIEU_LUC', 'NGAY_HET_HAN', 'GIA_TRI', 'MUC_BAO_MAT', 'LINK_FILE',
  'LINK_PDF', 'NGAY_LUU_PDF', 'LICH_SU', 'DA_NHAC_HAN'
];

/** Điều khoản hợp đồng mẫu (sửa trực tiếp trên sheet DM_DIEU_KHOAN; app chỉ bổ sung dòng còn thiếu, không ghi đè). */
const CONTRACT_CLAUSE_HEADERS = ['ID_DIEU_KHOAN', 'MA_MAU', 'LOAI', 'THU_TU', 'TIEU_DE', 'NOI_DUNG', 'TRANG_THAI', 'NGAY_CAP_NHAT'];
const CONTRACT_CLAUSE_SEEDS = [["DK_HOP_DONG_CHUNG_01", "FM_HOP_DONG", "", 1, "Công việc và địa điểm làm việc", "1. Chức danh chuyên môn: {CHUC_DANH}.\n2. Công việc phải làm: {CONG_VIEC}.\n3. Địa điểm làm việc: {DIA_DIEM}."], ["DK_HOP_DONG_CHUNG_02", "FM_HOP_DONG", "", 2, "Loại và thời hạn hợp đồng", "1. Loại hợp đồng: {LOAI_HD}.\n2. Thời hạn: từ ngày {TU_NGAY}{?DEN_NGAY_TEXT}."], ["DK_HOP_DONG_CHUNG_03", "FM_HOP_DONG", "", 3, "Tiền lương, phụ cấp và hình thức trả lương", "1. Mức lương theo công việc hoặc chức danh: {LUONG} ({LUONG_CHU}).\n2. Phụ cấp lương và các khoản bổ sung khác: {PHU_CAP}.\n3. Hình thức trả lương: {HINH_THUC_TRA}; kỳ hạn trả lương: {KY_TRA}.\n4. Chế độ nâng bậc, nâng lương: {NANG_LUONG}."], ["DK_HOP_DONG_CHUNG_04", "FM_HOP_DONG", "", 4, "Thời giờ làm việc, thời giờ nghỉ ngơi", "1. Thời giờ làm việc: {GIO_LAM}.\n2. Thời giờ nghỉ ngơi: {NGHI_NGOI}.\n3. Nghỉ hằng năm, nghỉ lễ, tết, nghỉ việc riêng và nghỉ không hưởng lương theo Bộ luật Lao động 2019 và nội quy lao động của Công ty."], ["DK_HOP_DONG_CHUNG_05", "FM_HOP_DONG", "", 5, "Trang bị bảo hộ lao động", "Người lao động được trang bị phương tiện bảo vệ cá nhân phù hợp với công việc theo quy định về an toàn, vệ sinh lao động: {BHLD}."], ["DK_HOP_DONG_CHUNG_06", "FM_HOP_DONG", "", 6, "Bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp", "Hai bên tham gia bảo hiểm xã hội bắt buộc, bảo hiểm y tế, bảo hiểm thất nghiệp theo Luật Bảo hiểm xã hội 2024, Luật Việc làm 2025. {?BAO_HIEM}"], ["DK_HOP_DONG_CHUNG_07", "FM_HOP_DONG", "", 7, "Đào tạo, bồi dưỡng, nâng cao trình độ", "Người lao động được đào tạo, bồi dưỡng theo kế hoạch và quy chế của Công ty. {?DAO_TAO}"], ["DK_HOP_DONG_CHUNG_08", "FM_HOP_DONG", "", 8, "Quyền và nghĩa vụ của người lao động", "1. Được bố trí công việc, trả lương đầy đủ, đúng hạn và hưởng các chế độ theo hợp đồng và quy định của pháp luật.\n2. Hoàn thành công việc được giao; chấp hành nội quy lao động, quy chế của Công ty và sự điều hành hợp pháp của người sử dụng lao động.\n3. {?NGHIA_VU_NLD}"], ["DK_HOP_DONG_CHUNG_09", "FM_HOP_DONG", "", 9, "Quyền và nghĩa vụ của người sử dụng lao động", "1. Bảo đảm việc làm, điều kiện làm việc; trả lương và thực hiện các chế độ theo hợp đồng.\n2. Điều hành, kiểm tra, khen thưởng và xử lý kỷ luật lao động theo quy định của pháp luật và nội quy lao động.\n3. {?NGHIA_VU_NSDLD}"], ["DK_HOP_DONG_CHUNG_10", "FM_HOP_DONG", "", 10, "Bảo vệ bí mật kinh doanh, bí mật công nghệ", "Người lao động có trách nhiệm bảo vệ bí mật kinh doanh, bí mật công nghệ của Công ty theo khoản 2 Điều 21 Bộ luật Lao động 2019. {?BAO_MAT}"], ["DK_HOP_DONG_CHUNG_11", "FM_HOP_DONG", "", 11, "Điều khoản thi hành", "1. Những vấn đề về lao động không ghi trong hợp đồng này thì áp dụng theo nội quy lao động, thỏa ước lao động tập thể (nếu có) và quy định của pháp luật lao động.\n2. Việc sửa đổi, bổ sung hợp đồng được thực hiện bằng phụ lục hợp đồng lao động.\n3. Hợp đồng có hiệu lực từ ngày {TU_NGAY}, được lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản."], ["DK_V_HOP_DONG_THU_VIEC_CHUNG_01", "FMV_HOP_DONG_THU_VIEC", "", 1, "Công việc thử việc", "1. Chức danh chuyên môn: {CHUC_DANH}.\n2. Công việc phải làm: {CONG_VIEC}.\n3. Địa điểm làm việc: {DIA_DIEM}."], ["DK_V_HOP_DONG_THU_VIEC_CHUNG_02", "FMV_HOP_DONG_THU_VIEC", "", 2, "Thời gian thử việc", "Từ ngày {TU_NGAY} đến ngày {DEN_NGAY}. Thời gian thử việc không quá 180 ngày với công việc của người quản lý doanh nghiệp; 60 ngày với chức danh cần trình độ cao đẳng trở lên; 30 ngày với chức danh cần trình độ trung cấp, công nhân kỹ thuật, nhân viên nghiệp vụ; 06 ngày làm việc với công việc khác (Điều 25 Bộ luật Lao động 2019)."], ["DK_V_HOP_DONG_THU_VIEC_CHUNG_03", "FMV_HOP_DONG_THU_VIEC", "", 3, "Tiền lương thử việc", "1. Mức lương thử việc: {LUONG} ({LUONG_CHU}), không thấp hơn 85% mức lương của công việc đó (Điều 26 Bộ luật Lao động 2019).\n2. Hình thức trả lương: {HINH_THUC_TRA}; kỳ hạn trả lương: {KY_TRA}."], ["DK_V_HOP_DONG_THU_VIEC_CHUNG_04", "FMV_HOP_DONG_THU_VIEC", "", 4, "Thời giờ làm việc, thời giờ nghỉ ngơi", "1. Thời giờ làm việc: {GIO_LAM}.\n2. Thời giờ nghỉ ngơi: {NGHI_NGOI}."], ["DK_V_HOP_DONG_THU_VIEC_CHUNG_05", "FMV_HOP_DONG_THU_VIEC", "", 5, "Kết thúc thời gian thử việc", "1. Khi kết thúc thời gian thử việc, người sử dụng lao động thông báo kết quả thử việc cho người lao động.\n2. Trường hợp đạt yêu cầu, hai bên tiếp tục giao kết hợp đồng lao động; trường hợp không đạt thì chấm dứt thỏa thuận thử việc.\n3. Trong thời gian thử việc, mỗi bên có quyền hủy bỏ thỏa thuận thử việc mà không cần báo trước và không phải bồi thường (Điều 27 Bộ luật Lao động 2019)."], ["DK_V_HOP_DONG_THU_VIEC_CHUNG_06", "FMV_HOP_DONG_THU_VIEC", "", 6, "Quyền và nghĩa vụ của các bên", "Người lao động thực hiện công việc theo sự phân công, chấp hành nội quy lao động; người sử dụng lao động bố trí công việc, trả lương đầy đủ, đúng hạn và hướng dẫn công việc trong thời gian thử việc."], ["DK_V_HOP_DONG_THU_VIEC_CHUNG_07", "FMV_HOP_DONG_THU_VIEC", "", 7, "Điều khoản thi hành", "Hợp đồng thử việc có hiệu lực từ ngày {TU_NGAY}, được lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản."], ["DK_HD_KINH_TE_MUA_BAN_01", "FM_HD_KINH_TE", "Mua bán", 1, "Hàng hóa", "Bên A đồng ý bán và Bên B đồng ý mua hàng hóa sau: {DOI_TUONG}.\nHàng hóa mới 100%, đúng chủng loại, xuất xứ và tiêu chuẩn kỹ thuật đã thỏa thuận."], ["DK_HD_KINH_TE_MUA_BAN_02", "FM_HD_KINH_TE", "Mua bán", 2, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_MUA_BAN_03", "FM_HD_KINH_TE", "Mua bán", 3, "Giao nhận và kiểm tra hàng hóa", "1. Thời gian, địa điểm, phương thức giao hàng: {THUC_HIEN}.\n2. Hai bên lập biên bản giao nhận khi bàn giao. Bên nhận kiểm tra số lượng, chất lượng và thông báo sai sót bằng văn bản trong vòng 03 ngày làm việc kể từ ngày nhận hàng."], ["DK_HD_KINH_TE_MUA_BAN_04", "FM_HD_KINH_TE", "Mua bán", 4, "Bảo hành", "Hàng hóa được bảo hành theo tiêu chuẩn của nhà sản xuất, thời hạn …… tháng kể từ ngày giao hàng."], ["DK_HD_KINH_TE_NGUYEN_TAC_01", "FM_HD_KINH_TE", "Nguyên tắc", 1, "Phạm vi hợp tác", "Hai bên thống nhất nguyên tắc mua bán, cung cấp: {DOI_TUONG}.\nSố lượng, đơn giá, thời gian giao hàng của từng lần được xác định theo đơn đặt hàng hoặc phụ lục được hai bên xác nhận; đơn đặt hàng là bộ phận không tách rời của hợp đồng này."], ["DK_HD_KINH_TE_NGUYEN_TAC_02", "FM_HD_KINH_TE", "Nguyên tắc", 2, "Giá và thanh toán", "1. Giá theo báo giá, bảng giá được hai bên xác nhận tại từng thời điểm.\n2. Phương thức thanh toán: {THANH_TOAN}; thời hạn: {GIA_THANH_TOAN}.\n3. Hai bên đối chiếu công nợ định kỳ hằng tháng."], ["DK_HD_KINH_TE_NGUYEN_TAC_03", "FM_HD_KINH_TE", "Nguyên tắc", 3, "Giao nhận hàng hóa", "Thời gian, địa điểm giao hàng theo từng đơn đặt hàng: {THUC_HIEN}. Mỗi lần giao nhận có biên bản hoặc phiếu giao hàng có chữ ký của hai bên."], ["DK_HD_KINH_TE_DICH_VU_01", "FM_HD_KINH_TE", "Dịch vụ", 1, "Nội dung dịch vụ", "Bên B cung cấp cho Bên A dịch vụ: {DOI_TUONG}.\nPhạm vi, tiêu chuẩn chất lượng theo đề xuất kỹ thuật hoặc phụ lục đính kèm."], ["DK_HD_KINH_TE_DICH_VU_02", "FM_HD_KINH_TE", "Dịch vụ", 2, "Thời gian, địa điểm thực hiện", "{THUC_HIEN}."], ["DK_HD_KINH_TE_DICH_VU_03", "FM_HD_KINH_TE", "Dịch vụ", 3, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_DICH_VU_04", "FM_HD_KINH_TE", "Dịch vụ", 4, "Nghiệm thu", "Kết quả dịch vụ được nghiệm thu bằng biên bản có xác nhận của hai bên; biên bản nghiệm thu là căn cứ thanh toán."], ["DK_HD_KINH_TE_THUE_01", "FM_HD_KINH_TE", "Thuê", 1, "Tài sản thuê", "Bên A (bên thuê) thuê của Bên B (bên cho thuê) tài sản: {DOI_TUONG} (mô tả, số lượng, hiện trạng khi bàn giao)."], ["DK_HD_KINH_TE_THUE_02", "FM_HD_KINH_TE", "Thuê", 2, "Thời hạn thuê", "Từ ngày {NGAY_HIEU_LUC} đến ngày {NGAY_HET_HAN}."], ["DK_HD_KINH_TE_THUE_03", "FM_HD_KINH_TE", "Thuê", 3, "Giá thuê, đặt cọc và thanh toán", "1. Giá thuê: {SO_TIEN} ({SO_TIEN_CHU}) mỗi kỳ ……, đã bao gồm thuế (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}; thời hạn: {GIA_THANH_TOAN}.\n3. Tiền đặt cọc (nếu có): …… đồng, được hoàn trả khi kết thúc hợp đồng sau khi trừ các khoản còn phải trả."], ["DK_HD_KINH_TE_THUE_04", "FM_HD_KINH_TE", "Thuê", 4, "Bảo quản, sửa chữa và trả lại tài sản", "Bên thuê bảo quản, sử dụng tài sản đúng công dụng và sửa chữa hư hỏng nhỏ; bên cho thuê sửa chữa hư hỏng lớn không do lỗi của bên thuê. Khi hết hạn, bên thuê trả lại tài sản đúng hiện trạng, trừ hao mòn tự nhiên (Điều 472–483 Bộ luật Dân sự 2015)."], ["DK_HD_KINH_TE_CHO_THUE_01", "FM_HD_KINH_TE", "Cho thuê", 1, "Tài sản cho thuê", "Bên A (bên cho thuê) cho Bên B (bên thuê) thuê tài sản: {DOI_TUONG} (mô tả, số lượng, hiện trạng khi bàn giao)."], ["DK_HD_KINH_TE_CHO_THUE_02", "FM_HD_KINH_TE", "Cho thuê", 2, "Thời hạn thuê", "Từ ngày {NGAY_HIEU_LUC} đến ngày {NGAY_HET_HAN}."], ["DK_HD_KINH_TE_CHO_THUE_03", "FM_HD_KINH_TE", "Cho thuê", 3, "Giá thuê, đặt cọc và thanh toán", "1. Giá thuê: {SO_TIEN} ({SO_TIEN_CHU}) mỗi kỳ ……, đã bao gồm thuế (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}; thời hạn: {GIA_THANH_TOAN}.\n3. Tiền đặt cọc (nếu có): …… đồng, được hoàn trả khi kết thúc hợp đồng sau khi trừ các khoản còn phải trả."], ["DK_HD_KINH_TE_CHO_THUE_04", "FM_HD_KINH_TE", "Cho thuê", 4, "Bảo quản, sửa chữa và trả lại tài sản", "Bên thuê bảo quản, sử dụng tài sản đúng công dụng và sửa chữa hư hỏng nhỏ; bên cho thuê sửa chữa hư hỏng lớn không do lỗi của bên thuê. Khi hết hạn, bên thuê trả lại tài sản đúng hiện trạng, trừ hao mòn tự nhiên (Điều 472–483 Bộ luật Dân sự 2015)."], ["DK_HD_KINH_TE_THI_CONG_01", "FM_HD_KINH_TE", "Thi công", 1, "Nội dung và khối lượng công việc", "{DOI_TUONG}, theo hồ sơ thiết kế và bảng khối lượng đính kèm."], ["DK_HD_KINH_TE_THI_CONG_02", "FM_HD_KINH_TE", "Thi công", 2, "Tiến độ thi công", "{THUC_HIEN}. Bên thi công lập tiến độ chi tiết và thông báo kịp thời khi có thay đổi."], ["DK_HD_KINH_TE_THI_CONG_03", "FM_HD_KINH_TE", "Thi công", 3, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_THI_CONG_04", "FM_HD_KINH_TE", "Thi công", 4, "An toàn lao động, phòng cháy và vệ sinh môi trường", "Bên thi công chịu trách nhiệm về an toàn lao động, phòng cháy chữa cháy và vệ sinh môi trường tại nơi thi công theo Luật An toàn, vệ sinh lao động 2015 và Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 2024."], ["DK_HD_KINH_TE_THI_CONG_05", "FM_HD_KINH_TE", "Thi công", 5, "Nghiệm thu, bàn giao và bảo hành", "Nghiệm thu từng hạng mục và toàn bộ công việc bằng biên bản; thời hạn bảo hành …… tháng kể từ ngày nghiệm thu bàn giao."], ["DK_HD_KINH_TE_BAO_TRI_01", "FM_HD_KINH_TE", "Bảo trì", 1, "Đối tượng bảo trì", "{DOI_TUONG}."], ["DK_HD_KINH_TE_BAO_TRI_02", "FM_HD_KINH_TE", "Bảo trì", 2, "Nội dung và tần suất bảo trì", "Bảo trì định kỳ …… lần/……; xử lý sự cố trong vòng …… giờ kể từ khi nhận thông báo. Lịch thực hiện: {THUC_HIEN}."], ["DK_HD_KINH_TE_BAO_TRI_03", "FM_HD_KINH_TE", "Bảo trì", 3, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_BAO_TRI_04", "FM_HD_KINH_TE", "Bảo trì", 4, "Nghiệm thu", "Sau mỗi lần bảo trì, hai bên lập biên bản xác nhận công việc đã thực hiện và tình trạng thiết bị."], ["DK_HD_KINH_TE_VAN_CHUYEN_01", "FM_HD_KINH_TE", "Vận chuyển", 1, "Hàng hóa và tuyến vận chuyển", "{DOI_TUONG}."], ["DK_HD_KINH_TE_VAN_CHUYEN_02", "FM_HD_KINH_TE", "Vận chuyển", 2, "Thời gian, địa điểm giao nhận", "{THUC_HIEN}."], ["DK_HD_KINH_TE_VAN_CHUYEN_03", "FM_HD_KINH_TE", "Vận chuyển", 3, "Cước phí và thanh toán", "1. Cước vận chuyển: {SO_TIEN} ({SO_TIEN_CHU}).\n2. Phương thức thanh toán: {THANH_TOAN}; thời hạn: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_VAN_CHUYEN_04", "FM_HD_KINH_TE", "Vận chuyển", 4, "Trách nhiệm đối với hàng hóa", "Bên vận chuyển chịu trách nhiệm về hàng hóa từ khi nhận đến khi giao; bồi thường mất mát, hư hỏng do lỗi của mình theo Bộ luật Dân sự 2015 và Luật Thương mại 2005."], ["DK_HD_KINH_TE_HOP_TAC_01", "FM_HD_KINH_TE", "Hợp tác", 1, "Mục đích và phạm vi hợp tác", "{DOI_TUONG}."], ["DK_HD_KINH_TE_HOP_TAC_02", "FM_HD_KINH_TE", "Hợp tác", 2, "Đóng góp của các bên", "Bên A đóng góp: ……\nBên B đóng góp: ……"], ["DK_HD_KINH_TE_HOP_TAC_03", "FM_HD_KINH_TE", "Hợp tác", 3, "Phân chia kết quả, chi phí", "Lợi nhuận, chi phí và rủi ro được phân chia theo tỷ lệ: Bên A ……%, Bên B ……% (Điều 504–512 Bộ luật Dân sự 2015)."], ["DK_HD_KINH_TE_HOP_TAC_04", "FM_HD_KINH_TE", "Hợp tác", 4, "Thời hạn hợp tác", "Từ ngày {NGAY_HIEU_LUC} đến ngày {NGAY_HET_HAN}."], ["DK_HD_KINH_TE_DAI_LY_01", "FM_HD_KINH_TE", "Đại lý", 1, "Hình thức đại lý và hàng hóa", "Bên A giao cho Bên B làm đại lý …… (bao tiêu/độc quyền/hoa hồng) đối với hàng hóa: {DOI_TUONG} (Điều 166–177 Luật Thương mại 2005)."], ["DK_HD_KINH_TE_DAI_LY_02", "FM_HD_KINH_TE", "Đại lý", 2, "Giá bán và thù lao đại lý", "Giá bán do Bên A quy định; thù lao đại lý/hoa hồng: ……% doanh số."], ["DK_HD_KINH_TE_DAI_LY_03", "FM_HD_KINH_TE", "Đại lý", 3, "Thanh toán và đối chiếu", "Phương thức thanh toán: {THANH_TOAN}; thời hạn: {GIA_THANH_TOAN}. Hai bên đối chiếu số lượng, doanh số và công nợ hằng tháng."], ["DK_HD_KINH_TE_PHAN_PHOI_01", "FM_HD_KINH_TE", "Phân phối", 1, "Sản phẩm và khu vực phân phối", "Sản phẩm: {DOI_TUONG}. Khu vực phân phối: ……"], ["DK_HD_KINH_TE_PHAN_PHOI_02", "FM_HD_KINH_TE", "Phân phối", 2, "Chỉ tiêu doanh số", "Bên B cam kết doanh số tối thiểu …… /tháng (quý)."], ["DK_HD_KINH_TE_PHAN_PHOI_03", "FM_HD_KINH_TE", "Phân phối", 3, "Giá, chiết khấu và thanh toán", "Giá theo bảng giá của Bên A tại từng thời điểm; chiết khấu ……%. Phương thức thanh toán: {THANH_TOAN}; thời hạn: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_PHAN_PHOI_04", "FM_HD_KINH_TE", "Phân phối", 4, "Hỗ trợ bán hàng và bảo hành", "Bên A hỗ trợ tài liệu, đào tạo sản phẩm và thực hiện bảo hành theo chính sách của nhà sản xuất."], ["DK_HD_KINH_TE_GIA_CONG_01", "FM_HD_KINH_TE", "Gia công", 1, "Sản phẩm gia công", "{DOI_TUONG} (quy cách, số lượng, tiêu chuẩn chất lượng theo mẫu được hai bên xác nhận)."], ["DK_HD_KINH_TE_GIA_CONG_02", "FM_HD_KINH_TE", "Gia công", 2, "Nguyên vật liệu", "Nguyên vật liệu do …… cung cấp; bên nhận gia công quản lý, sử dụng đúng mục đích và hoàn trả phần còn thừa (Điều 178–184 Luật Thương mại 2005)."], ["DK_HD_KINH_TE_GIA_CONG_03", "FM_HD_KINH_TE", "Gia công", 3, "Thời hạn giao sản phẩm", "{THUC_HIEN}."], ["DK_HD_KINH_TE_GIA_CONG_04", "FM_HD_KINH_TE", "Gia công", 4, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_GIA_CONG_05", "FM_HD_KINH_TE", "Gia công", 5, "Kiểm tra chất lượng", "Sản phẩm được kiểm tra, nghiệm thu khi giao; sản phẩm không đạt được sửa chữa hoặc làm lại bằng chi phí của bên nhận gia công."], ["DK_HD_KINH_TE_TU_VAN_01", "FM_HD_KINH_TE", "Tư vấn", 1, "Phạm vi tư vấn", "{DOI_TUONG}."], ["DK_HD_KINH_TE_TU_VAN_02", "FM_HD_KINH_TE", "Tư vấn", 2, "Sản phẩm tư vấn và tiến độ", "{THUC_HIEN}."], ["DK_HD_KINH_TE_TU_VAN_03", "FM_HD_KINH_TE", "Tư vấn", 3, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_TU_VAN_04", "FM_HD_KINH_TE", "Tư vấn", 4, "Bảo mật thông tin", "Bên tư vấn không tiết lộ thông tin, tài liệu của bên được tư vấn cho bên thứ ba khi chưa có sự đồng ý bằng văn bản."], ["DK_HD_KINH_TE_VAY_01", "FM_HD_KINH_TE", "Vay", 1, "Số tiền vay và mục đích", "1. Số tiền vay: {SO_TIEN} ({SO_TIEN_CHU}).\n2. Mục đích sử dụng: {DOI_TUONG}."], ["DK_HD_KINH_TE_VAY_02", "FM_HD_KINH_TE", "Vay", 2, "Thời hạn vay", "Từ ngày {NGAY_HIEU_LUC} đến ngày {NGAY_HET_HAN}."], ["DK_HD_KINH_TE_VAY_03", "FM_HD_KINH_TE", "Vay", 3, "Lãi suất", "Lãi suất: {LAI_SUAT}%/năm, không vượt quá 20%/năm theo Điều 468 Bộ luật Dân sự 2015. Lãi chậm trả theo Điều 466 Bộ luật Dân sự 2015."], ["DK_HD_KINH_TE_VAY_04", "FM_HD_KINH_TE", "Vay", 4, "Phương thức trả nợ", "Trả gốc và lãi theo phương thức: {THANH_TOAN}; kỳ hạn: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_VAY_05", "FM_HD_KINH_TE", "Vay", 5, "Tài sản bảo đảm", "Tài sản bảo đảm (nếu có): ……"], ["DK_HD_KINH_TE_PHAN_MEM_01", "FM_HD_KINH_TE", "Phần mềm", 1, "Phạm vi phần mềm", "{DOI_TUONG} (chức năng, yêu cầu kỹ thuật theo tài liệu đặc tả đính kèm)."], ["DK_HD_KINH_TE_PHAN_MEM_02", "FM_HD_KINH_TE", "Phần mềm", 2, "Tiến độ triển khai và đào tạo", "{THUC_HIEN}."], ["DK_HD_KINH_TE_PHAN_MEM_03", "FM_HD_KINH_TE", "Phần mềm", 3, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_PHAN_MEM_04", "FM_HD_KINH_TE", "Phần mềm", 4, "Nghiệm thu, bảo hành và bảo trì", "Nghiệm thu theo kịch bản kiểm thử được hai bên thống nhất; bảo hành lỗi …… tháng kể từ ngày nghiệm thu."], ["DK_HD_KINH_TE_PHAN_MEM_05", "FM_HD_KINH_TE", "Phần mềm", 5, "Quyền sở hữu trí tuệ", "Quyền tác giả và quyền sở hữu mã nguồn thuộc về ……; bên sử dụng được cấp quyền sử dụng theo phạm vi tại hợp đồng này (Luật Sở hữu trí tuệ)."], ["DK_HD_KINH_TE_BAN_QUYEN_01", "FM_HD_KINH_TE", "Bản quyền", 1, "Đối tượng bản quyền", "{DOI_TUONG}."], ["DK_HD_KINH_TE_BAN_QUYEN_02", "FM_HD_KINH_TE", "Bản quyền", 2, "Phạm vi cho phép sử dụng", "Hình thức: …… (độc quyền/không độc quyền); lãnh thổ: ……; thời hạn: từ ngày {NGAY_HIEU_LUC} đến ngày {NGAY_HET_HAN}."], ["DK_HD_KINH_TE_BAN_QUYEN_03", "FM_HD_KINH_TE", "Bản quyền", 3, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_BAN_QUYEN_04", "FM_HD_KINH_TE", "Bản quyền", 4, "Cam kết của bên chuyển giao", "Bên chuyển giao cam kết là chủ sở hữu hợp pháp và việc chuyển giao không xâm phạm quyền của bên thứ ba."], ["DK_HD_KINH_TE_CHUYEN_GIAO_01", "FM_HD_KINH_TE", "Chuyển giao", 1, "Đối tượng chuyển giao", "{DOI_TUONG}."], ["DK_HD_KINH_TE_CHUYEN_GIAO_02", "FM_HD_KINH_TE", "Chuyển giao", 2, "Phương thức chuyển giao", "Chuyển giao tài liệu kỹ thuật, đào tạo, hỗ trợ kỹ thuật theo Luật Chuyển giao công nghệ 2017 (sửa đổi bởi Luật số 115/2025/QH15). Thời gian, địa điểm: {THUC_HIEN}."], ["DK_HD_KINH_TE_CHUYEN_GIAO_03", "FM_HD_KINH_TE", "Chuyển giao", 3, "Giá trị hợp đồng và phương thức thanh toán", "1. Tổng giá trị hợp đồng: {SO_TIEN} ({SO_TIEN_CHU}), đã bao gồm thuế GTGT (nếu có).\n2. Phương thức thanh toán: {THANH_TOAN}.\n3. Thời hạn và điều kiện thanh toán: {GIA_THANH_TOAN}."], ["DK_HD_KINH_TE_CHUYEN_GIAO_04", "FM_HD_KINH_TE", "Chuyển giao", 4, "Cam kết chất lượng", "Bên chuyển giao bảo đảm công nghệ đạt các chỉ tiêu đã thỏa thuận và hỗ trợ khắc phục khi không đạt."], ["DK_HD_KINH_TE_CHUNG_50", "FM_HD_KINH_TE", "", 50, "Quyền và nghĩa vụ của các bên", "1. Bên A thực hiện đúng, đầy đủ nghĩa vụ đã cam kết; phối hợp, cung cấp thông tin cần thiết cho Bên B.\n2. Bên B thực hiện đúng, đầy đủ nghĩa vụ đã cam kết; thông báo kịp thời cho Bên A khi có vướng mắc.\n3. {?QUYEN_NGHIA_VU}"], ["DK_HD_KINH_TE_CHUNG_51", "FM_HD_KINH_TE", "", 51, "Phạt vi phạm và bồi thường thiệt hại", "1. Bên vi phạm nghĩa vụ phải chịu phạt {PHAT}% giá trị phần nghĩa vụ hợp đồng bị vi phạm (không vượt quá 8% theo Điều 301 Luật Thương mại 2005) và bồi thường thiệt hại thực tế phát sinh.\n2. Bên chậm thanh toán phải trả lãi trên số tiền chậm trả theo Điều 306 Luật Thương mại 2005."], ["DK_HD_KINH_TE_CHUNG_52", "FM_HD_KINH_TE", "", 52, "Bất khả kháng", "Sự kiện bất khả kháng là sự kiện xảy ra một cách khách quan, không thể lường trước và không thể khắc phục được mặc dù đã áp dụng mọi biện pháp cần thiết (Điều 156 Bộ luật Dân sự 2015). Bên gặp sự kiện bất khả kháng phải thông báo bằng văn bản cho bên kia trong vòng 07 ngày và được miễn trách nhiệm trong phạm vi bị ảnh hưởng."], ["DK_HD_KINH_TE_CHUNG_53", "FM_HD_KINH_TE", "", 53, "Giải quyết tranh chấp", "Tranh chấp phát sinh được giải quyết trên tinh thần thương lượng, hòa giải. Trường hợp không thương lượng được: {TRANH_CHAP}."], ["DK_HD_KINH_TE_CHUNG_54", "FM_HD_KINH_TE", "", 54, "Điều khoản chung", "1. Hợp đồng có hiệu lực từ ngày {NGAY_HIEU_LUC}{?DEN_HET_HAN_TEXT}.\n2. Mọi sửa đổi, bổ sung phải lập thành phụ lục có chữ ký của hai bên; phụ lục là bộ phận không tách rời của hợp đồng.\n3. Hợp đồng được lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản."], ["DK_PHU_LUC_HD_CHUNG_01", "FM_PHU_LUC_HD", "", 1, "Căn cứ lập phụ lục", "Phụ lục này được lập căn cứ Hợp đồng số {HOP_DONG_GOC} và là bộ phận không tách rời của hợp đồng."], ["DK_PHU_LUC_HD_CHUNG_02", "FM_PHU_LUC_HD", "", 2, "Nội dung sửa đổi, bổ sung", "{NOI_DUNG_SUA_DOI}"], ["DK_PHU_LUC_HD_CHUNG_03", "FM_PHU_LUC_HD", "", 3, "Điều khoản thi hành", "Các điều khoản khác của hợp đồng không được sửa đổi tại phụ lục này giữ nguyên hiệu lực. Phụ lục có hiệu lực từ ngày {NGAY_HIEU_LUC}, được lập thành 02 bản, mỗi bên giữ 01 bản."], ["DK_BB_HOP_DONG_MAC_DINH_01", "FM_BB_HOP_DONG", "*", 1, "Căn cứ", "Căn cứ Hợp đồng số {HOP_DONG_GOC} giữa hai bên."], ["DK_BB_HOP_DONG_MAC_DINH_02", "FM_BB_HOP_DONG", "*", 2, "Nội dung xác nhận", "{NOI_DUNG}"], ["DK_BB_HOP_DONG_MAC_DINH_03", "FM_BB_HOP_DONG", "*", 3, "Kết luận", "{KET_LUAN}"], ["DK_BB_HOP_DONG_MAC_DINH_04", "FM_BB_HOP_DONG", "*", 4, "Hiệu lực", "Biên bản được lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản."], ["DK_BB_HOP_DONG_THANH_LY_HOP_DONG_01", "FM_BB_HOP_DONG", "Thanh lý hợp đồng", 1, "Xác nhận thực hiện hợp đồng", "Hai bên xác nhận đã thực hiện xong các nghĩa vụ theo Hợp đồng số {HOP_DONG_GOC}. {?KET_LUAN}"], ["DK_BB_HOP_DONG_THANH_LY_HOP_DONG_02", "FM_BB_HOP_DONG", "Thanh lý hợp đồng", 2, "Giá trị quyết toán", "1. Giá trị quyết toán: {SO_TIEN} ({SO_TIEN_CHU}).\n2. Số tiền đã thanh toán: …… đồng.\n3. Số tiền còn phải thanh toán: …… đồng, thanh toán trong vòng …… ngày kể từ ngày ký biên bản."], ["DK_BB_HOP_DONG_THANH_LY_HOP_DONG_03", "FM_BB_HOP_DONG", "Thanh lý hợp đồng", 3, "Thanh lý hợp đồng", "Kể từ ngày ký biên bản này, hợp đồng được thanh lý; hai bên không còn nghĩa vụ nào khác, trừ nghĩa vụ bảo hành, bảo mật (nếu có). Biên bản được lập thành 02 bản, mỗi bên giữ 01 bản."], ["DK_THOA_THUAN_BAO_MAT_THONG_TIN_NDA_01", "FM_THOA_THUAN", "Bảo mật thông tin (NDA)", 1, "Thông tin bảo mật", "Thông tin bảo mật gồm: {PHAM_VI}, và mọi thông tin kinh doanh, kỹ thuật, dữ liệu cá nhân mà một bên tiếp cận được trong quá trình hợp tác."], ["DK_THOA_THUAN_BAO_MAT_THONG_TIN_NDA_02", "FM_THOA_THUAN", "Bảo mật thông tin (NDA)", 2, "Nghĩa vụ bảo mật", "Bên nhận thông tin không tiết lộ, sao chép hoặc sử dụng thông tin bảo mật cho mục đích khác ngoài mục đích hợp tác; chỉ cung cấp cho nhân sự cần biết và ràng buộc họ cùng nghĩa vụ bảo mật."], ["DK_THOA_THUAN_BAO_MAT_THONG_TIN_NDA_03", "FM_THOA_THUAN", "Bảo mật thông tin (NDA)", 3, "Trường hợp ngoại lệ", "Không áp dụng với thông tin đã được công khai hợp pháp hoặc phải cung cấp theo yêu cầu của cơ quan nhà nước có thẩm quyền."], ["DK_THOA_THUAN_BAO_MAT_THONG_TIN_NDA_04", "FM_THOA_THUAN", "Bảo mật thông tin (NDA)", 4, "Thời hạn bảo mật", "Trong thời gian hợp tác và …… năm kể từ khi chấm dứt; hết thời hạn hoặc khi được yêu cầu, bên nhận trả lại hoặc hủy tài liệu chứa thông tin bảo mật."], ["DK_THOA_THUAN_BAO_MAT_THONG_TIN_NDA_05", "FM_THOA_THUAN", "Bảo mật thông tin (NDA)", 5, "Vi phạm và bồi thường", "{VI_PHAM}"], ["DK_THOA_THUAN_BAO_MAT_THONG_TIN_NDA_06", "FM_THOA_THUAN", "Bảo mật thông tin (NDA)", 6, "Hiệu lực", "Thỏa thuận có hiệu lực từ ngày {NGAY_HIEU_LUC}, được lập thành 02 bản, mỗi bên giữ 01 bản."], ["DK_THOA_THUAN_BIEN_BAN_GHI_NHO_MOU_01", "FM_THOA_THUAN", "Biên bản ghi nhớ (MOU)", 1, "Nội dung ghi nhớ", "{PHAM_VI}"], ["DK_THOA_THUAN_BIEN_BAN_GHI_NHO_MOU_02", "FM_THOA_THUAN", "Biên bản ghi nhớ (MOU)", 2, "Tính chất của biên bản", "Biên bản ghi nhớ thể hiện ý định hợp tác của hai bên; các nghĩa vụ cụ thể sẽ được xác lập bằng hợp đồng riêng. Điều khoản bảo mật có hiệu lực ràng buộc kể từ ngày ký."], ["DK_THOA_THUAN_BIEN_BAN_GHI_NHO_MOU_03", "FM_THOA_THUAN", "Biên bản ghi nhớ (MOU)", 3, "Hiệu lực", "Từ ngày {NGAY_HIEU_LUC} đến ngày {NGAY_HET_HAN}."], ["DK_THOA_THUAN_MAC_DINH_01", "FM_THOA_THUAN", "*", 1, "Nội dung cam kết, thỏa thuận", "{PHAM_VI}"], ["DK_THOA_THUAN_MAC_DINH_02", "FM_THOA_THUAN", "*", 2, "Thời hạn", "Từ ngày {NGAY_HIEU_LUC} đến ngày {NGAY_HET_HAN}."], ["DK_THOA_THUAN_MAC_DINH_03", "FM_THOA_THUAN", "*", 3, "Trách nhiệm khi vi phạm", "{VI_PHAM}"], ["DK_THOA_THUAN_MAC_DINH_04", "FM_THOA_THUAN", "*", 4, "Hiệu lực", "Văn bản được lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản."]];

/** Thông tin công ty dùng cho mọi biểu mẫu (sửa trên sheet DM_CONG_TY, cột GIA_TRI). */
const COMPANY_INFO_HEADERS = ['KHOA', 'GIA_TRI', 'MO_TA'];
const COMPANY_INFO_SEEDS = [["TEN_DON_VI", "Công ty TNHH Công nghệ Tin học Phi Long", "Tên đầy đủ (in trong hợp đồng, căn cứ)"], ["TEN_DAU_TRANG", "CÔNG TY TNHH CÔNG NGHỆ\nTIN HỌC PHI LONG", "Tên in ở góc trái đầu trang Quốc hiệu (xuống dòng bằng Alt+Enter)"], ["DIA_CHI", "152-158 Hàm Nghi, Phường Thanh Khê, TP. Đà Nẵng, Việt Nam", "Địa chỉ đầy đủ"], ["DIA_CHI_NGAN", "152-158 Hàm Nghi, TP. Đà Nẵng", "Địa chỉ ngắn in dưới logo"], ["MA_SO_THUE", "0400127402", "Mã số thuế"], ["NGUOI_DAI_DIEN", "Nguyễn Khoa Long", "Người đại diện theo pháp luật"], ["CHUC_VU", "Giám đốc", "Chức vụ người đại diện"], ["SO_TAI_KHOAN", "10201 0000 618 243", "Số tài khoản"], ["NGAN_HANG", "Ngân hàng Công Thương Việt Nam – CN Đà Nẵng", "Ngân hàng"], ["DIEN_THOAI", "(0236) 3 888 000", "Điện thoại (cần xác nhận)"], ["EMAIL", "philong@philong.com.vn", "Email (cần xác nhận)"], ["WEBSITE", "www.philong.com.vn", "Website (cần xác nhận)"], ["NOI_BAN_HANH", "Đà Nẵng", "Địa danh ghi ngày tháng"]];

const FORM_REMIND_DAYS = 7;
const FORM_DRIVE_FOLDER_NAME = 'PHI LONG HR - Văn bản biểu mẫu';

const FORM_TEMPLATE_SEEDS = [
  ['FM_UY_QUYEN', 'BM-UQ-01', 'Mẫu ủy quyền', 'Ủy quyền', 'Ủy quyền nội bộ, giao nhận hồ sơ hoặc thay mặt xử lý công việc.', 1],
  ['FM_HOP_DONG', 'BM-HD-01', 'Mẫu hợp đồng', 'Lao động', 'Hợp đồng lao động, phụ lục và các nội dung thỏa thuận liên quan.', 2],
  ['FM_DE_NGHI_THANH_TOAN', 'BM-TT-01', 'Mẫu đề nghị thanh toán', 'Thanh toán', 'Đề nghị thanh toán chi phí, công tác phí hoặc khoản phải trả.', 3],
  ['FM_DE_XUAT', 'BM-DX-01', 'Mẫu đề xuất', 'Đề xuất', 'Đề xuất công việc, mua sắm, điều chuyển hoặc xử lý nghiệp vụ.', 4],
  ['FM_NGHI_PHEP', 'BM-NP-01', 'Mẫu đơn nghỉ phép', 'Nghỉ phép', 'Đăng ký nghỉ phép năm, nghỉ ốm, nghỉ thai sản hoặc nghỉ việc riêng từ ngày đến ngày.', 5],
  ['FM_DE_NGHI_TUYEN_DUNG', 'BM-NS-01', 'Mẫu đề nghị tuyển dụng', 'Nhân sự', 'Đề nghị bổ sung nhân sự theo phòng ban, bộ phận, vị trí và số lượng cần tuyển.', 6],
  ['FM_DIEU_CHUYEN_NHAN_SU', 'BM-LC-01', 'Mẫu đề xuất điều chuyển nhân sự', 'Điều chuyển', 'Đề xuất điều chuyển phòng ban, bộ phận, nhóm hoặc chức vụ của nhân viên.', 7],
  ['FM_BAN_GIAO', 'BM-BG-01', 'Mẫu biên bản bàn giao', 'Hành chính', 'Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.', 8],
  ['FM_DE_NGHI_TAM_UNG', 'BM-TA-01', 'Mẫu đề nghị tạm ứng', 'Thanh toán', 'Đề nghị tạm ứng chi phí công tác, mua sắm hoặc thực hiện công việc được giao.', 9],
  ['FM_XAC_NHAN_CONG_TAC', 'BM-CT-01', 'Mẫu xác nhận công tác', 'Hành chính', 'Xác nhận quá trình công tác, vị trí và nội dung công việc của nhân viên.', 10],
  ['FM_DE_NGHI_DAO_TAO', 'BM-DT-01', 'Mẫu đề nghị đào tạo', 'Đào tạo', 'Đề nghị tham gia khóa đào tạo, bồi dưỡng chuyên môn hoặc phát triển năng lực.', 11],
  ['FM_CAP_PHAT_TAI_SAN', 'BM-TS-01', 'Mẫu cấp phát tài sản', 'Tài sản', 'Ghi nhận cấp phát, bàn giao hoặc thu hồi tài sản, công cụ làm việc.', 12],
  ['FM_BHXH_01B', '01B-HSB', 'Mẫu 01B-HSB - Danh sách đề nghị BHXH', 'BHXH', 'Danh sách do đơn vị sử dụng lao động lập để đề nghị giải quyết chế độ ốm đau, thai sản, dưỡng sức phục hồi sức khỏe.', 13],
  ['FM_BHXH_13', '13-HSB', 'Mẫu 13-HSB - Giấy ủy quyền BHXH', 'BHXH', 'Giấy ủy quyền lĩnh thay hoặc thực hiện thủ tục BHXH; không dùng thay mẫu ủy quyền nội bộ.', 14],
  ['FM_BHXH_14', '14-HSB', 'Mẫu 14-HSB - Đơn đề nghị BHXH', 'BHXH', 'Đơn đề nghị BHXH dùng theo đúng thủ tục áp dụng, không dùng như mẫu đề nghị chung.', 15],
  ['FM_BANG_TINH', 'BM-HC-01', 'Bảng tính soạn tự do', 'Hành chính', 'Lập bảng kê, bảng tổng hợp như Excel: công thức, số tiền, gộp ô, kẻ khung; in A4 có quốc hiệu, tên công ty và chữ ký.', 1],
  ['FM_VAN_BAN_TU_DO', 'BM-HC-00', 'Văn bản soạn tự do', 'Hành chính', 'Soạn văn bản tự do như Word: công văn, thông báo, tờ trình… có sẵn quốc hiệu, tên công ty, số, ngày và chữ ký.', 0],
  ['FM_GUI_XE', 'BM-HC-02', 'Mẫu đăng ký gửi xe máy', 'Hành chính', 'Bên thuê văn phòng đăng ký danh sách, số lượng xe máy gửi tại bãi xe tòa nhà Phi Long.', 16],
  ["FMV_HOP_DONG_THU_VIEC", "BM-01-01", "Hợp đồng thử việc", "Hợp đồng", "Hợp đồng lao động, phụ lục và các nội dung thỏa thuận liên quan.", 101],
  ["FMV_HOP_DONG_MUA_BAN", "BM-01-02", "Hợp đồng mua bán", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 102],
  ["FMV_HOP_DONG_NGUYEN_TAC", "BM-01-03", "Hợp đồng nguyên tắc", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 103],
  ["FMV_HOP_DONG_DICH_VU", "BM-01-04", "Hợp đồng dịch vụ", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 104],
  ["FMV_HOP_DONG_THUE", "BM-01-05", "Hợp đồng thuê", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 105],
  ["FMV_HOP_DONG_CHO_THUE", "BM-01-06", "Hợp đồng cho thuê", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 106],
  ["FMV_HOP_DONG_THI_CONG", "BM-01-07", "Hợp đồng thi công", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 107],
  ["FMV_HOP_DONG_BAO_TRI", "BM-01-08", "Hợp đồng bảo trì", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 108],
  ["FMV_HOP_DONG_VAN_CHUYEN", "BM-01-09", "Hợp đồng vận chuyển", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 109],
  ["FMV_HOP_DONG_HOP_TAC", "BM-01-10", "Hợp đồng hợp tác", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 110],
  ["FMV_HOP_DONG_DAI_LY", "BM-01-11", "Hợp đồng đại lý", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 111],
  ["FMV_HOP_DONG_PHAN_PHOI", "BM-01-12", "Hợp đồng phân phối", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 112],
  ["FMV_HOP_DONG_GIA_CONG", "BM-01-13", "Hợp đồng gia công", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 113],
  ["FMV_HOP_DONG_TU_VAN", "BM-01-14", "Hợp đồng tư vấn", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 114],
  ["FMV_HOP_DONG_VAY", "BM-01-15", "Hợp đồng vay", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 115],
  ["FMV_HOP_DONG_PHAN_MEM", "BM-01-16", "Hợp đồng phần mềm", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 116],
  ["FMV_HOP_DONG_BAN_QUYEN", "BM-01-17", "Hợp đồng bản quyền", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 117],
  ["FMV_HOP_DONG_CHUYEN_GIAO", "BM-01-18", "Hợp đồng chuyển giao", "Hợp đồng", "Hợp đồng mua bán, nguyên tắc, dịch vụ, thuê, thi công, bảo trì, vận chuyển, hợp tác, đại lý, gia công, tư vấn, phần mềm.", 118],
  ["FMV_PHU_LUC_GIA_HAN_HOP_DONG", "BM-02-01", "Phụ lục gia hạn hợp đồng", "Phụ lục hợp đồng", "Gia hạn, điều chỉnh giá trị, khối lượng, thời gian, phạm vi công việc hoặc thông tin các bên.", 119],
  ["FMV_PHU_LUC_DIEU_CHINH_GIA_TRI_HOP_DONG", "BM-02-02", "Phụ lục điều chỉnh giá trị hợp đồng", "Phụ lục hợp đồng", "Gia hạn, điều chỉnh giá trị, khối lượng, thời gian, phạm vi công việc hoặc thông tin các bên.", 120],
  ["FMV_PHU_LUC_DIEU_CHINH_KHOI_LUONG", "BM-02-03", "Phụ lục điều chỉnh khối lượng", "Phụ lục hợp đồng", "Gia hạn, điều chỉnh giá trị, khối lượng, thời gian, phạm vi công việc hoặc thông tin các bên.", 121],
  ["FMV_PHU_LUC_DIEU_CHINH_THOI_GIAN", "BM-02-04", "Phụ lục điều chỉnh thời gian", "Phụ lục hợp đồng", "Gia hạn, điều chỉnh giá trị, khối lượng, thời gian, phạm vi công việc hoặc thông tin các bên.", 122],
  ["FMV_PHU_LUC_DIEU_CHINH_PHAM_VI_CONG_VIEC", "BM-02-05", "Phụ lục điều chỉnh phạm vi công việc", "Phụ lục hợp đồng", "Gia hạn, điều chỉnh giá trị, khối lượng, thời gian, phạm vi công việc hoặc thông tin các bên.", 123],
  ["FMV_PHU_LUC_THAY_DOI_THONG_TIN_CAC_BEN", "BM-02-06", "Phụ lục thay đổi thông tin các bên", "Phụ lục hợp đồng", "Gia hạn, điều chỉnh giá trị, khối lượng, thời gian, phạm vi công việc hoặc thông tin các bên.", 124],
  ["FMV_BIEN_BAN_NGHIEM_THU_HOP_DONG", "BM-03-01", "Biên bản nghiệm thu hợp đồng", "Biên bản hợp đồng", "Biên bản nghiệm thu, bàn giao, đối chiếu, xác nhận khối lượng, thanh lý hợp đồng.", 125],
  ["FMV_BIEN_BAN_BAN_GIAO_THEO_HOP_DONG", "BM-03-02", "Biên bản bàn giao theo hợp đồng", "Biên bản hợp đồng", "Biên bản nghiệm thu, bàn giao, đối chiếu, xác nhận khối lượng, thanh lý hợp đồng.", 126],
  ["FMV_BIEN_BAN_DOI_CHIEU_HOP_DONG", "BM-03-03", "Biên bản đối chiếu hợp đồng", "Biên bản hợp đồng", "Biên bản nghiệm thu, bàn giao, đối chiếu, xác nhận khối lượng, thanh lý hợp đồng.", 127],
  ["FMV_BIEN_BAN_XAC_NHAN_KHOI_LUONG", "BM-03-04", "Biên bản xác nhận khối lượng", "Biên bản hợp đồng", "Biên bản nghiệm thu, bàn giao, đối chiếu, xác nhận khối lượng, thanh lý hợp đồng.", 128],
  ["FMV_BIEN_BAN_THANH_LY_HOP_DONG", "BM-03-05", "Biên bản thanh lý hợp đồng", "Biên bản hợp đồng", "Biên bản nghiệm thu, bàn giao, đối chiếu, xác nhận khối lượng, thanh lý hợp đồng.", 129],
  ["FMV_BAN_CAM_KET", "BM-16-01", "Bản cam kết", "Cam kết – Thỏa thuận", "Cam kết, bảo mật (NDA), biên bản ghi nhớ (MOU), thỏa thuận nguyên tắc, trách nhiệm, sử dụng tài sản.", 130],
  ["FMV_THOA_THUAN_BAO_MAT_THONG_TIN_NDA", "BM-16-02", "Thỏa thuận bảo mật thông tin (NDA)", "Cam kết – Thỏa thuận", "Cam kết, bảo mật (NDA), biên bản ghi nhớ (MOU), thỏa thuận nguyên tắc, trách nhiệm, sử dụng tài sản.", 131],
  ["FMV_BIEN_BAN_GHI_NHO_MOU", "BM-16-03", "Biên bản ghi nhớ (MOU)", "Cam kết – Thỏa thuận", "Cam kết, bảo mật (NDA), biên bản ghi nhớ (MOU), thỏa thuận nguyên tắc, trách nhiệm, sử dụng tài sản.", 132],
  ["FMV_THOA_THUAN_NGUYEN_TAC", "BM-16-04", "Thỏa thuận nguyên tắc", "Cam kết – Thỏa thuận", "Cam kết, bảo mật (NDA), biên bản ghi nhớ (MOU), thỏa thuận nguyên tắc, trách nhiệm, sử dụng tài sản.", 133],
  ["FMV_CAM_KET_TRACH_NHIEM", "BM-16-05", "Cam kết trách nhiệm", "Cam kết – Thỏa thuận", "Cam kết, bảo mật (NDA), biên bản ghi nhớ (MOU), thỏa thuận nguyên tắc, trách nhiệm, sử dụng tài sản.", 134],
  ["FMV_CAM_KET_SU_DUNG_TAI_SAN", "BM-16-06", "Cam kết sử dụng tài sản", "Cam kết – Thỏa thuận", "Cam kết, bảo mật (NDA), biên bản ghi nhớ (MOU), thỏa thuận nguyên tắc, trách nhiệm, sử dụng tài sản.", 135],
  ["FMV_DON_XIN_NGHI_KHONG_LUONG", "BM-04-01", "Đơn xin nghỉ không lương", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 136],
  ["FMV_DON_XIN_NGHI_VIEC", "BM-04-02", "Đơn xin nghỉ việc", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 137],
  ["FMV_DON_XIN_VIEC", "BM-04-03", "Đơn xin việc", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 138],
  ["FMV_DON_XIN_DIEU_CHUYEN", "BM-04-04", "Đơn xin điều chuyển", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 139],
  ["FMV_DON_XIN_XAC_NHAN", "BM-04-05", "Đơn xin xác nhận", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 140],
  ["FMV_DON_DE_NGHI", "BM-04-06", "Đơn đề nghị", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 141],
  ["FMV_DON_KHIEU_NAI", "BM-04-07", "Đơn khiếu nại", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 142],
  ["FMV_BAN_GIAI_TRINH", "BM-04-08", "Bản giải trình", "Mẫu đơn", "Đơn xin nghỉ không lương, nghỉ việc, xin việc, điều chuyển, xác nhận, đề nghị, khiếu nại, giải trình.", 143],
  ["FMV_DE_NGHI_THANH_TOAN_NHA_CUNG_CAP", "BM-05-01", "Đề nghị thanh toán nhà cung cấp", "Đề nghị thanh toán", "Đề nghị thanh toán chi phí, công tác phí hoặc khoản phải trả.", 144],
  ["FMV_DE_NGHI_THANH_TOAN_HOP_DONG", "BM-05-02", "Đề nghị thanh toán hợp đồng", "Đề nghị thanh toán", "Đề nghị thanh toán chi phí, công tác phí hoặc khoản phải trả.", 145],
  ["FMV_DE_NGHI_HOAN_UNG", "BM-05-03", "Đề nghị hoàn ứng", "Đề nghị thanh toán", "Đề nghị thanh toán chi phí, công tác phí hoặc khoản phải trả.", 146],
  ["FMV_DE_NGHI_THANH_TOAN_CHI_PHI", "BM-05-04", "Đề nghị thanh toán chi phí", "Đề nghị thanh toán", "Đề nghị thanh toán chi phí, công tác phí hoặc khoản phải trả.", 147],
  ["FMV_DE_NGHI_THANH_TOAN_CONG_TAC_PHI", "BM-05-05", "Đề nghị thanh toán công tác phí", "Đề nghị thanh toán", "Đề nghị thanh toán chi phí, công tác phí hoặc khoản phải trả.", 148],
  ["FMV_DE_NGHI_TAM_UNG_MUA_HANG", "BM-06-01", "Đề nghị tạm ứng mua hàng", "Đề nghị tạm ứng", "Đề nghị tạm ứng chi phí công tác, mua sắm hoặc thực hiện công việc được giao.", 149],
  ["FMV_DE_NGHI_TAM_UNG_CONG_TAC", "BM-06-02", "Đề nghị tạm ứng công tác", "Đề nghị tạm ứng", "Đề nghị tạm ứng chi phí công tác, mua sắm hoặc thực hiện công việc được giao.", 150],
  ["FMV_DE_NGHI_TAM_UNG_THI_CONG", "BM-06-03", "Đề nghị tạm ứng thi công", "Đề nghị tạm ứng", "Đề nghị tạm ứng chi phí công tác, mua sắm hoặc thực hiện công việc được giao.", 151],
  ["FMV_DE_NGHI_TAM_UNG_SU_KIEN", "BM-06-04", "Đề nghị tạm ứng sự kiện", "Đề nghị tạm ứng", "Đề nghị tạm ứng chi phí công tác, mua sắm hoặc thực hiện công việc được giao.", 152],
  ["FMV_DE_NGHI_TAM_UNG_CHI_PHI_HOAT_DONG", "BM-06-05", "Đề nghị tạm ứng chi phí hoạt động", "Đề nghị tạm ứng", "Đề nghị tạm ứng chi phí công tác, mua sắm hoặc thực hiện công việc được giao.", 153],
  ["FMV_DE_NGHI_MUA_VAT_TU", "BM-07-01", "Đề nghị mua vật tư", "Đề nghị mua hàng", "Đề nghị mua vật tư, thiết bị, công cụ dụng cụ, hàng hóa, dịch vụ.", 154],
  ["FMV_DE_NGHI_MUA_THIET_BI", "BM-07-02", "Đề nghị mua thiết bị", "Đề nghị mua hàng", "Đề nghị mua vật tư, thiết bị, công cụ dụng cụ, hàng hóa, dịch vụ.", 155],
  ["FMV_DE_NGHI_MUA_CONG_CU_DUNG_CU", "BM-07-03", "Đề nghị mua công cụ dụng cụ", "Đề nghị mua hàng", "Đề nghị mua vật tư, thiết bị, công cụ dụng cụ, hàng hóa, dịch vụ.", 156],
  ["FMV_DE_NGHI_MUA_HANG_HOA", "BM-07-04", "Đề nghị mua hàng hóa", "Đề nghị mua hàng", "Đề nghị mua vật tư, thiết bị, công cụ dụng cụ, hàng hóa, dịch vụ.", 157],
  ["FMV_DE_NGHI_MUA_DICH_VU", "BM-07-05", "Đề nghị mua dịch vụ", "Đề nghị mua hàng", "Đề nghị mua vật tư, thiết bị, công cụ dụng cụ, hàng hóa, dịch vụ.", 158],
  ["FMV_DE_XUAT_MUA_SAM", "BM-08-01", "Đề xuất mua sắm", "Đề xuất", "Đề xuất công việc, mua sắm, điều chuyển hoặc xử lý nghiệp vụ.", 159],
  ["FMV_DE_XUAT_SUA_CHUA", "BM-08-02", "Đề xuất sửa chữa", "Đề xuất", "Đề xuất công việc, mua sắm, điều chuyển hoặc xử lý nghiệp vụ.", 160],
  ["FMV_DE_XUAT_DAU_TU", "BM-08-03", "Đề xuất đầu tư", "Đề xuất", "Đề xuất công việc, mua sắm, điều chuyển hoặc xử lý nghiệp vụ.", 161],
  ["FMV_DE_XUAT_THAY_THE_THIET_BI", "BM-08-04", "Đề xuất thay thế thiết bị", "Đề xuất", "Đề xuất công việc, mua sắm, điều chuyển hoặc xử lý nghiệp vụ.", 162],
  ["FMV_DE_XUAT_CAP_NGAN_SACH", "BM-08-05", "Đề xuất cấp ngân sách", "Đề xuất", "Đề xuất công việc, mua sắm, điều chuyển hoặc xử lý nghiệp vụ.", 163],
  ["FMV_DE_XUAT_CAI_TIEN_CONG_VIEC", "BM-08-06", "Đề xuất cải tiến công việc", "Đề xuất", "Đề xuất công việc, mua sắm, điều chuyển hoặc xử lý nghiệp vụ.", 164],
  ["FMV_TO_TRINH_XIN_CHU_TRUONG", "BM-09-01", "Tờ trình xin chủ trương", "Tờ trình", "Xin chủ trương, phê duyệt mua sắm, thanh toán, đầu tư, nhân sự, ngân sách, sửa chữa.", 165],
  ["FMV_TO_TRINH_PHE_DUYET_MUA_SAM", "BM-09-02", "Tờ trình phê duyệt mua sắm", "Tờ trình", "Xin chủ trương, phê duyệt mua sắm, thanh toán, đầu tư, nhân sự, ngân sách, sửa chữa.", 166],
  ["FMV_TO_TRINH_PHE_DUYET_THANH_TOAN", "BM-09-03", "Tờ trình phê duyệt thanh toán", "Tờ trình", "Xin chủ trương, phê duyệt mua sắm, thanh toán, đầu tư, nhân sự, ngân sách, sửa chữa.", 167],
  ["FMV_TO_TRINH_DAU_TU", "BM-09-04", "Tờ trình đầu tư", "Tờ trình", "Xin chủ trương, phê duyệt mua sắm, thanh toán, đầu tư, nhân sự, ngân sách, sửa chữa.", 168],
  ["FMV_TO_TRINH_NHAN_SU", "BM-09-05", "Tờ trình nhân sự", "Tờ trình", "Xin chủ trương, phê duyệt mua sắm, thanh toán, đầu tư, nhân sự, ngân sách, sửa chữa.", 169],
  ["FMV_TO_TRINH_NGAN_SACH", "BM-09-06", "Tờ trình ngân sách", "Tờ trình", "Xin chủ trương, phê duyệt mua sắm, thanh toán, đầu tư, nhân sự, ngân sách, sửa chữa.", 170],
  ["FMV_TO_TRINH_SUA_CHUA", "BM-09-07", "Tờ trình sửa chữa", "Tờ trình", "Xin chủ trương, phê duyệt mua sắm, thanh toán, đầu tư, nhân sự, ngân sách, sửa chữa.", 171],
  ["FMV_BIEN_BAN_HOP", "BM-10-01", "Biên bản họp", "Biên bản", "Biên bản họp, làm việc, xác nhận, kiểm tra.", 172],
  ["FMV_BIEN_BAN_LAM_VIEC", "BM-10-02", "Biên bản làm việc", "Biên bản", "Biên bản họp, làm việc, xác nhận, kiểm tra.", 173],
  ["FMV_BIEN_BAN_XAC_NHAN", "BM-10-03", "Biên bản xác nhận", "Biên bản", "Biên bản họp, làm việc, xác nhận, kiểm tra.", 174],
  ["FMV_BIEN_BAN_NGHIEM_THU", "BM-10-04", "Biên bản nghiệm thu", "Biên bản", "Nghiệm thu hàng hóa, thiết bị, dịch vụ, công việc, thi công, khối lượng.", 175],
  ["FMV_BIEN_BAN_KIEM_KE", "BM-10-05", "Biên bản kiểm kê", "Biên bản", "Kiểm kê hàng hóa, kho, tài sản, thiết bị, công cụ dụng cụ.", 176],
  ["FMV_BIEN_BAN_DOI_CHIEU", "BM-10-06", "Biên bản đối chiếu", "Biên bản", "Biên bản họp, làm việc, xác nhận, kiểm tra.", 177],
  ["FMV_BIEN_BAN_SU_CO", "BM-10-07", "Biên bản sự cố", "Biên bản", "Biên bản sự cố, vi phạm, mất tài sản, hư hỏng, bồi thường, giải trình.", 178],
  ["FMV_BIEN_BAN_VI_PHAM", "BM-10-08", "Biên bản vi phạm", "Biên bản", "Biên bản sự cố, vi phạm, mất tài sản, hư hỏng, bồi thường, giải trình.", 179],
  ["FMV_BIEN_BAN_MAT_HONG_TAI_SAN", "BM-10-09", "Biên bản mất / hỏng tài sản", "Biên bản", "Biên bản sự cố, vi phạm, mất tài sản, hư hỏng, bồi thường, giải trình.", 180],
  ["FMV_QUYET_DINH_BO_NHIEM", "BM-11-01", "Quyết định bổ nhiệm", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 181],
  ["FMV_QUYET_DINH_MIEN_NHIEM", "BM-11-02", "Quyết định miễn nhiệm", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 182],
  ["FMV_QUYET_DINH_DIEU_CHUYEN", "BM-11-03", "Quyết định điều chuyển", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 183],
  ["FMV_QUYET_DINH_TIEP_NHAN", "BM-11-04", "Quyết định tiếp nhận", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 184],
  ["FMV_QUYET_DINH_TANG_LUONG", "BM-11-05", "Quyết định tăng lương", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 185],
  ["FMV_QUYET_DINH_KHEN_THUONG", "BM-11-06", "Quyết định khen thưởng", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 186],
  ["FMV_QUYET_DINH_KY_LUAT", "BM-11-07", "Quyết định kỷ luật", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 187],
  ["FMV_QUYET_DINH_THANH_LAP_TO_BAN", "BM-11-08", "Quyết định thành lập tổ/ban", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 188],
  ["FMV_QUYET_DINH_PHAN_CONG_NHIEM_VU", "BM-11-09", "Quyết định phân công nhiệm vụ", "Quyết định", "Bổ nhiệm, miễn nhiệm, điều chuyển, tiếp nhận, tăng lương, khen thưởng, kỷ luật, thành lập tổ/ban, phân công.", 189],
  ["FMV_THONG_BAO_NOI_BO", "BM-12-01", "Thông báo nội bộ", "Thông báo", "Thông báo nội bộ, nghỉ lễ, lịch làm việc, nhân sự, chính sách, sự kiện, thay đổi quy định.", 190],
  ["FMV_THONG_BAO_NGHI_LE", "BM-12-02", "Thông báo nghỉ lễ", "Thông báo", "Thông báo nội bộ, nghỉ lễ, lịch làm việc, nhân sự, chính sách, sự kiện, thay đổi quy định.", 191],
  ["FMV_THONG_BAO_LICH_LAM_VIEC", "BM-12-03", "Thông báo lịch làm việc", "Thông báo", "Thông báo nội bộ, nghỉ lễ, lịch làm việc, nhân sự, chính sách, sự kiện, thay đổi quy định.", 192],
  ["FMV_THONG_BAO_NHAN_SU", "BM-12-04", "Thông báo nhân sự", "Thông báo", "Thông báo nội bộ, nghỉ lễ, lịch làm việc, nhân sự, chính sách, sự kiện, thay đổi quy định.", 193],
  ["FMV_THONG_BAO_CHINH_SACH", "BM-12-05", "Thông báo chính sách", "Thông báo", "Thông báo nội bộ, nghỉ lễ, lịch làm việc, nhân sự, chính sách, sự kiện, thay đổi quy định.", 194],
  ["FMV_THONG_BAO_SU_KIEN", "BM-12-06", "Thông báo sự kiện", "Thông báo", "Thông báo nội bộ, nghỉ lễ, lịch làm việc, nhân sự, chính sách, sự kiện, thay đổi quy định.", 195],
  ["FMV_THONG_BAO_THAY_DOI_QUY_DINH", "BM-12-07", "Thông báo thay đổi quy định", "Thông báo", "Thông báo nội bộ, nghỉ lễ, lịch làm việc, nhân sự, chính sách, sự kiện, thay đổi quy định.", 196],
  ["FMV_CONG_VAN_DI", "BM-13-01", "Công văn đi", "Công văn", "Công văn đi, đến, đề nghị, trả lời, phúc đáp, giải trình, xác nhận.", 197],
  ["FMV_CONG_VAN_DEN", "BM-13-02", "Công văn đến", "Công văn", "Công văn đi, đến, đề nghị, trả lời, phúc đáp, giải trình, xác nhận.", 198],
  ["FMV_CONG_VAN_DE_NGHI", "BM-13-03", "Công văn đề nghị", "Công văn", "Công văn đi, đến, đề nghị, trả lời, phúc đáp, giải trình, xác nhận.", 199],
  ["FMV_CONG_VAN_TRA_LOI", "BM-13-04", "Công văn trả lời", "Công văn", "Công văn đi, đến, đề nghị, trả lời, phúc đáp, giải trình, xác nhận.", 200],
  ["FMV_CONG_VAN_PHUC_DAP", "BM-13-05", "Công văn phúc đáp", "Công văn", "Công văn đi, đến, đề nghị, trả lời, phúc đáp, giải trình, xác nhận.", 201],
  ["FMV_CONG_VAN_GIAI_TRINH", "BM-13-06", "Công văn giải trình", "Công văn", "Công văn đi, đến, đề nghị, trả lời, phúc đáp, giải trình, xác nhận.", 202],
  ["FMV_CONG_VAN_XAC_NHAN", "BM-13-07", "Công văn xác nhận", "Công văn", "Công văn đi, đến, đề nghị, trả lời, phúc đáp, giải trình, xác nhận.", 203],
  ["FMV_GIAY_UY_QUYEN_KY", "BM-14-01", "Giấy ủy quyền ký", "Giấy ủy quyền", "Ủy quyền nội bộ, giao nhận hồ sơ hoặc thay mặt xử lý công việc.", 204],
  ["FMV_GIAY_UY_QUYEN_GIAO_DICH", "BM-14-02", "Giấy ủy quyền giao dịch", "Giấy ủy quyền", "Ủy quyền nội bộ, giao nhận hồ sơ hoặc thay mặt xử lý công việc.", 205],
  ["FMV_GIAY_UY_QUYEN_NHAN_HANG", "BM-14-03", "Giấy ủy quyền nhận hàng", "Giấy ủy quyền", "Ủy quyền nội bộ, giao nhận hồ sơ hoặc thay mặt xử lý công việc.", 206],
  ["FMV_GIAY_UY_QUYEN_LAM_VIEC_NGAN_HANG_CO_QUAN", "BM-14-04", "Giấy ủy quyền làm việc ngân hàng / cơ quan", "Giấy ủy quyền", "Ủy quyền nội bộ, giao nhận hồ sơ hoặc thay mặt xử lý công việc.", 207],
  ["FMV_GIAY_UY_QUYEN_THUC_HIEN_THU_TUC", "BM-14-05", "Giấy ủy quyền thực hiện thủ tục", "Giấy ủy quyền", "Ủy quyền nội bộ, giao nhận hồ sơ hoặc thay mặt xử lý công việc.", 208],
  ["FMV_GIAY_GIOI_THIEU_DI_CONG_TAC", "BM-15-01", "Giấy giới thiệu đi công tác", "Giấy giới thiệu", "Giới thiệu đi công tác, liên hệ đối tác, ngân hàng, cơ quan nhà nước.", 209],
  ["FMV_GIAY_GIOI_THIEU_LIEN_HE_DOI_TAC", "BM-15-02", "Giấy giới thiệu liên hệ đối tác", "Giấy giới thiệu", "Giới thiệu đi công tác, liên hệ đối tác, ngân hàng, cơ quan nhà nước.", 210],
  ["FMV_GIAY_GIOI_THIEU_LAM_VIEC_NGAN_HANG", "BM-15-03", "Giấy giới thiệu làm việc ngân hàng", "Giấy giới thiệu", "Giới thiệu đi công tác, liên hệ đối tác, ngân hàng, cơ quan nhà nước.", 211],
  ["FMV_GIAY_GIOI_THIEU_LAM_VIEC_CO_QUAN_NHA_NUOC", "BM-15-04", "Giấy giới thiệu làm việc cơ quan nhà nước", "Giấy giới thiệu", "Giới thiệu đi công tác, liên hệ đối tác, ngân hàng, cơ quan nhà nước.", 212],
  ["FMV_DE_NGHI_DI_CONG_TAC", "BM-28-01", "Đề nghị đi công tác", "Công tác", "Đề nghị công tác, kế hoạch công tác, quyết toán công tác phí.", 213],
  ["FMV_KE_HOACH_CONG_TAC", "BM-28-02", "Kế hoạch công tác", "Công tác", "Đề nghị công tác, kế hoạch công tác, quyết toán công tác phí.", 214],
  ["FMV_QUYET_TOAN_CONG_TAC_PHI", "BM-28-03", "Quyết toán công tác phí", "Công tác", "Đề nghị công tác, kế hoạch công tác, quyết toán công tác phí.", 215],
  ["FMV_KE_HOACH_NGAY", "BM-29-01", "Kế hoạch ngày", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 216],
  ["FMV_KE_HOACH_TUAN", "BM-29-02", "Kế hoạch tuần", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 217],
  ["FMV_KE_HOACH_THANG", "BM-29-03", "Kế hoạch tháng", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 218],
  ["FMV_KE_HOACH_NAM", "BM-29-04", "Kế hoạch năm", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 219],
  ["FMV_KE_HOACH_KINH_DOANH", "BM-29-05", "Kế hoạch kinh doanh", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 220],
  ["FMV_KE_HOACH_NHAN_SU", "BM-29-06", "Kế hoạch nhân sự", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 221],
  ["FMV_KE_HOACH_MUA_SAM", "BM-29-07", "Kế hoạch mua sắm", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 222],
  ["FMV_KE_HOACH_BAO_TRI", "BM-29-08", "Kế hoạch bảo trì", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 223],
  ["FMV_KE_HOACH_NGAN_SACH", "BM-29-09", "Kế hoạch ngân sách", "Kế hoạch", "Kế hoạch ngày, tuần, tháng, năm; kinh doanh, nhân sự, mua sắm, bảo trì, ngân sách.", 224],
  ["FMV_BAO_CAO_CONG_VIEC", "BM-30-01", "Báo cáo công việc", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 225],
  ["FMV_BAO_CAO_KINH_DOANH", "BM-30-02", "Báo cáo kinh doanh", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 226],
  ["FMV_BAO_CAO_TAI_CHINH", "BM-30-03", "Báo cáo tài chính", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 227],
  ["FMV_BAO_CAO_NHAN_SU", "BM-30-04", "Báo cáo nhân sự", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 228],
  ["FMV_BAO_CAO_KHO", "BM-30-05", "Báo cáo kho", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 229],
  ["FMV_BAO_CAO_KY_THUAT", "BM-30-06", "Báo cáo kỹ thuật", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 230],
  ["FMV_BAO_CAO_BAO_TRI", "BM-30-07", "Báo cáo bảo trì", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 231],
  ["FMV_BAO_CAO_SU_CO", "BM-30-08", "Báo cáo sự cố", "Báo cáo", "Báo cáo công việc, kinh doanh, tài chính, nhân sự, kho, kỹ thuật, bảo trì, sự cố.", 232],
  ["FMV_BIEN_BAN_BAN_GIAO_CONG_VIEC", "BM-37-01", "Biên bản bàn giao công việc", "Bàn giao", "Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.", 233],
  ["FMV_BIEN_BAN_BAN_GIAO_TAI_SAN", "BM-37-02", "Biên bản bàn giao tài sản", "Bàn giao", "Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.", 234],
  ["FMV_BIEN_BAN_BAN_GIAO_THIET_BI", "BM-37-03", "Biên bản bàn giao thiết bị", "Bàn giao", "Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.", 235],
  ["FMV_BIEN_BAN_BAN_GIAO_HO_SO", "BM-37-04", "Biên bản bàn giao hồ sơ", "Bàn giao", "Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.", 236],
  ["FMV_BIEN_BAN_BAN_GIAO_MAT_BANG", "BM-37-05", "Biên bản bàn giao mặt bằng", "Bàn giao", "Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.", 237],
  ["FMV_BIEN_BAN_BAN_GIAO_TAI_KHOAN", "BM-37-06", "Biên bản bàn giao tài khoản", "Bàn giao", "Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.", 238],
  ["FMV_BIEN_BAN_BAN_GIAO_CHUC_VU", "BM-37-07", "Biên bản bàn giao chức vụ", "Bàn giao", "Bàn giao công việc, hồ sơ và tài sản khi thay đổi vị trí hoặc nghỉ việc.", 239],
  ["FMV_BIEN_BAN_MAT_TAI_SAN", "BM-40-01", "Biên bản mất tài sản", "Sự cố – vi phạm", "Biên bản sự cố, vi phạm, mất tài sản, hư hỏng, bồi thường, giải trình.", 240],
  ["FMV_BIEN_BAN_HU_HONG_TAI_SAN", "BM-40-02", "Biên bản hư hỏng tài sản", "Sự cố – vi phạm", "Biên bản sự cố, vi phạm, mất tài sản, hư hỏng, bồi thường, giải trình.", 241],
  ["FMV_BIEN_BAN_BOI_THUONG", "BM-40-03", "Biên bản bồi thường", "Sự cố – vi phạm", "Biên bản sự cố, vi phạm, mất tài sản, hư hỏng, bồi thường, giải trình.", 242],
  ["FMV_PHIEU_THONG_TIN_NHAN_VIEN", "BM-22-01", "Phiếu thông tin nhân viên", "Nhân sự", "Phiếu thông tin nhân viên, tiếp nhận, đánh giá thử việc, đánh giá định kỳ, tăng lương, nghỉ việc.", 243],
  ["FMV_PHIEU_TIEP_NHAN_NHAN_SU", "BM-22-02", "Phiếu tiếp nhận nhân sự", "Nhân sự", "Phiếu thông tin nhân viên, tiếp nhận, đánh giá thử việc, đánh giá định kỳ, tăng lương, nghỉ việc.", 244],
  ["FMV_PHIEU_DANH_GIA_THU_VIEC", "BM-22-03", "Phiếu đánh giá thử việc", "Nhân sự", "Phiếu thông tin nhân viên, tiếp nhận, đánh giá thử việc, đánh giá định kỳ, tăng lương, nghỉ việc.", 245],
  ["FMV_PHIEU_DANH_GIA_NHAN_VIEN_DINH_KY", "BM-22-04", "Phiếu đánh giá nhân viên định kỳ", "Nhân sự", "Phiếu thông tin nhân viên, tiếp nhận, đánh giá thử việc, đánh giá định kỳ, tăng lương, nghỉ việc.", 246],
  ["FMV_DE_NGHI_TANG_LUONG", "BM-22-05", "Đề nghị tăng lương", "Nhân sự", "Bảng lương, phụ cấp, thưởng, đề nghị tăng lương, xác nhận thu nhập.", 247],
  ["FMV_PHIEU_THU_TUC_NGHI_VIEC", "BM-22-06", "Phiếu thủ tục nghỉ việc", "Nhân sự", "Phiếu thông tin nhân viên, tiếp nhận, đánh giá thử việc, đánh giá định kỳ, tăng lương, nghỉ việc.", 248],
  ["FMV_PHIEU_DANG_KY_TANG_CA", "BM-23-01", "Phiếu đăng ký tăng ca", "Chấm công – nghỉ phép", "Đăng ký tăng ca, đi muộn/về sớm, công tác, điều chỉnh chấm công.", 249],
  ["FMV_PHIEU_GIAI_TRINH_DI_MUON_VE_SOM", "BM-23-02", "Phiếu giải trình đi muộn / về sớm", "Chấm công – nghỉ phép", "Đăng ký tăng ca, đi muộn/về sớm, công tác, điều chỉnh chấm công.", 250],
  ["FMV_PHIEU_DANG_KY_DI_CONG_TAC", "BM-23-03", "Phiếu đăng ký đi công tác", "Chấm công – nghỉ phép", "Đăng ký tăng ca, đi muộn/về sớm, công tác, điều chỉnh chấm công.", 251],
  ["FMV_PHIEU_DIEU_CHINH_CHAM_CONG", "BM-23-04", "Phiếu điều chỉnh chấm công", "Chấm công – nghỉ phép", "Đăng ký tăng ca, đi muộn/về sớm, công tác, điều chỉnh chấm công.", 252],
  ["FMV_BANG_LUONG", "BM-24-01", "Bảng lương", "Lương – chế độ", "Bảng lương, phụ cấp, thưởng, đề nghị tăng lương, xác nhận thu nhập.", 253],
  ["FMV_DE_NGHI_PHU_CAP", "BM-24-02", "Đề nghị phụ cấp", "Lương – chế độ", "Bảng lương, phụ cấp, thưởng, đề nghị tăng lương, xác nhận thu nhập.", 254],
  ["FMV_DE_NGHI_THUONG", "BM-24-03", "Đề nghị thưởng", "Lương – chế độ", "Bảng lương, phụ cấp, thưởng, đề nghị tăng lương, xác nhận thu nhập.", 255],
  ["FMV_GIAY_XAC_NHAN_THU_NHAP", "BM-24-04", "Giấy xác nhận thu nhập", "Lương – chế độ", "Bảng lương, phụ cấp, thưởng, đề nghị tăng lương, xác nhận thu nhập.", 256],
  ["FMV_BAN_MO_TA_CONG_VIEC_JD", "BM-25-01", "Bản mô tả công việc (JD)", "Tuyển dụng", "Mô tả công việc (JD), đánh giá phỏng vấn, thư mời nhận việc.", 257],
  ["FMV_PHIEU_DANH_GIA_PHONG_VAN", "BM-25-02", "Phiếu đánh giá phỏng vấn", "Tuyển dụng", "Mô tả công việc (JD), đánh giá phỏng vấn, thư mời nhận việc.", 258],
  ["FMV_THU_MOI_NHAN_VIEC", "BM-25-03", "Thư mời nhận việc", "Tuyển dụng", "Mô tả công việc (JD), đánh giá phỏng vấn, thư mời nhận việc.", 259],
  ["FMV_KE_HOACH_DAO_TAO", "BM-26-01", "Kế hoạch đào tạo", "Đào tạo", "Kế hoạch đào tạo, danh sách học viên, đánh giá kết quả, chứng nhận.", 260],
  ["FMV_DANH_SACH_HOC_VIEN_DAO_TAO", "BM-26-02", "Danh sách học viên đào tạo", "Đào tạo", "Kế hoạch đào tạo, danh sách học viên, đánh giá kết quả, chứng nhận.", 261],
  ["FMV_PHIEU_DANH_GIA_KET_QUA_DAO_TAO", "BM-26-03", "Phiếu đánh giá kết quả đào tạo", "Đào tạo", "Kế hoạch đào tạo, danh sách học viên, đánh giá kết quả, chứng nhận.", 262],
  ["FMV_GIAY_CHUNG_NHAN_DAO_TAO", "BM-26-04", "Giấy chứng nhận đào tạo", "Đào tạo", "Kế hoạch đào tạo, danh sách học viên, đánh giá kết quả, chứng nhận.", 263],
  ["FMV_DE_XUAT_KHEN_THUONG", "BM-27-01", "Đề xuất khen thưởng", "Khen thưởng – kỷ luật", "Đề xuất khen thưởng, đề xuất kỷ luật, biên bản, bản giải trình.", 264],
  ["FMV_DE_XUAT_KY_LUAT", "BM-27-02", "Đề xuất kỷ luật", "Khen thưởng – kỷ luật", "Đề xuất khen thưởng, đề xuất kỷ luật, biên bản, bản giải trình.", 265],
  ["FMV_BIEN_BAN_VI_PHAM_KY_LUAT", "BM-27-03", "Biên bản vi phạm kỷ luật", "Khen thưởng – kỷ luật", "Đề xuất khen thưởng, đề xuất kỷ luật, biên bản, bản giải trình.", 266],
  ["FMV_PHIEU_THU", "BM-19-01", "Phiếu thu", "Phiếu thu – chi", "Phiếu thu, phiếu chi, đề nghị chi, xác nhận thu/chi.", 267],
  ["FMV_PHIEU_CHI", "BM-19-02", "Phiếu chi", "Phiếu thu – chi", "Phiếu thu, phiếu chi, đề nghị chi, xác nhận thu/chi.", 268],
  ["FMV_DE_NGHI_CHI", "BM-19-03", "Đề nghị chi", "Phiếu thu – chi", "Phiếu thu, phiếu chi, đề nghị chi, xác nhận thu/chi.", 269],
  ["FMV_GIAY_XAC_NHAN_THU_CHI", "BM-19-04", "Giấy xác nhận thu / chi", "Phiếu thu – chi", "Phiếu thu, phiếu chi, đề nghị chi, xác nhận thu/chi.", 270],
  ["FMV_BANG_KE_HOA_DON_CHUNG_TU", "BM-41-01", "Bảng kê hóa đơn, chứng từ", "Tài chính – kế toán", "Hóa đơn, chứng từ, ủy nhiệm chi (UNC), đối chiếu công nợ, quyết toán.", 271],
  ["FMV_UY_NHIEM_CHI_UNC", "BM-41-02", "Ủy nhiệm chi (UNC)", "Tài chính – kế toán", "Hóa đơn, chứng từ, ủy nhiệm chi (UNC), đối chiếu công nợ, quyết toán.", 272],
  ["FMV_BIEN_BAN_DOI_CHIEU_CONG_NO", "BM-41-03", "Biên bản đối chiếu công nợ", "Tài chính – kế toán", "Hóa đơn, chứng từ, ủy nhiệm chi (UNC), đối chiếu công nợ, quyết toán.", 273],
  ["FMV_BIEN_BAN_XAC_NHAN_CONG_NO", "BM-41-04", "Biên bản xác nhận công nợ", "Tài chính – kế toán", "Hóa đơn, chứng từ, ủy nhiệm chi (UNC), đối chiếu công nợ, quyết toán.", 274],
  ["FMV_BANG_QUYET_TOAN", "BM-41-05", "Bảng quyết toán", "Tài chính – kế toán", "Hóa đơn, chứng từ, ủy nhiệm chi (UNC), đối chiếu công nợ, quyết toán.", 275],
  ["FMV_THU_XAC_NHAN_CONG_NO_KHACH_HANG", "BM-42-01", "Thư xác nhận công nợ khách hàng", "Khách hàng – công nợ", "Xác nhận công nợ, đề nghị thanh toán, cam kết thanh toán, gia hạn công nợ.", 276],
  ["FMV_DE_NGHI_THANH_TOAN_GUI_KHACH_HANG", "BM-42-02", "Đề nghị thanh toán gửi khách hàng", "Khách hàng – công nợ", "Xác nhận công nợ, đề nghị thanh toán, cam kết thanh toán, gia hạn công nợ.", 277],
  ["FMV_CAM_KET_THANH_TOAN", "BM-42-03", "Cam kết thanh toán", "Khách hàng – công nợ", "Xác nhận công nợ, đề nghị thanh toán, cam kết thanh toán, gia hạn công nợ.", 278],
  ["FMV_DE_NGHI_GIA_HAN_CONG_NO", "BM-42-04", "Đề nghị gia hạn công nợ", "Khách hàng – công nợ", "Xác nhận công nợ, đề nghị thanh toán, cam kết thanh toán, gia hạn công nợ.", 279],
  ["FMV_DON_DAT_HANG_PO", "BM-18-01", "Đơn đặt hàng (PO)", "Đơn đặt hàng", "PO mua hàng, đặt dịch vụ, đặt vật tư, thiết bị.", 280],
  ["FMV_DON_DAT_DICH_VU", "BM-18-02", "Đơn đặt dịch vụ", "Đơn đặt hàng", "PO mua hàng, đặt dịch vụ, đặt vật tư, thiết bị.", 281],
  ["FMV_DON_DAT_VAT_TU", "BM-18-03", "Đơn đặt vật tư", "Đơn đặt hàng", "PO mua hàng, đặt dịch vụ, đặt vật tư, thiết bị.", 282],
  ["FMV_DON_DAT_THIET_BI", "BM-18-04", "Đơn đặt thiết bị", "Đơn đặt hàng", "PO mua hàng, đặt dịch vụ, đặt vật tư, thiết bị.", 283],
  ["FMV_HO_SO_NHA_CUNG_CAP", "BM-43-01", "Hồ sơ nhà cung cấp", "Nhà cung cấp", "Hồ sơ nhà cung cấp, đánh giá NCC, báo giá, so sánh giá.", 284],
  ["FMV_PHIEU_DANH_GIA_NHA_CUNG_CAP", "BM-43-02", "Phiếu đánh giá nhà cung cấp", "Nhà cung cấp", "Hồ sơ nhà cung cấp, đánh giá NCC, báo giá, so sánh giá.", 285],
  ["FMV_BAO_GIA_MUA_HANG", "BM-43-03", "Báo giá mua hàng", "Nhà cung cấp", "Hồ sơ nhà cung cấp, đánh giá NCC, báo giá, so sánh giá.", 286],
  ["FMV_BANG_SO_SANH_GIA", "BM-43-04", "Bảng so sánh giá", "Nhà cung cấp", "Hồ sơ nhà cung cấp, đánh giá NCC, báo giá, so sánh giá.", 287],
  ["FMV_BIEN_BAN_NGHIEM_THU_HANG_HOA", "BM-36-01", "Biên bản nghiệm thu hàng hóa", "Nghiệm thu", "Nghiệm thu hàng hóa, thiết bị, dịch vụ, công việc, thi công, khối lượng.", 288],
  ["FMV_BIEN_BAN_NGHIEM_THU_THIET_BI", "BM-36-02", "Biên bản nghiệm thu thiết bị", "Nghiệm thu", "Nghiệm thu hàng hóa, thiết bị, dịch vụ, công việc, thi công, khối lượng.", 289],
  ["FMV_BIEN_BAN_NGHIEM_THU_DICH_VU", "BM-36-03", "Biên bản nghiệm thu dịch vụ", "Nghiệm thu", "Nghiệm thu hàng hóa, thiết bị, dịch vụ, công việc, thi công, khối lượng.", 290],
  ["FMV_BIEN_BAN_NGHIEM_THU_CONG_VIEC", "BM-36-04", "Biên bản nghiệm thu công việc", "Nghiệm thu", "Nghiệm thu hàng hóa, thiết bị, dịch vụ, công việc, thi công, khối lượng.", 291],
  ["FMV_BIEN_BAN_NGHIEM_THU_THI_CONG", "BM-36-05", "Biên bản nghiệm thu thi công", "Nghiệm thu", "Nghiệm thu hàng hóa, thiết bị, dịch vụ, công việc, thi công, khối lượng.", 292],
  ["FMV_BIEN_BAN_NGHIEM_THU_KHOI_LUONG", "BM-36-06", "Biên bản nghiệm thu khối lượng", "Nghiệm thu", "Nghiệm thu hàng hóa, thiết bị, dịch vụ, công việc, thi công, khối lượng.", 293],
  ["FMV_PHIEU_NHAP_KHO", "BM-20-01", "Phiếu nhập kho", "Kho – vật tư", "Phiếu nhập kho, xuất kho, chuyển kho, trả hàng, điều chỉnh tồn.", 294],
  ["FMV_PHIEU_XUAT_KHO", "BM-20-02", "Phiếu xuất kho", "Kho – vật tư", "Phiếu nhập kho, xuất kho, chuyển kho, trả hàng, điều chỉnh tồn.", 295],
  ["FMV_PHIEU_CHUYEN_KHO", "BM-20-03", "Phiếu chuyển kho", "Kho – vật tư", "Phiếu nhập kho, xuất kho, chuyển kho, trả hàng, điều chỉnh tồn.", 296],
  ["FMV_PHIEU_TRA_HANG", "BM-20-04", "Phiếu trả hàng", "Kho – vật tư", "Phiếu nhập kho, xuất kho, chuyển kho, trả hàng, điều chỉnh tồn.", 297],
  ["FMV_BIEN_BAN_KIEM_KE_KHO", "BM-20-05", "Biên bản kiểm kê kho", "Kho – vật tư", "Kiểm kê hàng hóa, kho, tài sản, thiết bị, công cụ dụng cụ.", 298],
  ["FMV_PHIEU_DIEU_CHINH_TON_KHO", "BM-20-06", "Phiếu điều chỉnh tồn kho", "Kho – vật tư", "Phiếu nhập kho, xuất kho, chuyển kho, trả hàng, điều chỉnh tồn.", 299],
  ["FMV_BIEN_BAN_KIEM_KE_HANG_HOA", "BM-38-01", "Biên bản kiểm kê hàng hóa", "Kiểm kê", "Kiểm kê hàng hóa, kho, tài sản, thiết bị, công cụ dụng cụ.", 300],
  ["FMV_BIEN_BAN_KIEM_KE_TAI_SAN", "BM-38-02", "Biên bản kiểm kê tài sản", "Kiểm kê", "Kiểm kê hàng hóa, kho, tài sản, thiết bị, công cụ dụng cụ.", 301],
  ["FMV_BIEN_BAN_KIEM_KE_THIET_BI", "BM-38-03", "Biên bản kiểm kê thiết bị", "Kiểm kê", "Kiểm kê hàng hóa, kho, tài sản, thiết bị, công cụ dụng cụ.", 302],
  ["FMV_BIEN_BAN_KIEM_KE_CONG_CU_DUNG_CU", "BM-38-04", "Biên bản kiểm kê công cụ dụng cụ", "Kiểm kê", "Kiểm kê hàng hóa, kho, tài sản, thiết bị, công cụ dụng cụ.", 303],
  ["FMV_PHIEU_THU_HOI_TAI_SAN", "BM-21-01", "Phiếu thu hồi tài sản", "Tài sản – thiết bị", "Thu hồi, điều chuyển, sửa chữa, bảo hành, bảo trì tài sản và thiết bị.", 304],
  ["FMV_PHIEU_DIEU_CHUYEN_TAI_SAN", "BM-21-02", "Phiếu điều chuyển tài sản", "Tài sản – thiết bị", "Thu hồi, điều chuyển, sửa chữa, bảo hành, bảo trì tài sản và thiết bị.", 305],
  ["FMV_PHIEU_DE_NGHI_SUA_CHUA_TAI_SAN", "BM-21-03", "Phiếu đề nghị sửa chữa tài sản", "Tài sản – thiết bị", "Thu hồi, điều chuyển, sửa chữa, bảo hành, bảo trì tài sản và thiết bị.", 306],
  ["FMV_PHIEU_BAO_HANH_THIET_BI", "BM-21-04", "Phiếu bảo hành thiết bị", "Tài sản – thiết bị", "Thu hồi, điều chuyển, sửa chữa, bảo hành, bảo trì tài sản và thiết bị.", 307],
  ["FMV_PHIEU_BAO_TRI_THIET_BI", "BM-21-05", "Phiếu bảo trì thiết bị", "Tài sản – thiết bị", "Thu hồi, điều chuyển, sửa chữa, bảo hành, bảo trì tài sản và thiết bị.", 308],
  ["FMV_BIEN_BAN_THANH_LY_TAI_SAN", "BM-21-06", "Biên bản thanh lý tài sản", "Tài sản – thiết bị", "Thanh lý tài sản, thiết bị, hàng hóa, công cụ dụng cụ.", 309],
  ["FMV_BIEN_BAN_THANH_LY_THIET_BI", "BM-39-01", "Biên bản thanh lý thiết bị", "Thanh lý", "Thanh lý tài sản, thiết bị, hàng hóa, công cụ dụng cụ.", 310],
  ["FMV_BIEN_BAN_THANH_LY_HANG_HOA", "BM-39-02", "Biên bản thanh lý hàng hóa", "Thanh lý", "Thanh lý tài sản, thiết bị, hàng hóa, công cụ dụng cụ.", 311],
  ["FMV_BIEN_BAN_THANH_LY_CONG_CU_DUNG_CU", "BM-39-03", "Biên bản thanh lý công cụ dụng cụ", "Thanh lý", "Thanh lý tài sản, thiết bị, hàng hóa, công cụ dụng cụ.", 312],
  ["FMV_BAO_GIA_BAN_HANG", "BM-17-01", "Báo giá bán hàng", "Báo giá", "Báo giá bán hàng, dịch vụ, thi công, sửa chữa.", 313],
  ["FMV_BAO_GIA_DICH_VU", "BM-17-02", "Báo giá dịch vụ", "Báo giá", "Báo giá bán hàng, dịch vụ, thi công, sửa chữa.", 314],
  ["FMV_BAO_GIA_THI_CONG", "BM-17-03", "Báo giá thi công", "Báo giá", "Báo giá bán hàng, dịch vụ, thi công, sửa chữa.", 315],
  ["FMV_BAO_GIA_SUA_CHUA", "BM-17-04", "Báo giá sửa chữa", "Báo giá", "Báo giá bán hàng, dịch vụ, thi công, sửa chữa.", 316],
  ["FMV_DE_XUAT_GIA_BAN", "BM-44-01", "Đề xuất giá bán", "Kinh doanh", "Đề xuất giá, chính sách giá, chiết khấu, đơn hàng, xác nhận đơn hàng.", 317],
  ["FMV_CHINH_SACH_GIA", "BM-44-02", "Chính sách giá", "Kinh doanh", "Đề xuất giá, chính sách giá, chiết khấu, đơn hàng, xác nhận đơn hàng.", 318],
  ["FMV_DE_XUAT_CHIET_KHAU", "BM-44-03", "Đề xuất chiết khấu", "Kinh doanh", "Đề xuất giá, chính sách giá, chiết khấu, đơn hàng, xác nhận đơn hàng.", 319],
  ["FMV_DON_HANG_BAN", "BM-44-04", "Đơn hàng bán", "Kinh doanh", "Đề xuất giá, chính sách giá, chiết khấu, đơn hàng, xác nhận đơn hàng.", 320],
  ["FMV_XAC_NHAN_DON_HANG", "BM-44-05", "Xác nhận đơn hàng", "Kinh doanh", "Đề xuất giá, chính sách giá, chiết khấu, đơn hàng, xác nhận đơn hàng.", 321],
  ["FMV_KE_HOACH_MARKETING_SU_KIEN", "BM-45-01", "Kế hoạch marketing – sự kiện", "Marketing – sự kiện", "Kế hoạch, đề xuất ngân sách, duyệt nội dung, nghiệm thu, quyết toán sự kiện.", 322],
  ["FMV_DE_XUAT_NGAN_SACH_MARKETING", "BM-45-02", "Đề xuất ngân sách marketing", "Marketing – sự kiện", "Kế hoạch, đề xuất ngân sách, duyệt nội dung, nghiệm thu, quyết toán sự kiện.", 323],
  ["FMV_PHIEU_DUYET_NOI_DUNG_TRUYEN_THONG", "BM-45-03", "Phiếu duyệt nội dung truyền thông", "Marketing – sự kiện", "Kế hoạch, đề xuất ngân sách, duyệt nội dung, nghiệm thu, quyết toán sự kiện.", 324],
  ["FMV_BIEN_BAN_NGHIEM_THU_SU_KIEN", "BM-45-04", "Biên bản nghiệm thu sự kiện", "Marketing – sự kiện", "Kế hoạch, đề xuất ngân sách, duyệt nội dung, nghiệm thu, quyết toán sự kiện.", 325],
  ["FMV_QUYET_TOAN_SU_KIEN", "BM-45-05", "Quyết toán sự kiện", "Marketing – sự kiện", "Kế hoạch, đề xuất ngân sách, duyệt nội dung, nghiệm thu, quyết toán sự kiện.", 326],
  ["FMV_PHIEU_YEU_CAU_IT_SUPPORT", "BM-35-01", "Phiếu yêu cầu IT Support", "Phiếu yêu cầu", "Yêu cầu IT Support, sửa chữa, bảo trì, cấp quyền, cấp thiết bị, vật tư, dịch vụ.", 327],
  ["FMV_PHIEU_YEU_CAU_SUA_CHUA", "BM-35-02", "Phiếu yêu cầu sửa chữa", "Phiếu yêu cầu", "Yêu cầu IT Support, sửa chữa, bảo trì, cấp quyền, cấp thiết bị, vật tư, dịch vụ.", 328],
  ["FMV_PHIEU_YEU_CAU_BAO_TRI", "BM-35-03", "Phiếu yêu cầu bảo trì", "Phiếu yêu cầu", "Yêu cầu IT Support, sửa chữa, bảo trì, cấp quyền, cấp thiết bị, vật tư, dịch vụ.", 329],
  ["FMV_PHIEU_YEU_CAU_CAP_QUYEN", "BM-35-04", "Phiếu yêu cầu cấp quyền", "Phiếu yêu cầu", "Yêu cầu IT Support, sửa chữa, bảo trì, cấp quyền, cấp thiết bị, vật tư, dịch vụ.", 330],
  ["FMV_PHIEU_YEU_CAU_CAP_THIET_BI", "BM-35-05", "Phiếu yêu cầu cấp thiết bị", "Phiếu yêu cầu", "Yêu cầu IT Support, sửa chữa, bảo trì, cấp quyền, cấp thiết bị, vật tư, dịch vụ.", 331],
  ["FMV_PHIEU_YEU_CAU_VAT_TU", "BM-35-06", "Phiếu yêu cầu vật tư", "Phiếu yêu cầu", "Yêu cầu IT Support, sửa chữa, bảo trì, cấp quyền, cấp thiết bị, vật tư, dịch vụ.", 332],
  ["FMV_PHIEU_YEU_CAU_DICH_VU", "BM-35-07", "Phiếu yêu cầu dịch vụ", "Phiếu yêu cầu", "Yêu cầu IT Support, sửa chữa, bảo trì, cấp quyền, cấp thiết bị, vật tư, dịch vụ.", 333],
  ["FMV_NHAT_KY_BAO_TRI", "BM-49-01", "Nhật ký bảo trì", "Bảo trì – kỹ thuật", "Kế hoạch bảo trì, nhật ký, biên bản sửa chữa, nghiệm thu.", 334],
  ["FMV_BIEN_BAN_SUA_CHUA", "BM-49-02", "Biên bản sửa chữa", "Bảo trì – kỹ thuật", "Kế hoạch bảo trì, nhật ký, biên bản sửa chữa, nghiệm thu.", 335],
  ["FMV_BIEN_BAN_NGHIEM_THU_BAO_TRI", "BM-49-03", "Biên bản nghiệm thu bảo trì", "Bảo trì – kỹ thuật", "Kế hoạch bảo trì, nhật ký, biên bản sửa chữa, nghiệm thu.", 336],
  ["FMV_PHIEU_CAP_TAI_KHOAN", "BM-48-01", "Phiếu cấp tài khoản", "CNTT – hệ thống", "Cấp tài khoản, cấp quyền, thay đổi quyền, bàn giao tài khoản, thu hồi quyền.", 337],
  ["FMV_PHIEU_CAP_QUYEN_HE_THONG", "BM-48-02", "Phiếu cấp quyền hệ thống", "CNTT – hệ thống", "Cấp tài khoản, cấp quyền, thay đổi quyền, bàn giao tài khoản, thu hồi quyền.", 338],
  ["FMV_PHIEU_THAY_DOI_QUYEN", "BM-48-03", "Phiếu thay đổi quyền", "CNTT – hệ thống", "Cấp tài khoản, cấp quyền, thay đổi quyền, bàn giao tài khoản, thu hồi quyền.", 339],
  ["FMV_PHIEU_THU_HOI_QUYEN", "BM-48-04", "Phiếu thu hồi quyền", "CNTT – hệ thống", "Cấp tài khoản, cấp quyền, thay đổi quyền, bàn giao tài khoản, thu hồi quyền.", 340],
  ["FMV_CHECKLIST_KIEM_TRA_CONG_VIEC", "BM-34-01", "Checklist kiểm tra công việc", "Checklist", "Kiểm tra công việc, thiết bị, bảo trì, vệ sinh, an toàn, bàn giao.", 341],
  ["FMV_CHECKLIST_KIEM_TRA_THIET_BI", "BM-34-02", "Checklist kiểm tra thiết bị", "Checklist", "Kiểm tra công việc, thiết bị, bảo trì, vệ sinh, an toàn, bàn giao.", 342],
  ["FMV_CHECKLIST_KIEM_TRA_BAO_TRI", "BM-34-03", "Checklist kiểm tra bảo trì", "Checklist", "Kiểm tra công việc, thiết bị, bảo trì, vệ sinh, an toàn, bàn giao.", 343],
  ["FMV_CHECKLIST_KIEM_TRA_VE_SINH", "BM-34-04", "Checklist kiểm tra vệ sinh", "Checklist", "Kiểm tra công việc, thiết bị, bảo trì, vệ sinh, an toàn, bàn giao.", 344],
  ["FMV_CHECKLIST_KIEM_TRA_AN_TOAN", "BM-34-05", "Checklist kiểm tra an toàn", "Checklist", "Kiểm tra công việc, thiết bị, bảo trì, vệ sinh, an toàn, bàn giao.", 345],
  ["FMV_CHECKLIST_KIEM_TRA_BAN_GIAO", "BM-34-06", "Checklist kiểm tra bàn giao", "Checklist", "Kiểm tra công việc, thiết bị, bảo trì, vệ sinh, an toàn, bàn giao.", 346],
  ["FMV_BIEN_BAN_KIEM_TRA_AN_TOAN_PCCC", "BM-47-01", "Biên bản kiểm tra an toàn – PCCC", "An toàn – PCCC", "Biên bản kiểm tra, checklist, kế hoạch, hồ sơ huấn luyện, xử lý sự cố an toàn – PCCC.", 347],
  ["FMV_CHECKLIST_AN_TOAN_PCCC", "BM-47-02", "Checklist an toàn – PCCC", "An toàn – PCCC", "Biên bản kiểm tra, checklist, kế hoạch, hồ sơ huấn luyện, xử lý sự cố an toàn – PCCC.", 348],
  ["FMV_KE_HOACH_AN_TOAN_PCCC", "BM-47-03", "Kế hoạch an toàn – PCCC", "An toàn – PCCC", "Biên bản kiểm tra, checklist, kế hoạch, hồ sơ huấn luyện, xử lý sự cố an toàn – PCCC.", 349],
  ["FMV_HO_SO_HUAN_LUYEN_AN_TOAN_PCCC", "BM-47-04", "Hồ sơ huấn luyện an toàn – PCCC", "An toàn – PCCC", "Biên bản kiểm tra, checklist, kế hoạch, hồ sơ huấn luyện, xử lý sự cố an toàn – PCCC.", 350],
  ["FMV_BIEN_BAN_XU_LY_SU_CO_AN_TOAN_PCCC", "BM-47-05", "Biên bản xử lý sự cố an toàn – PCCC", "An toàn – PCCC", "Biên bản kiểm tra, checklist, kế hoạch, hồ sơ huấn luyện, xử lý sự cố an toàn – PCCC.", 351],
  ["FMV_QUY_TRINH_MUA_HANG", "BM-31-01", "Quy trình mua hàng", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 352],
  ["FMV_QUY_TRINH_BAN_HANG", "BM-31-02", "Quy trình bán hàng", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 353],
  ["FMV_QUY_TRINH_THANH_TOAN", "BM-31-03", "Quy trình thanh toán", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 354],
  ["FMV_QUY_TRINH_KHO", "BM-31-04", "Quy trình kho", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 355],
  ["FMV_QUY_TRINH_NHAN_SU", "BM-31-05", "Quy trình nhân sự", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 356],
  ["FMV_QUY_TRINH_TAI_SAN", "BM-31-06", "Quy trình tài sản", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 357],
  ["FMV_QUY_TRINH_BAO_TRI", "BM-31-07", "Quy trình bảo trì", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 358],
  ["FMV_QUY_TRINH_PHE_DUYET", "BM-31-08", "Quy trình phê duyệt", "Quy trình", "Quy trình mua hàng, bán hàng, thanh toán, kho, nhân sự, tài sản, bảo trì, phê duyệt.", 359],
  ["FMV_NOI_QUY_CONG_TY", "BM-32-01", "Nội quy công ty", "Quy định – Quy chế", "Nội quy, quy định nhân sự, tài chính, lương thưởng, tài sản, bảo mật, sử dụng hệ thống.", 360],
  ["FMV_QUY_DINH_NHAN_SU", "BM-32-02", "Quy định nhân sự", "Quy định – Quy chế", "Nội quy, quy định nhân sự, tài chính, lương thưởng, tài sản, bảo mật, sử dụng hệ thống.", 361],
  ["FMV_QUY_CHE_TAI_CHINH", "BM-32-03", "Quy chế tài chính", "Quy định – Quy chế", "Nội quy, quy định nhân sự, tài chính, lương thưởng, tài sản, bảo mật, sử dụng hệ thống.", 362],
  ["FMV_QUY_CHE_LUONG_THUONG", "BM-32-04", "Quy chế lương thưởng", "Quy định – Quy chế", "Nội quy, quy định nhân sự, tài chính, lương thưởng, tài sản, bảo mật, sử dụng hệ thống.", 363],
  ["FMV_QUY_DINH_QUAN_LY_TAI_SAN", "BM-32-05", "Quy định quản lý tài sản", "Quy định – Quy chế", "Nội quy, quy định nhân sự, tài chính, lương thưởng, tài sản, bảo mật, sử dụng hệ thống.", 364],
  ["FMV_QUY_DINH_BAO_MAT_THONG_TIN", "BM-32-06", "Quy định bảo mật thông tin", "Quy định – Quy chế", "Nội quy, quy định nhân sự, tài chính, lương thưởng, tài sản, bảo mật, sử dụng hệ thống.", 365],
  ["FMV_QUY_DINH_SU_DUNG_HE_THONG", "BM-32-07", "Quy định sử dụng hệ thống", "Quy định – Quy chế", "Nội quy, quy định nhân sự, tài chính, lương thưởng, tài sản, bảo mật, sử dụng hệ thống.", 366],
  ["FMV_HUONG_DAN_NGHIEP_VU", "BM-33-01", "Hướng dẫn nghiệp vụ", "Hướng dẫn", "Hướng dẫn nghiệp vụ, vận hành, sử dụng thiết bị/phần mềm, xử lý sự cố.", 367],
  ["FMV_HUONG_DAN_VAN_HANH", "BM-33-02", "Hướng dẫn vận hành", "Hướng dẫn", "Hướng dẫn nghiệp vụ, vận hành, sử dụng thiết bị/phần mềm, xử lý sự cố.", 368],
  ["FMV_HUONG_DAN_SU_DUNG_THIET_BI", "BM-33-03", "Hướng dẫn sử dụng thiết bị", "Hướng dẫn", "Hướng dẫn nghiệp vụ, vận hành, sử dụng thiết bị/phần mềm, xử lý sự cố.", 369],
  ["FMV_HUONG_DAN_SU_DUNG_PHAN_MEM", "BM-33-04", "Hướng dẫn sử dụng phần mềm", "Hướng dẫn", "Hướng dẫn nghiệp vụ, vận hành, sử dụng thiết bị/phần mềm, xử lý sự cố.", 370],
  ["FMV_HUONG_DAN_XU_LY_SU_CO", "BM-33-05", "Hướng dẫn xử lý sự cố", "Hướng dẫn", "Hướng dẫn nghiệp vụ, vận hành, sử dụng thiết bị/phần mềm, xử lý sự cố.", 371],
  ["FMV_HO_SO_DANG_KY_KINH_DOANH", "BM-46-01", "Hồ sơ đăng ký kinh doanh", "Pháp lý doanh nghiệp", "Đăng ký kinh doanh, giấy phép, chứng nhận, đăng ký, hồ sơ thay đổi doanh nghiệp.", 372],
  ["FMV_HO_SO_GIAY_PHEP", "BM-46-02", "Hồ sơ giấy phép", "Pháp lý doanh nghiệp", "Đăng ký kinh doanh, giấy phép, chứng nhận, đăng ký, hồ sơ thay đổi doanh nghiệp.", 373],
  ["FMV_HO_SO_CHUNG_NHAN", "BM-46-03", "Hồ sơ chứng nhận", "Pháp lý doanh nghiệp", "Đăng ký kinh doanh, giấy phép, chứng nhận, đăng ký, hồ sơ thay đổi doanh nghiệp.", 374],
  ["FMV_HO_SO_DANG_KY_THUE_BAO_HIEM_NHAN_HIEU", "BM-46-04", "Hồ sơ đăng ký (thuế, bảo hiểm, nhãn hiệu…)", "Pháp lý doanh nghiệp", "Đăng ký kinh doanh, giấy phép, chứng nhận, đăng ký, hồ sơ thay đổi doanh nghiệp.", 375],
  ["FMV_HO_SO_THAY_DOI_DOANH_NGHIEP", "BM-46-05", "Hồ sơ thay đổi doanh nghiệp", "Pháp lý doanh nghiệp", "Đăng ký kinh doanh, giấy phép, chứng nhận, đăng ký, hồ sơ thay đổi doanh nghiệp.", 376],
  ["FMV_THU_MOI", "BM-50-01", "Thư mời", "Văn bản khác", "Thư mời, thư xác nhận, thư cảm ơn, thư đề nghị, thư trao đổi, hồ sơ khác.", 377],
  ["FMV_THU_XAC_NHAN", "BM-50-02", "Thư xác nhận", "Văn bản khác", "Thư mời, thư xác nhận, thư cảm ơn, thư đề nghị, thư trao đổi, hồ sơ khác.", 378],
  ["FMV_THU_CAM_ON", "BM-50-03", "Thư cảm ơn", "Văn bản khác", "Thư mời, thư xác nhận, thư cảm ơn, thư đề nghị, thư trao đổi, hồ sơ khác.", 379],
  ["FMV_THU_DE_NGHI", "BM-50-04", "Thư đề nghị", "Văn bản khác", "Thư mời, thư xác nhận, thư cảm ơn, thư đề nghị, thư trao đổi, hồ sơ khác.", 380],
  ["FMV_THU_TRAO_DOI", "BM-50-05", "Thư trao đổi", "Văn bản khác", "Thư mời, thư xác nhận, thư cảm ơn, thư đề nghị, thư trao đổi, hồ sơ khác.", 381],
  ["FMV_HO_SO_KHAC", "BM-50-06", "Hồ sơ khác", "Văn bản khác", "Thư mời, thư xác nhận, thư cảm ơn, thư đề nghị, thư trao đổi, hồ sơ khác.", 382]
];

/** Phân hệ (10 nhóm lớn) của từng biểu mẫu; app dùng cột PHAN_HE để gom menu. */
const FORM_TEMPLATE_MODULES = {"FM_HOP_DONG": "Hợp đồng", "FM_VAN_BAN_TU_DO": "Hành chính", "FM_BANG_TINH": "Hành chính", "FM_GUI_XE": "Hành chính", "FM_UY_QUYEN": "Hành chính", "FM_DE_XUAT": "Hành chính", "FM_BAN_GIAO": "Hành chính", "FM_NGHI_PHEP": "Nhân sự", "FM_DE_NGHI_TUYEN_DUNG": "Nhân sự", "FM_DIEU_CHUYEN_NHAN_SU": "Nhân sự", "FM_XAC_NHAN_CONG_TAC": "Hành chính", "FM_DE_NGHI_DAO_TAO": "Nhân sự", "FM_BHXH_01B": "Nhân sự", "FM_BHXH_13": "Nhân sự", "FM_BHXH_14": "Nhân sự", "FM_DE_NGHI_THANH_TOAN": "Tài chính – Kế toán", "FM_DE_NGHI_TAM_UNG": "Tài chính – Kế toán", "FM_CAP_PHAT_TAI_SAN": "Tài sản – Thiết bị", "FM_HD_KINH_TE": "Hợp đồng", "FM_PHU_LUC_HD": "Hợp đồng", "FM_BB_HOP_DONG": "Hợp đồng", "FM_THOA_THUAN": "Hợp đồng", "FM_TO_TRINH": "Hành chính", "FM_BIEN_BAN": "Hành chính", "FM_QUYET_DINH": "Hành chính", "FM_THONG_BAO": "Hành chính", "FM_CONG_VAN": "Hành chính", "FM_GIAY_GIOI_THIEU": "Hành chính", "FM_CONG_TAC": "Hành chính", "FM_SU_CO": "Hành chính", "FM_KE_HOACH": "Hành chính", "FM_BAO_CAO": "Hành chính", "FM_DON_KHAC": "Nhân sự", "FM_NHAN_SU": "Nhân sự", "FM_CHAM_CONG": "Nhân sự", "FM_LUONG": "Nhân sự", "FM_TUYEN_DUNG_HS": "Nhân sự", "FM_DAO_TAO": "Nhân sự", "FM_KHEN_THUONG_KY_LUAT": "Nhân sự", "FM_PHIEU_THU_CHI": "Tài chính – Kế toán", "FM_KE_TOAN": "Tài chính – Kế toán", "FM_CONG_NO": "Tài chính – Kế toán", "FM_DE_NGHI_MUA_HANG": "Mua hàng – NCC", "FM_DON_DAT_HANG": "Mua hàng – NCC", "FM_NHA_CUNG_CAP": "Mua hàng – NCC", "FM_NGHIEM_THU": "Mua hàng – NCC", "FM_KHO": "Kho", "FM_KIEM_KE": "Kho", "FM_TAI_SAN": "Tài sản – Thiết bị", "FM_THANH_LY": "Tài sản – Thiết bị", "FM_BAO_GIA": "Kinh doanh", "FM_KINH_DOANH": "Kinh doanh", "FM_MARKETING": "Kinh doanh", "FM_PHIEU_YEU_CAU": "Kỹ thuật – Bảo trì", "FM_BAO_TRI": "Kỹ thuật – Bảo trì", "FM_CNTT": "Kỹ thuật – Bảo trì", "FM_CHECKLIST": "Kỹ thuật – Bảo trì", "FM_AN_TOAN": "Kỹ thuật – Bảo trì", "FM_QUY_TRINH": "Pháp lý & văn bản khác", "FM_QUY_DINH": "Pháp lý & văn bản khác", "FM_HUONG_DAN": "Pháp lý & văn bản khác", "FM_PHAP_LY_DN": "Pháp lý & văn bản khác", "FM_THU": "Pháp lý & văn bản khác", "FMV_HOP_DONG_THU_VIEC": "Hợp đồng", "FMV_HOP_DONG_MUA_BAN": "Hợp đồng", "FMV_HOP_DONG_NGUYEN_TAC": "Hợp đồng", "FMV_HOP_DONG_DICH_VU": "Hợp đồng", "FMV_HOP_DONG_THUE": "Hợp đồng", "FMV_HOP_DONG_CHO_THUE": "Hợp đồng", "FMV_HOP_DONG_THI_CONG": "Hợp đồng", "FMV_HOP_DONG_BAO_TRI": "Hợp đồng", "FMV_HOP_DONG_VAN_CHUYEN": "Hợp đồng", "FMV_HOP_DONG_HOP_TAC": "Hợp đồng", "FMV_HOP_DONG_DAI_LY": "Hợp đồng", "FMV_HOP_DONG_PHAN_PHOI": "Hợp đồng", "FMV_HOP_DONG_GIA_CONG": "Hợp đồng", "FMV_HOP_DONG_TU_VAN": "Hợp đồng", "FMV_HOP_DONG_VAY": "Hợp đồng", "FMV_HOP_DONG_PHAN_MEM": "Hợp đồng", "FMV_HOP_DONG_BAN_QUYEN": "Hợp đồng", "FMV_HOP_DONG_CHUYEN_GIAO": "Hợp đồng", "FMV_PHU_LUC_GIA_HAN_HOP_DONG": "Hợp đồng", "FMV_PHU_LUC_DIEU_CHINH_GIA_TRI_HOP_DONG": "Hợp đồng", "FMV_PHU_LUC_DIEU_CHINH_KHOI_LUONG": "Hợp đồng", "FMV_PHU_LUC_DIEU_CHINH_THOI_GIAN": "Hợp đồng", "FMV_PHU_LUC_DIEU_CHINH_PHAM_VI_CONG_VIEC": "Hợp đồng", "FMV_PHU_LUC_THAY_DOI_THONG_TIN_CAC_BEN": "Hợp đồng", "FMV_BIEN_BAN_NGHIEM_THU_HOP_DONG": "Hợp đồng", "FMV_BIEN_BAN_BAN_GIAO_THEO_HOP_DONG": "Hợp đồng", "FMV_BIEN_BAN_DOI_CHIEU_HOP_DONG": "Hợp đồng", "FMV_BIEN_BAN_XAC_NHAN_KHOI_LUONG": "Hợp đồng", "FMV_BIEN_BAN_THANH_LY_HOP_DONG": "Hợp đồng", "FMV_BAN_CAM_KET": "Hợp đồng", "FMV_THOA_THUAN_BAO_MAT_THONG_TIN_NDA": "Hợp đồng", "FMV_BIEN_BAN_GHI_NHO_MOU": "Hợp đồng", "FMV_THOA_THUAN_NGUYEN_TAC": "Hợp đồng", "FMV_CAM_KET_TRACH_NHIEM": "Hợp đồng", "FMV_CAM_KET_SU_DUNG_TAI_SAN": "Hợp đồng", "FMV_DON_XIN_NGHI_KHONG_LUONG": "Nhân sự", "FMV_DON_XIN_NGHI_VIEC": "Nhân sự", "FMV_DON_XIN_VIEC": "Nhân sự", "FMV_DON_XIN_DIEU_CHUYEN": "Nhân sự", "FMV_DON_XIN_XAC_NHAN": "Nhân sự", "FMV_DON_DE_NGHI": "Nhân sự", "FMV_DON_KHIEU_NAI": "Nhân sự", "FMV_BAN_GIAI_TRINH": "Nhân sự", "FMV_DE_NGHI_THANH_TOAN_NHA_CUNG_CAP": "Tài chính – Kế toán", "FMV_DE_NGHI_THANH_TOAN_HOP_DONG": "Tài chính – Kế toán", "FMV_DE_NGHI_HOAN_UNG": "Tài chính – Kế toán", "FMV_DE_NGHI_THANH_TOAN_CHI_PHI": "Tài chính – Kế toán", "FMV_DE_NGHI_THANH_TOAN_CONG_TAC_PHI": "Tài chính – Kế toán", "FMV_DE_NGHI_TAM_UNG_MUA_HANG": "Tài chính – Kế toán", "FMV_DE_NGHI_TAM_UNG_CONG_TAC": "Tài chính – Kế toán", "FMV_DE_NGHI_TAM_UNG_THI_CONG": "Tài chính – Kế toán", "FMV_DE_NGHI_TAM_UNG_SU_KIEN": "Tài chính – Kế toán", "FMV_DE_NGHI_TAM_UNG_CHI_PHI_HOAT_DONG": "Tài chính – Kế toán", "FMV_DE_NGHI_MUA_VAT_TU": "Mua hàng – NCC", "FMV_DE_NGHI_MUA_THIET_BI": "Mua hàng – NCC", "FMV_DE_NGHI_MUA_CONG_CU_DUNG_CU": "Mua hàng – NCC", "FMV_DE_NGHI_MUA_HANG_HOA": "Mua hàng – NCC", "FMV_DE_NGHI_MUA_DICH_VU": "Mua hàng – NCC", "FMV_DE_XUAT_MUA_SAM": "Hành chính", "FMV_DE_XUAT_SUA_CHUA": "Hành chính", "FMV_DE_XUAT_DAU_TU": "Hành chính", "FMV_DE_XUAT_THAY_THE_THIET_BI": "Hành chính", "FMV_DE_XUAT_CAP_NGAN_SACH": "Hành chính", "FMV_DE_XUAT_CAI_TIEN_CONG_VIEC": "Hành chính", "FMV_TO_TRINH_XIN_CHU_TRUONG": "Hành chính", "FMV_TO_TRINH_PHE_DUYET_MUA_SAM": "Hành chính", "FMV_TO_TRINH_PHE_DUYET_THANH_TOAN": "Hành chính", "FMV_TO_TRINH_DAU_TU": "Hành chính", "FMV_TO_TRINH_NHAN_SU": "Hành chính", "FMV_TO_TRINH_NGAN_SACH": "Hành chính", "FMV_TO_TRINH_SUA_CHUA": "Hành chính", "FMV_BIEN_BAN_HOP": "Hành chính", "FMV_BIEN_BAN_LAM_VIEC": "Hành chính", "FMV_BIEN_BAN_XAC_NHAN": "Hành chính", "FMV_BIEN_BAN_NGHIEM_THU": "Hành chính", "FMV_BIEN_BAN_KIEM_KE": "Hành chính", "FMV_BIEN_BAN_DOI_CHIEU": "Hành chính", "FMV_BIEN_BAN_SU_CO": "Hành chính", "FMV_BIEN_BAN_VI_PHAM": "Hành chính", "FMV_BIEN_BAN_MAT_HONG_TAI_SAN": "Hành chính", "FMV_QUYET_DINH_BO_NHIEM": "Hành chính", "FMV_QUYET_DINH_MIEN_NHIEM": "Hành chính", "FMV_QUYET_DINH_DIEU_CHUYEN": "Hành chính", "FMV_QUYET_DINH_TIEP_NHAN": "Hành chính", "FMV_QUYET_DINH_TANG_LUONG": "Hành chính", "FMV_QUYET_DINH_KHEN_THUONG": "Hành chính", "FMV_QUYET_DINH_KY_LUAT": "Hành chính", "FMV_QUYET_DINH_THANH_LAP_TO_BAN": "Hành chính", "FMV_QUYET_DINH_PHAN_CONG_NHIEM_VU": "Hành chính", "FMV_THONG_BAO_NOI_BO": "Hành chính", "FMV_THONG_BAO_NGHI_LE": "Hành chính", "FMV_THONG_BAO_LICH_LAM_VIEC": "Hành chính", "FMV_THONG_BAO_NHAN_SU": "Hành chính", "FMV_THONG_BAO_CHINH_SACH": "Hành chính", "FMV_THONG_BAO_SU_KIEN": "Hành chính", "FMV_THONG_BAO_THAY_DOI_QUY_DINH": "Hành chính", "FMV_CONG_VAN_DI": "Hành chính", "FMV_CONG_VAN_DEN": "Hành chính", "FMV_CONG_VAN_DE_NGHI": "Hành chính", "FMV_CONG_VAN_TRA_LOI": "Hành chính", "FMV_CONG_VAN_PHUC_DAP": "Hành chính", "FMV_CONG_VAN_GIAI_TRINH": "Hành chính", "FMV_CONG_VAN_XAC_NHAN": "Hành chính", "FMV_GIAY_UY_QUYEN_KY": "Hành chính", "FMV_GIAY_UY_QUYEN_GIAO_DICH": "Hành chính", "FMV_GIAY_UY_QUYEN_NHAN_HANG": "Hành chính", "FMV_GIAY_UY_QUYEN_LAM_VIEC_NGAN_HANG_CO_QUAN": "Hành chính", "FMV_GIAY_UY_QUYEN_THUC_HIEN_THU_TUC": "Hành chính", "FMV_GIAY_GIOI_THIEU_DI_CONG_TAC": "Hành chính", "FMV_GIAY_GIOI_THIEU_LIEN_HE_DOI_TAC": "Hành chính", "FMV_GIAY_GIOI_THIEU_LAM_VIEC_NGAN_HANG": "Hành chính", "FMV_GIAY_GIOI_THIEU_LAM_VIEC_CO_QUAN_NHA_NUOC": "Hành chính", "FMV_DE_NGHI_DI_CONG_TAC": "Hành chính", "FMV_KE_HOACH_CONG_TAC": "Hành chính", "FMV_QUYET_TOAN_CONG_TAC_PHI": "Hành chính", "FMV_KE_HOACH_NGAY": "Hành chính", "FMV_KE_HOACH_TUAN": "Hành chính", "FMV_KE_HOACH_THANG": "Hành chính", "FMV_KE_HOACH_NAM": "Hành chính", "FMV_KE_HOACH_KINH_DOANH": "Hành chính", "FMV_KE_HOACH_NHAN_SU": "Hành chính", "FMV_KE_HOACH_MUA_SAM": "Hành chính", "FMV_KE_HOACH_BAO_TRI": "Hành chính", "FMV_KE_HOACH_NGAN_SACH": "Hành chính", "FMV_BAO_CAO_CONG_VIEC": "Hành chính", "FMV_BAO_CAO_KINH_DOANH": "Hành chính", "FMV_BAO_CAO_TAI_CHINH": "Hành chính", "FMV_BAO_CAO_NHAN_SU": "Hành chính", "FMV_BAO_CAO_KHO": "Hành chính", "FMV_BAO_CAO_KY_THUAT": "Hành chính", "FMV_BAO_CAO_BAO_TRI": "Hành chính", "FMV_BAO_CAO_SU_CO": "Hành chính", "FMV_BIEN_BAN_BAN_GIAO_CONG_VIEC": "Hành chính", "FMV_BIEN_BAN_BAN_GIAO_TAI_SAN": "Hành chính", "FMV_BIEN_BAN_BAN_GIAO_THIET_BI": "Hành chính", "FMV_BIEN_BAN_BAN_GIAO_HO_SO": "Hành chính", "FMV_BIEN_BAN_BAN_GIAO_MAT_BANG": "Hành chính", "FMV_BIEN_BAN_BAN_GIAO_TAI_KHOAN": "Hành chính", "FMV_BIEN_BAN_BAN_GIAO_CHUC_VU": "Hành chính", "FMV_BIEN_BAN_MAT_TAI_SAN": "Hành chính", "FMV_BIEN_BAN_HU_HONG_TAI_SAN": "Hành chính", "FMV_BIEN_BAN_BOI_THUONG": "Hành chính", "FMV_PHIEU_THONG_TIN_NHAN_VIEN": "Nhân sự", "FMV_PHIEU_TIEP_NHAN_NHAN_SU": "Nhân sự", "FMV_PHIEU_DANH_GIA_THU_VIEC": "Nhân sự", "FMV_PHIEU_DANH_GIA_NHAN_VIEN_DINH_KY": "Nhân sự", "FMV_DE_NGHI_TANG_LUONG": "Nhân sự", "FMV_PHIEU_THU_TUC_NGHI_VIEC": "Nhân sự", "FMV_PHIEU_DANG_KY_TANG_CA": "Nhân sự", "FMV_PHIEU_GIAI_TRINH_DI_MUON_VE_SOM": "Nhân sự", "FMV_PHIEU_DANG_KY_DI_CONG_TAC": "Nhân sự", "FMV_PHIEU_DIEU_CHINH_CHAM_CONG": "Nhân sự", "FMV_BANG_LUONG": "Nhân sự", "FMV_DE_NGHI_PHU_CAP": "Nhân sự", "FMV_DE_NGHI_THUONG": "Nhân sự", "FMV_GIAY_XAC_NHAN_THU_NHAP": "Nhân sự", "FMV_BAN_MO_TA_CONG_VIEC_JD": "Nhân sự", "FMV_PHIEU_DANH_GIA_PHONG_VAN": "Nhân sự", "FMV_THU_MOI_NHAN_VIEC": "Nhân sự", "FMV_KE_HOACH_DAO_TAO": "Nhân sự", "FMV_DANH_SACH_HOC_VIEN_DAO_TAO": "Nhân sự", "FMV_PHIEU_DANH_GIA_KET_QUA_DAO_TAO": "Nhân sự", "FMV_GIAY_CHUNG_NHAN_DAO_TAO": "Nhân sự", "FMV_DE_XUAT_KHEN_THUONG": "Nhân sự", "FMV_DE_XUAT_KY_LUAT": "Nhân sự", "FMV_BIEN_BAN_VI_PHAM_KY_LUAT": "Nhân sự", "FMV_PHIEU_THU": "Tài chính – Kế toán", "FMV_PHIEU_CHI": "Tài chính – Kế toán", "FMV_DE_NGHI_CHI": "Tài chính – Kế toán", "FMV_GIAY_XAC_NHAN_THU_CHI": "Tài chính – Kế toán", "FMV_BANG_KE_HOA_DON_CHUNG_TU": "Tài chính – Kế toán", "FMV_UY_NHIEM_CHI_UNC": "Tài chính – Kế toán", "FMV_BIEN_BAN_DOI_CHIEU_CONG_NO": "Tài chính – Kế toán", "FMV_BIEN_BAN_XAC_NHAN_CONG_NO": "Tài chính – Kế toán", "FMV_BANG_QUYET_TOAN": "Tài chính – Kế toán", "FMV_THU_XAC_NHAN_CONG_NO_KHACH_HANG": "Tài chính – Kế toán", "FMV_DE_NGHI_THANH_TOAN_GUI_KHACH_HANG": "Tài chính – Kế toán", "FMV_CAM_KET_THANH_TOAN": "Tài chính – Kế toán", "FMV_DE_NGHI_GIA_HAN_CONG_NO": "Tài chính – Kế toán", "FMV_DON_DAT_HANG_PO": "Mua hàng – NCC", "FMV_DON_DAT_DICH_VU": "Mua hàng – NCC", "FMV_DON_DAT_VAT_TU": "Mua hàng – NCC", "FMV_DON_DAT_THIET_BI": "Mua hàng – NCC", "FMV_HO_SO_NHA_CUNG_CAP": "Mua hàng – NCC", "FMV_PHIEU_DANH_GIA_NHA_CUNG_CAP": "Mua hàng – NCC", "FMV_BAO_GIA_MUA_HANG": "Mua hàng – NCC", "FMV_BANG_SO_SANH_GIA": "Mua hàng – NCC", "FMV_BIEN_BAN_NGHIEM_THU_HANG_HOA": "Mua hàng – NCC", "FMV_BIEN_BAN_NGHIEM_THU_THIET_BI": "Mua hàng – NCC", "FMV_BIEN_BAN_NGHIEM_THU_DICH_VU": "Mua hàng – NCC", "FMV_BIEN_BAN_NGHIEM_THU_CONG_VIEC": "Mua hàng – NCC", "FMV_BIEN_BAN_NGHIEM_THU_THI_CONG": "Mua hàng – NCC", "FMV_BIEN_BAN_NGHIEM_THU_KHOI_LUONG": "Mua hàng – NCC", "FMV_PHIEU_NHAP_KHO": "Kho", "FMV_PHIEU_XUAT_KHO": "Kho", "FMV_PHIEU_CHUYEN_KHO": "Kho", "FMV_PHIEU_TRA_HANG": "Kho", "FMV_BIEN_BAN_KIEM_KE_KHO": "Kho", "FMV_PHIEU_DIEU_CHINH_TON_KHO": "Kho", "FMV_BIEN_BAN_KIEM_KE_HANG_HOA": "Kho", "FMV_BIEN_BAN_KIEM_KE_TAI_SAN": "Kho", "FMV_BIEN_BAN_KIEM_KE_THIET_BI": "Kho", "FMV_BIEN_BAN_KIEM_KE_CONG_CU_DUNG_CU": "Kho", "FMV_PHIEU_THU_HOI_TAI_SAN": "Tài sản – Thiết bị", "FMV_PHIEU_DIEU_CHUYEN_TAI_SAN": "Tài sản – Thiết bị", "FMV_PHIEU_DE_NGHI_SUA_CHUA_TAI_SAN": "Tài sản – Thiết bị", "FMV_PHIEU_BAO_HANH_THIET_BI": "Tài sản – Thiết bị", "FMV_PHIEU_BAO_TRI_THIET_BI": "Tài sản – Thiết bị", "FMV_BIEN_BAN_THANH_LY_TAI_SAN": "Tài sản – Thiết bị", "FMV_BIEN_BAN_THANH_LY_THIET_BI": "Tài sản – Thiết bị", "FMV_BIEN_BAN_THANH_LY_HANG_HOA": "Tài sản – Thiết bị", "FMV_BIEN_BAN_THANH_LY_CONG_CU_DUNG_CU": "Tài sản – Thiết bị", "FMV_BAO_GIA_BAN_HANG": "Kinh doanh", "FMV_BAO_GIA_DICH_VU": "Kinh doanh", "FMV_BAO_GIA_THI_CONG": "Kinh doanh", "FMV_BAO_GIA_SUA_CHUA": "Kinh doanh", "FMV_DE_XUAT_GIA_BAN": "Kinh doanh", "FMV_CHINH_SACH_GIA": "Kinh doanh", "FMV_DE_XUAT_CHIET_KHAU": "Kinh doanh", "FMV_DON_HANG_BAN": "Kinh doanh", "FMV_XAC_NHAN_DON_HANG": "Kinh doanh", "FMV_KE_HOACH_MARKETING_SU_KIEN": "Kinh doanh", "FMV_DE_XUAT_NGAN_SACH_MARKETING": "Kinh doanh", "FMV_PHIEU_DUYET_NOI_DUNG_TRUYEN_THONG": "Kinh doanh", "FMV_BIEN_BAN_NGHIEM_THU_SU_KIEN": "Kinh doanh", "FMV_QUYET_TOAN_SU_KIEN": "Kinh doanh", "FMV_PHIEU_YEU_CAU_IT_SUPPORT": "Kỹ thuật – Bảo trì", "FMV_PHIEU_YEU_CAU_SUA_CHUA": "Kỹ thuật – Bảo trì", "FMV_PHIEU_YEU_CAU_BAO_TRI": "Kỹ thuật – Bảo trì", "FMV_PHIEU_YEU_CAU_CAP_QUYEN": "Kỹ thuật – Bảo trì", "FMV_PHIEU_YEU_CAU_CAP_THIET_BI": "Kỹ thuật – Bảo trì", "FMV_PHIEU_YEU_CAU_VAT_TU": "Kỹ thuật – Bảo trì", "FMV_PHIEU_YEU_CAU_DICH_VU": "Kỹ thuật – Bảo trì", "FMV_NHAT_KY_BAO_TRI": "Kỹ thuật – Bảo trì", "FMV_BIEN_BAN_SUA_CHUA": "Kỹ thuật – Bảo trì", "FMV_BIEN_BAN_NGHIEM_THU_BAO_TRI": "Kỹ thuật – Bảo trì", "FMV_PHIEU_CAP_TAI_KHOAN": "Kỹ thuật – Bảo trì", "FMV_PHIEU_CAP_QUYEN_HE_THONG": "Kỹ thuật – Bảo trì", "FMV_PHIEU_THAY_DOI_QUYEN": "Kỹ thuật – Bảo trì", "FMV_PHIEU_THU_HOI_QUYEN": "Kỹ thuật – Bảo trì", "FMV_CHECKLIST_KIEM_TRA_CONG_VIEC": "Kỹ thuật – Bảo trì", "FMV_CHECKLIST_KIEM_TRA_THIET_BI": "Kỹ thuật – Bảo trì", "FMV_CHECKLIST_KIEM_TRA_BAO_TRI": "Kỹ thuật – Bảo trì", "FMV_CHECKLIST_KIEM_TRA_VE_SINH": "Kỹ thuật – Bảo trì", "FMV_CHECKLIST_KIEM_TRA_AN_TOAN": "Kỹ thuật – Bảo trì", "FMV_CHECKLIST_KIEM_TRA_BAN_GIAO": "Kỹ thuật – Bảo trì", "FMV_BIEN_BAN_KIEM_TRA_AN_TOAN_PCCC": "Kỹ thuật – Bảo trì", "FMV_CHECKLIST_AN_TOAN_PCCC": "Kỹ thuật – Bảo trì", "FMV_KE_HOACH_AN_TOAN_PCCC": "Kỹ thuật – Bảo trì", "FMV_HO_SO_HUAN_LUYEN_AN_TOAN_PCCC": "Kỹ thuật – Bảo trì", "FMV_BIEN_BAN_XU_LY_SU_CO_AN_TOAN_PCCC": "Kỹ thuật – Bảo trì", "FMV_QUY_TRINH_MUA_HANG": "Pháp lý & văn bản khác", "FMV_QUY_TRINH_BAN_HANG": "Pháp lý & văn bản khác", "FMV_QUY_TRINH_THANH_TOAN": "Pháp lý & văn bản khác", "FMV_QUY_TRINH_KHO": "Pháp lý & văn bản khác", "FMV_QUY_TRINH_NHAN_SU": "Pháp lý & văn bản khác", "FMV_QUY_TRINH_TAI_SAN": "Pháp lý & văn bản khác", "FMV_QUY_TRINH_BAO_TRI": "Pháp lý & văn bản khác", "FMV_QUY_TRINH_PHE_DUYET": "Pháp lý & văn bản khác", "FMV_NOI_QUY_CONG_TY": "Pháp lý & văn bản khác", "FMV_QUY_DINH_NHAN_SU": "Pháp lý & văn bản khác", "FMV_QUY_CHE_TAI_CHINH": "Pháp lý & văn bản khác", "FMV_QUY_CHE_LUONG_THUONG": "Pháp lý & văn bản khác", "FMV_QUY_DINH_QUAN_LY_TAI_SAN": "Pháp lý & văn bản khác", "FMV_QUY_DINH_BAO_MAT_THONG_TIN": "Pháp lý & văn bản khác", "FMV_QUY_DINH_SU_DUNG_HE_THONG": "Pháp lý & văn bản khác", "FMV_HUONG_DAN_NGHIEP_VU": "Pháp lý & văn bản khác", "FMV_HUONG_DAN_VAN_HANH": "Pháp lý & văn bản khác", "FMV_HUONG_DAN_SU_DUNG_THIET_BI": "Pháp lý & văn bản khác", "FMV_HUONG_DAN_SU_DUNG_PHAN_MEM": "Pháp lý & văn bản khác", "FMV_HUONG_DAN_XU_LY_SU_CO": "Pháp lý & văn bản khác", "FMV_HO_SO_DANG_KY_KINH_DOANH": "Pháp lý & văn bản khác", "FMV_HO_SO_GIAY_PHEP": "Pháp lý & văn bản khác", "FMV_HO_SO_CHUNG_NHAN": "Pháp lý & văn bản khác", "FMV_HO_SO_DANG_KY_THUE_BAO_HIEM_NHAN_HIEU": "Pháp lý & văn bản khác", "FMV_HO_SO_THAY_DOI_DOANH_NGHIEP": "Pháp lý & văn bản khác", "FMV_THU_MOI": "Pháp lý & văn bản khác", "FMV_THU_XAC_NHAN": "Pháp lý & văn bản khác", "FMV_THU_CAM_ON": "Pháp lý & văn bản khác", "FMV_THU_DE_NGHI": "Pháp lý & văn bản khác", "FMV_THU_TRAO_DOI": "Pháp lý & văn bản khác", "FMV_HO_SO_KHAC": "Pháp lý & văn bản khác"};

/** Mẫu tổng hợp đời trước đã tách thành từng biểu mẫu riêng; giữ để đọc phiếu cũ nhưng ngừng hiển thị. */
const FORM_TEMPLATE_RETIRED = ["FM_HD_KINH_TE", "FM_PHU_LUC_HD", "FM_BB_HOP_DONG", "FM_THOA_THUAN", "FM_TO_TRINH", "FM_BIEN_BAN", "FM_QUYET_DINH", "FM_THONG_BAO", "FM_CONG_VAN", "FM_GIAY_GIOI_THIEU", "FM_CONG_TAC", "FM_SU_CO", "FM_KE_HOACH", "FM_BAO_CAO", "FM_DON_KHAC", "FM_NHAN_SU", "FM_CHAM_CONG", "FM_LUONG", "FM_TUYEN_DUNG_HS", "FM_DAO_TAO", "FM_KHEN_THUONG_KY_LUAT", "FM_PHIEU_THU_CHI", "FM_KE_TOAN", "FM_CONG_NO", "FM_DE_NGHI_MUA_HANG", "FM_DON_DAT_HANG", "FM_NHA_CUNG_CAP", "FM_NGHIEM_THU", "FM_KHO", "FM_KIEM_KE", "FM_TAI_SAN", "FM_THANH_LY", "FM_BAO_GIA", "FM_KINH_DOANH", "FM_MARKETING", "FM_PHIEU_YEU_CAU", "FM_BAO_TRI", "FM_CNTT", "FM_CHECKLIST", "FM_AN_TOAN", "FM_QUY_TRINH", "FM_QUY_DINH", "FM_HUONG_DAN", "FM_PHAP_LY_DN", "FM_THU"];

/** Mẫu nền của từng biểu mẫu tách theo loại (dùng chung căn cứ pháp lý, cấu hình trường). */
const FORM_TEMPLATE_BASES = {"FMV_HOP_DONG_THU_VIEC": "FM_HOP_DONG", "FMV_HOP_DONG_MUA_BAN": "FM_HD_KINH_TE", "FMV_HOP_DONG_NGUYEN_TAC": "FM_HD_KINH_TE", "FMV_HOP_DONG_DICH_VU": "FM_HD_KINH_TE", "FMV_HOP_DONG_THUE": "FM_HD_KINH_TE", "FMV_HOP_DONG_CHO_THUE": "FM_HD_KINH_TE", "FMV_HOP_DONG_THI_CONG": "FM_HD_KINH_TE", "FMV_HOP_DONG_BAO_TRI": "FM_HD_KINH_TE", "FMV_HOP_DONG_VAN_CHUYEN": "FM_HD_KINH_TE", "FMV_HOP_DONG_HOP_TAC": "FM_HD_KINH_TE", "FMV_HOP_DONG_DAI_LY": "FM_HD_KINH_TE", "FMV_HOP_DONG_PHAN_PHOI": "FM_HD_KINH_TE", "FMV_HOP_DONG_GIA_CONG": "FM_HD_KINH_TE", "FMV_HOP_DONG_TU_VAN": "FM_HD_KINH_TE", "FMV_HOP_DONG_VAY": "FM_HD_KINH_TE", "FMV_HOP_DONG_PHAN_MEM": "FM_HD_KINH_TE", "FMV_HOP_DONG_BAN_QUYEN": "FM_HD_KINH_TE", "FMV_HOP_DONG_CHUYEN_GIAO": "FM_HD_KINH_TE", "FMV_PHU_LUC_GIA_HAN_HOP_DONG": "FM_PHU_LUC_HD", "FMV_PHU_LUC_DIEU_CHINH_GIA_TRI_HOP_DONG": "FM_PHU_LUC_HD", "FMV_PHU_LUC_DIEU_CHINH_KHOI_LUONG": "FM_PHU_LUC_HD", "FMV_PHU_LUC_DIEU_CHINH_THOI_GIAN": "FM_PHU_LUC_HD", "FMV_PHU_LUC_DIEU_CHINH_PHAM_VI_CONG_VIEC": "FM_PHU_LUC_HD", "FMV_PHU_LUC_THAY_DOI_THONG_TIN_CAC_BEN": "FM_PHU_LUC_HD", "FMV_BIEN_BAN_NGHIEM_THU_HOP_DONG": "FM_BB_HOP_DONG", "FMV_BIEN_BAN_BAN_GIAO_THEO_HOP_DONG": "FM_BB_HOP_DONG", "FMV_BIEN_BAN_DOI_CHIEU_HOP_DONG": "FM_BB_HOP_DONG", "FMV_BIEN_BAN_XAC_NHAN_KHOI_LUONG": "FM_BB_HOP_DONG", "FMV_BIEN_BAN_THANH_LY_HOP_DONG": "FM_BB_HOP_DONG", "FMV_BAN_CAM_KET": "FM_THOA_THUAN", "FMV_THOA_THUAN_BAO_MAT_THONG_TIN_NDA": "FM_THOA_THUAN", "FMV_BIEN_BAN_GHI_NHO_MOU": "FM_THOA_THUAN", "FMV_THOA_THUAN_NGUYEN_TAC": "FM_THOA_THUAN", "FMV_CAM_KET_TRACH_NHIEM": "FM_THOA_THUAN", "FMV_CAM_KET_SU_DUNG_TAI_SAN": "FM_THOA_THUAN", "FMV_DON_XIN_NGHI_KHONG_LUONG": "FM_DON_KHAC", "FMV_DON_XIN_NGHI_VIEC": "FM_DON_KHAC", "FMV_DON_XIN_VIEC": "FM_DON_KHAC", "FMV_DON_XIN_DIEU_CHUYEN": "FM_DON_KHAC", "FMV_DON_XIN_XAC_NHAN": "FM_DON_KHAC", "FMV_DON_DE_NGHI": "FM_DON_KHAC", "FMV_DON_KHIEU_NAI": "FM_DON_KHAC", "FMV_BAN_GIAI_TRINH": "FM_DON_KHAC", "FMV_DE_NGHI_THANH_TOAN_NHA_CUNG_CAP": "FM_DE_NGHI_THANH_TOAN", "FMV_DE_NGHI_THANH_TOAN_HOP_DONG": "FM_DE_NGHI_THANH_TOAN", "FMV_DE_NGHI_HOAN_UNG": "FM_DE_NGHI_THANH_TOAN", "FMV_DE_NGHI_THANH_TOAN_CHI_PHI": "FM_DE_NGHI_THANH_TOAN", "FMV_DE_NGHI_THANH_TOAN_CONG_TAC_PHI": "FM_DE_NGHI_THANH_TOAN", "FMV_DE_NGHI_TAM_UNG_MUA_HANG": "FM_DE_NGHI_TAM_UNG", "FMV_DE_NGHI_TAM_UNG_CONG_TAC": "FM_DE_NGHI_TAM_UNG", "FMV_DE_NGHI_TAM_UNG_THI_CONG": "FM_DE_NGHI_TAM_UNG", "FMV_DE_NGHI_TAM_UNG_SU_KIEN": "FM_DE_NGHI_TAM_UNG", "FMV_DE_NGHI_TAM_UNG_CHI_PHI_HOAT_DONG": "FM_DE_NGHI_TAM_UNG", "FMV_DE_NGHI_MUA_VAT_TU": "FM_DE_NGHI_MUA_HANG", "FMV_DE_NGHI_MUA_THIET_BI": "FM_DE_NGHI_MUA_HANG", "FMV_DE_NGHI_MUA_CONG_CU_DUNG_CU": "FM_DE_NGHI_MUA_HANG", "FMV_DE_NGHI_MUA_HANG_HOA": "FM_DE_NGHI_MUA_HANG", "FMV_DE_NGHI_MUA_DICH_VU": "FM_DE_NGHI_MUA_HANG", "FMV_DE_XUAT_MUA_SAM": "FM_DE_XUAT", "FMV_DE_XUAT_SUA_CHUA": "FM_DE_XUAT", "FMV_DE_XUAT_DAU_TU": "FM_DE_XUAT", "FMV_DE_XUAT_THAY_THE_THIET_BI": "FM_DE_XUAT", "FMV_DE_XUAT_CAP_NGAN_SACH": "FM_DE_XUAT", "FMV_DE_XUAT_CAI_TIEN_CONG_VIEC": "FM_DE_XUAT", "FMV_TO_TRINH_XIN_CHU_TRUONG": "FM_TO_TRINH", "FMV_TO_TRINH_PHE_DUYET_MUA_SAM": "FM_TO_TRINH", "FMV_TO_TRINH_PHE_DUYET_THANH_TOAN": "FM_TO_TRINH", "FMV_TO_TRINH_DAU_TU": "FM_TO_TRINH", "FMV_TO_TRINH_NHAN_SU": "FM_TO_TRINH", "FMV_TO_TRINH_NGAN_SACH": "FM_TO_TRINH", "FMV_TO_TRINH_SUA_CHUA": "FM_TO_TRINH", "FMV_BIEN_BAN_HOP": "FM_BIEN_BAN", "FMV_BIEN_BAN_LAM_VIEC": "FM_BIEN_BAN", "FMV_BIEN_BAN_XAC_NHAN": "FM_BIEN_BAN", "FMV_BIEN_BAN_NGHIEM_THU": "FM_NGHIEM_THU", "FMV_BIEN_BAN_KIEM_KE": "FM_KIEM_KE", "FMV_BIEN_BAN_DOI_CHIEU": "FM_BIEN_BAN", "FMV_BIEN_BAN_SU_CO": "FM_SU_CO", "FMV_BIEN_BAN_VI_PHAM": "FM_SU_CO", "FMV_BIEN_BAN_MAT_HONG_TAI_SAN": "FM_SU_CO", "FMV_QUYET_DINH_BO_NHIEM": "FM_QUYET_DINH", "FMV_QUYET_DINH_MIEN_NHIEM": "FM_QUYET_DINH", "FMV_QUYET_DINH_DIEU_CHUYEN": "FM_QUYET_DINH", "FMV_QUYET_DINH_TIEP_NHAN": "FM_QUYET_DINH", "FMV_QUYET_DINH_TANG_LUONG": "FM_QUYET_DINH", "FMV_QUYET_DINH_KHEN_THUONG": "FM_QUYET_DINH", "FMV_QUYET_DINH_KY_LUAT": "FM_QUYET_DINH", "FMV_QUYET_DINH_THANH_LAP_TO_BAN": "FM_QUYET_DINH", "FMV_QUYET_DINH_PHAN_CONG_NHIEM_VU": "FM_QUYET_DINH", "FMV_THONG_BAO_NOI_BO": "FM_THONG_BAO", "FMV_THONG_BAO_NGHI_LE": "FM_THONG_BAO", "FMV_THONG_BAO_LICH_LAM_VIEC": "FM_THONG_BAO", "FMV_THONG_BAO_NHAN_SU": "FM_THONG_BAO", "FMV_THONG_BAO_CHINH_SACH": "FM_THONG_BAO", "FMV_THONG_BAO_SU_KIEN": "FM_THONG_BAO", "FMV_THONG_BAO_THAY_DOI_QUY_DINH": "FM_THONG_BAO", "FMV_CONG_VAN_DI": "FM_CONG_VAN", "FMV_CONG_VAN_DEN": "FM_CONG_VAN", "FMV_CONG_VAN_DE_NGHI": "FM_CONG_VAN", "FMV_CONG_VAN_TRA_LOI": "FM_CONG_VAN", "FMV_CONG_VAN_PHUC_DAP": "FM_CONG_VAN", "FMV_CONG_VAN_GIAI_TRINH": "FM_CONG_VAN", "FMV_CONG_VAN_XAC_NHAN": "FM_CONG_VAN", "FMV_GIAY_UY_QUYEN_KY": "FM_UY_QUYEN", "FMV_GIAY_UY_QUYEN_GIAO_DICH": "FM_UY_QUYEN", "FMV_GIAY_UY_QUYEN_NHAN_HANG": "FM_UY_QUYEN", "FMV_GIAY_UY_QUYEN_LAM_VIEC_NGAN_HANG_CO_QUAN": "FM_UY_QUYEN", "FMV_GIAY_UY_QUYEN_THUC_HIEN_THU_TUC": "FM_UY_QUYEN", "FMV_GIAY_GIOI_THIEU_DI_CONG_TAC": "FM_GIAY_GIOI_THIEU", "FMV_GIAY_GIOI_THIEU_LIEN_HE_DOI_TAC": "FM_GIAY_GIOI_THIEU", "FMV_GIAY_GIOI_THIEU_LAM_VIEC_NGAN_HANG": "FM_GIAY_GIOI_THIEU", "FMV_GIAY_GIOI_THIEU_LAM_VIEC_CO_QUAN_NHA_NUOC": "FM_GIAY_GIOI_THIEU", "FMV_DE_NGHI_DI_CONG_TAC": "FM_CONG_TAC", "FMV_KE_HOACH_CONG_TAC": "FM_CONG_TAC", "FMV_QUYET_TOAN_CONG_TAC_PHI": "FM_CONG_TAC", "FMV_KE_HOACH_NGAY": "FM_KE_HOACH", "FMV_KE_HOACH_TUAN": "FM_KE_HOACH", "FMV_KE_HOACH_THANG": "FM_KE_HOACH", "FMV_KE_HOACH_NAM": "FM_KE_HOACH", "FMV_KE_HOACH_KINH_DOANH": "FM_KE_HOACH", "FMV_KE_HOACH_NHAN_SU": "FM_KE_HOACH", "FMV_KE_HOACH_MUA_SAM": "FM_KE_HOACH", "FMV_KE_HOACH_BAO_TRI": "FM_KE_HOACH", "FMV_KE_HOACH_NGAN_SACH": "FM_KE_HOACH", "FMV_BAO_CAO_CONG_VIEC": "FM_BAO_CAO", "FMV_BAO_CAO_KINH_DOANH": "FM_BAO_CAO", "FMV_BAO_CAO_TAI_CHINH": "FM_BAO_CAO", "FMV_BAO_CAO_NHAN_SU": "FM_BAO_CAO", "FMV_BAO_CAO_KHO": "FM_BAO_CAO", "FMV_BAO_CAO_KY_THUAT": "FM_BAO_CAO", "FMV_BAO_CAO_BAO_TRI": "FM_BAO_CAO", "FMV_BAO_CAO_SU_CO": "FM_BAO_CAO", "FMV_BIEN_BAN_BAN_GIAO_CONG_VIEC": "FM_BAN_GIAO", "FMV_BIEN_BAN_BAN_GIAO_TAI_SAN": "FM_BAN_GIAO", "FMV_BIEN_BAN_BAN_GIAO_THIET_BI": "FM_BAN_GIAO", "FMV_BIEN_BAN_BAN_GIAO_HO_SO": "FM_BAN_GIAO", "FMV_BIEN_BAN_BAN_GIAO_MAT_BANG": "FM_BAN_GIAO", "FMV_BIEN_BAN_BAN_GIAO_TAI_KHOAN": "FM_BAN_GIAO", "FMV_BIEN_BAN_BAN_GIAO_CHUC_VU": "FM_BAN_GIAO", "FMV_BIEN_BAN_MAT_TAI_SAN": "FM_SU_CO", "FMV_BIEN_BAN_HU_HONG_TAI_SAN": "FM_SU_CO", "FMV_BIEN_BAN_BOI_THUONG": "FM_SU_CO", "FMV_PHIEU_THONG_TIN_NHAN_VIEN": "FM_NHAN_SU", "FMV_PHIEU_TIEP_NHAN_NHAN_SU": "FM_NHAN_SU", "FMV_PHIEU_DANH_GIA_THU_VIEC": "FM_NHAN_SU", "FMV_PHIEU_DANH_GIA_NHAN_VIEN_DINH_KY": "FM_NHAN_SU", "FMV_DE_NGHI_TANG_LUONG": "FM_LUONG", "FMV_PHIEU_THU_TUC_NGHI_VIEC": "FM_NHAN_SU", "FMV_PHIEU_DANG_KY_TANG_CA": "FM_CHAM_CONG", "FMV_PHIEU_GIAI_TRINH_DI_MUON_VE_SOM": "FM_CHAM_CONG", "FMV_PHIEU_DANG_KY_DI_CONG_TAC": "FM_CHAM_CONG", "FMV_PHIEU_DIEU_CHINH_CHAM_CONG": "FM_CHAM_CONG", "FMV_BANG_LUONG": "FM_LUONG", "FMV_DE_NGHI_PHU_CAP": "FM_LUONG", "FMV_DE_NGHI_THUONG": "FM_LUONG", "FMV_GIAY_XAC_NHAN_THU_NHAP": "FM_LUONG", "FMV_BAN_MO_TA_CONG_VIEC_JD": "FM_TUYEN_DUNG_HS", "FMV_PHIEU_DANH_GIA_PHONG_VAN": "FM_TUYEN_DUNG_HS", "FMV_THU_MOI_NHAN_VIEC": "FM_TUYEN_DUNG_HS", "FMV_KE_HOACH_DAO_TAO": "FM_DAO_TAO", "FMV_DANH_SACH_HOC_VIEN_DAO_TAO": "FM_DAO_TAO", "FMV_PHIEU_DANH_GIA_KET_QUA_DAO_TAO": "FM_DAO_TAO", "FMV_GIAY_CHUNG_NHAN_DAO_TAO": "FM_DAO_TAO", "FMV_DE_XUAT_KHEN_THUONG": "FM_KHEN_THUONG_KY_LUAT", "FMV_DE_XUAT_KY_LUAT": "FM_KHEN_THUONG_KY_LUAT", "FMV_BIEN_BAN_VI_PHAM_KY_LUAT": "FM_KHEN_THUONG_KY_LUAT", "FMV_PHIEU_THU": "FM_PHIEU_THU_CHI", "FMV_PHIEU_CHI": "FM_PHIEU_THU_CHI", "FMV_DE_NGHI_CHI": "FM_PHIEU_THU_CHI", "FMV_GIAY_XAC_NHAN_THU_CHI": "FM_PHIEU_THU_CHI", "FMV_BANG_KE_HOA_DON_CHUNG_TU": "FM_KE_TOAN", "FMV_UY_NHIEM_CHI_UNC": "FM_KE_TOAN", "FMV_BIEN_BAN_DOI_CHIEU_CONG_NO": "FM_KE_TOAN", "FMV_BIEN_BAN_XAC_NHAN_CONG_NO": "FM_KE_TOAN", "FMV_BANG_QUYET_TOAN": "FM_KE_TOAN", "FMV_THU_XAC_NHAN_CONG_NO_KHACH_HANG": "FM_CONG_NO", "FMV_DE_NGHI_THANH_TOAN_GUI_KHACH_HANG": "FM_CONG_NO", "FMV_CAM_KET_THANH_TOAN": "FM_CONG_NO", "FMV_DE_NGHI_GIA_HAN_CONG_NO": "FM_CONG_NO", "FMV_DON_DAT_HANG_PO": "FM_DON_DAT_HANG", "FMV_DON_DAT_DICH_VU": "FM_DON_DAT_HANG", "FMV_DON_DAT_VAT_TU": "FM_DON_DAT_HANG", "FMV_DON_DAT_THIET_BI": "FM_DON_DAT_HANG", "FMV_HO_SO_NHA_CUNG_CAP": "FM_NHA_CUNG_CAP", "FMV_PHIEU_DANH_GIA_NHA_CUNG_CAP": "FM_NHA_CUNG_CAP", "FMV_BAO_GIA_MUA_HANG": "FM_NHA_CUNG_CAP", "FMV_BANG_SO_SANH_GIA": "FM_NHA_CUNG_CAP", "FMV_BIEN_BAN_NGHIEM_THU_HANG_HOA": "FM_NGHIEM_THU", "FMV_BIEN_BAN_NGHIEM_THU_THIET_BI": "FM_NGHIEM_THU", "FMV_BIEN_BAN_NGHIEM_THU_DICH_VU": "FM_NGHIEM_THU", "FMV_BIEN_BAN_NGHIEM_THU_CONG_VIEC": "FM_NGHIEM_THU", "FMV_BIEN_BAN_NGHIEM_THU_THI_CONG": "FM_NGHIEM_THU", "FMV_BIEN_BAN_NGHIEM_THU_KHOI_LUONG": "FM_NGHIEM_THU", "FMV_PHIEU_NHAP_KHO": "FM_KHO", "FMV_PHIEU_XUAT_KHO": "FM_KHO", "FMV_PHIEU_CHUYEN_KHO": "FM_KHO", "FMV_PHIEU_TRA_HANG": "FM_KHO", "FMV_BIEN_BAN_KIEM_KE_KHO": "FM_KIEM_KE", "FMV_PHIEU_DIEU_CHINH_TON_KHO": "FM_KHO", "FMV_BIEN_BAN_KIEM_KE_HANG_HOA": "FM_KIEM_KE", "FMV_BIEN_BAN_KIEM_KE_TAI_SAN": "FM_KIEM_KE", "FMV_BIEN_BAN_KIEM_KE_THIET_BI": "FM_KIEM_KE", "FMV_BIEN_BAN_KIEM_KE_CONG_CU_DUNG_CU": "FM_KIEM_KE", "FMV_PHIEU_THU_HOI_TAI_SAN": "FM_TAI_SAN", "FMV_PHIEU_DIEU_CHUYEN_TAI_SAN": "FM_TAI_SAN", "FMV_PHIEU_DE_NGHI_SUA_CHUA_TAI_SAN": "FM_TAI_SAN", "FMV_PHIEU_BAO_HANH_THIET_BI": "FM_TAI_SAN", "FMV_PHIEU_BAO_TRI_THIET_BI": "FM_TAI_SAN", "FMV_BIEN_BAN_THANH_LY_TAI_SAN": "FM_THANH_LY", "FMV_BIEN_BAN_THANH_LY_THIET_BI": "FM_THANH_LY", "FMV_BIEN_BAN_THANH_LY_HANG_HOA": "FM_THANH_LY", "FMV_BIEN_BAN_THANH_LY_CONG_CU_DUNG_CU": "FM_THANH_LY", "FMV_BAO_GIA_BAN_HANG": "FM_BAO_GIA", "FMV_BAO_GIA_DICH_VU": "FM_BAO_GIA", "FMV_BAO_GIA_THI_CONG": "FM_BAO_GIA", "FMV_BAO_GIA_SUA_CHUA": "FM_BAO_GIA", "FMV_DE_XUAT_GIA_BAN": "FM_KINH_DOANH", "FMV_CHINH_SACH_GIA": "FM_KINH_DOANH", "FMV_DE_XUAT_CHIET_KHAU": "FM_KINH_DOANH", "FMV_DON_HANG_BAN": "FM_KINH_DOANH", "FMV_XAC_NHAN_DON_HANG": "FM_KINH_DOANH", "FMV_KE_HOACH_MARKETING_SU_KIEN": "FM_MARKETING", "FMV_DE_XUAT_NGAN_SACH_MARKETING": "FM_MARKETING", "FMV_PHIEU_DUYET_NOI_DUNG_TRUYEN_THONG": "FM_MARKETING", "FMV_BIEN_BAN_NGHIEM_THU_SU_KIEN": "FM_MARKETING", "FMV_QUYET_TOAN_SU_KIEN": "FM_MARKETING", "FMV_PHIEU_YEU_CAU_IT_SUPPORT": "FM_PHIEU_YEU_CAU", "FMV_PHIEU_YEU_CAU_SUA_CHUA": "FM_PHIEU_YEU_CAU", "FMV_PHIEU_YEU_CAU_BAO_TRI": "FM_PHIEU_YEU_CAU", "FMV_PHIEU_YEU_CAU_CAP_QUYEN": "FM_PHIEU_YEU_CAU", "FMV_PHIEU_YEU_CAU_CAP_THIET_BI": "FM_PHIEU_YEU_CAU", "FMV_PHIEU_YEU_CAU_VAT_TU": "FM_PHIEU_YEU_CAU", "FMV_PHIEU_YEU_CAU_DICH_VU": "FM_PHIEU_YEU_CAU", "FMV_NHAT_KY_BAO_TRI": "FM_BAO_TRI", "FMV_BIEN_BAN_SUA_CHUA": "FM_BAO_TRI", "FMV_BIEN_BAN_NGHIEM_THU_BAO_TRI": "FM_BAO_TRI", "FMV_PHIEU_CAP_TAI_KHOAN": "FM_CNTT", "FMV_PHIEU_CAP_QUYEN_HE_THONG": "FM_CNTT", "FMV_PHIEU_THAY_DOI_QUYEN": "FM_CNTT", "FMV_PHIEU_THU_HOI_QUYEN": "FM_CNTT", "FMV_CHECKLIST_KIEM_TRA_CONG_VIEC": "FM_CHECKLIST", "FMV_CHECKLIST_KIEM_TRA_THIET_BI": "FM_CHECKLIST", "FMV_CHECKLIST_KIEM_TRA_BAO_TRI": "FM_CHECKLIST", "FMV_CHECKLIST_KIEM_TRA_VE_SINH": "FM_CHECKLIST", "FMV_CHECKLIST_KIEM_TRA_AN_TOAN": "FM_CHECKLIST", "FMV_CHECKLIST_KIEM_TRA_BAN_GIAO": "FM_CHECKLIST", "FMV_BIEN_BAN_KIEM_TRA_AN_TOAN_PCCC": "FM_AN_TOAN", "FMV_CHECKLIST_AN_TOAN_PCCC": "FM_AN_TOAN", "FMV_KE_HOACH_AN_TOAN_PCCC": "FM_AN_TOAN", "FMV_HO_SO_HUAN_LUYEN_AN_TOAN_PCCC": "FM_AN_TOAN", "FMV_BIEN_BAN_XU_LY_SU_CO_AN_TOAN_PCCC": "FM_AN_TOAN", "FMV_QUY_TRINH_MUA_HANG": "FM_QUY_TRINH", "FMV_QUY_TRINH_BAN_HANG": "FM_QUY_TRINH", "FMV_QUY_TRINH_THANH_TOAN": "FM_QUY_TRINH", "FMV_QUY_TRINH_KHO": "FM_QUY_TRINH", "FMV_QUY_TRINH_NHAN_SU": "FM_QUY_TRINH", "FMV_QUY_TRINH_TAI_SAN": "FM_QUY_TRINH", "FMV_QUY_TRINH_BAO_TRI": "FM_QUY_TRINH", "FMV_QUY_TRINH_PHE_DUYET": "FM_QUY_TRINH", "FMV_NOI_QUY_CONG_TY": "FM_QUY_DINH", "FMV_QUY_DINH_NHAN_SU": "FM_QUY_DINH", "FMV_QUY_CHE_TAI_CHINH": "FM_QUY_DINH", "FMV_QUY_CHE_LUONG_THUONG": "FM_QUY_DINH", "FMV_QUY_DINH_QUAN_LY_TAI_SAN": "FM_QUY_DINH", "FMV_QUY_DINH_BAO_MAT_THONG_TIN": "FM_QUY_DINH", "FMV_QUY_DINH_SU_DUNG_HE_THONG": "FM_QUY_DINH", "FMV_HUONG_DAN_NGHIEP_VU": "FM_HUONG_DAN", "FMV_HUONG_DAN_VAN_HANH": "FM_HUONG_DAN", "FMV_HUONG_DAN_SU_DUNG_THIET_BI": "FM_HUONG_DAN", "FMV_HUONG_DAN_SU_DUNG_PHAN_MEM": "FM_HUONG_DAN", "FMV_HUONG_DAN_XU_LY_SU_CO": "FM_HUONG_DAN", "FMV_HO_SO_DANG_KY_KINH_DOANH": "FM_PHAP_LY_DN", "FMV_HO_SO_GIAY_PHEP": "FM_PHAP_LY_DN", "FMV_HO_SO_CHUNG_NHAN": "FM_PHAP_LY_DN", "FMV_HO_SO_DANG_KY_THUE_BAO_HIEM_NHAN_HIEU": "FM_PHAP_LY_DN", "FMV_HO_SO_THAY_DOI_DOANH_NGHIEP": "FM_PHAP_LY_DN", "FMV_THU_MOI": "FM_THU", "FMV_THU_XAC_NHAN": "FM_THU", "FMV_THU_CAM_ON": "FM_THU", "FMV_THU_DE_NGHI": "FM_THU", "FMV_THU_TRAO_DOI": "FM_THU", "FMV_HO_SO_KHAC": "FM_THU"};

/** Căn cứ pháp lý của các mẫu nền (cập nhật theo văn bản đang có hiệu lực). */
const FORM_TEMPLATE_BASE_LEGAL = {"FM_HD_KINH_TE": {"LOAI_MAU": "Hợp đồng dân sự – thương mại", "PHAM_VI_SU_DUNG": "Soạn hợp đồng giữa Công ty và đối tác; phải có đủ nội dung chủ yếu theo Điều 398 BLDS và được người có thẩm quyền ký, đóng dấu.", "CAN_CU_PHAP_LY": "Bộ luật Dân sự số 91/2015/QH13 (Điều 385–408 về hợp đồng); Luật Thương mại số 36/2005/QH11 (sửa đổi 2017, 2019, 2025), Điều 300–302 về phạt vi phạm (tối đa 8%) và bồi thường thiệt hại; Điều 463–471 BLDS về hợp đồng vay (lãi suất không quá 20%/năm); Luật Sở hữu trí tuệ (sửa đổi 2022 và Luật số 131/2025/QH15) cho hợp đồng phần mềm, bản quyền, chuyển giao"}, "FM_PHU_LUC_HD": {"LOAI_MAU": "Phụ lục hợp đồng", "PHAM_VI_SU_DUNG": "Sửa đổi, bổ sung hợp đồng đã ký; không được trái với hợp đồng gốc (trừ khi là nội dung sửa đổi).", "CAN_CU_PHAP_LY": "Bộ luật Dân sự 2015, Điều 403 (phụ lục hợp đồng); Bộ luật Lao động 2019, Điều 22 (phụ lục hợp đồng lao động không được sửa đổi thời hạn hợp đồng)"}, "FM_BB_HOP_DONG": {"LOAI_MAU": "Biên bản thực hiện hợp đồng", "PHAM_VI_SU_DUNG": "Ghi nhận nghiệm thu, bàn giao, đối chiếu, thanh lý; là căn cứ thanh toán và chấm dứt nghĩa vụ.", "CAN_CU_PHAP_LY": "Bộ luật Dân sự số 91/2015/QH13 (Điều 385–408 về hợp đồng); Luật Thương mại số 36/2005/QH11 (sửa đổi 2017, 2019, 2025), Điều 300–302 về phạt vi phạm (tối đa 8%) và bồi thường thiệt hại; Luật Kế toán 2015 (chứng từ kèm theo thanh toán)"}, "FM_THOA_THUAN": {"LOAI_MAU": "Cam kết – thỏa thuận", "PHAM_VI_SU_DUNG": "Cam kết, NDA, MOU, thỏa thuận nguyên tắc; NDA với người lao động có thể ký kèm hợp đồng lao động.", "CAN_CU_PHAP_LY": "Bộ luật Dân sự 2015; Bộ luật Lao động 2019, Điều 21 khoản 2 (thỏa thuận bảo vệ bí mật kinh doanh, bí mật công nghệ); Luật Sở hữu trí tuệ (bí mật kinh doanh); Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15"}, "FM_TO_TRINH": {"LOAI_MAU": "Văn bản hành chính nội bộ", "PHAM_VI_SU_DUNG": "Trình cấp có thẩm quyền xin chủ trương hoặc phê duyệt.", "CAN_CU_PHAP_LY": "Nghị định 30/2020/NĐ-CP về công tác văn thư (thể thức văn bản; doanh nghiệp áp dụng tham khảo); Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15) và Điều lệ công ty về thẩm quyền ký"}, "FM_BIEN_BAN": {"LOAI_MAU": "Biên bản", "PHAM_VI_SU_DUNG": "Ghi lại diễn biến, kết luận cuộc họp/làm việc; phải có chữ ký chủ trì và thư ký.", "CAN_CU_PHAP_LY": "Nghị định 30/2020/NĐ-CP về công tác văn thư (thể thức văn bản; doanh nghiệp áp dụng tham khảo); Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15) và Điều lệ công ty về thẩm quyền ký"}, "FM_QUYET_DINH": {"LOAI_MAU": "Quyết định", "PHAM_VI_SU_DUNG": "Quyết định nhân sự, khen thưởng, kỷ luật, tổ chức; ký bởi người có thẩm quyền.", "CAN_CU_PHAP_LY": "Nghị định 30/2020/NĐ-CP về công tác văn thư (thể thức văn bản; doanh nghiệp áp dụng tham khảo); Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15) và Điều lệ công ty về thẩm quyền ký; Bộ luật Lao động 2019: Điều 29 (điều chuyển tối đa 60 ngày/năm nếu không có sự đồng ý), Điều 122–125 (trình tự, hình thức kỷ luật), Điều 123 (thời hiệu 06 tháng; 12 tháng với vi phạm về tài chính, tài sản, bí mật)"}, "FM_THONG_BAO": {"LOAI_MAU": "Thông báo", "PHAM_VI_SU_DUNG": "Thông báo nội bộ; ngày nghỉ lễ, tết theo Điều 112 BLLĐ.", "CAN_CU_PHAP_LY": "Nghị định 30/2020/NĐ-CP về công tác văn thư (thể thức văn bản; doanh nghiệp áp dụng tham khảo); Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15) và Điều lệ công ty về thẩm quyền ký; Bộ luật Lao động 2019, Điều 112 (nghỉ lễ, tết 11 ngày)"}, "FM_CONG_VAN": {"LOAI_MAU": "Công văn", "PHAM_VI_SU_DUNG": "Văn bản giao dịch với cơ quan, đối tác.", "CAN_CU_PHAP_LY": "Nghị định 30/2020/NĐ-CP về công tác văn thư (thể thức văn bản; doanh nghiệp áp dụng tham khảo); Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15) và Điều lệ công ty về thẩm quyền ký"}, "FM_GIAY_GIOI_THIEU": {"LOAI_MAU": "Giấy giới thiệu", "PHAM_VI_SU_DUNG": "Giới thiệu người đi liên hệ công tác; ghi rõ thời hạn giá trị.", "CAN_CU_PHAP_LY": "Nghị định 30/2020/NĐ-CP về công tác văn thư (thể thức văn bản; doanh nghiệp áp dụng tham khảo); Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15) và Điều lệ công ty về thẩm quyền ký"}, "FM_CONG_TAC": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Đề nghị, kế hoạch, quyết toán công tác.", "CAN_CU_PHAP_LY": "Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế); quy chế công tác phí của Công ty"}, "FM_SU_CO": {"LOAI_MAU": "Biên bản sự cố – vi phạm", "PHAM_VI_SU_DUNG": "Ghi nhận sự cố, vi phạm, thiệt hại; làm căn cứ xử lý kỷ luật, bồi thường.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 122 (lập biên bản), Điều 129 (bồi thường thiệt hại; sơ suất gây thiệt hại không nghiêm trọng dưới 10 tháng lương tối thiểu vùng thì bồi thường tối đa 03 tháng lương)"}, "FM_KE_HOACH": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Kế hoạch công việc nội bộ.", "CAN_CU_PHAP_LY": "Quy chế quản trị nội bộ của Công ty"}, "FM_BAO_CAO": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Báo cáo nội bộ.", "CAN_CU_PHAP_LY": "Quy chế quản trị nội bộ của Công ty"}, "FM_DON_KHAC": {"LOAI_MAU": "Đơn của người lao động", "PHAM_VI_SU_DUNG": "Đơn cá nhân gửi Công ty; đơn xin nghỉ việc phải báo trước theo Điều 35 BLLĐ.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 35 (báo trước 45 ngày với HĐ không xác định thời hạn, 30 ngày với HĐ 12–36 tháng, 03 ngày làm việc với HĐ dưới 12 tháng), Điều 115 (nghỉ không lương); Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15"}, "FM_NHAN_SU": {"LOAI_MAU": "Hồ sơ nhân sự", "PHAM_VI_SU_DUNG": "Thông tin, đánh giá, tiếp nhận, nghỉ việc; thông tin cá nhân phải có sự đồng ý của chủ thể dữ liệu.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 27 (thông báo kết quả thử việc), Điều 48 (thanh toán trong 14 ngày khi chấm dứt HĐ); Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15"}, "FM_CHAM_CONG": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Đăng ký làm thêm giờ, điều chỉnh công.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 107 (làm thêm giờ phải được NLĐ đồng ý; không quá 50% giờ làm việc bình thường/ngày, 40 giờ/tháng, 200 giờ/năm – 300 giờ với một số ngành); Điều 98 (trả lương làm thêm)"}, "FM_LUONG": {"LOAI_MAU": "Tiền lương – chế độ", "PHAM_VI_SU_DUNG": "Bảng lương, phụ cấp, thưởng, xác nhận thu nhập.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 90–104; Nghị định 293/2025/NĐ-CP lương tối thiểu vùng từ 01/01/2026 (vùng I 5.310.000đ, II 4.730.000đ, III 4.140.000đ, IV 3.700.000đ); Luật Thuế thu nhập cá nhân số 109/2025/QH15; Nghị quyết 110/2025/UBTVQH15 (giảm trừ gia cảnh 15,5 triệu đồng/tháng, người phụ thuộc 6,2 triệu đồng/tháng)"}, "FM_TUYEN_DUNG_HS": {"LOAI_MAU": "Hồ sơ tuyển dụng", "PHAM_VI_SU_DUNG": "JD, đánh giá phỏng vấn, thư mời nhận việc; không phân biệt đối xử; thử việc theo Điều 24–27 BLLĐ.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 8 (cấm phân biệt đối xử), Điều 25 (thử việc tối đa 180/60/30/06 ngày tùy công việc), Điều 26 (lương thử việc ít nhất 85%); Luật Việc làm số 74/2025/QH15; Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15"}, "FM_DAO_TAO": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Hồ sơ đào tạo; nếu Công ty chịu chi phí phải ký hợp đồng đào tạo.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 59–62 (hợp đồng đào tạo nghề, hoàn trả chi phí)"}, "FM_KHEN_THUONG_KY_LUAT": {"LOAI_MAU": "Khen thưởng – kỷ luật lao động", "PHAM_VI_SU_DUNG": "Đề xuất, biên bản, giải trình; kỷ luật phải theo nội quy đã đăng ký và trình tự Điều 122.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 104 (thưởng), Điều 117–127 (kỷ luật lao động); Nghị định 145/2020/NĐ-CP Điều 70"}, "FM_PHIEU_THU_CHI": {"LOAI_MAU": "Chứng từ kế toán", "PHAM_VI_SU_DUNG": "Phiếu thu, phiếu chi; phải có đủ nội dung chứng từ theo Điều 16 Luật Kế toán và chữ ký các bên.", "CAN_CU_PHAP_LY": "Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế)"}, "FM_KE_TOAN": {"LOAI_MAU": "Chứng từ kế toán", "PHAM_VI_SU_DUNG": "UNC, đối chiếu, xác nhận công nợ, quyết toán.", "CAN_CU_PHAP_LY": "Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế); Nghị định 254/2026/NĐ-CP về hóa đơn, chứng từ điện tử (từ 01/07/2026, thay thế Nghị định 123/2020/NĐ-CP)"}, "FM_CONG_NO": {"LOAI_MAU": "Công nợ", "PHAM_VI_SU_DUNG": "Xác nhận, đề nghị thanh toán, cam kết, gia hạn công nợ với khách hàng.", "CAN_CU_PHAP_LY": "Bộ luật Dân sự số 91/2015/QH13 (Điều 385–408 về hợp đồng); Luật Thương mại số 36/2005/QH11 (sửa đổi 2017, 2019, 2025), Điều 300–302 về phạt vi phạm (tối đa 8%) và bồi thường thiệt hại; Bộ luật Dân sự Điều 429 (thời hiệu khởi kiện tranh chấp hợp đồng 03 năm) – xác nhận nợ giúp tính lại thời hiệu"}, "FM_DE_NGHI_MUA_HANG": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Đề nghị mua hàng theo quy chế mua sắm.", "CAN_CU_PHAP_LY": "Quy chế mua sắm của Công ty; Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế)"}, "FM_DON_DAT_HANG": {"LOAI_MAU": "Đơn đặt hàng", "PHAM_VI_SU_DUNG": "PO có giá trị như hợp đồng khi nhà cung cấp xác nhận.", "CAN_CU_PHAP_LY": "Bộ luật Dân sự số 91/2015/QH13 (Điều 385–408 về hợp đồng); Luật Thương mại số 36/2005/QH11 (sửa đổi 2017, 2019, 2025), Điều 300–302 về phạt vi phạm (tối đa 8%) và bồi thường thiệt hại"}, "FM_NHA_CUNG_CAP": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Hồ sơ, đánh giá, so sánh giá nhà cung cấp.", "CAN_CU_PHAP_LY": "Quy chế mua sắm của Công ty"}, "FM_NGHIEM_THU": {"LOAI_MAU": "Biên bản nghiệm thu", "PHAM_VI_SU_DUNG": "Nghiệm thu hàng hóa, dịch vụ, công việc; căn cứ thanh toán.", "CAN_CU_PHAP_LY": "Bộ luật Dân sự số 91/2015/QH13 (Điều 385–408 về hợp đồng); Luật Thương mại số 36/2005/QH11 (sửa đổi 2017, 2019, 2025), Điều 300–302 về phạt vi phạm (tối đa 8%) và bồi thường thiệt hại; Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế)"}, "FM_KHO": {"LOAI_MAU": "Chứng từ kế toán", "PHAM_VI_SU_DUNG": "Phiếu nhập, xuất, chuyển kho; ghi đủ số lượng, đơn giá, thành tiền và chữ ký.", "CAN_CU_PHAP_LY": "Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế)"}, "FM_KIEM_KE": {"LOAI_MAU": "Biên bản kiểm kê", "PHAM_VI_SU_DUNG": "Kiểm kê định kỳ, cuối năm; xử lý chênh lệch.", "CAN_CU_PHAP_LY": "Luật Kế toán 2015, Điều 40 (kiểm kê tài sản); Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế)"}, "FM_TAI_SAN": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Thu hồi, điều chuyển, sửa chữa, bảo hành tài sản.", "CAN_CU_PHAP_LY": "Quy chế quản lý tài sản của Công ty; Thông tư 45/2013/TT-BTC (sửa đổi) về quản lý tài sản cố định"}, "FM_THANH_LY": {"LOAI_MAU": "Biên bản thanh lý", "PHAM_VI_SU_DUNG": "Thanh lý tài sản, hàng hóa, công cụ; ghi giá trị còn lại và thu hồi.", "CAN_CU_PHAP_LY": "Thông tư 45/2013/TT-BTC (sửa đổi) về tài sản cố định; Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) (Điều 16 nội dung chứng từ); Nghị định 174/2016/NĐ-CP; chế độ kế toán doanh nghiệp đang áp dụng (Thông tư 99/2025/TT-BTC từ 01/01/2026 hoặc Thông tư 133/2016/TT-BTC); Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025) (thanh toán từ 5 triệu đồng phải không dùng tiền mặt để khấu trừ thuế)"}, "FM_BAO_GIA": {"LOAI_MAU": "Báo giá", "PHAM_VI_SU_DUNG": "Báo giá gửi khách hàng; ghi rõ hiệu lực và thuế GTGT.", "CAN_CU_PHAP_LY": "Luật Thương mại 2005; Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025)"}, "FM_KINH_DOANH": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Đề xuất giá, chính sách bán hàng.", "CAN_CU_PHAP_LY": "Quy chế kinh doanh của Công ty; Luật Cạnh tranh số 23/2018/QH14"}, "FM_MARKETING": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Kế hoạch, ngân sách, nội dung quảng cáo.", "CAN_CU_PHAP_LY": "Luật Quảng cáo số 16/2012/QH13 (sửa đổi bởi Luật số 75/2025/QH15); quy chế nội bộ"}, "FM_PHIEU_YEU_CAU": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Yêu cầu hỗ trợ, sửa chữa, cấp phát.", "CAN_CU_PHAP_LY": "Quy trình nội bộ của Công ty"}, "FM_BAO_TRI": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Bảo trì, sửa chữa thiết bị.", "CAN_CU_PHAP_LY": "Quy trình bảo trì của Công ty; Luật An toàn, vệ sinh lao động số 84/2015/QH13 (thiết bị có yêu cầu nghiêm ngặt)"}, "FM_CNTT": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Cấp, thu hồi tài khoản và quyền truy cập.", "CAN_CU_PHAP_LY": "Luật An ninh mạng số 116/2025/QH15 (từ 01/07/2026); Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15; quy định bảo mật nội bộ"}, "FM_CHECKLIST": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Danh mục kiểm tra.", "CAN_CU_PHAP_LY": "Quy trình nội bộ của Công ty"}, "FM_AN_TOAN": {"LOAI_MAU": "An toàn – PCCC", "PHAM_VI_SU_DUNG": "Kiểm tra, huấn luyện, xử lý sự cố an toàn lao động, phòng cháy chữa cháy.", "CAN_CU_PHAP_LY": "Luật An toàn, vệ sinh lao động số 84/2015/QH13; Nghị định 44/2016/NĐ-CP (huấn luyện); Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ số 55/2024/QH15 (từ 01/07/2025)"}, "FM_QUY_TRINH": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Quy trình nội bộ.", "CAN_CU_PHAP_LY": "Điều lệ và quy chế quản trị của Công ty"}, "FM_QUY_DINH": {"LOAI_MAU": "Quy định – quy chế", "PHAM_VI_SU_DUNG": "Nội quy, quy chế; nội quy lao động phải đăng ký khi sử dụng từ 10 lao động.", "CAN_CU_PHAP_LY": "Bộ luật Lao động số 45/2019/QH14; Nghị định 145/2020/NĐ-CP; Thông tư 10/2020/TT-BLĐTBXH: Điều 118–121 (nội quy lao động, đăng ký tại cơ quan chuyên môn về lao động cấp tỉnh); Điều 93 (thang lương, bảng lương), Điều 104 (quy chế thưởng) – phải tham khảo ý kiến tổ chức đại diện NLĐ"}, "FM_HUONG_DAN": {"LOAI_MAU": "Nội bộ doanh nghiệp", "PHAM_VI_SU_DUNG": "Hướng dẫn nghiệp vụ.", "CAN_CU_PHAP_LY": "Quy trình nội bộ của Công ty"}, "FM_PHAP_LY_DN": {"LOAI_MAU": "Hồ sơ pháp lý", "PHAM_VI_SU_DUNG": "Hồ sơ đăng ký, giấy phép, thay đổi doanh nghiệp.", "CAN_CU_PHAP_LY": "Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15); Nghị định 168/2025/NĐ-CP về đăng ký doanh nghiệp"}, "FM_THU": {"LOAI_MAU": "Thư giao dịch", "PHAM_VI_SU_DUNG": "Thư mời, xác nhận, cảm ơn, đề nghị.", "CAN_CU_PHAP_LY": "Thông lệ giao dịch thương mại"}};

function formLegalProfile_(id) {
  return FORM_TEMPLATE_LEGAL_PROFILES[id] || FORM_TEMPLATE_BASE_LEGAL[FORM_TEMPLATE_BASES[id]] || FORM_TEMPLATE_BASE_LEGAL[id] || {};
}

/** Hồ sơ pháp lý chỉ dùng để phân biệt mẫu nội bộ và mẫu cơ quan nhà nước. */
const FORM_TEMPLATE_LEGAL_PROFILES = {
  FM_BANG_TINH: { LOAI_MAU: 'Bảng kê, bảng tổng hợp soạn tự do', PHAM_VI_SU_DUNG: 'Bảng kê chi phí, bảng kê thanh toán, bảng tổng hợp và danh sách chưa có mẫu riêng; lập như Excel, in trên khổ A4.', CAN_CU_PHAP_LY: 'Nghị định 30/2020/NĐ-CP về công tác văn thư; Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) khi dùng làm chứng từ kèm theo.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_VAN_BAN_TU_DO: { LOAI_MAU: 'Văn bản hành chính soạn tự do', PHAM_VI_SU_DUNG: 'Công văn, thông báo, tờ trình, giấy mời và văn bản khác chưa có mẫu riêng; soạn trực tiếp trên khổ A4.', CAN_CU_PHAP_LY: 'Nghị định 30/2020/NĐ-CP về công tác văn thư (thể thức và kỹ thuật trình bày văn bản hành chính).', MAU_CHUAN: 'Thể thức theo Phụ lục I Nghị định 30/2020/NĐ-CP' },
  FM_GUI_XE: { LOAI_MAU: 'Cho thuê văn phòng - đăng ký của bên thuê', PHAM_VI_SU_DUNG: 'Bên thuê văn phòng đăng ký danh sách, số lượng xe máy gửi tại bãi xe tòa nhà Phi Long; Ban Quản lý xác nhận.', CAN_CU_PHAP_LY: 'Hợp đồng thuê văn phòng và nội quy bãi xe của tòa nhà; Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (họ tên, điện thoại, biển số xe chỉ dùng cho quản lý bãi xe).', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_UY_QUYEN: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Ủy quyền nội bộ, giao nhận hồ sơ hoặc thay mặt xử lý công việc.', CAN_CU_PHAP_LY: 'Bộ luật Dân sự số 91/2015/QH13; quy định nội bộ về thẩm quyền ký.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_HOP_DONG: { LOAI_MAU: 'Nội bộ doanh nghiệp - khung hợp đồng', PHAM_VI_SU_DUNG: 'Khung soạn thảo hợp đồng lao động/phụ lục; phải rà soát trước khi ký.', CAN_CU_PHAP_LY: 'Bộ luật Lao động số 45/2019/QH14, Điều 21; Thông tư 10/2020/TT-BLĐTBXH; Nghị định 337/2025/NĐ-CP về hợp đồng lao động điện tử; Nghị định 293/2025/NĐ-CP về lương tối thiểu từ 01/01/2026.', MAU_CHUAN: 'Không có một mẫu A4 duy nhất' },
  FM_DE_NGHI_THANH_TOAN: { LOAI_MAU: 'Nội bộ doanh nghiệp - chứng từ hỗ trợ', PHAM_VI_SU_DUNG: 'Đề nghị thanh toán nội bộ; đính kèm hóa đơn, hợp đồng, nghiệm thu hoặc chứng từ liên quan.', CAN_CU_PHAP_LY: 'Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15), Điều 16-20; chế độ kế toán doanh nghiệp đang áp dụng.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_DE_XUAT: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Xin chủ trương, phê duyệt phương án hoặc xử lý một công việc nội bộ.', CAN_CU_PHAP_LY: 'Quy chế quản trị và phân quyền của doanh nghiệp.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_NGHI_PHEP: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Đơn xin nghỉ nội bộ từ ngày đến ngày; không thay thế hồ sơ hưởng chế độ BHXH.', CAN_CU_PHAP_LY: 'Bộ luật Lao động số 45/2019/QH14 về nghỉ hằng năm, nghỉ việc riêng; Luật BHXH số 41/2024/QH15 khi phát sinh hồ sơ chế độ; quy chế phép của doanh nghiệp. Hồ sơ BHXH dùng mẫu riêng theo quy trình hiện hành.', MAU_CHUAN: 'Không có mẫu A4 duy nhất' },
  FM_DE_NGHI_TUYEN_DUNG: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Đề nghị bổ sung nhân sự, làm căn cứ phê duyệt nhu cầu và tuyển dụng.', CAN_CU_PHAP_LY: 'Luật Việc làm số 74/2025/QH15; Nghị định 318/2025/NĐ-CP về đăng ký lao động và thông tin thị trường lao động.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_DIEU_CHUYEN_NHAN_SU: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Đề xuất thay đổi phòng ban, bộ phận, nhóm, chức vụ; cập nhật DM_NHAN_VIEN và LICH_SU_CONG_VIEC sau khi duyệt.', CAN_CU_PHAP_LY: 'Bộ luật Lao động số 45/2019/QH14; trường hợp thay đổi nội dung hợp đồng phải lập thỏa thuận/phụ lục phù hợp.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_BAN_GIAO: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Bàn giao công việc, hồ sơ, tài sản khi điều chuyển, thay đổi vị trí hoặc nghỉ việc.', CAN_CU_PHAP_LY: 'Quy chế quản lý tài sản, hồ sơ và bàn giao của doanh nghiệp; Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) khi là tài liệu làm căn cứ ghi sổ.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_DE_NGHI_TAM_UNG: { LOAI_MAU: 'Nội bộ doanh nghiệp - chứng từ hỗ trợ', PHAM_VI_SU_DUNG: 'Đề nghị tạm ứng và theo dõi hoàn ứng; không thay thế phiếu thu, phiếu chi hoặc chứng từ kế toán bắt buộc nếu phát sinh.', CAN_CU_PHAP_LY: 'Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15), Điều 16-20; chế độ kế toán doanh nghiệp đang áp dụng.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_XAC_NHAN_CONG_TAC: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Xác nhận quá trình, vị trí và nội dung công tác theo dữ liệu hồ sơ nhân sự.', CAN_CU_PHAP_LY: 'Hồ sơ nhân sự và quy chế xác nhận của doanh nghiệp.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_DE_NGHI_DAO_TAO: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Đề nghị đào tạo; nếu có cam kết chi phí đào tạo phải lập thỏa thuận phù hợp.', CAN_CU_PHAP_LY: 'Bộ luật Lao động số 45/2019/QH14 về đào tạo, bồi dưỡng và chi phí đào tạo.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_CAP_PHAT_TAI_SAN: { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: 'Cấp phát, bàn giao, thu hồi tài sản và công cụ làm việc.', CAN_CU_PHAP_LY: 'Quy chế quản lý tài sản của doanh nghiệp; Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15) khi dùng làm căn cứ kế toán.', MAU_CHUAN: 'Không có mẫu bắt buộc chung' },
  FM_BHXH_01B: { LOAI_MAU: 'Biểu mẫu nghiệp vụ BHXH', PHAM_VI_SU_DUNG: 'Đơn vị sử dụng lao động lập danh sách đề nghị giải quyết chế độ ốm đau, thai sản, dưỡng sức phục hồi sức khỏe.', CAN_CU_PHAP_LY: 'Luật BHXH số 41/2024/QH15; Nghị định 158/2025/NĐ-CP; Quyết định 2222/QĐ-BHXH ngày 29/07/2025, được sửa đổi bởi Quyết định 313/QĐ-BHXH ngày 27/03/2026.', MAU_CHUAN: '01B-HSB', LINK_MAU_GOC: 'https://baohiemxahoi.gov.vn/thu-tuc-hanh-chinh/Pages/default.aspx?ItemID=47' },
  FM_BHXH_13: { LOAI_MAU: 'Biểu mẫu nghiệp vụ BHXH', PHAM_VI_SU_DUNG: 'Giấy ủy quyền lĩnh thay hoặc thực hiện thủ tục BHXH theo thủ tục tương ứng.', CAN_CU_PHAP_LY: 'Luật BHXH số 41/2024/QH15; quy trình giải quyết hưởng chế độ BHXH theo Quyết định 2222/QĐ-BHXH và văn bản sửa đổi hiện hành.', MAU_CHUAN: '13-HSB', LINK_MAU_GOC: 'https://baohiemxahoi.gov.vn/thu-tuc-hanh-chinh/Pages/default.aspx?ItemID=47' },
  FM_BHXH_14: { LOAI_MAU: 'Biểu mẫu nghiệp vụ BHXH', PHAM_VI_SU_DUNG: 'Đơn đề nghị BHXH dùng theo đúng thủ tục, ví dụ hưởng BHXH một lần, chuyển nơi hưởng hoặc điều chỉnh; không dùng như mẫu đề nghị chung.', CAN_CU_PHAP_LY: 'Luật BHXH số 41/2024/QH15; Nghị định 158/2025/NĐ-CP; Quyết định 2222/QĐ-BHXH và Quyết định 313/QĐ-BHXH ngày 27/03/2026.', MAU_CHUAN: '14-HSB', LINK_MAU_GOC: 'https://baohiemxahoi.gov.vn/thu-tuc-hanh-chinh/Pages/default.aspx?ItemID=49' }
};

const ATTENDANCE_SHEET_HEADERS = {
  CC_CA_LAM_VIEC: ['ID_CA', 'TEN_CA', 'GIO_VAO', 'GIO_RA', 'SO_GIO_CONG', 'TRANG_THAI', 'GHI_CHU', 'NGAY_CAP_NHAT'],
  CC_CHAM_CONG: ['ID_CHAM_CONG', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'NGAY_CONG', 'CA_LAM_VIEC', 'GIO_VAO', 'GIO_RA', 'SO_CONG', 'TRANG_THAI', 'GHI_CHU', 'NGUOI_TAO', 'NGAY_TAO'],
  CC_TANG_CA: ['ID_TANG_CA', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'NGAY_TANG_CA', 'TU_GIO', 'DEN_GIO', 'SO_GIO', 'LY_DO', 'TRANG_THAI', 'NGUOI_TAO', 'NGAY_TAO', 'NGUOI_DUYET', 'NGAY_DUYET', 'GHI_CHU_DUYET'],
  CC_NGHI_PHEP: ['ID_DON_NGHI', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'LOAI_NGHI', 'TU_NGAY', 'DEN_NGAY', 'BUOI_NGHI', 'SO_NGAY_NGHI', 'LY_DO', 'TEP_DINH_KEM', 'TRANG_THAI', 'NGUOI_TAO', 'NGAY_TAO', 'NGUOI_DUYET', 'NGAY_DUYET', 'GHI_CHU_DUYET'],
  CC_BANG_CONG_THANG: ['ID_BANG_CONG', 'THANG', 'NAM', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'CONG_THUONG', 'NGAY_NGHI', 'GIO_TANG_CA', 'TONG_CONG', 'TRANG_THAI', 'NGAY_CHOT', 'GHI_CHU']
};

/** Xác thực nội bộ: lưu mật khẩu dạng text trong MAT_KHAU theo yêu cầu bản nội bộ/test. */
const AUTH_SHEET_HEADERS = {
  NGUOI_DUNG: ['ID_NGUOI_DUNG', 'TEN_DANG_NHAP', 'TEN_HIEN_THI', 'EMAIL', 'MA_NHAN_VIEN', 'MA_VAI_TRO', 'TRANG_THAI', 'MAT_KHAU', 'MAT_KHAU_CAP_NHAT_LUC', 'BAT_DOI_MAT_KHAU', 'SO_LAN_SAI', 'KHOA_DEN', 'LAN_DANG_NHAP_CUOI', 'NGAY_CAP_NHAT', 'GHI_CHU', 'YEU_CAU_DAT_LAI_MK'],
  VAI_TRO: ['MA_VAI_TRO', 'TEN_VAI_TRO', 'TRANG_THAI', 'GHI_CHU', 'CAP_BAO_MAT', 'PHAM_VI_DU_LIEU'],
  PHAN_QUYEN: ['ID_QUYEN', 'MA_VAI_TRO', 'MA_CHUC_NANG', 'TEN_CHUC_NANG', 'XEM', 'THEM', 'SUA', 'XOA', 'DUYET', 'XUAT_FILE', 'GHI_CHU'],
  NHAT_KY_DANG_NHAP: ['ID_NHAT_KY', 'THOI_GIAN', 'TEN_DANG_NHAP', 'MA_NHAN_VIEN', 'KET_QUA', 'LY_DO', 'THIET_BI'],
  NHAT_KY_HE_THONG: ['ID_NHAT_KY', 'THOI_GIAN', 'TEN_DANG_NHAP', 'MA_NHAN_VIEN', 'CHUC_NANG', 'HANH_DONG', 'KHOA_BAN_GHI', 'DU_LIEU_TRUOC', 'DU_LIEU_SAU', 'GHI_CHU']
};

const AUTH_MAX_FAILED_ATTEMPTS = 5;
const AUTH_LOCK_MINUTES = 15;
const AUTH_MIN_PASSWORD_LENGTH = 10;
/** Mật khẩu quá phổ biến (so khớp không phân biệt hoa thường, đã bỏ dấu). */
const AUTH_COMMON_PASSWORDS = ['123456789', '1234567890', 'qwertyuiop', 'password', 'password1', 'matkhau123', 'admin12345', 'abc1234567', '1111111111', '0123456789', 'philong123', 'phi long', 'iloveyou12', 'qwerty123'];
/** Thông báo chung cho mọi lần đăng nhập không thành công: không để lộ tài khoản có tồn tại hay đang bị khóa. */
const AUTH_LOGIN_FAILED = 'Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đang bị khóa tạm thời.';
/**
 * Phạm vi dữ liệu của vai trò: Toàn công ty / Phòng ban (phòng ban của nhân viên gắn tài khoản) / Bản thân.
 * Vai trò gốc giữ nguyên cách xem cũ; vai trò tự tạo mặc định "Bản thân" (an toàn khi chưa cấu hình).
 */
const DATA_SCOPES = ['Toàn công ty', 'Phòng ban', 'Bản thân'];
const AUTH_DEFAULT_SCOPES = { 'ROLE-ADMIN': 'Toàn công ty', 'ROLE-MANAGER': 'Toàn công ty', 'ROLE-IT': 'Toàn công ty', 'ROLE-VIEW': 'Toàn công ty', 'ROLE-USER': 'Bản thân' };
/** Phiên đăng nhập: hết hạn khi không thao tác 8 giờ hoặc tối đa 7 ngày; mỗi tài khoản giữ tối đa 5 phiên. */
const AUTH_SESSION_PREFIX = 'PHI_LONG_LOCAL_SESSION_';
const AUTH_SESSION_IDLE_HOURS = 8;
const AUTH_SESSION_MAX_DAYS = 7;
/** "Ghi nhớ đăng nhập": phiên trên máy riêng giữ tối đa số ngày này (vẫn bị hủy ngay khi khóa tài khoản, đổi mật khẩu hoặc đăng xuất). */
const AUTH_REMEMBER_DAYS = 30;
const AUTH_SESSION_MAX_PER_USER = 5;
const AUTH_SESSION_CHECK_MINUTES = 5;
const AUTH_VERSION_KEY = 'PHI_LONG_AUTH_VERSION';
const AUTH_SESSION_ENDED = 'Phiên đăng nhập đã hết hạn hoặc không còn khả dụng. Vui lòng đăng nhập lại.';
/** Mật khẩu lưu dạng băm: pbk1$<số vòng>$<salt>$<HMAC-SHA256 lặp>. */
const AUTH_HASH_PREFIX = 'pbk1';
const AUTH_HASH_ROUNDS = 300;
const AUTH_ROLE_SEEDS = [
  ['ROLE-ADMIN', 'Quản trị hệ thống'],
  ['ROLE-MANAGER', 'Quản lý'],
  ['ROLE-IT', 'Kỹ thuật hệ thống'],
  ['ROLE-USER', 'Người sử dụng'],
  ['ROLE-VIEW', 'Chỉ xem']
];
const AUTH_MODULE_SEEDS = [
  ['TONG_QUAN', 'Tổng quan', 'dashboard'],
  ['NHAN_SU', 'Danh sách nhân viên', 'employees'],
  ['HO_SO', 'Hồ sơ nhân sự', 'profiles'],
  ['LUAN_CHUYEN', 'Lịch sử công việc', 'workhistory'],
  ['NGHI_PHEP', 'Chấm công – Nghỉ phép', 'attendance'],
  ['TUYEN_DUNG', 'Tuyển dụng', 'recruitment'],
  ['BIEU_MAU', 'Biểu mẫu', 'forms'],
  ['LUONG', 'Lương', 'payroll'],
  ['BAO_CAO', 'Báo cáo', 'reports'],
  ['DANH_MUC', 'Danh mục', 'catalog'],
  ['HE_THONG', 'Hệ thống', 'system']
];
/**
 * Mục con trong menu, phân quyền XEM riêng từng mục. Nhãn phải trùng data-page-label ở Index.html.
 * Thêm chức năng mới: thêm 1 dòng vào AUTH_MODULE_SEEDS (và mục con ở đây nếu có) — dòng quyền
 * cho mọi vai trò được tự tạo khi Quản trị mở trang Hệ thống, mặc định Không.
 */
const AUTH_MODULE_CHILDREN = {
  HO_SO: ['Hồ sơ nhân viên', 'Nhân viên nghỉ việc', 'Sổ quản lý lao động'],
  TUYEN_DUNG: ['Vị trí tuyển dụng', 'Ứng viên', 'Phỏng vấn', 'Tiếp nhận nhân viên'],
  BIEU_MAU: ['Biểu mẫu Hợp đồng', 'Biểu mẫu Hành chính', 'Biểu mẫu Nhân sự', 'Biểu mẫu Tài chính – Kế toán', 'Biểu mẫu Mua hàng – NCC', 'Biểu mẫu Kho', 'Biểu mẫu Tài sản – Thiết bị', 'Biểu mẫu Kinh doanh', 'Biểu mẫu Kỹ thuật – Bảo trì', 'Biểu mẫu Pháp lý & văn bản khác'],
  BAO_CAO: ['Báo cáo nhân sự', 'Báo cáo biến động', 'Báo cáo chấm công', 'Báo cáo lương'],
  DANH_MUC: ['Phòng ban', 'Chức vụ', 'Chi nhánh – địa điểm', 'Loại hợp đồng', 'Chính sách phép'],
  HE_THONG: ['Tài khoản', 'Vai trò – phân quyền', 'Cấu hình hệ thống', 'Nhật ký thao tác']
};
/** Sheet thuộc chức năng nào: phải có quyền XEM ở ít nhất một chức năng mới được tải. '*' = bất kỳ chức năng nào. Sheet không có ở đây là danh mục dùng chung. */
const AUTH_SHEET_MODULES = {
  DM_NHAN_VIEN: '*',
  LICH_SU_CONG_VIEC: ['LUAN_CHUYEN', 'HO_SO', 'BAO_CAO'],
  CC_CA_LAM_VIEC: ['NGHI_PHEP', 'BAO_CAO'], CC_CHAM_CONG: ['NGHI_PHEP', 'BAO_CAO'], CC_TANG_CA: ['NGHI_PHEP', 'BAO_CAO'],
  CC_NGHI_PHEP: ['NGHI_PHEP', 'BAO_CAO'], CC_BANG_CONG_THANG: ['NGHI_PHEP', 'BAO_CAO'],
  DM_BIEU_MAU: ['BIEU_MAU'], PHIEU_BIEU_MAU: ['BIEU_MAU'], DM_DIEU_KHOAN: ['BIEU_MAU'],
  TUYEN_DUNG_NHU_CAU: ['TUYEN_DUNG'], TUYEN_DUNG_UNG_VIEN: ['TUYEN_DUNG'], TUYEN_DUNG_PHONG_VAN: ['TUYEN_DUNG'],
  HOP_DONG_LAO_DONG: ['NHAN_SU', 'HO_SO', 'TONG_QUAN', 'BAO_CAO'],
  BANG_LUONG: ['LUONG', 'BAO_CAO'], LUONG_DIEU_CHINH: ['LUONG']
};
/** Mức xem dữ liệu nhạy cảm mặc định: 0 = không CCCD/BHXH/hợp đồng/lương; 1 = có CCCD/BHXH/hợp đồng; 2 = có cả lương. */
const AUTH_DEFAULT_LEVELS = { 'ROLE-ADMIN': 2, 'ROLE-MANAGER': 1 };
const SYSTEM_PERMISSION_ACTIONS = ['XEM', 'THEM', 'SUA', 'XOA', 'DUYET', 'XUAT_FILE'];
const SYSTEM_SHEET_NAMES = ['NGUOI_DUNG', 'VAI_TRO', 'PHAN_QUYEN', 'NHAT_KY_DANG_NHAP', 'NHAT_KY_HE_THONG'];
/** Trang Hệ thống chỉ tải tối đa ngần này dòng mỗi loại nhật ký; nhật ký cũ hơn SYSTEM_LOG_KEEP_DAYS ngày được chuyển sang NHAT_KY_LUU_TRU. */
const SYSTEM_LOG_LIMIT = 500;
const SYSTEM_LOG_KEEP_DAYS = 90;
const SYSTEM_LOG_ARCHIVE_HEADERS = ['NGUON', 'ID_NHAT_KY', 'THOI_GIAN', 'TEN_DANG_NHAP', 'MA_NHAN_VIEN', 'CHUC_NANG', 'HANH_DONG', 'KHOA_BAN_GHI', 'KET_QUA', 'LY_DO', 'THIET_BI', 'DU_LIEU_TRUOC', 'DU_LIEU_SAU', 'GHI_CHU'];

/** R72: cột nhạy cảm của DM_NHAN_VIEN. Cấp 0 không thấy pháp lý/hợp đồng; cấp 1 thấy pháp lý/hợp đồng; cấp 2 thấy cả lương. */
const EMPLOYEE_LEGAL_FIELDS = ['SO_CCCD', 'NGAY_CAP', 'MA_SO_BHXH', 'NGAY_THAM_GIA_BHXH', 'LOAI_HD', 'NOI_LAM_VIEC', 'THOI_DIEM_CHAM_DUT_HD_VA_LY_DO'];
const EMPLOYEE_SALARY_FIELDS = ['LUONG_CO_BAN', 'LUONG_DONG_BHXH'];
const EMPLOYEE_STATUS_VALUES = ['Đang hoạt động', 'Thử việc', 'Tạm nghỉ', 'Nghỉ việc'];

/** So khớp không dấu: dùng cho trạng thái/tiêu đề cột có dấu tiếng Việt. */
function plain_(value) {
  return String(value == null ? '' : value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
}

function sensitiveLevel_(roleCode, snapshot) {
  var role = key_(roleCode);
  if (role === 'role-admin') return 2;
  var row = snapshot && snapshot.roleByKey ? snapshot.roleByKey[role] : readSheet_(SpreadsheetApp.openById(SPREADSHEET_ID), 'VAI_TRO').rows.find(function (item) { return key_(item.MA_VAI_TRO) === role; });
  if (!row || !authActive_(row.TRANG_THAI || 'Đang hoạt động')) return 0;
  var level = parseInt(row.CAP_BAO_MAT, 10);
  if (isNaN(level)) level = AUTH_DEFAULT_LEVELS[String(roleCode).trim().toUpperCase()] || 0;
  return Math.max(0, Math.min(2, level));
}

/** Phạm vi dữ liệu đã cấu hình của vai trò (ô trống: mặc định theo vai trò gốc, vai trò tự tạo là "Bản thân"). */
function roleDataScope_(roleCode, snapshot) {
  var role = key_(roleCode);
  if (role === 'role-admin') return 'Toàn công ty';
  var row = snapshot && snapshot.roleByKey ? snapshot.roleByKey[role] : readSheet_(SpreadsheetApp.openById(SPREADSHEET_ID), 'VAI_TRO').rows.find(function (item) { return key_(item.MA_VAI_TRO) === role; });
  var value = String(row && row.PHAM_VI_DU_LIEU || '').trim();
  if (DATA_SCOPES.indexOf(value) !== -1) return value;
  return AUTH_DEFAULT_SCOPES[String(roleCode || '').trim().toUpperCase()] || 'Bản thân';
}

/** 'all' | 'dept' | 'self' của người đang gọi (lấy từ phiên). */
function authScope_(auth) {
  if (authIsAdmin_(auth)) return 'all';
  var value = plain_(auth && auth.dataScope);
  return value === 'toan cong ty' ? 'all' : value === 'phong ban' ? 'dept' : 'self';
}

function scopeRank_(scope) { return { all: 2, dept: 1, self: 0 }[scope] || 0; }

/**
 * Bộ kiểm tra phạm vi cho một lần gọi: canSee(mã NV) – tài khoản có được xem/thao tác dữ liệu của nhân viên đó.
 * Tài khoản không gắn nhân viên mà phạm vi không phải Toàn công ty thì không thấy dữ liệu nhân viên nào.
 */
function scopeChecker_(ss, auth) {
  var scope = authScope_(auth), own = key_(auth && auth.employeeCode), dept = key_(auth && auth.deptCode), deptOf = null;
  var lookup = function (code) {
    if (!deptOf) { deptOf = {}; readSheet_(ss || SpreadsheetApp.openById(SPREADSHEET_ID), 'DM_NHAN_VIEN').rows.forEach(function (row) { deptOf[key_(row.MA_NHAN_VIEN)] = key_(row.MA_PHONG_BAN); }); }
    return deptOf[key_(code)] || '';
  };
  var one = function (code) {
    code = key_(code);
    if (scope === 'all') return true;
    if (!own || !code) return false;
    if (code === own) return true;
    return scope === 'dept' && !!dept && lookup(code) === dept;
  };
  return {
    scope: scope,
    canSee: function (codes) { var list = String(codes == null ? '' : codes).split(',').map(function (c) { return c.trim(); }).filter(Boolean); return scope === 'all' || list.some(one); },
    canSeeDept: function (deptCode) { return scope === 'all' || (scope === 'dept' && !!dept && key_(deptCode) === dept); }
  };
}

/** Mức bảo mật của người đang gọi: lấy từ phiên (được làm mới 5 phút/lần). */
function authLevel_(auth) {
  return auth && auth.sensitiveLevel != null ? Number(auth.sensitiveLevel) : sensitiveLevel_(auth && auth.roleCode);
}

function hiddenEmployeeFields_(level) {
  if (level >= 2) return [];
  return level >= 1 ? EMPLOYEE_SALARY_FIELDS.slice() : EMPLOYEE_LEGAL_FIELDS.concat(EMPLOYEE_SALARY_FIELDS);
}

function isFieldInList_(header, list) {
  var wanted = plain_(header);
  return list.some(function (field) { return plain_(field) === wanted; });
}

/** Bỏ cột nhạy cảm trước khi trả dữ liệu nhân viên về trình duyệt. */
function stripEmployeeRow_(row, level) {
  var hidden = hiddenEmployeeFields_(level);
  if (!row || !hidden.length) return row;
  var result = {};
  Object.keys(row).forEach(function (header) { if (!isFieldInList_(header, hidden)) result[header] = row[header]; });
  return result;
}

/** Tìm cột theo tên, chấp nhận khác dấu (ví dụ NOI_LAM_VIẸC). */
function headerColumn_(meta, name) {
  if (meta.columns[name]) return meta.columns[name];
  var wanted = plain_(name), found = 0;
  Object.keys(meta.columns).forEach(function (header) { if (!found && plain_(header) === wanted) found = meta.columns[header]; });
  return found;
}

function ensureAuthSheet_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  ensureColumns_(sheet, AUTH_SHEET_HEADERS[name]);
  sheet.setFrozenRows(1);
  return sheet;
}

/** appendRow là thao tác nguyên tử: hai người ghi cùng lúc không đè lên nhau. */
function appendAuthRecord_(sheet, record, suppliedMeta) {
  var meta = suppliedMeta || headers_(sheet);
  sheet.appendRow(meta.headers.map(function (header) {
    return header ? (record[header] == null ? '' : record[header]) : '';
  }));
  return sheet.getLastRow();
}

function authHashRaw_(password, salt, rounds) {
  var key = Utilities.newBlob(String(salt)).getBytes(), bytes = Utilities.computeHmacSha256Signature(Utilities.newBlob(String(password)).getBytes(), key);
  for (var i = 1; i < rounds; i++) bytes = Utilities.computeHmacSha256Signature(bytes, key);
  return Utilities.base64Encode(bytes);
}

function authIsHashed_(stored) {
  return /^pbk1\$\d+\$[0-9a-f]+\$[A-Za-z0-9+\/=]+$/.test(String(stored || ''));
}

function authPasswordHash_(password) {
  var salt = Utilities.getUuid().replace(/-/g, '');
  return [AUTH_HASH_PREFIX, AUTH_HASH_ROUNDS, salt, authHashRaw_(password, salt, AUTH_HASH_ROUNDS)].join('$');
}

/** Hỗ trợ cả mật khẩu cũ chưa băm để chuyển đổi dần, không bắt người dùng đổi mật khẩu. */
function authPasswordMatches_(stored, password) {
  stored = String(stored || ''); password = String(password || '');
  if (!stored || !password) return false;
  if (!authIsHashed_(stored)) return stored === password;
  var parts = stored.split('$'), expected = parts[3], actual = authHashRaw_(password, parts[2], Number(parts[1]) || AUTH_HASH_ROUNDS), diff = expected.length ^ actual.length;
  for (var i = 0; i < Math.min(expected.length, actual.length); i++) diff |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  return diff === 0;
}

/**
 * Hàm cài đặt/bảo trì chỉ được chạy trong trình soạn thảo Apps Script.
 * Mọi hàm không kết thúc bằng "_" đều gọi được từ trình duyệt qua google.script.run,
 * nên phải chặn: người chạy phải chính là chủ dự án.
 */
function requireEditorRun_() {
  var active = '', owner = '';
  try { active = Session.getActiveUser().getEmail(); owner = Session.getEffectiveUser().getEmail(); } catch (error) {}
  if (!active || !owner || key_(active) !== key_(owner)) throw new Error('Chỉ chạy hàm này trong trình soạn thảo Apps Script (Run).');
}

/** Hàm chạy theo lịch: cho phép trigger (có triggerUid) hoặc chạy tay trong trình soạn thảo. */
function requireEditorOrTrigger_(event) {
  if (event && event.triggerUid) return;
  requireEditorRun_();
}

function authIsAdmin_(user) {
  return key_(user && user.roleCode) === 'role-admin';
}

function authActiveAdminCount_(ss, exceptRow) {
  return authAccountRows_(ss).filter(function (item) {
    return item.rowNumber !== exceptRow && key_(item.data.MA_VAI_TRO) === 'role-admin' && authActive_(item.data.TRANG_THAI);
  }).length;
}

/** Băm mọi mật khẩu còn ở dạng chữ thường. Trả về số tài khoản đã chuyển. */
function authMigratePasswords_(ss) {
  var sheet = ss.getSheetByName('NGUOI_DUNG');
  if (!sheet) return 0;
  var meta = headers_(sheet), count = 0;
  authAccountRows_(ss).forEach(function (item) {
    var stored = String(item.data.MAT_KHAU || '');
    if (!stored || authIsHashed_(stored)) return;
    authWriteField_(sheet, meta, item.rowNumber, 'MAT_KHAU', authPasswordHash_(stored), '@');
    count++;
  });
  if (count) SpreadsheetApp.flush();
  return count;
}

/** Chạy thủ công một lần trong Apps Script để băm toàn bộ mật khẩu cũ ngay. */
function hashLocalPasswords() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return { success: true, hashed: authMigratePasswords_(ss) }; } finally { lock.releaseLock(); }
}

/** Kiểm tra độ mạnh mật khẩu do người dùng/quản trị đặt (mật khẩu tạm do hệ thống sinh đã đủ mạnh). */
function authCheckPassword_(password, username) {
  password = String(password || '');
  if (password.length < AUTH_MIN_PASSWORD_LENGTH) throw new Error('Mật khẩu phải có ít nhất ' + AUTH_MIN_PASSWORD_LENGTH + ' ký tự.');
  if (!/[A-Za-zÀ-ỹ]/.test(password) || !/\d/.test(password)) throw new Error('Mật khẩu phải có cả chữ và số.');
  var plain = plain_(password), user = plain_(username);
  if (user.length >= 3 && plain.indexOf(user) !== -1) throw new Error('Mật khẩu không được chứa tên đăng nhập.');
  if (/^(.)\1+$/.test(plain) || AUTH_COMMON_PASSWORDS.some(function (common) { return plain_(common) === plain; })) throw new Error('Mật khẩu quá dễ đoán, hãy chọn mật khẩu khác.');
}

function authFlag_(value) {
  return ['1', 'true', 'yes', 'y', 'co', 'x', 'có'].indexOf(key_(value)) !== -1;
}

function authTemporaryPassword_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 12) + 'aA1!';
}

/** Ghi kết quả có mật khẩu tạm vào Execution log; không lưu mật khẩu rõ vào Sheet. */
function authOutput_(result) {
  Logger.log(JSON.stringify(result));
  return result;
}

function authActive_(value) {
  return ['đang hoạt động', 'hoạt động', 'dang hoat dong', 'hoat dong', 'active', 'enabled'].indexOf(key_(value)) !== -1;
}

function authDate_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return value;
  var text = String(value || '').trim(), match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]), Number(match[4] || 0), Number(match[5] || 0));
  var parsed = new Date(text);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function authWriteField_(sheet, meta, rowNumber, field, value, format) {
  if (!meta.columns[field]) return;
  var cell = sheet.getRange(rowNumber, meta.columns[field]);
  if (format) cell.setNumberFormat(format);
  cell.setValue(value == null ? '' : value);
}

function authAccountRows_(ss, snapshot) {
  var result = [], data = snapshot && snapshot.accounts || readSheet_(ss, 'NGUOI_DUNG').rows;
  data.forEach(function (row, index) { result.push({ data: row, rowNumber: row.__row || index + 2 }); });
  return result;
}

function authFindAccount_(ss, username, snapshot) {
  var wanted = key_(username);
  return authAccountRows_(ss, snapshot).find(function (item) {
    return key_(item.data.TEN_DANG_NHAP) === wanted || key_(item.data.EMAIL) === wanted;
  }) || null;
}

function authSnapshot_(ss) {
  var accountData = readSheet_(ss, 'NGUOI_DUNG');
  var roleData = readSheet_(ss, 'VAI_TRO');
  var permissionData = readSheet_(ss, 'PHAN_QUYEN');
  if (accountData.missing || roleData.missing || permissionData.missing) {
    throw new Error('Dữ liệu đăng nhập chưa được khởi tạo. Hãy chạy setupLocalAuth() một lần trong Apps Script.');
  }
  var snapshot = {
    accounts: accountData.rows,
    accountMeta: accountData.meta,
    roles: roleData.rows,
    permissions: permissionData.rows,
    roleNames: {},
    roleByKey: {},
    permissionsByKey: {}
  };
  snapshot.roles.forEach(function (item) {
    snapshot.roleNames[key_(item.MA_VAI_TRO)] = item.TEN_VAI_TRO || item.MA_VAI_TRO || '';
    snapshot.roleByKey[key_(item.MA_VAI_TRO)] = item;
  });
  snapshot.permissions.forEach(function (item) {
    snapshot.permissionsByKey[key_(item.MA_VAI_TRO) + '|' + key_(item.MA_CHUC_NANG)] = item;
  });
  return snapshot;
}

function authRoleName_(ss, roleCode, snapshot) {
  if (snapshot && snapshot.roleNames) return snapshot.roleNames[key_(roleCode)] || roleCode || 'Chưa gán vai trò';
  var row = readSheet_(ss, 'VAI_TRO').rows.find(function (item) { return key_(item.MA_VAI_TRO) === key_(roleCode); });
  return row ? (row.TEN_VAI_TRO || roleCode) : (roleCode || 'Chưa gán vai trò');
}

function authCan_(ss, roleCode, moduleCode, action, snapshot) {
  if (key_(roleCode) === 'role-admin') return true;
  var role = snapshot && snapshot.roleByKey ? snapshot.roleByKey[key_(roleCode)] : null;
  if (role && !authActive_(role.TRANG_THAI || 'Đang hoạt động')) return false;
  var row = snapshot && snapshot.permissionsByKey
    ? snapshot.permissionsByKey[key_(roleCode) + '|' + key_(moduleCode)]
    : readSheet_(ss, 'PHAN_QUYEN').rows.find(function (item) {
      return key_(item.MA_VAI_TRO) === key_(roleCode) && key_(item.MA_CHUC_NANG) === key_(moduleCode);
    });
  return !!(row && authFlag_(row[action]));
}

function authEmployeeName_(ss, employeeCode) {
  if (!employeeCode) return '';
  var employee = masterRowByCode_(ss, 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', employeeCode);
  return employee ? (employee.HO_VA_TEN || '') : '';
}

function authContext_(ss, account, snapshot) {
  var roleCode = account.MA_VAI_TRO || 'ROLE-VIEW', context = {
    id: account.ID_NGUOI_DUNG || '',
    username: account.TEN_DANG_NHAP || '',
    displayName: account.TEN_HIEN_THI || authEmployeeName_(ss, account.MA_NHAN_VIEN) || account.TEN_DANG_NHAP || 'Người dùng',
    email: account.EMAIL || '',
    employeeCode: account.MA_NHAN_VIEN || '',
    roleCode: roleCode,
    roleName: authRoleName_(ss, roleCode, snapshot),
    forcePasswordChange: authFlag_(account.BAT_DOI_MAT_KHAU),
    sensitiveLevel: sensitiveLevel_(roleCode, snapshot),
    dataScope: roleDataScope_(roleCode, snapshot),
    deptCode: account.MA_NHAN_VIEN ? String((masterRowByCode_(ss, 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', account.MA_NHAN_VIEN) || {}).MA_PHONG_BAN || '').trim() : '',
    menuAccess: {},
    permissions: {},
    menuDenied: []
  };
  // Gọn để phiên nhỏ: permissions[MÃ] = chuỗi 0/1 theo SYSTEM_PERMISSION_ACTIONS; menuDenied = mục con bị ẩn ('view|nhãn').
  authModuleList_().forEach(function (module) {
    if (module.parent) {
      var row = snapshot && snapshot.permissionsByKey && snapshot.permissionsByKey[key_(roleCode) + '|' + key_(module.code)];
      if (context.menuAccess[module.view] && row && !authFlag_(row.XEM) && key_(roleCode) !== 'role-admin') context.menuDenied.push(module.view + '|' + module.label);
      return;
    }
    context.permissions[module.code] = SYSTEM_PERMISSION_ACTIONS.map(function (action) { return authCan_(ss, roleCode, module.code, action, snapshot) ? '1' : '0'; }).join('');
    context.menuAccess[module.view] = context.permissions[module.code].charAt(0) === '1';
  });
  return context;
}

function authSessionKey_(token) {
  return AUTH_SESSION_PREFIX + String(token || '');
}

function authSessionExpired_(session, now) {
  var created = Date.parse(session && session.createdAt || ''), last = Date.parse(session && (session.lastActivityAt || session.createdAt) || '');
  if (!created || !last) return true;
  if (session.remember) return now - created > AUTH_REMEMBER_DAYS * 86400000;
  return now - last > AUTH_SESSION_IDLE_HOURS * 3600000 || now - created > AUTH_SESSION_MAX_DAYS * 86400000;
}

/** Xoá phiên hết hạn và phiên cũ vượt số lượng cho phép của một tài khoản; tránh đầy Script Properties (500KB). */
function authPurgeSessions_(store, username, reserve) {
  var all = store.getProperties(), now = Date.now(), mine = [], removed = 0;
  Object.keys(all).forEach(function (key) {
    if (key.indexOf(AUTH_SESSION_PREFIX) !== 0) return;
    var session = null;
    try { session = JSON.parse(all[key]); } catch (error) {}
    if (!session || authSessionExpired_(session, now)) { store.deleteProperty(key); removed++; return; }
    if (username && key_(session.user && session.user.username) === key_(username)) mine.push({ key: key, last: Date.parse(session.lastActivityAt || session.createdAt) || 0 });
  });
  mine.sort(function (a, b) { return b.last - a.last; }).slice(Math.max(0, AUTH_SESSION_MAX_PER_USER - (reserve || 0))).forEach(function (item) { store.deleteProperty(item.key); removed++; });
  return removed;
}

/** Kết thúc mọi phiên của một tài khoản (khi khoá, reset/đổi mật khẩu), trừ phiên đang dùng. */
function authRevokeUserSessions_(username, exceptToken) {
  var store = PropertiesService.getScriptProperties(), all = store.getProperties(), keep = exceptToken ? authSessionKey_(exceptToken) : '';
  Object.keys(all).forEach(function (key) {
    if (key.indexOf(AUTH_SESSION_PREFIX) !== 0 || key === keep) return;
    try { if (key_(JSON.parse(all[key]).user.username) === key_(username)) store.deleteProperty(key); } catch (error) { store.deleteProperty(key); }
  });
}

/** Báo cho mọi phiên kiểm tra lại tài khoản/quyền ở lần gọi kế tiếp. */
function authBumpVersion_() {
  PropertiesService.getScriptProperties().setProperty(AUTH_VERSION_KEY, String(Date.now()));
}

function authSession_(token) {
  var value = String(token || '').trim();
  if (!value) throw new Error(AUTH_SESSION_ENDED);
  // Không dùng CacheService cho phiên đăng nhập: CacheService có thể tự xoá
  // sau thời gian giới hạn dù người dùng vẫn đang làm việc.
  var store = PropertiesService.getScriptProperties(), key = authSessionKey_(value), raw = store.getProperty(key), now = Date.now();
  if (!raw) throw new Error(AUTH_SESSION_ENDED);
  var session;
  try { session = JSON.parse(raw); } catch (error) { store.deleteProperty(key); throw new Error(AUTH_SESSION_ENDED); }
  if (authSessionExpired_(session, now)) { store.deleteProperty(key); throw new Error(AUTH_SESSION_ENDED); }
  var version = store.getProperty(AUTH_VERSION_KEY) || '0', changed = false;
  if (session.authVersion !== version || !session.user || session.user.dataScope == null || now - (Date.parse(session.checkedAt || '') || 0) > AUTH_SESSION_CHECK_MINUTES * 60000) {
    // Đọc lại tài khoản: khoá/đổi vai trò/đổi quyền có hiệu lực ngay, không chờ đăng xuất.
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID), snapshot = authSnapshot_(ss), wanted = key_(session.user && session.user.id), found = authAccountRows_(ss, snapshot).find(function (item) {
      return wanted ? key_(item.data.ID_NGUOI_DUNG) === wanted : key_(item.data.TEN_DANG_NHAP) === key_(session.user && session.user.username);
    }), lockedUntil = found && authDate_(found.data.KHOA_DEN);
    if (!found || !authActive_(found.data.TRANG_THAI) || (lockedUntil && lockedUntil.getTime() > now)) {
      store.deleteProperty(key);
      throw new Error('Phiên đăng nhập đã kết thúc vì tài khoản đã bị khóa hoặc ngừng hoạt động.');
    }
    session.user = authContext_(ss, found.data, snapshot);
    session.authVersion = version;
    session.checkedAt = new Date(now).toISOString();
    changed = true;
  }
  if (changed || now - (Date.parse(session.lastActivityAt || '') || 0) > AUTH_SESSION_CHECK_MINUTES * 60000) {
    session.lastActivityAt = new Date(now).toISOString();
    store.setProperty(key, JSON.stringify(session));
  }
  return session;
}

/** Chạy thủ công (hoặc gắn trigger hằng ngày) để dọn phiên hết hạn. */
function cleanupLocalSessions() {
  requireEditorRun_();
  return { success: true, removed: authPurgeSessions_(PropertiesService.getScriptProperties(), '', 0) };
}

function requireAuth_(token) {
  return authSession_(token).user;
}

function requirePermission_(token, moduleCode, action) {
  var user = requireAuth_(token);
  if (key_(user.roleCode) === 'role-admin') return user;
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (!authCan_(ss, user.roleCode, moduleCode, action)) {
    throw new Error('Tài khoản không có quyền ' + action + ' tại chức năng này.');
  }
  return user;
}

function writeLoginLog_(ss, username, employeeCode, result, reason, device) {
  var sheet = ss.getSheetByName('NHAT_KY_DANG_NHAP');
  if (!sheet) sheet = ensureAuthSheet_(ss, 'NHAT_KY_DANG_NHAP');
  var meta = headers_(sheet), rowNumber = appendAuthRecord_(sheet, {
    ID_NHAT_KY: 'LOGIN_' + Utilities.getUuid(), THOI_GIAN: new Date(), TEN_DANG_NHAP: username || '',
    MA_NHAN_VIEN: employeeCode || '', KET_QUA: result || '', LY_DO: reason || '', THIET_BI: device || ''
  }, meta);
  if (meta.columns.THOI_GIAN) sheet.getRange(rowNumber, meta.columns.THOI_GIAN).setNumberFormat('dd/MM/yyyy HH:mm:ss');
}

function writeSystemLog_(ss, user, moduleCode, action, recordKey, before, after, note) {
  var sheet = ss.getSheetByName('NHAT_KY_HE_THONG');
  if (!sheet) sheet = ensureAuthSheet_(ss, 'NHAT_KY_HE_THONG');
  var meta = headers_(sheet), rowNumber = appendAuthRecord_(sheet, {
    ID_NHAT_KY: 'SYS_' + Utilities.getUuid(), THOI_GIAN: new Date(), TEN_DANG_NHAP: user && user.username || 'Hệ thống',
    MA_NHAN_VIEN: user && user.employeeCode || '', CHUC_NANG: moduleCode || '', HANH_DONG: action || '',
    KHOA_BAN_GHI: recordKey || '', DU_LIEU_TRUOC: before ? JSON.stringify(before) : '', DU_LIEU_SAU: after ? JSON.stringify(after) : '', GHI_CHU: note || ''
  }, meta);
  if (meta.columns.THOI_GIAN) sheet.getRange(rowNumber, meta.columns.THOI_GIAN).setNumberFormat('dd/MM/yyyy HH:mm:ss');
}

function authSeedRoles_(ss) {
  var sheet = ensureAuthSheet_(ss, 'VAI_TRO'), existing = readSheet_(ss, 'VAI_TRO').rows;
  AUTH_ROLE_SEEDS.forEach(function (seed) {
    if (existing.some(function (row) { return key_(row.MA_VAI_TRO) === key_(seed[0]); })) return;
    appendAuthRecord_(sheet, { MA_VAI_TRO: seed[0], TEN_VAI_TRO: seed[1], TRANG_THAI: 'Đang hoạt động', GHI_CHU: '', CAP_BAO_MAT: AUTH_DEFAULT_LEVELS[seed[0]] || 0, PHAM_VI_DU_LIEU: AUTH_DEFAULT_SCOPES[seed[0]] || 'Bản thân' });
  });
}

function authChildCode_(moduleCode, label) {
  return moduleCode + '.' + plain_(label).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

/** Toàn bộ chức năng theo thứ tự hiển thị, mục con đứng sau chức năng cha. */
function authModuleList_() {
  var list = [];
  AUTH_MODULE_SEEDS.forEach(function (module) {
    list.push({ code: module[0], name: module[1], view: module[2], parent: '' });
    (AUTH_MODULE_CHILDREN[module[0]] || []).forEach(function (label) {
      list.push({ code: authChildCode_(module[0], label), name: label, view: module[2], parent: module[0], label: label });
    });
  });
  return list;
}

/** Quyền mặc định cho 5 vai trò gốc; vai trò tự tạo mặc định không có quyền. */
function authSeedDefault_(roleCode, moduleCode) {
  var role = String(roleCode).trim().toUpperCase(), admin = role === 'ROLE-ADMIN', flags = { XEM: admin, THEM: admin, SUA: admin, XOA: admin, DUYET: admin, XUAT_FILE: admin };
  if (role === 'ROLE-MANAGER') {
    flags.XEM = moduleCode !== 'HE_THONG'; flags.THEM = ['NHAN_SU', 'LUAN_CHUYEN', 'NGHI_PHEP', 'BIEU_MAU'].indexOf(moduleCode) !== -1;
    flags.SUA = flags.THEM; flags.DUYET = ['LUAN_CHUYEN', 'NGHI_PHEP', 'BIEU_MAU'].indexOf(moduleCode) !== -1; flags.XUAT_FILE = moduleCode !== 'HE_THONG';
  } else if (role === 'ROLE-IT') {
    flags.XEM = true; flags.SUA = ['HE_THONG', 'DANH_MUC'].indexOf(moduleCode) !== -1; flags.XUAT_FILE = true;
  } else if (role === 'ROLE-USER') {
    flags.XEM = ['TONG_QUAN', 'NHAN_SU', 'HO_SO', 'LUAN_CHUYEN', 'NGHI_PHEP', 'BIEU_MAU'].indexOf(moduleCode) !== -1;
    flags.THEM = ['NGHI_PHEP', 'BIEU_MAU'].indexOf(moduleCode) !== -1;
  } else if (role === 'ROLE-VIEW') {
    flags.XEM = ['TONG_QUAN', 'HO_SO', 'BAO_CAO'].indexOf(moduleCode) !== -1; flags.XUAT_FILE = moduleCode === 'BAO_CAO';
  }
  return flags;
}

/**
 * Đồng bộ PHAN_QUYEN với danh sách chức năng và mọi vai trò trong VAI_TRO (kể cả vai trò thêm tay).
 * Dòng thiếu được thêm: chức năng mới mặc định theo vai trò gốc / Không; mục con mới kế thừa quyền XEM của cha.
 * Điền CAP_BAO_MAT còn trống. Trả về số dòng quyền đã thêm.
 */
function authSyncPermissions_(ss) {
  var sheet = ensureAuthSheet_(ss, 'PHAN_QUYEN'), roleSheet = ensureAuthSheet_(ss, 'VAI_TRO'), meta = headers_(sheet), roleMeta = headers_(roleSheet);
  var roles = readSheet_(ss, 'VAI_TRO').rows, existing = readSheet_(ss, 'PHAN_QUYEN').rows, have = {}, rows = [], newModules = {}, store = PropertiesService.getScriptProperties();
  if (!store.getProperty('PHI_LONG_PERM_V2')) {
    // Một lần: Quản lý không còn mặc định thấy menu Hệ thống.
    existing.forEach(function (row) {
      if (key_(row.MA_VAI_TRO) !== 'role-manager' || key_(row.MA_CHUC_NANG) !== 'he_thong') return;
      SYSTEM_PERMISSION_ACTIONS.forEach(function (action) { authWriteField_(sheet, meta, row.__row, action, 'Không', '@'); row[action] = 'Không'; });
    });
    store.setProperty('PHI_LONG_PERM_V2', '1');
  }
  existing.forEach(function (row) { have[key_(row.MA_VAI_TRO) + '|' + key_(row.MA_CHUC_NANG)] = row; });
  var modules = authModuleList_();
  roles.forEach(function (role) {
    var roleCode = String(role.MA_VAI_TRO || '').trim();
    if (!roleCode) return;
    if (String(role.CAP_BAO_MAT == null ? '' : role.CAP_BAO_MAT).trim() === '' && roleMeta.columns.CAP_BAO_MAT) authWriteField_(roleSheet, roleMeta, role.__row, 'CAP_BAO_MAT', AUTH_DEFAULT_LEVELS[roleCode.toUpperCase()] || 0, '@');
    if (String(role.PHAM_VI_DU_LIEU || '').trim() === '' && roleMeta.columns.PHAM_VI_DU_LIEU) authWriteField_(roleSheet, roleMeta, role.__row, 'PHAM_VI_DU_LIEU', AUTH_DEFAULT_SCOPES[roleCode.toUpperCase()] || 'Bản thân', '@');
    modules.forEach(function (module) {
      var k = key_(roleCode) + '|' + key_(module.code);
      if (have[k]) return;
      var record = { ID_QUYEN: 'PERM_' + Utilities.getUuid(), MA_VAI_TRO: roleCode, MA_CHUC_NANG: module.code, TEN_CHUC_NANG: module.parent ? '↳ ' + module.name : module.name, GHI_CHU: '' };
      if (module.parent) {
        var parent = have[key_(roleCode) + '|' + key_(module.parent)];
        SYSTEM_PERMISSION_ACTIONS.forEach(function (action) { record[action] = action === 'XEM' ? (key_(roleCode) === 'role-admin' || (parent && authFlag_(parent.XEM)) ? 'Có' : 'Không') : ''; });
      } else {
        var flags = authSeedDefault_(roleCode, module.code);
        SYSTEM_PERMISSION_ACTIONS.forEach(function (action) { record[action] = flags[action] ? 'Có' : 'Không'; });
        newModules[module.name] = true;
      }
      have[k] = record;
      rows.push(meta.headers.map(function (header) { return header ? (record[header] == null ? '' : record[header]) : ''; }));
    });
  });
  if (rows.length) sheet.getRange(Math.max(2, sheet.getLastRow() + 1), 1, rows.length, meta.headers.length).setNumberFormat('@').setValues(rows);
  return { added: rows.length, modules: Object.keys(newModules) };
}

function ensureAuthData_(ss) {
  Object.keys(AUTH_SHEET_HEADERS).forEach(function (name) { ensureAuthSheet_(ss, name); });
  authSeedRoles_(ss);
  return authSyncPermissions_(ss);
}

/** Chạy một lần trong Apps Script để tạo danh mục quyền và tài khoản admin tạm thời. */
function setupLocalAuth() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureAuthData_(ss);
  var accounts = authAccountRows_(ss);
  if (accounts.length) return authOutput_({ success: true, created: false, hashed: authMigratePasswords_(ss), removedSessions: authPurgeSessions_(PropertiesService.getScriptProperties(), '', 0), message: 'Dữ liệu xác thực đã tồn tại; không tạo lại tài khoản. Nếu quên mật khẩu, chạy resetLocalAdminPassword().' });
  var temporaryPassword = authTemporaryPassword_(), sheet = ensureAuthSheet_(ss, 'NGUOI_DUNG');
  appendAuthRecord_(sheet, {
    ID_NGUOI_DUNG: 'USR_' + Utilities.getUuid(), TEN_DANG_NHAP: 'admin', TEN_HIEN_THI: 'Admin', EMAIL: '', MA_NHAN_VIEN: '',
    MA_VAI_TRO: 'ROLE-ADMIN', TRANG_THAI: 'Đang hoạt động', MAT_KHAU: authPasswordHash_(temporaryPassword),
    MAT_KHAU_CAP_NHAT_LUC: new Date(), BAT_DOI_MAT_KHAU: 'Có', SO_LAN_SAI: 0, KHOA_DEN: '', LAN_DANG_NHAP_CUOI: '', NGAY_CAP_NHAT: new Date(), GHI_CHU: 'Tài khoản khởi tạo; bắt buộc đổi mật khẩu.'
  });
  SpreadsheetApp.flush();
  return authOutput_({ success: true, created: true, username: 'admin', temporaryPassword: temporaryPassword, message: 'Đã tạo tài khoản tạm thời. Đổi mật khẩu ngay sau lần đăng nhập đầu tiên.' });
}

/**
 * Chạy thủ công trong Apps Script khi quên mật khẩu admin.
 * Mật khẩu mới được lưu vào MAT_KHAU và trả về trong Execution log.
 */
function resetLocalAdminPassword() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureAuthData_(ss);
  var found = authFindAccount_(ss, 'admin');
  if (!found) throw new Error('Chưa có tài khoản admin. Hãy chạy setupLocalAuth() trước.');
  var sheet = ensureAuthSheet_(ss, 'NGUOI_DUNG'), meta = headers_(sheet), now = new Date();
  var temporaryPassword = authTemporaryPassword_();
  authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU', authPasswordHash_(temporaryPassword), '@');
  authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU_CAP_NHAT_LUC', now, 'dd/MM/yyyy HH:mm:ss');
  authWriteField_(sheet, meta, found.rowNumber, 'BAT_DOI_MAT_KHAU', 'Có', '@');
  authWriteField_(sheet, meta, found.rowNumber, 'SO_LAN_SAI', 0, '@');
  authWriteField_(sheet, meta, found.rowNumber, 'KHOA_DEN', '', '@');
  authWriteField_(sheet, meta, found.rowNumber, 'NGAY_CAP_NHAT', now, 'dd/MM/yyyy HH:mm:ss');
  authWriteField_(sheet, meta, found.rowNumber, 'GHI_CHU', 'Đã reset mật khẩu; bắt buộc đổi mật khẩu sau khi đăng nhập.', '@');
  writeSystemLog_(ss, { username: 'Hệ thống', employeeCode: '' }, 'HE_THONG', 'DAT_LAI_MAT_KHAU', found.data.ID_NGUOI_DUNG || 'admin', null, null, 'Reset mật khẩu tài khoản admin thủ công.');
  authRevokeUserSessions_(found.data.TEN_DANG_NHAP || 'admin');
  authBumpVersion_();
  SpreadsheetApp.flush();
  return authOutput_({ success: true, reset: true, username: found.data.TEN_DANG_NHAP || 'admin', temporaryPassword: temporaryPassword, message: 'Đã reset mật khẩu admin. Đăng nhập bằng mật khẩu tạm và đổi mật khẩu ngay.' });
}

function getLocalAuthStatus() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureAuthData_(ss);
  return { initialized: true, accountCount: authAccountRows_(ss).length };
}

function systemSafeAccount_(ss, row, snapshot) {
  return {
    ID_NGUOI_DUNG: row.ID_NGUOI_DUNG || '',
    TEN_DANG_NHAP: row.TEN_DANG_NHAP || '',
    TEN_HIEN_THI: row.TEN_HIEN_THI || '',
    EMAIL: row.EMAIL || '',
    MA_NHAN_VIEN: row.MA_NHAN_VIEN || '',
    MA_VAI_TRO: row.MA_VAI_TRO || '',
    TEN_VAI_TRO: authRoleName_(ss, row.MA_VAI_TRO, snapshot),
    TRANG_THAI: row.TRANG_THAI || '',
    BAT_DOI_MAT_KHAU: row.BAT_DOI_MAT_KHAU || '',
    YEU_CAU_DAT_LAI_MK: row.YEU_CAU_DAT_LAI_MK || '',
    SO_LAN_SAI: row.SO_LAN_SAI || 0,
    KHOA_DEN: row.KHOA_DEN || '',
    LAN_DANG_NHAP_CUOI: row.LAN_DANG_NHAP_CUOI || '',
    NGAY_CAP_NHAT: row.NGAY_CAP_NHAT || '',
    GHI_CHU: row.GHI_CHU || ''
  };
}

function systemFindAccount_(ss, idOrUsername) {
  var wanted = key_(idOrUsername);
  return authAccountRows_(ss).find(function (item) {
    return key_(item.data.ID_NGUOI_DUNG) === wanted || key_(item.data.TEN_DANG_NHAP) === wanted;
  }) || null;
}

function systemRole_(ss, roleCode) {
  var wanted = key_(roleCode);
  return readSheet_(ss, 'VAI_TRO').rows.find(function (row) {
    return key_(row.MA_VAI_TRO) === wanted;
  }) || null;
}

/**
 * Tài khoản phải gắn một nhân viên có thật, chưa nghỉ việc.
 * Một nhân viên được có nhiều tài khoản (mỗi tài khoản một vai trò để chia việc), nhưng không trùng vai trò.
 */
function systemCheckEmployeeLink_(ss, employee, employeeCode, exceptId, roleCode) {
  if (!employee) throw new Error('Mã nhân viên ' + employeeCode + ' không có trong DM_NHAN_VIEN.');
  if (plain_(employee.TRANG_THAI) === 'nghi viec') throw new Error('Nhân viên ' + employeeCode + ' đã nghỉ việc, không tạo tài khoản được.');
  var same = authAccountRows_(ss).find(function (item) { return key_(item.data.MA_NHAN_VIEN) === key_(employeeCode) && key_(item.data.MA_VAI_TRO) === key_(roleCode) && key_(item.data.ID_NGUOI_DUNG) !== key_(exceptId); });
  if (same) throw new Error('Nhân viên ' + employeeCode + ' đã có tài khoản "' + (same.data.TEN_DANG_NHAP || '') + '" với vai trò ' + authRoleName_(ss, roleCode) + '. Hãy chọn vai trò khác.');
}

function systemStatus_(value) {
  var status = String(value || 'Đang hoạt động').trim();
  if (['Đang hoạt động', 'Tạm khóa', 'Ngừng hoạt động'].indexOf(status) === -1) {
    throw new Error('Trạng thái tài khoản không hợp lệ.');
  }
  return status;
}

/** Kiểm tra thật: sheet khai báo có tồn tại không, sheet lạ chưa khai báo, dung lượng phiên đăng nhập. */
function systemSheetHealth_(ss) {
  var result = [], known = {};
  DATA_SHEETS.concat(SYSTEM_SHEET_NAMES, ['NHAT_KY_LUU_TRU']).forEach(function (name) {
    if (known[name]) return;
    known[name] = true;
    var sheet = ss.getSheetByName(name);
    if (!sheet && name === 'NHAT_KY_LUU_TRU') return;
    result.push({ name: name, group: SYSTEM_SHEET_NAMES.indexOf(name) !== -1 ? 'Hệ thống' : 'Dữ liệu', rows: sheet ? Math.max(0, sheet.getLastRow() - 1) : 0, status: sheet ? 'Sẵn sàng' : 'Thiếu' });
  });
  ss.getSheets().forEach(function (sheet) {
    var name = sheet.getName();
    if (!known[name]) result.push({ name: name, group: 'Khác', rows: Math.max(0, sheet.getLastRow() - 1), status: 'Chưa khai báo' });
  });
  var props = PropertiesService.getScriptProperties().getProperties(), count = 0, bytes = 0;
  Object.keys(props).forEach(function (key) { bytes += key.length + String(props[key]).length; if (key.indexOf(AUTH_SESSION_PREFIX) === 0) count++; });
  result.push({ name: 'Phiên đăng nhập (Script Properties)', group: 'Hệ thống', rows: count, status: bytes > 400000 ? 'Gần đầy' : 'Sẵn sàng', note: Math.round(bytes / 1024) + ' / 500 KB' });
  var handlers = {};
  try { ScriptApp.getProjectTriggers().forEach(function (trigger) { handlers[trigger.getHandlerFunction()] = true; }); } catch (error) {}
  [['remindFormExpiry', 'Lịch nhắc hạn biểu mẫu', 'setupFormReminderTrigger'], ['archiveSystemLogs', 'Lịch lưu trữ nhật ký hằng tháng', 'setupSystemLogArchiveTrigger']].forEach(function (item) {
    result.push({ name: item[1], group: 'Lịch chạy', rows: handlers[item[0]] ? 1 : 0, status: handlers[item[0]] ? 'Sẵn sàng' : 'Chưa cài', note: handlers[item[0]] ? '' : 'Chạy ' + item[2] + '() trong Apps Script' });
  });
  return result;
}

/** Dữ liệu cho trang Hệ thống; tuyệt đối không trả MAT_KHAU về trình duyệt. */
/** Đọc nhật ký từ cuối sheet lên (mới nhất trước), dừng khi đủ limit hoặc qua mốc from. */
function systemReadLogs_(ss, name, limit, from, to) {
  var sheet = ss.getSheetByName(name), result = { rows: [], total: 0, truncated: false };
  if (!sheet || sheet.getLastRow() < 2) return result;
  var meta = headers_(sheet), end = sheet.getLastRow(), stop = false;
  result.total = end - 1;
  while (end >= 2 && !stop && result.rows.length < limit) {
    var start = Math.max(2, end - 999), values = sheet.getRange(start, 1, end - start + 1, meta.headers.length).getDisplayValues();
    for (var i = values.length - 1; i >= 0; i--) {
      if (!values[i].some(function (value) { return String(value || '').trim() !== ''; })) continue;
      var row = objectFromRow_(meta, values[i]), time = authDate_(row.THOI_GIAN), stamp = time ? time.getTime() : 0;
      if (to && stamp && stamp > to) continue;
      if (from && stamp && stamp < from) { stop = true; break; }
      if (result.rows.length >= limit) { result.truncated = true; stop = true; break; }
      result.rows.push(row);
    }
    end = start - 1;
  }
  if (!stop && end >= 2) result.truncated = true;
  if (result.rows.length >= limit && end >= 2) result.truncated = true;
  return result;
}

function systemDateInput_(value, endOfDay) {
  var text = String(value || '').trim(), match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 0;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0).getTime();
}

function getSystemData(input) {
  var options = input && typeof input === 'object' ? input : { _sessionToken: input };
  var auth = requireAuth_(options._sessionToken), ss = SpreadsheetApp.openById(SPREADSHEET_ID), snapshot = authSnapshot_(ss);
  if (key_(auth.roleCode) !== 'role-admin' && !authCan_(ss, auth.roleCode, 'HE_THONG', 'XEM', snapshot)) {
    throw new Error('Tài khoản không có quyền XEM tại chức năng này.');
  }
  var permissionSync = { added: 0, modules: [] }, resignedLocked = 0;
  if (authIsAdmin_(auth)) {
    var adminLock = LockService.getScriptLock();
    if (adminLock.tryLock(10000)) {
      try {
        if (snapshot.accounts.some(function (row) { return row.MAT_KHAU && !authIsHashed_(row.MAT_KHAU); })) authMigratePasswords_(ss);
        permissionSync = ensureAuthData_(ss);
        resignedLocked = authLockResignedAccounts_(ss, auth, '');
        if (permissionSync.added) { SpreadsheetApp.flush(); authBumpVersion_(); }
        if (permissionSync.added || resignedLocked) snapshot = authSnapshot_(ss);
      } finally { adminLock.releaseLock(); }
    }
  }
  var rawAccounts = snapshot.accounts;
  var accounts = rawAccounts.map(function (row) { return systemSafeAccount_(ss, row, snapshot); });
  var roles = snapshot.roles;
  var order = {};
  authModuleList_().forEach(function (module, index) { order[key_(module.code)] = index; });
  var permissions = snapshot.permissions.slice().sort(function (a, b) {
    var ra = key_(a.MA_VAI_TRO) === 'role-admin' ? 0 : 1, rb = key_(b.MA_VAI_TRO) === 'role-admin' ? 0 : 1;
    if (ra !== rb) return ra - rb;
    if (key_(a.MA_VAI_TRO) !== key_(b.MA_VAI_TRO)) return key_(a.MA_VAI_TRO) < key_(b.MA_VAI_TRO) ? -1 : 1;
    var oa = order[key_(a.MA_CHUC_NANG)], ob = order[key_(b.MA_CHUC_NANG)];
    return (oa == null ? 9999 : oa) - (ob == null ? 9999 : ob);
  }).map(function (row) { var copy = Object.assign({}, row); copy.LA_MUC_CON = String(row.MA_CHUC_NANG || '').indexOf('.') !== -1; return copy; });
  var logFrom = systemDateInput_(options.logFrom, false), logTo = systemDateInput_(options.logTo, true), logLimit = Math.max(50, Math.min(2000, Number(options.logLimit) || SYSTEM_LOG_LIMIT));
  var loginRead = systemReadLogs_(ss, 'NHAT_KY_DANG_NHAP', logLimit, logFrom, logTo), systemRead = systemReadLogs_(ss, 'NHAT_KY_HE_THONG', logLimit, logFrom, logTo);
  var loginLogs = loginRead.rows, systemLogs = systemRead.rows;
  return {
    success: true,
    accounts: { headers: ['ID_NGUOI_DUNG', 'TEN_DANG_NHAP', 'TEN_HIEN_THI', 'EMAIL', 'MA_NHAN_VIEN', 'MA_VAI_TRO', 'TEN_VAI_TRO', 'TRANG_THAI', 'BAT_DOI_MAT_KHAU', 'SO_LAN_SAI', 'KHOA_DEN', 'LAN_DANG_NHAP_CUOI', 'NGAY_CAP_NHAT', 'GHI_CHU'], rows: accounts },
    roles: { headers: ['MA_VAI_TRO', 'TEN_VAI_TRO', 'TRANG_THAI', 'GHI_CHU', 'CAP_BAO_MAT'], rows: roles },
    permissionSync: permissionSync,
    permissions: { headers: AUTH_SHEET_HEADERS.PHAN_QUYEN.slice(), rows: permissions },
    loginLogs: { headers: AUTH_SHEET_HEADERS.NHAT_KY_DANG_NHAP.slice(), rows: loginLogs },
    systemLogs: { headers: AUTH_SHEET_HEADERS.NHAT_KY_HE_THONG.slice(), rows: systemLogs },
    sheets: systemSheetHealth_(ss),
    summary: {
      accounts: accounts.length,
      activeAccounts: accounts.filter(function (row) { return authActive_(row.TRANG_THAI); }).length,
      roles: roles.length,
      permissions: permissions.length,
      loginLogs: loginRead.total,
      systemLogs: systemRead.total,
      logShown: loginLogs.length + systemLogs.length,
      logTruncated: loginRead.truncated || systemRead.truncated,
      logLimit: logLimit,
      logKeepDays: SYSTEM_LOG_KEEP_DAYS,
      resignedLocked: resignedLocked
    }
  };
}

/**
 * Người quản lý tài khoản (không phải Quản trị) chỉ được thao tác trên vai trò "không cao hơn" mình:
 * mức xem dữ liệu nhạy cảm, phạm vi dữ liệu không rộng hơn, và không phải vai trò có quyền sửa Hệ thống.
 * Chặn việc reset mật khẩu / gán vai trò để dùng quyền cao hơn (leo quyền).
 */
function systemGuardRole_(ss, auth, roleCode, snapshot) {
  if (authIsAdmin_(auth)) return;
  var name = authRoleName_(ss, roleCode, snapshot);
  if (key_(roleCode) === 'role-admin') throw new Error('Chỉ Quản trị hệ thống được thao tác với tài khoản có vai trò Quản trị.');
  if (sensitiveLevel_(roleCode, snapshot) > authLevel_(auth)) throw new Error('Không thể thao tác với vai trò "' + name + '" có mức xem dữ liệu nhạy cảm cao hơn tài khoản của bạn.');
  var target = plain_(roleDataScope_(roleCode, snapshot)) === 'toan cong ty' ? 'all' : plain_(roleDataScope_(roleCode, snapshot)) === 'phong ban' ? 'dept' : 'self';
  if (scopeRank_(target) > scopeRank_(authScope_(auth))) throw new Error('Không thể thao tác với vai trò "' + name + '" có phạm vi dữ liệu rộng hơn tài khoản của bạn.');
  if (authCan_(ss, roleCode, 'HE_THONG', 'SUA', snapshot)) throw new Error('Chỉ Quản trị hệ thống được thao tác với tài khoản có quyền sửa Hệ thống.');
}

function saveSystemAccount(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'HE_THONG', 'THEM');
  var username = String(input.TEN_DANG_NHAP || '').trim(), displayName = String(input.TEN_HIEN_THI || '').trim();
  var email = String(input.EMAIL || '').trim(), employeeCode = String(input.MA_NHAN_VIEN || '').trim();
  var password = String(input.MAT_KHAU || ''), roleCode = String(input.MA_VAI_TRO || 'ROLE-VIEW').trim();
  if (!username) throw new Error('Vui lòng nhập tên đăng nhập.');
  if (!employeeCode) throw new Error('Vui lòng chọn nhân viên cho tài khoản (lấy từ DM_NHAN_VIEN).');
  if (password) authCheckPassword_(password, username);
  if (key_(roleCode) === 'role-admin' && !authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được tạo tài khoản có vai trò Quản trị.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
  ensureAuthData_(ss);
  if (authFindAccount_(ss, username)) throw new Error('Tên đăng nhập hoặc email đã tồn tại.');
  if (email && authFindAccount_(ss, email)) throw new Error('Tên đăng nhập hoặc email đã tồn tại.');
  if (!systemRole_(ss, roleCode)) throw new Error('Vai trò đã chọn không tồn tại.');
  systemGuardRole_(ss, auth, roleCode);
  var employee = masterRowByCode_(ss, 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', employeeCode);
  systemCheckEmployeeLink_(ss, employee, employeeCode, '', roleCode);
  // Tên hiển thị và email để trống thì lấy từ hồ sơ nhân viên.
  if (!displayName) displayName = String(employee.HO_VA_TEN || '').trim();
  if (!email && /^[^@\s,]+@[^@\s,]+\.[A-Za-z.]{2,}$/.test(String(employee.EMAIL || '').trim()) && !authFindAccount_(ss, String(employee.EMAIL).trim())) email = String(employee.EMAIL).trim();
  if (!displayName) throw new Error('Vui lòng nhập tên nhân viên hiển thị.');
  var generatedPassword = !password, temporaryPassword = generatedPassword ? authTemporaryPassword_() : '';
  var sheet = ensureAuthSheet_(ss, 'NGUOI_DUNG'), now = new Date();
  var record = {
    ID_NGUOI_DUNG: 'USR_' + Utilities.getUuid(), TEN_DANG_NHAP: username, TEN_HIEN_THI: displayName, EMAIL: email,
    MA_NHAN_VIEN: employeeCode, MA_VAI_TRO: roleCode, TRANG_THAI: systemStatus_(input.TRANG_THAI || 'Đang hoạt động'),
    MAT_KHAU: authPasswordHash_(password || temporaryPassword), MAT_KHAU_CAP_NHAT_LUC: now, BAT_DOI_MAT_KHAU: 'Có', SO_LAN_SAI: 0,
    KHOA_DEN: '', LAN_DANG_NHAP_CUOI: '', NGAY_CAP_NHAT: now, GHI_CHU: generatedPassword ? 'Tài khoản tạo mới; dùng mật khẩu tạm và đổi sau lần đăng nhập đầu tiên.' : ''
  };
  appendAuthRecord_(sheet, record);
  writeSystemLog_(ss, auth, 'HE_THONG', 'THEM', record.ID_NGUOI_DUNG, null, systemSafeAccount_(ss, record), 'Tạo tài khoản hệ thống.');
  SpreadsheetApp.flush();
  var result = { success: true, created: true, id: record.ID_NGUOI_DUNG, username: username, message: 'Đã tạo tài khoản.' };
  if (generatedPassword) result.temporaryPassword = temporaryPassword;
  // Không ghi mật khẩu tạm vào Execution log; chỉ trả về cho người tạo.
  return result;
  } finally {
    lock.releaseLock();
  }
}

function updateSystemAccount(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'HE_THONG', 'SUA'), id = String(input.ID_NGUOI_DUNG || '').trim();
  if (!id) throw new Error('Thiếu tài khoản cần cập nhật.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureAuthData_(ss);
  var found = systemFindAccount_(ss, id);
  if (!found) throw new Error('Không tìm thấy tài khoản.');
  var status = Object.prototype.hasOwnProperty.call(input, 'TRANG_THAI') ? systemStatus_(input.TRANG_THAI) : '';
  var self = key_(found.data.TEN_DANG_NHAP) === key_(auth.username), targetAdmin = key_(found.data.MA_VAI_TRO) === 'role-admin';
  if (status && self && status !== 'Đang hoạt động') throw new Error('Không thể tự khóa tài khoản đang đăng nhập.');
  var roleCode = String(input.MA_VAI_TRO || '').trim();
  if (roleCode && !systemRole_(ss, roleCode)) throw new Error('Vai trò đã chọn không tồn tại.');
  var roleChanged = !!roleCode && key_(roleCode) !== key_(found.data.MA_VAI_TRO);
  if (!authIsAdmin_(auth) && (targetAdmin || key_(roleCode) === 'role-admin')) throw new Error('Chỉ Quản trị hệ thống được sửa tài khoản Quản trị hoặc gán vai trò Quản trị.');
  if (self && roleChanged) throw new Error('Không thể tự đổi vai trò của tài khoản đang đăng nhập.');
  if (!self) systemGuardRole_(ss, auth, found.data.MA_VAI_TRO);
  if (roleChanged) systemGuardRole_(ss, auth, roleCode);
  if (targetAdmin && ((roleChanged && key_(roleCode) !== 'role-admin') || (status && status !== 'Đang hoạt động')) && !authActiveAdminCount_(ss, found.rowNumber)) throw new Error('Phải còn ít nhất một tài khoản Quản trị đang hoạt động.');
  var email = String(input.EMAIL || '').trim();
  if (email) {
    var emailFound = authFindAccount_(ss, email);
    if (emailFound && emailFound.rowNumber !== found.rowNumber) throw new Error('Email đã được dùng cho tài khoản khác.');
  }
  var employeeCode = String(input.MA_NHAN_VIEN || '').trim();
  var linkCode = employeeCode || String(found.data.MA_NHAN_VIEN || '').trim(), linkRole = roleCode || found.data.MA_VAI_TRO;
  var codeChanged = !!employeeCode && key_(employeeCode) !== key_(found.data.MA_NHAN_VIEN), linkEmployee = linkCode ? masterRowByCode_(ss, 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', linkCode) : null;
  // Chỉ đổi vai trò của tài khoản gắn mã nhân viên cũ đã xóa khỏi danh bạ: không chặn.
  if (linkCode && (codeChanged || (roleChanged && linkEmployee))) systemCheckEmployeeLink_(ss, linkEmployee, linkCode, found.data.ID_NGUOI_DUNG, linkRole);
  var password = String(input.MAT_KHAU || ''), sheet = ensureAuthSheet_(ss, 'NGUOI_DUNG'), meta = headers_(sheet), before = systemSafeAccount_(ss, found.data), now = new Date();
  if (password) authCheckPassword_(password, found.data.TEN_DANG_NHAP);
  [['TEN_HIEN_THI', String(input.TEN_HIEN_THI || '').trim()], ['EMAIL', email], ['MA_NHAN_VIEN', employeeCode], ['MA_VAI_TRO', roleCode], ['TRANG_THAI', status]].forEach(function (pair) {
    if (pair[1] !== '') authWriteField_(sheet, meta, found.rowNumber, pair[0], pair[1], '@');
  });
  if (password) {
    authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU', authPasswordHash_(password), '@');
    authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU_CAP_NHAT_LUC', now, 'dd/MM/yyyy HH:mm:ss');
    authWriteField_(sheet, meta, found.rowNumber, 'BAT_DOI_MAT_KHAU', 'Có', '@');
  }
  authWriteField_(sheet, meta, found.rowNumber, 'NGAY_CAP_NHAT', now, 'dd/MM/yyyy HH:mm:ss');
  var after = systemSafeAccount_(ss, Object.assign({}, found.data, { TEN_HIEN_THI: String(input.TEN_HIEN_THI || found.data.TEN_HIEN_THI), EMAIL: email || found.data.EMAIL, MA_NHAN_VIEN: employeeCode || found.data.MA_NHAN_VIEN, MA_VAI_TRO: roleCode || found.data.MA_VAI_TRO, TRANG_THAI: status || found.data.TRANG_THAI }));
  writeSystemLog_(ss, auth, 'HE_THONG', 'SUA', id, before, after, password ? 'Cập nhật tài khoản và đặt mật khẩu mới.' : 'Cập nhật thông tin tài khoản.');
  SpreadsheetApp.flush();
  if (!self && (password || (status && status !== 'Đang hoạt động'))) authRevokeUserSessions_(found.data.TEN_DANG_NHAP);
  authBumpVersion_();
  return { success: true, updated: true };
}

function resetSystemAccountPassword(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'HE_THONG', 'SUA'), id = String(input.ID_NGUOI_DUNG || '').trim();
  if (!id) throw new Error('Thiếu tài khoản cần reset.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureAuthData_(ss);
  var found = systemFindAccount_(ss, id);
  if (!found) throw new Error('Không tìm thấy tài khoản.');
  if (key_(found.data.MA_VAI_TRO) === 'role-admin' && !authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được reset mật khẩu tài khoản Quản trị.');
  if (key_(found.data.TEN_DANG_NHAP) !== key_(auth.username)) systemGuardRole_(ss, auth, found.data.MA_VAI_TRO);
  var sheet = ensureAuthSheet_(ss, 'NGUOI_DUNG'), meta = headers_(sheet), now = new Date(), temporaryPassword = authTemporaryPassword_();
  authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU', authPasswordHash_(temporaryPassword), '@');
  authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU_CAP_NHAT_LUC', now, 'dd/MM/yyyy HH:mm:ss');
  authWriteField_(sheet, meta, found.rowNumber, 'BAT_DOI_MAT_KHAU', 'Có', '@');
  authWriteField_(sheet, meta, found.rowNumber, 'SO_LAN_SAI', 0, '@');
  authWriteField_(sheet, meta, found.rowNumber, 'KHOA_DEN', '', '@');
  authWriteField_(sheet, meta, found.rowNumber, 'NGAY_CAP_NHAT', now, 'dd/MM/yyyy HH:mm:ss');
  authWriteField_(sheet, meta, found.rowNumber, 'GHI_CHU', 'Đã reset mật khẩu; bắt buộc đổi sau lần đăng nhập tiếp theo.', '@');
  authWriteField_(sheet, meta, found.rowNumber, 'YEU_CAU_DAT_LAI_MK', '', '@');
  writeSystemLog_(ss, auth, 'HE_THONG', 'DAT_LAI_MAT_KHAU', id, null, null, 'Reset mật khẩu tài khoản.');
  SpreadsheetApp.flush();
  if (key_(found.data.TEN_DANG_NHAP) !== key_(auth.username)) authRevokeUserSessions_(found.data.TEN_DANG_NHAP);
  authBumpVersion_();
  return { success: true, reset: true, username: found.data.TEN_DANG_NHAP || '', temporaryPassword: temporaryPassword, message: 'Đã reset mật khẩu. Đăng nhập bằng mật khẩu tạm và đổi ngay.' };
}

function saveSystemPermissions(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'HE_THONG', 'SUA'), items = Array.isArray(input.items) ? input.items : [];
  if (!authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được thay đổi phân quyền.');
  if (!items.length) throw new Error('Chưa có quyền nào để lưu.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureAuthData_(ss);
  var sheet = ensureAuthSheet_(ss, 'PHAN_QUYEN'), meta = headers_(sheet), lastRow = sheet.getLastRow();
  var values = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, meta.headers.length).getDisplayValues() : [], updated = 0;
  items.forEach(function (item) {
    var roleCode = String(item.MA_VAI_TRO || '').trim(), moduleCode = String(item.MA_CHUC_NANG || '').trim();
    if (!roleCode || !moduleCode || key_(roleCode) === 'role-admin') return;
    var index = values.findIndex(function (row) { return key_(row[meta.columns.MA_VAI_TRO - 1]) === key_(roleCode) && key_(row[meta.columns.MA_CHUC_NANG - 1]) === key_(moduleCode); });
    if (index === -1) return;
    var rowNumber = index + 2, child = moduleCode.indexOf('.') !== -1;
    SYSTEM_PERMISSION_ACTIONS.forEach(function (action) {
      if (!Object.prototype.hasOwnProperty.call(item, action) || (child && action !== 'XEM')) return;
      authWriteField_(sheet, meta, rowNumber, action, authFlag_(item[action]) ? 'Có' : 'Không', '@');
    });
    updated++;
  });
  writeSystemLog_(ss, auth, 'HE_THONG', 'SUA', 'PHAN_QUYEN', null, { rows: updated }, 'Cập nhật ma trận phân quyền.');
  SpreadsheetApp.flush();
  authBumpVersion_();
  return { success: true, updated: updated };
}

/** Chuyển nhật ký cũ hơn SYSTEM_LOG_KEEP_DAYS ngày (khối dòng đầu sheet) sang NHAT_KY_LUU_TRU. */
function systemArchiveLogs_(ss) {
  var cutoff = Date.now() - SYSTEM_LOG_KEEP_DAYS * 86400000, archive = ss.getSheetByName('NHAT_KY_LUU_TRU'), moved = {};
  if (!archive) archive = ss.insertSheet('NHAT_KY_LUU_TRU');
  ensureColumns_(archive, SYSTEM_LOG_ARCHIVE_HEADERS);
  archive.setFrozenRows(1);
  var archiveMeta = headers_(archive);
  [['NHAT_KY_DANG_NHAP', 'Đăng nhập'], ['NHAT_KY_HE_THONG', 'Hệ thống']].forEach(function (pair) {
    var sheet = ss.getSheetByName(pair[0]);
    moved[pair[0]] = 0;
    if (!sheet || sheet.getLastRow() < 2) return;
    var meta = headers_(sheet), values = sheet.getRange(2, 1, sheet.getLastRow() - 1, meta.headers.length).getValues(), count = 0;
    // Nhật ký ghi theo thời gian: chỉ chuyển khối liên tục ở đầu sheet để không xáo trộn dòng mới.
    while (count < values.length) {
      var time = values[count][meta.columns.THOI_GIAN - 1], date = time instanceof Date ? time : authDate_(time);
      if (!date || date.getTime() >= cutoff) break;
      count++;
    }
    if (!count) return;
    var rows = values.slice(0, count).map(function (row) {
      var item = objectFromRow_(meta, row);
      item.NGUON = pair[1];
      return archiveMeta.headers.map(function (header) { return header ? (item[header] == null ? '' : item[header]) : ''; });
    });
    archive.getRange(archive.getLastRow() + 1, 1, rows.length, archiveMeta.headers.length).setValues(rows);
    sheet.deleteRows(2, count);
    moved[pair[0]] = count;
  });
  SpreadsheetApp.flush();
  return moved;
}

/** Chạy theo lịch hằng tháng (setupSystemLogArchiveTrigger) hoặc chạy tay trong trình soạn thảo. */
function archiveSystemLogs(event) {
  requireEditorOrTrigger_(event);
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return { success: true, moved: systemArchiveLogs_(SpreadsheetApp.openById(SPREADSHEET_ID)) }; } finally { lock.releaseLock(); }
}

/** Nút "Lưu trữ nhật ký cũ" trên trang Hệ thống (chỉ Quản trị). */
function archiveSystemLogsNow(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'HE_THONG', 'SUA');
  if (!authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được lưu trữ nhật ký.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var moved = systemArchiveLogs_(ss);
    writeSystemLog_(ss, auth, 'HE_THONG', 'LUU_TRU', 'NHAT_KY', null, moved, 'Lưu trữ nhật ký cũ hơn ' + SYSTEM_LOG_KEEP_DAYS + ' ngày.');
    return { success: true, moved: moved, keepDays: SYSTEM_LOG_KEEP_DAYS };
  } finally { lock.releaseLock(); }
}

/** Chạy một lần: lưu trữ nhật ký tự động ngày 1 hằng tháng lúc 2 giờ sáng. */
function setupSystemLogArchiveTrigger() {
  requireEditorRun_();
  ScriptApp.getProjectTriggers().forEach(function (trigger) { if (trigger.getHandlerFunction() === 'archiveSystemLogs') ScriptApp.deleteTrigger(trigger); });
  ScriptApp.newTrigger('archiveSystemLogs').timeBased().onMonthDay(1).atHour(2).create();
  return { success: true, message: 'Đã cài lịch lưu trữ nhật ký ngày 1 hằng tháng.' };
}

/**
 * Khóa tài khoản gắn với nhân viên đã "Nghỉ việc" (onlyCode: chỉ xét một mã nhân viên).
 * Không khóa nếu đó là Quản trị đang hoạt động cuối cùng. Trả về số tài khoản đã khóa.
 */
function authLockResignedAccounts_(ss, auth, onlyCode) {
  var employees = readSheet_(ss, 'DM_NHAN_VIEN').rows, resigned = {}, locked = 0;
  employees.forEach(function (row) { if (plain_(row.TRANG_THAI) === 'nghi viec' && row.MA_NHAN_VIEN) resigned[key_(row.MA_NHAN_VIEN)] = true; });
  var sheet = ss.getSheetByName('NGUOI_DUNG');
  if (!sheet) return 0;
  var meta = headers_(sheet), now = new Date();
  authAccountRows_(ss).forEach(function (item) {
    var code = key_(item.data.MA_NHAN_VIEN);
    if (!code || !resigned[code] || (onlyCode && code !== key_(onlyCode)) || !authActive_(item.data.TRANG_THAI)) return;
    if (key_(item.data.MA_VAI_TRO) === 'role-admin' && !authActiveAdminCount_(ss, item.rowNumber)) return;
    authWriteField_(sheet, meta, item.rowNumber, 'TRANG_THAI', 'Ngừng hoạt động', '@');
    authWriteField_(sheet, meta, item.rowNumber, 'NGAY_CAP_NHAT', now, 'dd/MM/yyyy HH:mm:ss');
    authWriteField_(sheet, meta, item.rowNumber, 'GHI_CHU', 'Tự khóa: nhân viên ' + item.data.MA_NHAN_VIEN + ' đã nghỉ việc.', '@');
    writeSystemLog_(ss, auth, 'HE_THONG', 'KHOA_TU_DONG', item.data.ID_NGUOI_DUNG || item.data.TEN_DANG_NHAP, null, { TRANG_THAI: 'Ngừng hoạt động' }, 'Tự khóa tài khoản vì nhân viên đã nghỉ việc.');
    authRevokeUserSessions_(item.data.TEN_DANG_NHAP);
    locked++;
  });
  if (locked) { SpreadsheetApp.flush(); authBumpVersion_(); }
  return locked;
}

/** Thêm/sửa vai trò; vai trò mới được tự tạo dòng quyền (mặc định Không). Chỉ Quản trị. */
function saveSystemRole(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'HE_THONG', 'SUA');
  if (!authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được thêm hoặc sửa vai trò.');
  var name = String(input.TEN_VAI_TRO || '').trim(), level = Number(input.CAP_BAO_MAT), status = String(input.TRANG_THAI || 'Đang hoạt động').trim(), note = String(input.GHI_CHU || '').trim();
  var scope = String(input.PHAM_VI_DU_LIEU || '').trim();
  if (scope && DATA_SCOPES.indexOf(scope) === -1) throw new Error('Phạm vi dữ liệu không hợp lệ.');
  if (!name) throw new Error('Vui lòng nhập tên vai trò.');
  if ([0, 1, 2].indexOf(level) === -1) throw new Error('Mức bảo mật không hợp lệ.');
  if (['Đang hoạt động', 'Ngừng hoạt động'].indexOf(status) === -1) throw new Error('Trạng thái vai trò không hợp lệ.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureAuthData_(ss);
    var sheet = ensureAuthSheet_(ss, 'VAI_TRO'), meta = headers_(sheet), roles = readSheet_(ss, 'VAI_TRO').rows, isNew = !!input.isNew;
    var code = String(input.MA_VAI_TRO || '').trim().toUpperCase();
    if (isNew) {
      if (!code) code = 'ROLE-' + plain_(name).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
      if (!/^ROLE-[A-Z0-9-]{2,30}$/.test(code)) throw new Error('Mã vai trò phải có dạng ROLE-XXX (chữ không dấu, số, gạch ngang).');
      if (roles.some(function (row) { return key_(row.MA_VAI_TRO) === key_(code); })) throw new Error('Mã vai trò đã tồn tại.');
      appendAuthRecord_(sheet, { MA_VAI_TRO: code, TEN_VAI_TRO: name, TRANG_THAI: status, GHI_CHU: note, CAP_BAO_MAT: level, PHAM_VI_DU_LIEU: scope || 'Bản thân' }, meta);
    } else {
      var row = roles.find(function (item) { return key_(item.MA_VAI_TRO) === key_(code); });
      if (!row) throw new Error('Không tìm thấy vai trò.');
      if (key_(code) === 'role-admin' && (status !== 'Đang hoạt động' || level !== 2)) throw new Error('Không thể ngừng hoặc hạ mức bảo mật của vai trò Quản trị hệ thống.');
      if (key_(code) === 'role-admin') scope = 'Toàn công ty';
      [['TEN_VAI_TRO', name], ['TRANG_THAI', status], ['CAP_BAO_MAT', level], ['GHI_CHU', note]].concat(scope ? [['PHAM_VI_DU_LIEU', scope]] : []).forEach(function (pair) { authWriteField_(sheet, meta, row.__row, pair[0], pair[1], '@'); });
    }
    SpreadsheetApp.flush();
    var sync = authSyncPermissions_(ss), users = authAccountRows_(ss).filter(function (item) { return key_(item.data.MA_VAI_TRO) === key_(code) && authActive_(item.data.TRANG_THAI); }).length;
    writeSystemLog_(ss, auth, 'HE_THONG', isNew ? 'THEM' : 'SUA', code, null, { TEN_VAI_TRO: name, TRANG_THAI: status, CAP_BAO_MAT: level, PHAM_VI_DU_LIEU: scope || '(giữ nguyên)' }, isNew ? 'Thêm vai trò.' : 'Sửa vai trò.');
    SpreadsheetApp.flush();
    authBumpVersion_();
    return { success: true, code: code, created: isNew, addedPermissions: sync.added, activeUsers: users };
  } finally {
    lock.releaseLock();
  }
}

/* ===================== Sao lưu 3 kênh: R2 (Cloudflare) + Google Sheets QL_HC_NS + Google Drive ===================== */
const BACKUP_CHANNELS = [['R2', 'Cloudflare R2 – dữ liệu (02:00)'], ['SHEETS', 'Google Sheets QL_HC_NS (02:30)'], ['DRIVE', 'Google Drive – tệp dữ liệu (02:30)'], ['FILES', 'Google Drive – ảnh, PDF (hằng tuần)']];
const BACKUP_STALE_HOURS = { R2: 36, SHEETS: 36, DRIVE: 36, FILES: 24 * 8 };
function backupAdmin_(token) { var auth = requirePermission_(token, 'HE_THONG', 'XEM'); if (!authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống quản lý sao lưu.'); return auth; }
function backupHex_(bytes) { return bytes.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join(''); }

function getBackupStatus(input) {
  backupAdmin_(input && input._sessionToken || input);
  var store = PropertiesService.getScriptProperties(), now = Date.now(), hasKey = !!store.getProperty('BACKUP_TOKEN_HASH');
  var channels = BACKUP_CHANNELS.map(function (c) {
    var st = null; try { st = JSON.parse(store.getProperty('BACKUP_STATUS_' + c[0]) || 'null'); } catch (e) {}
    var age = st && st.at ? (now - new Date(st.at).getTime()) / 3600000 : null;
    return { code: c[0], label: c[1], at: st && st.at || '', ok: !!(st && st.ok), detail: st && st.detail || '', stale: age === null || age > BACKUP_STALE_HOURS[c[0]], hours: age === null ? null : Math.round(age) };
  });
  return { channels: channels, hasKey: hasKey, keyCreated: store.getProperty('BACKUP_TOKEN_AT') || '', pending: store.getProperty('JOB_BACKUP_NOW') === '1' };
}

/** Tạo (hoặc thay) khóa sao lưu cho Apps Script. Chỉ trả khóa MỘT LẦN; máy chủ lưu SHA-256. Khóa cũ hết hiệu lực ngay. */
function createBackupToken(input) {
  var auth = backupAdmin_(input && input._sessionToken), token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  var hash = backupHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)), store = PropertiesService.getScriptProperties();
  store.setProperty('BACKUP_TOKEN_HASH', hash); store.setProperty('BACKUP_TOKEN_AT', Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'));
  writeSystemLog_(SpreadsheetApp.openById(SPREADSHEET_ID), auth, 'HE_THONG', 'SUA', 'BACKUP_TOKEN', null, null, 'Tạo khóa sao lưu mới (khóa cũ hết hiệu lực).');
  return { success: true, token: token };
}

function revokeBackupToken(input) {
  var auth = backupAdmin_(input && input._sessionToken), store = PropertiesService.getScriptProperties();
  store.deleteProperty('BACKUP_TOKEN_HASH'); store.deleteProperty('BACKUP_TOKEN_AT');
  writeSystemLog_(SpreadsheetApp.openById(SPREADSHEET_ID), auth, 'HE_THONG', 'SUA', 'BACKUP_TOKEN', null, null, 'Thu hồi khóa sao lưu.');
  return { success: true };
}

/** Sao lưu R2 ngay: đặt cờ, lịch 10 phút của Worker thực hiện. */
function requestBackupNow(input) {
  var auth = backupAdmin_(input && input._sessionToken);
  PropertiesService.getScriptProperties().setProperty('JOB_BACKUP_NOW', '1');
  writeSystemLog_(SpreadsheetApp.openById(SPREADSHEET_ID), auth, 'HE_THONG', 'SUA', 'BACKUP_NOW', null, null, 'Yêu cầu sao lưu R2 ngay.');
  return { success: true };
}

/* ===================== Màn hình đăng nhập: Hỗ trợ IT + Quên mật khẩu (không cần đăng nhập) ===================== */
const LOGIN_SUPPORT_FIELDS = ['TEN', 'DIEN_THOAI', 'ZALO', 'EMAIL', 'GIO_HO_TRO', 'GHI_CHU'];
const PWRESET_PER_USER_DAY = 3, PWRESET_ALL_DAY = 100;
const PWRESET_REPLY = 'Đã ghi nhận yêu cầu. Nếu tên đăng nhập đúng, Quản trị hệ thống sẽ đặt lại mật khẩu và gửi mật khẩu tạm cho bạn qua kênh nội bộ (gặp trực tiếp, điện thoại hoặc Zalo công ty).';

/** Thông tin công khai cho màn hình đăng nhập: chỉ liên hệ hỗ trợ IT, không có dữ liệu nhân sự. */
function getLoginInfo() {
  var saved = {}; try { saved = JSON.parse(PropertiesService.getScriptProperties().getProperty('IT_SUPPORT') || '{}') || {}; } catch (e) {}
  var support = {}; LOGIN_SUPPORT_FIELDS.forEach(function (k) { support[k] = String(saved[k] || ''); });
  return { support: support };
}

function saveLoginInfo(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'HE_THONG', 'SUA');
  if (!authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được sửa thông tin hỗ trợ.');
  var src = input.support || {}, out = {};
  LOGIN_SUPPORT_FIELDS.forEach(function (k) { out[k] = String(src[k] || '').trim().slice(0, k === 'GHI_CHU' ? 300 : 120); });
  if (out.EMAIL && !/^[^@\s,]+@[^@\s,]+\.[A-Za-z.]{2,}$/.test(out.EMAIL)) throw new Error('Email hỗ trợ chưa đúng định dạng.');
  if (out.DIEN_THOAI && !/^[0-9+().\s-]{6,20}$/.test(out.DIEN_THOAI)) throw new Error('Số điện thoại hỗ trợ không hợp lệ.');
  PropertiesService.getScriptProperties().setProperty('IT_SUPPORT', JSON.stringify(out));
  writeSystemLog_(SpreadsheetApp.openById(SPREADSHEET_ID), auth, 'HE_THONG', 'SUA', 'IT_SUPPORT', null, out, 'Sửa thông tin hỗ trợ IT trên màn hình đăng nhập.');
  return { success: true, support: out };
}

/**
 * Quên mật khẩu: không gửi mật khẩu qua mạng. Ghi yêu cầu vào tài khoản (cột YEU_CAU_DAT_LAI_MK), nhật ký và thư cho Quản trị.
 * Luôn trả cùng một câu trả lời để không dò được tên đăng nhập nào có thật; giới hạn 3 lần/tài khoản/ngày và 100 lần/ngày.
 */
function requestPasswordReset(input) {
  input = input || {};
  var username = String(input.username || '').trim(), contact = String(input.contact || '').trim().slice(0, 120), note = String(input.note || '').trim().slice(0, 300);
  if (!username || username.length > 60) throw new Error('Vui lòng nhập tên đăng nhập.');
  if (!contact) throw new Error('Vui lòng nhập số điện thoại hoặc Zalo để Quản trị liên hệ.');
  var store = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'yyyyMMdd');
  var allKey = 'PWRESET_ALL_' + day, userKey = 'PWRESET_' + day + '_' + key_(username).replace(/[^a-z0-9._-]/g, '_').slice(0, 60);
  var all = Number(store.getProperty(allKey) || 0), mine = Number(store.getProperty(userKey) || 0);
  if (all >= PWRESET_ALL_DAY) throw new Error('Hệ thống tạm ngừng nhận yêu cầu hôm nay. Vui lòng liên hệ trực tiếp bộ phận IT.');
  store.setProperty(allKey, String(all + 1));
  if (mine >= PWRESET_PER_USER_DAY) return { success: true, message: PWRESET_REPLY };
  store.setProperty(userKey, String(mine + 1));
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureAuthData_(ss);
    var found = authFindAccount_(ss, username), stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
    if (!found || !authActive_(found.data.TRANG_THAI)) { writeLoginLog_(ss, username, '', 'Yêu cầu', 'Quên mật khẩu – không có tài khoản đang hoạt động', 'Màn hình đăng nhập'); return { success: true, message: PWRESET_REPLY }; }
    var sheet = ensureAuthSheet_(ss, 'NGUOI_DUNG'), meta = headers_(sheet), text = stamp + ' · Liên hệ: ' + contact + (note ? ' · ' + note : '');
    authWriteField_(sheet, meta, found.rowNumber, 'YEU_CAU_DAT_LAI_MK', sheetText_(text), '@');
    writeLoginLog_(ss, found.data.TEN_DANG_NHAP, found.data.MA_NHAN_VIEN, 'Yêu cầu', 'Quên mật khẩu – chờ Quản trị đặt lại', 'Màn hình đăng nhập');
    writeSystemLog_(ss, { username: 'Hệ thống', employeeCode: '' }, 'HE_THONG', 'CANH_BAO', found.data.ID_NGUOI_DUNG || username, null, { TEN_DANG_NHAP: found.data.TEN_DANG_NHAP, LIEN_HE: contact, GHI_CHU: note }, 'Yêu cầu đặt lại mật khẩu từ màn hình đăng nhập.');
    var emails = [];
    authAccountRows_(ss).forEach(function (item) { var row = item.data, email = String(row.EMAIL || '').trim(); if (email && authActive_(row.TRANG_THAI) && (key_(row.MA_VAI_TRO) === 'role-admin' || authCan_(ss, row.MA_VAI_TRO, 'HE_THONG', 'SUA'))) emails.push(email); });
    formSendMail_(emails, '[PHI LONG HR] Yêu cầu đặt lại mật khẩu: ' + found.data.TEN_DANG_NHAP,
      'Tài khoản "' + found.data.TEN_DANG_NHAP + '" (' + (found.data.TEN_HIEN_THI || found.data.MA_NHAN_VIEN || '') + ') yêu cầu đặt lại mật khẩu lúc ' + stamp + '.\nLiên hệ: ' + contact + (note ? '\nGhi chú: ' + note : '') +
      '\n\nHãy XÁC MINH người yêu cầu (gọi lại số đã lưu trong hồ sơ, không dùng số trong yêu cầu nếu khác) trước khi bấm "Reset MK" ở Hệ thống → Tài khoản. Không gửi mật khẩu tạm qua email.');
  } finally { lock.releaseLock(); }
  return { success: true, message: PWRESET_REPLY };
}

function loginLocal(input) {
  input = input || {};
  var username = String(input.username || '').trim(), password = String(input.password || ''), device = String(input.device || '').trim(), remember = input.remember === true;
  if (!username || !password) throw new Error('Vui lòng nhập tên đăng nhập và mật khẩu.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    // Các sheet xác thực phải được khởi tạo trước bằng setupLocalAuth().
    // Login chỉ đọc một snapshot thay vì kiểm tra/đọc lại từng sheet nhiều lần.
    var authData = authSnapshot_(ss), found = authFindAccount_(ss, username, authData);
    if (!found) { writeLoginLog_(ss, username, '', 'Thất bại', 'Không tồn tại tài khoản', device); throw new Error(AUTH_LOGIN_FAILED); }
    var account = found.data, sheet = ss.getSheetByName('NGUOI_DUNG'), meta = authData.accountMeta || headers_(sheet), now = new Date(), lockedUntil = authDate_(account.KHOA_DEN);
    if (lockedUntil && lockedUntil.getTime() > now.getTime()) {
      writeLoginLog_(ss, username, account.MA_NHAN_VIEN, 'Thất bại', 'Tài khoản đang bị khóa tạm thời', device);
      throw new Error(AUTH_LOGIN_FAILED);
    }
    if (!authActive_(account.TRANG_THAI)) {
      writeLoginLog_(ss, username, account.MA_NHAN_VIEN, 'Thất bại', 'Tài khoản đã bị khóa hoặc ngừng hoạt động', device);
      throw new Error(AUTH_LOGIN_FAILED);
    }
    var valid = authPasswordMatches_(account.MAT_KHAU, password), failed = Number(account.SO_LAN_SAI || 0);
    if (!valid) {
      failed += 1;
      authWriteField_(sheet, meta, found.rowNumber, 'SO_LAN_SAI', failed, '@');
      if (failed >= AUTH_MAX_FAILED_ATTEMPTS) authWriteField_(sheet, meta, found.rowNumber, 'KHOA_DEN', new Date(now.getTime() + AUTH_LOCK_MINUTES * 60000), 'dd/MM/yyyy HH:mm');
      writeLoginLog_(ss, username, account.MA_NHAN_VIEN, 'Thất bại', failed >= AUTH_MAX_FAILED_ATTEMPTS ? 'Vượt số lần nhập sai; khóa tạm thời' : 'Mật khẩu không đúng', device);
      // Cảnh báo cho Quản trị trong Nhật ký thao tác khi một tài khoản bị khóa (có thể đang bị dò mật khẩu).
      if (failed === AUTH_MAX_FAILED_ATTEMPTS) writeSystemLog_(ss, { username: 'Hệ thống', employeeCode: '' }, 'HE_THONG', 'CANH_BAO', account.ID_NGUOI_DUNG || username, null, { TEN_DANG_NHAP: account.TEN_DANG_NHAP, THIET_BI: device }, 'Tài khoản bị khóa ' + AUTH_LOCK_MINUTES + ' phút do nhập sai mật khẩu ' + failed + ' lần liên tiếp.');
      throw new Error(AUTH_LOGIN_FAILED);
    }
    authWriteField_(sheet, meta, found.rowNumber, 'SO_LAN_SAI', 0, '@');
    authWriteField_(sheet, meta, found.rowNumber, 'KHOA_DEN', '');
    authWriteField_(sheet, meta, found.rowNumber, 'LAN_DANG_NHAP_CUOI', now, 'dd/MM/yyyy HH:mm:ss');
    if (!authIsHashed_(account.MAT_KHAU)) authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU', authPasswordHash_(password), '@');
    var store = PropertiesService.getScriptProperties(), user = authContext_(ss, account, authData), token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
    var session = { user: user, createdAt: now.toISOString(), lastActivityAt: now.toISOString(), checkedAt: now.toISOString(), authVersion: store.getProperty(AUTH_VERSION_KEY) || '0', remember: remember };
    // Phiên hết hạn sau AUTH_SESSION_IDLE_HOURS giờ không thao tác hoặc AUTH_SESSION_MAX_DAYS ngày;
    // dọn phiên cũ trước khi tạo phiên mới để Script Properties không bị đầy.
    authPurgeSessions_(store, username, 1);
    store.setProperty(authSessionKey_(token), JSON.stringify(session));
    writeLoginLog_(ss, username, account.MA_NHAN_VIEN, 'Thành công', remember ? 'Đăng nhập hợp lệ (ghi nhớ ' + AUTH_REMEMBER_DAYS + ' ngày)' : 'Đăng nhập hợp lệ', device);
    return { success: true, token: token, user: user, remember: remember };
  } finally {
    lock.releaseLock();
  }
}

function getSessionContext(token) {
  var user = requireAuth_(token);
  return { success: true, user: user };
}

function logoutLocal(token) {
  var value = String(token || '').trim();
  if (!value) return { success: true };
  var store = PropertiesService.getScriptProperties(), raw = store.getProperty(authSessionKey_(value));
  if (raw) {
    try {
      var session = JSON.parse(raw), ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      writeLoginLog_(ss, session.user && session.user.username || '', session.user && session.user.employeeCode || '', 'Đăng xuất', 'Người dùng đăng xuất', '');
    } catch (error) {}
  }
  store.deleteProperty(authSessionKey_(value));
  return { success: true };
}

function changeLocalPassword(input) {
  input = input || {};
  var user = requireAuth_(input._sessionToken), current = String(input.currentPassword || ''), next = String(input.newPassword || '');
  authCheckPassword_(next, user.username);
  if (!current || !next) throw new Error('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
  if (current === next) throw new Error('Mật khẩu mới phải khác mật khẩu hiện tại.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), found = authFindAccount_(ss, user.username);
  if (!found) throw new Error('Không tìm thấy tài khoản.');
  if (!authPasswordMatches_(found.data.MAT_KHAU, current)) throw new Error('Mật khẩu hiện tại không đúng.');
  var sheet = ensureAuthSheet_(ss, 'NGUOI_DUNG'), meta = headers_(sheet);
  authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU', authPasswordHash_(next), '@');
  authWriteField_(sheet, meta, found.rowNumber, 'MAT_KHAU_CAP_NHAT_LUC', new Date(), 'dd/MM/yyyy HH:mm:ss');
  authWriteField_(sheet, meta, found.rowNumber, 'BAT_DOI_MAT_KHAU', 'Không', '@');
  authWriteField_(sheet, meta, found.rowNumber, 'NGAY_CAP_NHAT', new Date(), 'dd/MM/yyyy HH:mm:ss');
  writeSystemLog_(ss, user, 'HE_THONG', 'SUA', found.data.ID_NGUOI_DUNG || user.username, null, null, 'Đổi mật khẩu local.');
  SpreadsheetApp.flush();
  // Đổi mật khẩu: đăng xuất các thiết bị khác, phiên hiện tại đọc lại tài khoản ở lần gọi kế tiếp.
  authRevokeUserSessions_(user.username, input._sessionToken);
  var store = PropertiesService.getScriptProperties(), key = authSessionKey_(input._sessionToken), raw = store.getProperty(key);
  if (raw) { try { var session = JSON.parse(raw); session.checkedAt = ''; store.setProperty(key, JSON.stringify(session)); } catch (error) {} }
  return { success: true };
}

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('PHI LONG HR')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function key_(value) {
  return String(value == null ? '' : value).normalize('NFC').trim().toLowerCase();
}

/** Trả về ID tệp Drive từ ID thuần hoặc liên kết chia sẻ tệp. */
function driveFileId_(value) {
  var raw = String(value == null ? '' : value).trim();
  if (!raw) return '';
  var match = raw.match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/i);
  if (match) return match[1];
  if (/^[A-Za-z0-9_-]{15,}$/.test(raw)) return raw;
  throw new Error('Ảnh đại diện phải là ID hoặc liên kết tệp Google Drive hợp lệ.');
}

/** Như driveFileId_ nhưng trả '' thay vì báo lỗi (dùng khi dò dữ liệu đã lưu). */
function driveFileIdSafe_(value) {
  try { return driveFileId_(value); } catch (error) { return ''; }
}

/** Kiểm tra ảnh trước khi lưu và trả về ID chuẩn để giao diện luôn dùng một định dạng. */
function normalizeEmployeeImage_(value) {
  var id = driveFileId_(value);
  if (!id) return '';
  var file;
  try {
    file = DriveApp.getFileById(id);
  } catch (error) {
    throw new Error('Không tìm thấy tệp ảnh trên Google Drive hoặc ứng dụng chưa được cấp quyền xem tệp này.');
  }
  var mimeType = String(file.getMimeType() || '');
  if (!/^image\//i.test(mimeType)) {
    throw new Error('Tệp đã chọn không phải là hình ảnh (' + (mimeType || 'không xác định') + ').');
  }
  // Không bao giờ chia sẻ công khai tệp gốc của người khác: ảnh ngoài thư mục ảnh của ứng dụng được sao chép vào đó trước.
  var folder = employeePhotoFolder_(), inFolder = false, parents = file.getParents();
  while (parents.hasNext()) { if (parents.next().getId() === folder.getId()) { inFolder = true; break; } }
  if (!inFolder) {
    file = file.makeCopy(file.getName() || id, folder);
    id = file.getId();
  }
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (error) {
    throw new Error('Không thể cấp quyền xem ảnh bằng liên kết. Hãy kiểm tra quyền chia sẻ của tệp Drive.');
  }
  return id;
}

/** Thư mục riêng của ứng dụng chứa ảnh nhân viên (tạo một lần, lưu mã trong Script Properties). */
function employeePhotoFolder_() {
  var store = PropertiesService.getScriptProperties(), id = store.getProperty('EMPLOYEE_PHOTO_FOLDER_ID'), folder = null;
  if (id) { try { folder = DriveApp.getFolderById(id); } catch (error) { folder = null; } }
  if (!folder) { folder = DriveApp.createFolder('PHI LONG HR - Ảnh nhân viên'); store.setProperty('EMPLOYEE_PHOTO_FOLDER_ID', folder.getId()); }
  return folder;
}

/**
 * Tải ảnh đại diện từ máy (trình duyệt đã thu nhỏ ảnh): lưu vào thư mục ảnh của ứng dụng rồi gắn vào hồ sơ.
 * input: { MA_NHAN_VIEN, TYPE: image/jpeg|png|webp, DATA: base64 }
 */
function uploadEmployeePhoto(input) {
  input = input || {};
  requirePermission_(input._sessionToken, 'NHAN_SU', 'SUA');
  var code = String(input.MA_NHAN_VIEN || '').trim(), type = String(input.TYPE || '').toLowerCase(), data = String(input.DATA || '');
  if (!code) throw new Error('Thiếu nhân viên cần cập nhật ảnh.');
  var ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
  if (!ext) throw new Error('Ảnh phải là JPG, PNG hoặc WEBP.');
  if (!data || data.length > 2800000) throw new Error('Ảnh trống hoặc quá lớn (tối đa khoảng 2 MB).');
  var bytes = Utilities.base64Decode(data), b = function (i) { return bytes[i] & 255; };
  var ok = ext === 'jpg' ? b(0) === 0xFF && b(1) === 0xD8 && b(2) === 0xFF
    : ext === 'png' ? b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4E && b(3) === 0x47
    : String.fromCharCode(b(0), b(1), b(2), b(3)) === 'RIFF' && String.fromCharCode(b(8), b(9), b(10), b(11)) === 'WEBP';
  if (bytes.length < 12 || !ok) throw new Error('Tệp gửi lên không phải ảnh hợp lệ.');
  var person = masterRowByCode_(SpreadsheetApp.openById(SPREADSHEET_ID), 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', code);
  if (!person) throw new Error('Không tìm thấy nhân viên.');
  var file = employeePhotoFolder_().createFile(Utilities.newBlob(bytes, type, code + ' - anh dai dien.' + ext));
  writeEmployee_({ _sessionToken: input._sessionToken, _originalCode: code, HO_VA_TEN: person.HO_VA_TEN, ANH_DAI_DIEN: file.getId() }, true);
  return { success: true, id: file.getId() };
}

/** Bắt buộc mã liên kết phải tồn tại trong danh mục nguồn. */
/**
 * Hợp đồng lao động & phụ lục (một nhân viên có nhiều hợp đồng). Hợp đồng chính mới nhất đang hiệu lực
 * được đồng bộ sang hồ sơ (LOAI_HD, LUONG_CO_BAN) và dùng để cảnh báo sắp hết hạn.
 * Mức bảo mật 1: xem/ghi số, loại, ngày; mức 2: thêm lương, lương đóng BHXH, phụ cấp.
 */
const CONTRACT_HEADERS = ['ID_HOP_DONG', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'SO_HOP_DONG', 'LOAI_HD', 'LA_PHU_LUC', 'SO_HD_GOC', 'NGAY_KY', 'NGAY_HIEU_LUC', 'NGAY_HET_HAN', 'LUONG_CO_BAN', 'LUONG_DONG_BHXH', 'PHU_CAP', 'NOI_DUNG_PHU_LUC', 'TRANG_THAI', 'GHI_CHU', 'NGUOI_TAO', 'NGAY_TAO', 'NGAY_CAP_NHAT'];
const CONTRACT_SALARY_FIELDS = ['LUONG_CO_BAN', 'LUONG_DONG_BHXH', 'PHU_CAP'];
const CONTRACT_STATUSES = ['Hiệu lực', 'Đã chấm dứt', 'Đã thay thế'];
const CONTRACT_OPEN_ENDED = 'Không xác định thời hạn';

function ensureContractSheet_(ss) {
  var sheet = ss.getSheetByName('HOP_DONG_LAO_DONG'), created = !sheet;
  if (created) sheet = ss.insertSheet('HOP_DONG_LAO_DONG');
  ensureColumns_(sheet, CONTRACT_HEADERS);
  if (created) sheet.setFrozenRows(1);
  return sheet;
}

function contractDate_(value, label, required) {
  var text = String(value == null ? '' : value).trim();
  if (!text) { if (required) throw new Error('Vui lòng nhập ' + label.toLowerCase() + '.'); return ''; }
  var date = parseAttendanceDate_(text, label);
  return Utilities.formatDate(date, Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy');
}

function contractMoney_(value) {
  var text = String(value == null ? '' : value).replace(/[^\d]/g, '');
  if (text.length > 12) throw new Error('Số tiền không hợp lệ.');
  return text;
}

function saveEmployeeContract(input) {
  input = input || {};
  var isNew = !String(input.ID_HOP_DONG || '').trim();
  var auth = requirePermission_(input._sessionToken, 'NHAN_SU', isNew ? 'THEM' : 'SUA'), level = authLevel_(auth);
  if (level < 1) throw new Error('Tài khoản không có quyền xem/ghi thông tin hợp đồng.');
  var code = String(input.MA_NHAN_VIEN || '').trim(), number = String(input.SO_HOP_DONG || '').trim(), type = String(input.LOAI_HD || '').trim();
  var annex = String(input.LA_PHU_LUC || '').trim() === 'Có';
  if (!code) throw new Error('Thiếu mã nhân viên.');
  if (!number || number.length > 60) throw new Error('Vui lòng nhập số hợp đồng (tối đa 60 ký tự).');
  if (!annex && !type) throw new Error('Vui lòng chọn loại hợp đồng.');
  var record = {
    MA_NHAN_VIEN: code, SO_HOP_DONG: number, LOAI_HD: type, LA_PHU_LUC: annex ? 'Có' : 'Không', SO_HD_GOC: annex ? String(input.SO_HD_GOC || '').trim() : '',
    NGAY_KY: contractDate_(input.NGAY_KY, 'Ngày ký', true), NGAY_HIEU_LUC: contractDate_(input.NGAY_HIEU_LUC, 'Ngày hiệu lực', true),
    NGAY_HET_HAN: contractDate_(input.NGAY_HET_HAN, 'Ngày hết hạn', !annex && type && type !== CONTRACT_OPEN_ENDED),
    NOI_DUNG_PHU_LUC: String(input.NOI_DUNG_PHU_LUC || '').trim().slice(0, 1000), GHI_CHU: String(input.GHI_CHU || '').trim().slice(0, 500),
    TRANG_THAI: String(input.TRANG_THAI || 'Hiệu lực').trim(), NGAY_CAP_NHAT: new Date()
  };
  if (annex && !record.SO_HD_GOC) throw new Error('Phụ lục phải ghi số hợp đồng gốc.');
  if (!annex && type === CONTRACT_OPEN_ENDED) record.NGAY_HET_HAN = '';
  if (CONTRACT_STATUSES.indexOf(record.TRANG_THAI) === -1) throw new Error('Trạng thái hợp đồng không hợp lệ.');
  if (record.NGAY_HET_HAN && dateKey_(record.NGAY_HET_HAN) < dateKey_(record.NGAY_HIEU_LUC)) throw new Error('Ngày hết hạn phải sau ngày hiệu lực.');
  if (dateKey_(record.NGAY_HIEU_LUC) < dateKey_(record.NGAY_KY) && !annex) { /* cho phép ký sau khi bắt đầu (ký bổ sung) nhưng ghi chú */ }
  if (level >= 2) CONTRACT_SALARY_FIELDS.forEach(function (field) { if (Object.prototype.hasOwnProperty.call(input, field)) record[field] = contractMoney_(input[field]); });
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), person = readSheet_(ss, 'DM_NHAN_VIEN').rows.find(function (row) { return key_(row.MA_NHAN_VIEN) === key_(code); });
  if (!person) throw new Error('Không tìm thấy nhân viên ' + code + '.');
  if (!scopeChecker_(ss, auth).canSee(code)) throw new Error('Nhân viên ngoài phạm vi dữ liệu của tài khoản.');
  record.HO_VA_TEN = person.HO_VA_TEN || '';
  var lock = LockService.getScriptLock(), before = null, id, sync = null;
  lock.waitLock(15000);
  try {
    var sheet = ensureContractSheet_(ss), meta = headers_(sheet), rows = readSheet_(ss, 'HOP_DONG_LAO_DONG').rows;
    var mine = rows.filter(function (row) { return key_(row.MA_NHAN_VIEN) === key_(code); });
    if (rows.some(function (row) { return key_(row.SO_HOP_DONG) === key_(number) && key_(row.ID_HOP_DONG) !== key_(input.ID_HOP_DONG); })) throw new Error('Số hợp đồng ' + number + ' đã được dùng.');
    if (annex && !mine.some(function (row) { return key_(row.SO_HOP_DONG) === key_(record.SO_HD_GOC) && row.LA_PHU_LUC !== 'Có'; })) throw new Error('Không tìm thấy hợp đồng gốc ' + record.SO_HD_GOC + ' của nhân viên này.');
    if (isNew) {
      id = 'HD_' + Utilities.getUuid();
      record.ID_HOP_DONG = id; record.NGUOI_TAO = auth.username || 'Hệ thống'; record.NGAY_TAO = new Date();
      appendFormRecord_(sheet, meta, record);
    } else {
      var existing = rows.find(function (row) { return key_(row.ID_HOP_DONG) === key_(input.ID_HOP_DONG); });
      if (!existing || key_(existing.MA_NHAN_VIEN) !== key_(code)) throw new Error('Không tìm thấy hợp đồng cần sửa.');
      id = existing.ID_HOP_DONG; before = {};
      Object.keys(record).forEach(function (field) { before[field] = existing[field]; authWriteField_(sheet, meta, existing.__row, field, field === 'NGAY_CAP_NHAT' ? record[field] : sheetText_(record[field]), field === 'NGAY_CAP_NHAT' ? null : '@'); });
    }
    SpreadsheetApp.flush();
    // Hợp đồng chính có ngày hiệu lực muộn nhất, đang hiệu lực → đồng bộ loại HĐ và lương sang hồ sơ.
    var latest = readSheet_(ss, 'HOP_DONG_LAO_DONG').rows.filter(function (row) { return key_(row.MA_NHAN_VIEN) === key_(code) && row.LA_PHU_LUC !== 'Có' && row.TRANG_THAI === 'Hiệu lực'; })
      .sort(function (a, b) { return dateKey_(b.NGAY_HIEU_LUC).localeCompare(dateKey_(a.NGAY_HIEU_LUC)); })[0];
    if (latest && key_(latest.ID_HOP_DONG) === key_(id)) {
      sync = {};
      if (record.LOAI_HD && record.LOAI_HD !== person.LOAI_HD) sync.LOAI_HD = record.LOAI_HD;
      if (level >= 2 && record.LUONG_CO_BAN && record.LUONG_CO_BAN !== String(person.LUONG_CO_BAN || '').replace(/[^\d]/g, '')) sync.LUONG_CO_BAN = record.LUONG_CO_BAN;
      if (level >= 2 && record.LUONG_DONG_BHXH && record.LUONG_DONG_BHXH !== String(person.LUONG_DONG_BHXH || '').replace(/[^\d]/g, '')) sync.LUONG_DONG_BHXH = record.LUONG_DONG_BHXH;
    }
    var logged = {}; Object.keys(record).forEach(function (field) { if (CONTRACT_SALARY_FIELDS.indexOf(field) === -1) logged[field] = record[field]; });
    writeSystemLog_(ss, auth, 'NHAN_SU', isNew ? 'THEM' : 'SUA', 'HOP_DONG:' + number, before, logged, (annex ? 'Phụ lục' : 'Hợp đồng') + ' của ' + code + (isNew ? ' – thêm mới.' : ' – sửa.'));
  } finally {
    lock.releaseLock();
  }
  if (sync && Object.keys(sync).length) {
    try {
      writeEmployee_(Object.assign({ _sessionToken: input._sessionToken, _originalCode: code, HO_VA_TEN: person.HO_VA_TEN, GHI_CHU_LICH_SU: 'Theo hợp đồng số ' + number }, sync), true, false);
    } catch (error) {
      return { ok: true, id: id, synced: [], warning: 'Đã lưu hợp đồng nhưng chưa cập nhật được hồ sơ: ' + (error && error.message || error) };
    }
  }
  return { ok: true, id: id, synced: sync ? Object.keys(sync) : [] };
}

/**
 * Danh mục dùng chung: thêm hoặc sửa một dòng (không xóa; ngừng dùng thì đặt "Ngừng hoạt động").
 * Mã không đổi sau khi tạo vì hồ sơ nhân viên tham chiếu theo mã.
 */
const CATALOG_DEFS = {
  DM_PHONG_BAN: { id: 'ID_PHONG_BAN', prefix: 'PB', code: 'MA_PHONG_BAN', name: 'TEN_PHONG_BAN', fields: ['NGUOI_PHU_TRACH', 'GHI_CHU'], refs: { NGUOI_PHU_TRACH: ['DM_NHAN_VIEN', 'MA_NHAN_VIEN', 'người phụ trách'] } },
  DM_BO_PHAN: { id: 'ID_BO_PHAN', prefix: 'BP', code: 'MA_BO_PHAN', name: 'TEN_BO_PHAN', fields: ['MA_PHONG_BAN', 'GHI_CHU'], refs: { MA_PHONG_BAN: ['DM_PHONG_BAN', 'MA_PHONG_BAN', 'phòng ban'] } },
  DM_NHOM: { id: 'ID_NHOM', prefix: 'NH', code: 'MA_NHOM', name: 'TEN_NHOM', fields: ['MA_BO_PHAN', 'GHI_CHU'], refs: { MA_BO_PHAN: ['DM_BO_PHAN', 'MA_BO_PHAN', 'bộ phận'] } },
  DM_CHUC_VU: { id: 'ID_CHUC_VU', prefix: 'CV', code: 'MA_CHUC_VU', name: 'TEN_CHUC_VU', fields: ['CAP_BAC', 'NHOM_CHUC_VU', 'GHI_CHU'] },
  DM_CHI_NHANH: { id: 'ID_CHI_NHANH', prefix: 'CN', code: 'MA_CHI_NHANH', name: 'TEN_CHI_NHANH', fields: ['GHI_CHU'] },
  DM_DIA_DIEM: { id: 'ID_DIA_DIEM', prefix: 'DD', code: 'MA_DIA_DIEM', name: 'TEN_DIA_DIEM', fields: ['MA_CHI_NHANH', 'DIA_CHI', 'GHI_CHU'], refs: { MA_CHI_NHANH: ['DM_CHI_NHANH', 'MA_CHI_NHANH', 'chi nhánh'] } },
  DM_LOAI_HOP_DONG: { id: 'ID_LOAI_HOP_DONG', prefix: 'LHD', code: 'MA_LOAI_HOP_DONG', name: 'TEN_LOAI_HOP_DONG', fields: ['THOI_HAN_MAC_DINH_THANG', 'GHI_CHU'], numbers: ['THOI_HAN_MAC_DINH_THANG'] },
  DM_CHINH_SACH_PHEP: { id: 'ID_CHINH_SACH_PHEP', prefix: 'CSP', code: 'MA_CHINH_SACH_PHEP', name: 'TEN_CHINH_SACH_PHEP', fields: ['SO_NGAY_PHEP_NAM', 'DOI_TUONG_AP_DUNG', 'GHI_CHU'], numbers: ['SO_NGAY_PHEP_NAM'] }
};
const CATALOG_STATUSES = ['Hoạt động', 'Ngừng hoạt động'];

function saveCatalogItem(input) {
  input = input || {};
  var def = CATALOG_DEFS[String(input.sheet || '')];
  if (!def) throw new Error('Danh mục không hợp lệ.');
  var isNew = !!input.isNew, data = input.data || {};
  var auth = requirePermission_(input._sessionToken, 'DANH_MUC', isNew ? 'THEM' : 'SUA');
  var code = String(data[def.code] || '').trim(), name = String(data[def.name] || '').trim(), status = String(data.TRANG_THAI || 'Hoạt động').trim();
  if (!name) throw new Error('Vui lòng nhập tên.');
  if (name.length > 120) throw new Error('Tên quá dài (tối đa 120 ký tự).');
  if (CATALOG_STATUSES.indexOf(status) === -1) throw new Error('Trạng thái không hợp lệ.');
  if (isNew && !/^[A-Za-z0-9_.-]{2,40}$/.test(code)) throw new Error('Mã chỉ gồm chữ không dấu, số, dấu gạch (2–40 ký tự).');
  var record = {}, ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  def.fields.forEach(function (field) {
    var value = String(data[field] == null ? '' : data[field]).trim();
    if (value.length > 500) throw new Error('Nội dung quá dài.');
    if ((def.numbers || []).indexOf(field) !== -1 && value && !/^\d{1,3}(\.\d)?$/.test(value)) throw new Error('Số không hợp lệ.');
    if (def.refs && def.refs[field] && value) requireMasterCode_(ss, def.refs[field][0], def.refs[field][1], value, def.refs[field][2]);
    record[field] = value;
  });
  record[def.name] = name; record.TRANG_THAI = status; record.NGAY_CAP_NHAT = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = ss.getSheetByName(input.sheet);
    if (!sheet) throw new Error('Chưa có bảng ' + input.sheet + '.');
    var meta = headers_(sheet), table = readSheet_(ss, input.sheet), before = null;
    if (!meta.columns[def.code] || !meta.columns[def.name]) throw new Error(input.sheet + ' thiếu cột mã hoặc tên.');
    var existing = table.rows.find(function (row) { return key_(row[def.code]) === key_(code); });
    if (isNew) {
      if (existing) throw new Error('Mã ' + code + ' đã tồn tại.');
      if (table.rows.some(function (row) { return key_(row[def.name]) === key_(name); })) throw new Error('Tên "' + name + '" đã có trong danh mục.');
      record[def.code] = code; record[def.id] = def.prefix + '-' + Utilities.getUuid().slice(0, 8).toUpperCase();
      appendFormRecord_(sheet, meta, record);
    } else {
      if (!existing) throw new Error('Không tìm thấy mục cần sửa.');
      if (table.rows.some(function (row) { return row !== existing && key_(row[def.name]) === key_(name); })) throw new Error('Tên "' + name + '" đã có trong danh mục.');
      before = {}; Object.keys(record).forEach(function (field) { before[field] = existing[field]; });
      Object.keys(record).forEach(function (field) { authWriteField_(sheet, meta, existing.__row, field, sheetText_(record[field]), '@'); });
    }
    SpreadsheetApp.flush();
    writeSystemLog_(ss, auth, 'DANH_MUC', isNew ? 'THEM' : 'SUA', input.sheet + ':' + code, before, record, isNew ? 'Thêm danh mục.' : 'Sửa danh mục.');
  } finally {
    lock.releaseLock();
  }
  var synced = 0, syncErrors = [];
  // Đổi phòng ban của bộ phận: tùy chọn chuyển luôn nhân viên của bộ phận sang phòng ban mới (ghi lịch sử điều chuyển như sửa hồ sơ).
  if (!isNew && input.sheet === 'DM_BO_PHAN' && input.syncEmployees && before && key_(before.MA_PHONG_BAN) !== key_(record.MA_PHONG_BAN)) {
    requirePermission_(input._sessionToken, 'NHAN_SU', 'SUA');
    readSheet_(ss, 'DM_NHAN_VIEN').rows.forEach(function (person) {
      if (key_(person.MA_BO_PHAN) !== key_(code) || key_(person.MA_PHONG_BAN) === key_(record.MA_PHONG_BAN)) return;
      try {
        updateEmployee({ _sessionToken: input._sessionToken, _originalCode: person.MA_NHAN_VIEN, HO_VA_TEN: person.HO_VA_TEN, MA_PHONG_BAN: record.MA_PHONG_BAN, MA_BO_PHAN: person.MA_BO_PHAN });
        synced++;
      } catch (error) { syncErrors.push(person.MA_NHAN_VIEN + ': ' + error.message); }
    });
  }
  return { ok: true, sheet: input.sheet, code: code, synced: synced, syncErrors: syncErrors };
}

/* Đợt C: gộp mục trùng – chuyển mọi tham chiếu từ mã cũ sang mã giữ lại, rồi đặt mục cũ "Ngừng hoạt động" (không xóa). */
const CATALOG_MERGE_REFS = {
  DM_PHONG_BAN: [['DM_NHAN_VIEN', 'MA_PHONG_BAN', 'TEN_PHONG_BAN'], ['DM_BO_PHAN', 'MA_PHONG_BAN'], ['TUYEN_DUNG_NHU_CAU', 'MA_PHONG_BAN'], ['TUYEN_DUNG_UNG_VIEN', 'MA_PHONG_BAN']],
  DM_BO_PHAN: [['DM_NHAN_VIEN', 'MA_BO_PHAN', 'TEN_MA_BO_PHAN'], ['DM_NHOM', 'MA_BO_PHAN'], ['TUYEN_DUNG_NHU_CAU', 'MA_BO_PHAN']],
  DM_NHOM: [['DM_NHAN_VIEN', 'MA_NHOM', 'TEN_MA_NHOM']],
  DM_CHUC_VU: [['DM_NHAN_VIEN', 'MA_CHUC_VU', 'TEN_MA_CHUC_VU'], ['TUYEN_DUNG_NHU_CAU', 'MA_CHUC_VU']]
};

function mergeCatalogItem(input) {
  input = input || {};
  var refs = CATALOG_MERGE_REFS[String(input.sheet || '')], def = CATALOG_DEFS[String(input.sheet || '')];
  if (!refs || !def) throw new Error('Danh mục này không hỗ trợ gộp.');
  var auth = requirePermission_(input._sessionToken, 'DANH_MUC', 'SUA');
  requirePermission_(input._sessionToken, 'NHAN_SU', 'SUA');
  var from = String(input.from || '').trim(), to = String(input.to || '').trim();
  if (!from || !to || key_(from) === key_(to)) throw new Error('Chọn hai mục khác nhau để gộp.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), moved = {};
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var items = readSheet_(ss, input.sheet).rows;
    var a = items.find(function (r) { return key_(r[def.code]) === key_(from); }), b = items.find(function (r) { return key_(r[def.code]) === key_(to); });
    if (!a || !b) throw new Error('Không tìm thấy mục cần gộp.');
    if (key_(b.TRANG_THAI) === key_('Ngừng hoạt động')) throw new Error('Mục giữ lại đang "Ngừng hoạt động".');
    var parent = input.sheet === 'DM_BO_PHAN' ? 'MA_PHONG_BAN' : input.sheet === 'DM_NHOM' ? 'MA_BO_PHAN' : '';
    if (parent && key_(a[parent]) !== key_(b[parent])) throw new Error('Hai mục thuộc hai ' + (parent === 'MA_PHONG_BAN' ? 'phòng ban' : 'bộ phận') + ' khác nhau; hãy chuyển về cùng một nơi trước khi gộp.');
    refs.forEach(function (ref) {
      var sheet = ss.getSheetByName(ref[0]); if (!sheet) return;
      var meta = headers_(sheet); if (!meta.columns[ref[1]]) return;
      var n = 0;
      readSheet_(ss, ref[0]).rows.forEach(function (row) {
        if (key_(row[ref[1]]) !== key_(from)) return;
        authWriteField_(sheet, meta, row.__row, ref[1], b[def.code], '@');
        if (ref[2] && meta.columns[ref[2]]) authWriteField_(sheet, meta, row.__row, ref[2], b[def.name], '@');
        n++;
      });
      if (n) moved[ref[0]] = n;
    });
    var meta = headers_(ss.getSheetByName(input.sheet)), sheetA = ss.getSheetByName(input.sheet), note = 'Đã gộp vào ' + b[def.code] + ' (' + b[def.name] + ') ngày ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy') + '.';
    authWriteField_(sheetA, meta, a.__row, 'TRANG_THAI', 'Ngừng hoạt động', '@');
    authWriteField_(sheetA, meta, a.__row, 'GHI_CHU', sheetText_(String(a.GHI_CHU ? a.GHI_CHU + ' ' : '') + note).slice(0, 500), '@');
    SpreadsheetApp.flush();
    writeSystemLog_(ss, auth, 'DANH_MUC', 'SUA', input.sheet + ':' + a[def.code] + '→' + b[def.code], { MA: a[def.code], TEN: a[def.name] }, { MA: b[def.code], TEN: b[def.name], CHUYEN: moved }, 'Gộp mục danh mục.');
  } finally {
    lock.releaseLock();
  }
  return { ok: true, moved: moved };
}

function requireMasterCode_(ss, sheetName, codeHeader, value, label) {
  var code = String(value == null ? '' : value).trim();
  if (!code) throw new Error('Vui lòng chọn ' + label + ' từ danh mục.');
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Không tìm thấy danh mục ' + sheetName + '.');
  var meta = headers_(sheet);
  if (!meta.columns[codeHeader]) throw new Error(sheetName + ' chưa có cột ' + codeHeader + '.');
  var lastRow = sheet.getLastRow();
  var values = lastRow > 1
    ? sheet.getRange(2, meta.columns[codeHeader], lastRow - 1, 1).getDisplayValues()
    : [];
  var found = values.some(function (row) { return key_(row[0]) === key_(code); });
  if (!found) throw new Error(label + ' đã chọn không tồn tại trong ' + sheetName + '.');
  return code;
}

function masterRowByCode_(ss, sheetName, codeHeader, value) {
  var wanted = key_(value);
  return readSheet_(ss, sheetName).rows.find(function (row) {
    return key_(row[codeHeader]) === wanted;
  }) || null;
}

function headersFromRow_(source) {
  var used = {};
  var columns = {};
  var headers = source.map(function (value, index) {
    var header = String(value || '').replace(/^\uFEFF/, '').trim().toUpperCase();
    if (!header || used[header]) return '';
    used[header] = true;
    columns[header] = index + 1;
    return header;
  });
  return { headers: headers, columns: columns };
}

function headers_(sheet) {
  var width = Math.max(1, sheet.getLastColumn());
  return headersFromRow_(sheet.getRange(1, 1, 1, width).getDisplayValues()[0]);
}

function ensureColumns_(sheet, requiredHeaders) {
  var existing = headers_(sheet).headers.filter(String);
  if (!existing.length) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    return requiredHeaders.slice();
  }
  var known = {};
  existing.forEach(function (header) { known[String(header).toUpperCase()] = true; });
  var missing = requiredHeaders.filter(function (header) { return !known[header]; });
  if (missing.length) sheet.getRange(1, sheet.getLastColumn() + 1, 1, missing.length).setValues([missing]);
  return existing.concat(missing);
}

function objectFromRow_(meta, row) {
  var result = {};
  meta.headers.forEach(function (header, index) {
    if (header) result[header] = row[index] || '';
  });
  return result;
}

function ensureWorkHistorySheet_(ss) {
  var sheet = ss.getSheetByName('LICH_SU_CONG_VIEC'), created = !sheet;
  if (created) sheet = ss.insertSheet('LICH_SU_CONG_VIEC');
  ensureColumns_(sheet, WORK_HISTORY_HEADERS);
  if (created) sheet.setFrozenRows(1);
  ensureWorkHistoryValidation_(sheet, created);
  return sheet;
}

/**
 * Danh sách chọn cho cột LOAI_BIEN_DONG. Trước đây chạy ở MỖI lần ghi lịch sử: đọc quy tắc của cả cột (~1.000 ô) rồi đặt lại → chậm vài giây.
 * Nay chỉ chạy đầy đủ khi danh sách loại biến động trong mã đổi; nếu sheet chỉ dài thêm thì áp cho phần dòng mới.
 */
function ensureWorkHistoryValidation_(sheet, created) {
  var store = PropertiesService.getScriptProperties(), maxRows = sheet.getMaxRows(), key = 'HISTORY_VALIDATION';
  var saved = {}; try { saved = JSON.parse(store.getProperty(key) || '{}') || {}; } catch (error) { saved = {}; }
  var signature = WORK_HISTORY_TYPES.join('|');
  if (!created && saved.signature === signature && saved.rows >= maxRows) return;
  var meta = headers_(sheet), column = meta.columns.LOAI_BIEN_DONG;
  if (!column || maxRows < 2) return;
  var allowed = (saved.signature === signature && saved.allowed) ? saved.allowed.slice() : WORK_HISTORY_TYPES.slice();
  if (!created && saved.signature === signature && saved.rows > 1) {
    // Chỉ dài thêm: áp đúng danh sách đã dùng cho phần dòng mới, không đọc lại cả cột.
    sheet.getRange(saved.rows + 1, column, maxRows - saved.rows, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(allowed, true).setAllowInvalid(false).build());
  } else {
    var range = sheet.getRange(2, column, maxRows - 1, 1);
    if (!created) range.getDataValidations().forEach(function (row) {
      var rule = row[0];
      if (rule && rule.getCriteriaType() === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
        (rule.getCriteriaValues()[0] || []).forEach(function (value) {
          if (allowed.indexOf(String(value)) === -1) allowed.push(String(value));
        });
      }
    });
    range.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(allowed, true).setAllowInvalid(false).build());
  }
  store.setProperty(key, JSON.stringify({ signature: signature, rows: maxRows, allowed: allowed }));
}

function ensureAttendanceSheet_(ss, name) {
  var headers = ATTENDANCE_SHEET_HEADERS[name];
  if (!headers) throw new Error('Không xác định được dữ liệu chấm công: ' + name + '.');
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  ensureColumns_(sheet, headers);
  sheet.setFrozenRows(1);
  return sheet;
}

function ensureFormSheet_(ss, name) {
  var definitions = {
    DM_BIEU_MAU: FORM_TEMPLATE_HEADERS,
    PHIEU_BIEU_MAU: FORM_REQUEST_HEADERS,
    DM_DIEU_KHOAN: CONTRACT_CLAUSE_HEADERS,
    DM_CONG_TY: COMPANY_INFO_HEADERS
  };
  if (!definitions[name]) throw new Error('Không xác định được bảng biểu mẫu: ' + name + '.');
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  ensureColumns_(sheet, definitions[name]);
  sheet.setFrozenRows(1);
  return sheet;
}

function formTemplateRecord_(seed) {
  var legal = formLegalProfile_(seed[0]);
  return {
    ID_BIEU_MAU: seed[0], MA_BIEU_MAU: seed[1], TEN_BIEU_MAU: seed[2], NHOM_BIEU_MAU: seed[3],
    MO_TA: seed[4], TRANG_THAI: 'Đang sử dụng', THU_TU: seed[5], NGAY_CAP_NHAT: new Date(),
    LOAI_MAU: legal.LOAI_MAU || 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: legal.PHAM_VI_SU_DUNG || seed[4],
    CAN_CU_PHAP_LY: legal.CAN_CU_PHAP_LY || '', MAU_CHUAN: legal.MAU_CHUAN || 'Không có mẫu bắt buộc chung', LINK_MAU_GOC: legal.LINK_MAU_GOC || '',
    PHAN_HE: FORM_TEMPLATE_MODULES[seed[0]] || ''
  };
}

/** Chuỗi người dùng nhập bắt đầu bằng = + - @ được ghi dạng chữ (dấu ' không hiển thị trên Sheet): chặn chèn công thức. */
function sheetText_(value) {
  return typeof value === 'string' && /^[=+@-]/.test(value) ? "'" + value : value;
}

function appendFormRecord_(sheet, meta, record) {
  var rowNumber = Math.max(2, sheet.getLastRow() + 1);
  sheet.getRange(rowNumber, 1, 1, meta.headers.length).setValues([meta.headers.map(function (header) {
    return header ? (record[header] == null ? '' : sheetText_(record[header])) : '';
  })]);
  return rowNumber;
}

/** Căn cứ pháp lý đã lưu trên Sheet được thay theo văn bản mới nhất (rà soát 10/2026); giống FORM_LEGAL_UPDATES trong Index.html. */
const LEGAL_UPDATES_ = [[/Luật An ninh mạng số 24\/2018\/QH14/g,"Luật An ninh mạng số 116/2025/QH15 (từ 01/07/2026)"],[/Nghị định 123\/2020\/NĐ-CP \(sửa đổi bởi Nghị định 70\/2025\/NĐ-CP\) về hóa đơn, chứng từ/g,"Nghị định 254/2026/NĐ-CP về hóa đơn, chứng từ điện tử (từ 01/07/2026, thay thế Nghị định 123/2020/NĐ-CP)"],[/Luật Thuế TNCN \(xác nhận thu nhập\)/g,"Luật Thuế thu nhập cá nhân số 109/2025/QH15; Nghị quyết 110/2025/UBTVQH15 (giảm trừ gia cảnh 15,5 triệu đồng/tháng, người phụ thuộc 6,2 triệu đồng/tháng)"],[/Luật Kế toán số 88\/2015\/QH13(?! \(sửa đổi)/g,"Luật Kế toán số 88/2015/QH13 (sửa đổi bởi Luật số 56/2024/QH15)"],[/Luật Sở hữu trí tuệ \(sửa đổi 2022\)/g,"Luật Sở hữu trí tuệ (sửa đổi 2022 và Luật số 131/2025/QH15)"],[/Luật Chuyển giao công nghệ 2017\./g,"Luật Chuyển giao công nghệ 2017 (sửa đổi bởi Luật số 115/2025/QH15)."],[/Luật Quảng cáo số 16\/2012\/QH13 \(sửa đổi 2025\)/g,"Luật Quảng cáo số 16/2012/QH13 (sửa đổi bởi Luật số 75/2025/QH15)"],[/Luật Thương mại số 36\/2005\/QH11 \(sửa đổi 2017, 2019\)/g,"Luật Thương mại số 36/2005/QH11 (sửa đổi 2017, 2019, 2025)"],[/Luật Thuế GTGT số 48\/2024\/QH15(?! \(sửa đổi)/g,"Luật Thuế GTGT số 48/2024/QH15 (sửa đổi 2025)"],[/Luật Doanh nghiệp số 59\/2020\/QH14 và Điều lệ/g,"Luật Doanh nghiệp số 59/2020/QH14 (sửa đổi bởi Luật số 76/2025/QH15) và Điều lệ"],[/Thông tư 10\/2020\/TT-BLĐTBXH; Nghị định 293\/2025\/NĐ-CP về lương tối thiểu từ 01\/01\/2026\./g,"Thông tư 10/2020/TT-BLĐTBXH; Nghị định 337/2025/NĐ-CP về hợp đồng lao động điện tử; Nghị định 293/2025/NĐ-CP về lương tối thiểu từ 01/01/2026."],[/bảo hiểm thất nghiệp theo Luật Bảo hiểm xã hội 2024 và quy định hiện hành\./g,"bảo hiểm thất nghiệp theo Luật Bảo hiểm xã hội 2024, Luật Việc làm 2025."],[/Thông tư 10\/2020\/TT-BLĐTBXH; Nghị định 293\/2025\/NĐ-CP\.$/g,"Thông tư 10/2020/TT-BLĐTBXH; Nghị định 337/2025/NĐ-CP (hợp đồng lao động điện tử); Nghị định 293/2025/NĐ-CP."]];
function legalUpdate_(text) {
  return LEGAL_UPDATES_.reduce(function (value, item) { return value.replace(item[0], item[1]); }, String(text == null ? '' : text));
}

function ensureDefaultFormTemplates_(ss) {
  var sheet = ensureFormSheet_(ss, 'DM_BIEU_MAU'), meta = headers_(sheet), existing = readSheet_(ss, 'DM_BIEU_MAU').rows, added = 0, updated = 0, pending = [];
  var known = {};
  existing.forEach(function (row, index) { known[key_(row.ID_BIEU_MAU)] = index; if (row.MA_BIEU_MAU) known['ma:' + key_(row.MA_BIEU_MAU)] = index; });
  FORM_TEMPLATE_RETIRED.forEach(function (id) {
    var index = known[key_(id)];
    if (index === undefined || !meta.columns.TRANG_THAI || key_(existing[index].TRANG_THAI) === key_('Ngừng sử dụng')) return;
    sheet.getRange(index + 2, meta.columns.TRANG_THAI).setValue('Ngừng sử dụng');
    existing[index].TRANG_THAI = 'Ngừng sử dụng';
    updated++;
  });
  FORM_TEMPLATE_SEEDS.forEach(function (seed) {
    var existingIndex = known[key_(seed[0])] !== undefined ? known[key_(seed[0])] : known['ma:' + key_(seed[1])] !== undefined ? known['ma:' + key_(seed[1])] : -1;
    if (existingIndex !== -1) {
      var legal = formLegalProfile_(seed[0]), placeholders = { LOAI_MAU: 'Nội bộ doanh nghiệp', PHAM_VI_SU_DUNG: seed[4] };
      ['LOAI_MAU', 'PHAM_VI_SU_DUNG', 'CAN_CU_PHAP_LY', 'MAU_CHUAN', 'LINK_MAU_GOC'].forEach(function (field) {
        var current = String(existing[existingIndex][field] || '').trim();
        if (meta.columns[field] && legal[field] && current !== legal[field] && (!current || (FORM_TEMPLATE_BASES[seed[0]] && current === placeholders[field]))) {
          sheet.getRange(existingIndex + 2, meta.columns[field]).setValue(legal[field]);
          existing[existingIndex][field] = legal[field];
          updated++;
        }
      });
      var basis = String(existing[existingIndex].CAN_CU_PHAP_LY || ''), refreshed = legalUpdate_(basis);
      if (meta.columns.CAN_CU_PHAP_LY && basis && refreshed !== basis) {
        sheet.getRange(existingIndex + 2, meta.columns.CAN_CU_PHAP_LY).setValue(refreshed);
        existing[existingIndex].CAN_CU_PHAP_LY = refreshed;
        updated++;
      }
      if (meta.columns.PHAN_HE && FORM_TEMPLATE_MODULES[seed[0]] && !String(existing[existingIndex].PHAN_HE || '').trim()) {
        sheet.getRange(existingIndex + 2, meta.columns.PHAN_HE).setValue(FORM_TEMPLATE_MODULES[seed[0]]);
        existing[existingIndex].PHAN_HE = FORM_TEMPLATE_MODULES[seed[0]];
        updated++;
      }
      return;
    }
    var formRecord = formTemplateRecord_(seed);
    pending.push(meta.headers.map(function (header) { return header ? (formRecord[header] == null ? '' : formRecord[header]) : ''; }));
    known[key_(seed[0])] = existing.length;
    existing.push(formRecord);
    added++;
  });
  // Ghi một lần cho hàng trăm mẫu mới thay vì từng dòng.
  if (pending.length) sheet.getRange(Math.max(2, sheet.getLastRow() + 1), 1, pending.length, meta.headers.length).setValues(pending);
  if (added) {
    ['ID_BIEU_MAU', 'MA_BIEU_MAU'].forEach(function (field) {
      if (meta.columns[field]) sheet.getRange(2, meta.columns[field], Math.max(1, sheet.getLastRow() - 1), 1).setNumberFormat('@');
    });
  }
  return { sheet: sheet, added: added, updated: updated };
}

function ensureCompanyInfo_(ss) {
  var sheet = ensureFormSheet_(ss, 'DM_CONG_TY'), meta = headers_(sheet), known = {}, pending = [];
  readSheet_(ss, 'DM_CONG_TY').rows.forEach(function (row) { known[key_(row.KHOA)] = true; });
  var keyCol = meta.headers.indexOf('KHOA'), valueCol = meta.headers.indexOf('GIA_TRI');
  if (keyCol >= 0 && valueCol >= 0 && sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, meta.headers.length).getDisplayValues().forEach(function (values, index) {
    if (key_(values[keyCol]) === key_('DIA_CHI_NGAN') && String(values[valueCol]).trim() === '152-158 Hàm Nghi, P. Thanh Khê, TP. Đà Nẵng') sheet.getRange(index + 2, valueCol + 1).setValue('152-158 Hàm Nghi, TP. Đà Nẵng');
  });
  COMPANY_INFO_SEEDS.forEach(function (seed) {
    if (known[key_(seed[0])]) return;
    var record = { KHOA: seed[0], GIA_TRI: seed[1], MO_TA: seed[2] };
    pending.push(meta.headers.map(function (header) { return header ? (record[header] == null ? '' : record[header]) : ''; }));
  });
  if (pending.length) {
    var start = Math.max(2, sheet.getLastRow() + 1);
    sheet.getRange(start, 1, pending.length, meta.headers.length).setNumberFormat('@').setValues(pending);
  }
  return pending.length;
}

function ensureContractClauses_(ss) {
  var sheet = ensureFormSheet_(ss, 'DM_DIEU_KHOAN'), meta = headers_(sheet), known = {}, pending = [], now = new Date();
  readSheet_(ss, 'DM_DIEU_KHOAN').rows.forEach(function (row) {
    known[key_(row.ID_DIEU_KHOAN)] = true;
    var text = String(row.NOI_DUNG || ''), refreshed = legalUpdate_(text);
    if (meta.columns.NOI_DUNG && text && refreshed !== text) {
      sheet.getRange(row.__row, meta.columns.NOI_DUNG).setValue(refreshed);
      if (meta.columns.NGAY_CAP_NHAT) sheet.getRange(row.__row, meta.columns.NGAY_CAP_NHAT).setValue(now);
    }
  });
  CONTRACT_CLAUSE_SEEDS.forEach(function (seed) {
    if (known[key_(seed[0])]) return;
    var record = { ID_DIEU_KHOAN: seed[0], MA_MAU: seed[1], LOAI: seed[2], THU_TU: seed[3], TIEU_DE: seed[4], NOI_DUNG: seed[5], TRANG_THAI: 'Đang sử dụng', NGAY_CAP_NHAT: now };
    pending.push(meta.headers.map(function (header) { return header ? (record[header] == null ? '' : record[header]) : ''; }));
  });
  if (pending.length) sheet.getRange(Math.max(2, sheet.getLastRow() + 1), 1, pending.length, meta.headers.length).setValues(pending);
  return pending.length;
}

/** Dấu phiên bản danh mục biểu mẫu: chỉ rà soát/bổ sung bốn bảng biểu mẫu khi mã nguồn đổi (mẫu, căn cứ, điều khoản, cột) hoặc thiếu sheet; các lần mở sau chỉ đọc dữ liệu. */
const FORM_CATALOG_REV_ = 'R73-perf-1';
var formCatalogSignatureCache_ = '';
function formCatalogSignature_() {
  if (formCatalogSignatureCache_) return formCatalogSignatureCache_;
  var text = JSON.stringify([FORM_CATALOG_REV_, FORM_TEMPLATE_SEEDS, FORM_TEMPLATE_RETIRED, FORM_TEMPLATE_BASES, FORM_TEMPLATE_MODULES, FORM_TEMPLATE_LEGAL_PROFILES,
    LEGAL_UPDATES_.map(function (item) { return [String(item[0]), item[1]]; }), CONTRACT_CLAUSE_SEEDS, COMPANY_INFO_SEEDS,
    FORM_TEMPLATE_HEADERS, FORM_REQUEST_HEADERS, CONTRACT_CLAUSE_HEADERS, COMPANY_INFO_HEADERS]);
  var hash = 5381;
  for (var i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  formCatalogSignatureCache_ = FORM_CATALOG_REV_ + ':' + text.length + ':' + (hash >>> 0).toString(36);
  return formCatalogSignatureCache_;
}

function ensureFormCatalog_(ss, force) {
  var store = PropertiesService.getScriptProperties(), signature = formCatalogSignature_();
  if (!force && store.getProperty('FORM_CATALOG_SCHEMA') === signature && ['DM_BIEU_MAU', 'PHIEU_BIEU_MAU', 'DM_DIEU_KHOAN', 'DM_CONG_TY'].every(function (name) { return ss.getSheetByName(name); })) return null;
  var result = ensureDefaultFormTemplates_(ss);
  ensureFormSheet_(ss, 'PHIEU_BIEU_MAU');
  ensureContractClauses_(ss);
  ensureCompanyInfo_(ss);
  store.setProperty('FORM_CATALOG_SCHEMA', signature);
  sheetCacheReset_();
  return result;
}

/**
 * Lưu đệm phía máy chủ (CacheService) cho các danh mục biểu mẫu ít thay đổi và không chứa dữ liệu cá nhân.
 * Mỗi bảng được chia khúc (giới hạn 100 KB/khóa) và đọc lại bằng một lệnh getAll.
 * Bộ đệm tự hết hạn sau 10 phút (để nhận phần sửa tay trên Sheet), được làm mới khi danh mục được rà soát,
 * hoặc khi người dùng bấm “Làm mới”. Không lưu đệm danh sách nhân viên, phiếu đã lập hay dữ liệu tuyển dụng.
 */
const SHEET_CACHE_NAMES_ = ['DM_BIEU_MAU', 'DM_DIEU_KHOAN', 'DM_CONG_TY'];
const SHEET_CACHE_TTL_ = 600;
const SHEET_CACHE_CHUNK_ = 30000;
const SHEET_CACHE_MAX_CHUNKS_ = 16;
function sheetCacheVersion_() {
  return PropertiesService.getScriptProperties().getProperty('SHEET_CACHE_VER') || '0';
}
function sheetCacheReset_() {
  PropertiesService.getScriptProperties().setProperty('SHEET_CACHE_VER', String(Date.now()));
}
function sheetCacheKey_(version, name, part) {
  return 'sc:' + version + ':' + name + ':' + part;
}
/** Đọc các bảng được phép lưu đệm: lấy từ bộ đệm nếu đủ khúc, thiếu thì đọc Sheet rồi ghi lại bộ đệm. */
function readSheetsCached_(ss, names, fresh) {
  var result = {}, cache = null, version = '';
  try { cache = CacheService.getScriptCache(); version = sheetCacheVersion_(); } catch (error) { cache = null; }
  if (cache && !fresh) {
    var keys = [];
    names.forEach(function (name) {
      keys.push(sheetCacheKey_(version, name, 'n'));
      for (var i = 0; i < SHEET_CACHE_MAX_CHUNKS_; i++) keys.push(sheetCacheKey_(version, name, i));
    });
    var hit = {};
    try { hit = cache.getAll(keys) || {}; } catch (error) { hit = {}; }
    names.forEach(function (name) {
      var count = Number(hit[sheetCacheKey_(version, name, 'n')] || 0), parts = [];
      if (!count) return;
      for (var i = 0; i < count; i++) {
        var part = hit[sheetCacheKey_(version, name, i)];
        if (part == null) return;
        parts.push(part);
      }
      try { result[name] = JSON.parse(parts.join('')); } catch (error) { delete result[name]; }
    });
  }
  names.forEach(function (name) {
    if (result[name]) return;
    result[name] = readSheet_(ss, name);
    if (!cache || result[name].missing) return;
    var text = JSON.stringify(result[name]), values = {}, count = Math.ceil(text.length / SHEET_CACHE_CHUNK_);
    if (count > SHEET_CACHE_MAX_CHUNKS_) return;
    for (var i = 0; i < count; i++) values[sheetCacheKey_(version, name, i)] = text.slice(i * SHEET_CACHE_CHUNK_, (i + 1) * SHEET_CACHE_CHUNK_);
    values[sheetCacheKey_(version, name, 'n')] = String(count);
    try { cache.putAll(values, SHEET_CACHE_TTL_); } catch (error) {}
  });
  return result;
}

/** Chạy một lần để tạo danh mục biểu mẫu dùng chung và bảng lưu phiếu. */
function setupFormCatalog() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), result = ensureFormCatalog_(ss, true), templateSheet = result.sheet;
  var requestSheet = ensureFormSheet_(ss, 'PHIEU_BIEU_MAU'), added = result.added;
  SpreadsheetApp.flush();
  return { success: true, added: added, updated: result.updated || 0, templates: Math.max(0, templateSheet.getLastRow() - 1), requests: Math.max(0, requestSheet.getLastRow() - 1), message: 'Đã sẵn sàng DM_BIEU_MAU và PHIEU_BIEU_MAU cùng căn cứ biểu mẫu.' };
}

function formTemplateById_(ss, value) {
  var wanted = key_(value), sheet = ss.getSheetByName('DM_BIEU_MAU');
  if (!wanted || !sheet) return null;
  // Tìm đúng ô mã mẫu rồi đọc một dòng, thay vì đọc cả danh mục vài trăm mẫu.
  try {
    var meta = headers_(sheet), columns = [meta.columns.ID_BIEU_MAU, meta.columns.MA_BIEU_MAU];
    var hits = sheet.createTextFinder(String(value).trim()).matchEntireCell(true).findAll();
    for (var i = 0; i < hits.length; i++) {
      var rowNumber = hits[i].getRow();
      if (rowNumber < 2 || columns.indexOf(hits[i].getColumn()) === -1) continue;
      var values = sheet.getRange(rowNumber, 1, 1, meta.headers.length).getDisplayValues()[0], item = {};
      meta.headers.forEach(function (header, index) { if (header) item[header] = values[index] || ''; });
      if (key_(item.ID_BIEU_MAU) === wanted || key_(item.MA_BIEU_MAU) === wanted) {
        Object.defineProperty(item, '__row', { value: rowNumber, enumerable: false });
        return item;
      }
    }
  } catch (error) {}
  return readSheet_(ss, 'DM_BIEU_MAU').rows.find(function (row) {
    return key_(row.ID_BIEU_MAU) === wanted || key_(row.MA_BIEU_MAU) === wanted;
  }) || null;
}

function saveFormRequest(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'BIEU_MAU', 'THEM'), ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureFormCatalog_(ss);
  var template = formTemplateById_(ss, input.ID_BIEU_MAU);
  if (!template) throw new Error('Biểu mẫu đã chọn không tồn tại trong DM_BIEU_MAU.');
  var employeeCode = String(input.MA_NHAN_VIEN || '').trim(), employee = null;
  // Chỉ lập phiếu cho nhân viên trong phạm vi dữ liệu của mình (hoặc phiếu không gắn nhân viên).
  if (employeeCode && !scopeChecker_(ss, auth).canSee(employeeCode)) throw new Error(authScope_(auth) === 'self' ? 'Tài khoản chỉ được lập phiếu cho chính mình.' : 'Nhân viên này ngoài phạm vi dữ liệu của tài khoản.');
  if (employeeCode) {
    employee = masterRowByCode_(ss, 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', employeeCode);
    if (!employee) throw new Error('Không tìm thấy nhân viên liên quan.');
  }
  var formDataJson = String(input.DU_LIEU_MAU_JSON || '').trim(), detail = {};
  if (formDataJson.length > 45000) throw new Error('Nội dung mẫu vượt quá giới hạn lưu trữ của một ô Google Sheets.');
  if (formDataJson) {
    try { detail = JSON.parse(formDataJson) || {}; } catch (error) { throw new Error('Dữ liệu chi tiết biểu mẫu không hợp lệ.'); }
  }
  var freeHtml = String(input.FREE_HTML || '');
  if (freeHtml && (freeHtml.length > 1500000 || !detail.free)) throw new Error('Văn bản soạn tự do không hợp lệ hoặc quá lớn.');
  if (freeHtml) formFreeHtmlCheck_(freeHtml);
  var shared = formSharedFields_(detail.fields || {});
  var sheet = ss.getSheetByName('PHIEU_BIEU_MAU') || ensureFormSheet_(ss, 'PHIEU_BIEU_MAU'), meta = headers_(sheet), now = new Date(), formDate = input.NGAY_LAP ? parseAttendanceDate_(input.NGAY_LAP, 'Ngày lập') : now;
  var record = {
    ID_PHIEU: 'PH_' + Utilities.getUuid(), ID_BIEU_MAU: template.ID_BIEU_MAU || template.MA_BIEU_MAU || '',
    TEN_BIEU_MAU: template.TEN_BIEU_MAU || '', MA_NHAN_VIEN: employeeCode, HO_VA_TEN: employee && employee.HO_VA_TEN || '',
    NGAY_LAP: formDate, TIEU_DE: String(input.TIEU_DE || '').trim() || template.TEN_BIEU_MAU || '',
    NOI_DUNG: String(input.NOI_DUNG || '').trim().slice(0, 2000), TRANG_THAI: 'Đã lập', NGUOI_TAO: auth.username || auth.email || 'Hệ thống',
    NGAY_TAO: now, NGUOI_DUYET: '', NGAY_DUYET: '', GHI_CHU: String(input.GHI_CHU || '').trim(), DU_LIEU_MAU_JSON: formDataJson
  };
  Object.keys(shared).forEach(function (field) { record[field] = shared[field]; });
  record.LICH_SU = JSON.stringify([formHistoryEntry_(auth, 'Tạo phiếu', 'Lưu nháp')]);
  if (freeHtml) {
    // Văn bản soạn tự do dài quá một ô Sheets: cất bản đầy đủ lên Drive, ô chỉ giữ mã tệp.
    var folder = formDriveFolder_(FORM_TEMPLATE_MODULES[record.ID_BIEU_MAU] || template.PHAN_HE);
    var file = folder.createFile(Utilities.newBlob(freeHtml, 'text/html', record.ID_PHIEU + ' - soan tu do.html'));
    delete detail.free.drive;
    detail.free.file = file.getId();
    record.DU_LIEU_MAU_JSON = JSON.stringify(detail);
  }
  // Ghi dòng mới trong khóa: hai người lưu cùng lúc không ghi đè cùng một dòng.
  var lock = LockService.getScriptLock(), rowNumber;
  lock.waitLock(15000);
  try { rowNumber = appendFormRecord_(sheet, meta, record); } finally { lock.releaseLock(); }
  // Gộp định dạng theo nhóm ô (một lệnh mỗi nhóm) thay vì từng ô.
  var a1 = function (fields, when) {
    return fields.filter(function (field) { return meta.columns[field] && (!when || record[field]); }).map(function (field) { return columnLetter_(meta.columns[field]) + rowNumber; });
  };
  [[a1(['ID_PHIEU', 'ID_BIEU_MAU', 'MA_NHAN_VIEN', 'SO_VAN_BAN', 'PHONG_BAN']), '@'], [a1(['NGAY_LAP', 'NGAY_TAO']), 'dd/MM/yyyy HH:mm'], [a1(['NGAY_HIEU_LUC', 'NGAY_HET_HAN'], true), 'dd/MM/yyyy']].forEach(function (group) {
    if (group[0].length) sheet.getRangeList(group[0]).setNumberFormat(group[1]);
  });
  writeSystemLog_(ss, auth, 'BIEU_MAU', 'THEM', record.ID_PHIEU, null, formLogSlim_(record), 'Tạo phiếu biểu mẫu.');
  // Trả về dòng vừa lưu (đúng định dạng hiển thị) để trình duyệt chèn vào danh sách, không phải tải lại cả bảng.
  var saved = null;
  try {
    var values = sheet.getRange(rowNumber, 1, 1, meta.headers.length).getDisplayValues()[0];
    saved = {};
    meta.headers.forEach(function (header, index) { if (header) saved[header] = values[index] || ''; });
    if (!formRowVisible_(auth, saved)) saved = null;
  } catch (error) { saved = null; }
  return { success: true, id: record.ID_PHIEU, row: saved };
}

function columnLetter_(column) {
  var text = '';
  for (var n = column; n > 0; n = Math.floor((n - 1) / 26)) text = String.fromCharCode(65 + (n - 1) % 26) + text;
  return text;
}

/** Phiếu xem được: Toàn công ty – mọi phiếu; còn lại – phiếu mình lập hoặc đứng tên nhân viên trong phạm vi. */
function formRowVisible_(auth, row, check) {
  if (!row || authScope_(auth) === 'all') return true;
  if (key_(row.NGUOI_TAO) && key_(row.NGUOI_TAO) === key_(auth.username)) return true;
  return !!String(row.MA_NHAN_VIEN || '').trim() && (check || scopeChecker_(null, auth)).canSee(row.MA_NHAN_VIEN);
}

/** Người lập phiếu (hoặc Quản trị) mới được thao tác trên phiếu: hủy, trình, lưu PDF. */
function formIsOwner_(auth, row) {
  return authIsAdmin_(auth) || (!!key_(row && row.NGUOI_TAO) && (key_(row.NGUOI_TAO) === key_(auth.username) || key_(row.NGUOI_TAO) === key_(auth.email)));
}

/**
 * Kiểm tra lại văn bản soạn tự do ở máy chủ (trình duyệt đã lọc; đây là lớp chặn thứ hai):
 * từ chối thẻ/thuộc tính có thể chạy mã thay vì cố "làm sạch" bằng biểu thức chính quy.
 */
function formFreeHtmlCheck_(html) {
  // Bảng tính tự do được gửi dạng JSON (giao diện escape khi hiển thị), không phải HTML.
  if (/^\s*\{/.test(String(html))) { try { JSON.parse(html); return; } catch (error) {} }
  var tags = String(html).match(/<[^>]*>/g) || [], bad = '';
  tags.some(function (tag) {
    if (/^<\s*\/?\s*(script|style|iframe|frame|object|embed|svg|math|link|meta|base|form|input|button|textarea|select|option|template|noscript|canvas|video|audio|source|img|image|picture|a|area|map|applet|xml)\b/i.test(tag)) bad = tag;
    else if (/\son[a-z]+\s*=|\s(src|href|srcdoc|action|formaction|xlink:href|background)\s*=|(javascript|vbscript)\s*:|expression\s*\(|url\s*\(|@import/i.test(tag)) bad = tag;
    return !!bad;
  });
  if (bad) throw new Error('Văn bản soạn tự do chứa nội dung không được phép: ' + bad.slice(0, 60));
}

/** Đọc bản đầy đủ của văn bản soạn tự do đã cất trên Drive (khi quá dài để nằm trong ô Sheets). */
function getFormFreeHtml(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'BIEU_MAU', 'XEM'), id = String(input.ID_PHIEU || '').trim();
  if (!id) throw new Error('Thiếu phiếu biểu mẫu.');
  if (!authCanSheet_(auth, 'PHIEU_BIEU_MAU')) throw new Error('Tài khoản không có quyền xem phiếu biểu mẫu.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), row = formRequestFind_(ss, id).data;
  if (!formRowVisible_(auth, row)) throw new Error('Tài khoản không có quyền xem phiếu này.');
  var detail = {};
  try { detail = JSON.parse(String(row.DU_LIEU_MAU_JSON || '{}')) || {}; } catch (error) { detail = {}; }
  var fileId = detail.free && detail.free.file;
  if (!fileId) throw new Error('Phiếu này không có văn bản soạn tự do lưu trên Drive.');
  return { success: true, html: DriveApp.getFileById(String(fileId)).getBlob().getDataAsString('UTF-8') };
}

/** Tách bộ trường quản lý dùng chung từ dữ liệu biểu mẫu để lọc, nhắc hạn và báo cáo trên Sheet. */
function formSharedFields_(fields) {
  var text = function (key) { var value = fields[key]; if (value && typeof value === 'object') value = value.label || value.value; return String(value == null ? '' : value).trim(); };
  var date = function (key) { var match = text(key).match(/^(\d{4})-(\d{2})-(\d{2})$/); return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : ''; };
  var amount = Number(text('amount').replace(/[^\d.-]/g, ''));
  return {
    SO_VAN_BAN: text('docNumber'), LOAI_VAN_BAN: text('docType'), PHONG_BAN: text('department'), DOI_TAC: text('partner'),
    NGAY_HIEU_LUC: date('effectiveDate'), NGAY_HET_HAN: date('expiryDate'), GIA_TRI: text('amount') && isFinite(amount) ? amount : '',
    MUC_BAO_MAT: text('confidentiality'), LINK_FILE: text('attachment')
  };
}

/** Nhật ký hệ thống chỉ giữ thông tin quản lý; dữ liệu chi tiết đã nằm trong PHIEU_BIEU_MAU. */
function formLogSlim_(row) {
  if (!row) return row;
  var slim = {};
  Object.keys(row).forEach(function (field) { if (field !== 'DU_LIEU_MAU_JSON' && field !== 'LICH_SU') slim[field] = row[field]; });
  if (slim.NOI_DUNG) slim.NOI_DUNG = String(slim.NOI_DUNG).slice(0, 200);
  return slim;
}

function formHistoryEntry_(auth, action, note) {
  return { t: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'), u: auth && (auth.username || auth.email) || 'Hệ thống', a: action, n: note || '' };
}

function formRequestFind_(ss, id) {
  var sheet = ensureFormSheet_(ss, 'PHIEU_BIEU_MAU'), meta = headers_(sheet);
  var values = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, meta.headers.length).getDisplayValues() : [];
  var index = values.findIndex(function (row) { return key_(row[meta.columns.ID_PHIEU - 1]) === key_(id); });
  if (index === -1) throw new Error('Không tìm thấy phiếu biểu mẫu.');
  return { sheet: sheet, meta: meta, rowNumber: index + 2, data: objectFromRow_(meta, values[index]) };
}

function formHistoryWrite_(found, entry) {
  if (!found.meta.columns.LICH_SU) return;
  var list = [];
  try { list = JSON.parse(String(found.data.LICH_SU || '[]')) || []; } catch (error) { list = []; }
  list.push(entry);
  found.sheet.getRange(found.rowNumber, found.meta.columns.LICH_SU).setValue(JSON.stringify(list.slice(-60)));
}

/** Email: người tạo phiếu và/hoặc các tài khoản có quyền duyệt BIEU_MAU. Lỗi gửi mail không chặn nghiệp vụ. */
function formNotifyEmails_(ss, options) {
  var emails = [];
  authAccountRows_(ss).forEach(function (item) {
    var row = item.data, email = String(row.EMAIL || '').trim();
    if (!email || key_(row.TRANG_THAI) === key_('Ngừng hoạt động')) return;
    if (options.usernames && options.usernames.some(function (name) { return key_(name) === key_(row.TEN_DANG_NHAP) || key_(name) === key_(email); })) emails.push(email);
    else if (options.approvers && (key_(row.MA_VAI_TRO) === 'role-admin' || authCan_(ss, row.MA_VAI_TRO, 'BIEU_MAU', 'DUYET'))) emails.push(email);
  });
  return emails.filter(function (email, index) { return emails.indexOf(email) === index; });
}

function formSendMail_(emails, subject, body) {
  if (!emails.length) return 0;
  try { MailApp.sendEmail({ to: emails.join(','), subject: subject, body: body }); return emails.length; } catch (error) { return 0; }
}

/**
 * Quy trình phiếu: Nháp → Chờ duyệt (trình duyệt) → Đã duyệt / Từ chối; Nháp/Chờ duyệt/Từ chối → Đã hủy.
 * Trình duyệt và hủy cần quyền THEM; duyệt và từ chối cần quyền DUYET.
 */
/** Ảnh nhân viên dạng data URL để vẽ thiệp sinh nhật (tránh lỗi CORS của ảnh Drive). */
function getEmployeePhotoData(input) {
  input = input || {};
  var auth = requireAuth_(input._sessionToken);
  try {
    var id = driveFileId_(input.id);
    if (!id) return '';
    // Chỉ trả ảnh đang là ảnh đại diện của một nhân viên mà tài khoản được xem (không đọc tệp Drive bất kỳ theo mã).
    if (!authCanSheet_(auth, 'DM_NHAN_VIEN')) return '';
    var owner = readSheet_(SpreadsheetApp.openById(SPREADSHEET_ID), 'DM_NHAN_VIEN').rows.find(function (row) { return driveFileIdSafe_(row.ANH_DAI_DIEN) === id; });
    if (!owner || !scopeChecker_(null, auth).canSee(owner.MA_NHAN_VIEN)) return '';
    var file = DriveApp.getFileById(id), mimeType = String(file.getMimeType() || '');
    if (!/^image\//i.test(mimeType)) return '';
    var blob = file.getSize() > 1500000 ? file.getThumbnail() : file.getBlob();
    if (!blob) return '';
    return 'data:' + (blob.getContentType() || mimeType) + ';base64,' + Utilities.base64Encode(blob.getBytes());
  } catch (error) {
    return '';
  }
}

function updateFormRequestStatus(input) {
  input = input || {};
  var id = String(input.ID_PHIEU || '').trim(), status = String(input.TRANG_THAI || '').trim(), reason = String(input.LY_DO || '').trim();
  var rules = {
    'Chờ duyệt': { action: 'THEM', from: ['Nháp', 'Từ chối'], label: 'Trình duyệt' },
    'Đã duyệt': { action: 'DUYET', from: ['Nháp', 'Chờ duyệt'], label: 'Duyệt / ký' },
    'Từ chối': { action: 'DUYET', from: ['Nháp', 'Chờ duyệt'], label: 'Từ chối' },
    'Đã hủy': { action: 'THEM', from: ['Nháp', 'Chờ duyệt', 'Từ chối'], label: 'Hủy phiếu' }
  }, rule = rules[status];
  if (!id) throw new Error('Thiếu phiếu biểu mẫu cần xử lý.');
  if (!rule) throw new Error('Trạng thái phiếu không hợp lệ.');
  var auth = requirePermission_(input._sessionToken, 'BIEU_MAU', rule.action), ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
  var found = formRequestFind_(ss, id);
  // Trình/hủy: chỉ người lập (hoặc Quản trị). Duyệt/từ chối: không tự duyệt phiếu của mình (trừ Quản trị).
  if (rule.action === 'THEM' && !formIsOwner_(auth, found.data)) throw new Error('Chỉ người lập phiếu được ' + rule.label.toLowerCase() + '.');
  if (rule.action === 'DUYET' && !authIsAdmin_(auth) && formIsOwner_(auth, found.data)) throw new Error('Không được tự duyệt phiếu do mình lập.');
  if (rule.action === 'DUYET' && !formRowVisible_(auth, found.data)) throw new Error('Phiếu ngoài phạm vi dữ liệu của tài khoản.');
  var current = String(found.data.TRANG_THAI || 'Nháp').trim() || 'Nháp';
  if (rule.from.map(key_).indexOf(key_(current)) === -1) throw new Error('Phiếu đang ở trạng thái "' + current + '", không thể chuyển sang "' + status + '".');
  var sheet = found.sheet, meta = found.meta, rowNumber = found.rowNumber, before = found.data, now = new Date();
  if (meta.columns.TRANG_THAI) sheet.getRange(rowNumber, meta.columns.TRANG_THAI).setValue(status);
  if (rule.action === 'DUYET') {
    if (meta.columns.NGUOI_DUYET) sheet.getRange(rowNumber, meta.columns.NGUOI_DUYET).setValue(auth.username || auth.email || 'Hệ thống');
    if (meta.columns.NGAY_DUYET) sheet.getRange(rowNumber, meta.columns.NGAY_DUYET).setValue(now).setNumberFormat('dd/MM/yyyy HH:mm');
  }
  if (meta.columns.GHI_CHU && Object.prototype.hasOwnProperty.call(input, 'GHI_CHU')) sheet.getRange(rowNumber, meta.columns.GHI_CHU).setValue(sheetText_(String(input.GHI_CHU || '').trim()));
  formHistoryWrite_(found, formHistoryEntry_(auth, rule.label, reason));
  var after = objectFromRow_(meta, sheet.getRange(rowNumber, 1, 1, meta.headers.length).getDisplayValues()[0]);
  } finally {
    lock.releaseLock();
  }
  writeSystemLog_(ss, auth, 'BIEU_MAU', rule.action, id, formLogSlim_(before), formLogSlim_(after), rule.label + (reason ? ': ' + reason : '') + '.');
  var title = (before.TIEU_DE || before.TEN_BIEU_MAU || 'Phiếu biểu mẫu') + (before.SO_VAN_BAN ? ' (' + before.SO_VAN_BAN + ')' : ''), sent = 0;
  if (status === 'Chờ duyệt') sent = formSendMail_(formNotifyEmails_(ss, { approvers: true }), '[PHI LONG HR] Phiếu chờ duyệt: ' + title, (auth.displayName || auth.username || 'Người dùng') + ' đã trình duyệt phiếu "' + title + '".\nVui lòng mở PHI LONG HR > Biểu mẫu để xem và duyệt.');
  if (status === 'Đã duyệt' || status === 'Từ chối') sent = formSendMail_(formNotifyEmails_(ss, { usernames: [before.NGUOI_TAO] }), '[PHI LONG HR] Phiếu ' + status.toLowerCase() + ': ' + title, 'Phiếu "' + title + '" đã được ' + status.toLowerCase() + ' bởi ' + (auth.displayName || auth.username || '') + '.' + (reason ? '\nLý do: ' + reason : ''));
  return { success: true, notified: sent };
}

function formDriveFolder_(moduleName) {
  var store = PropertiesService.getScriptProperties(), rootId = store.getProperty('FORM_DRIVE_FOLDER_ID'), root = null;
  if (rootId) { try { root = DriveApp.getFolderById(rootId); } catch (error) { root = null; } }
  if (!root) { root = DriveApp.createFolder(FORM_DRIVE_FOLDER_NAME); store.setProperty('FORM_DRIVE_FOLDER_ID', root.getId()); }
  var name = String(moduleName || 'Khác').trim() || 'Khác', folders = root.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : root.createFolder(name);
}

/** Ký → PDF → lưu Drive: chỉ cho phiếu đã duyệt; HTML do trình duyệt dựng từ đúng mẫu in. */
function saveFormPdf(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'BIEU_MAU', 'THEM'), id = String(input.ID_PHIEU || '').trim(), html = String(input.HTML || ''), pdfData = String(input.PDF || '');
  if (!id) throw new Error('Thiếu phiếu biểu mẫu cần lưu PDF.');
  // Ưu tiên PDF dựng sẵn trên trình duyệt (giống nút Xuất PDF); HTML chỉ còn cho bản ứng dụng cũ.
  if (pdfData && pdfData.length > 40000000) throw new Error('Tệp PDF quá lớn để lưu.');
  if (!pdfData && (!html || html.length > 2000000)) throw new Error('Nội dung in không hợp lệ hoặc quá lớn.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), found = formRequestFind_(ss, id), row = found.data;
  if (!formIsOwner_(auth, row) && !(authCan_(ss, auth.roleCode, 'BIEU_MAU', 'DUYET') && formRowVisible_(auth, row))) throw new Error('Chỉ người lập phiếu hoặc người có quyền duyệt được lưu PDF cho phiếu này.');
  // Phiếu dùng cho cá nhân từng tài khoản, không qua duyệt: lưu PDF được ngay, trừ phiếu đã hủy.
  if (key_(row.TRANG_THAI) === key_('Đã hủy')) throw new Error('Phiếu đã hủy, không lưu PDF.');
  var template = formTemplateById_(ss, row.ID_BIEU_MAU) || {}, folder = formDriveFolder_(template.PHAN_HE || FORM_TEMPLATE_MODULES[row.ID_BIEU_MAU]);
  var name = [row.SO_VAN_BAN, row.TIEU_DE || row.TEN_BIEU_MAU, row.NGAY_LAP].filter(function (part) { return String(part || '').trim(); }).join(' - ').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 150) || id;
  var pdf;
  if (pdfData) {
    var bytes = Utilities.base64Decode(pdfData);
    if (bytes.length < 5 || bytes[0] !== 37 || bytes[1] !== 80 || bytes[2] !== 68 || bytes[3] !== 70) throw new Error('Tệp gửi lên không phải PDF.');
    pdf = Utilities.newBlob(bytes, 'application/pdf', name + '.pdf');
  } else {
    pdf = Utilities.newBlob(html, 'text/html', name + '.html').getAs('application/pdf').setName(name + '.pdf');
  }
  var file = folder.createFile(pdf), now = new Date();
  if (found.meta.columns.LINK_PDF) found.sheet.getRange(found.rowNumber, found.meta.columns.LINK_PDF).setValue(file.getUrl());
  if (found.meta.columns.NGAY_LUU_PDF) found.sheet.getRange(found.rowNumber, found.meta.columns.NGAY_LUU_PDF).setValue(now).setNumberFormat('dd/MM/yyyy HH:mm');
  formHistoryWrite_(found, formHistoryEntry_(auth, 'Lưu PDF Drive', folder.getName() + '/' + file.getName()));
  writeSystemLog_(ss, auth, 'BIEU_MAU', 'THEM', id, formLogSlim_(row), { LINK_PDF: file.getUrl() }, 'Lưu PDF phiếu biểu mẫu vào Google Drive.');
  return { success: true, url: file.getUrl(), name: file.getName() };
}

/** Chạy hằng ngày (cài bằng setupFormReminderTrigger): email nhắc phiếu sắp/đã hết hạn, mỗi phiếu nhắc 1 lần/ngày hết hạn. */
function remindFormExpiry(event) {
  requireEditorOrTrigger_(event);
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), sheet = ensureFormSheet_(ss, 'PHIEU_BIEU_MAU'), meta = headers_(sheet);
  var contracts = 0;
  try { contracts = remindContractExpiry_(ss); } catch (error) { console.log('Nhắc hạn hợp đồng lỗi: ' + error); }
  if (sheet.getLastRow() < 2 || !meta.columns.NGAY_HET_HAN) return { success: true, reminded: 0, contracts: contracts };
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, meta.headers.length).getValues(), today = new Date(), reminded = 0;
  today.setHours(0, 0, 0, 0);
  values.forEach(function (values_, index) {
    var row = objectFromRow_(meta, values_), expiry = row.NGAY_HET_HAN instanceof Date ? row.NGAY_HET_HAN : null;
    if (!expiry || ['Đã hủy', 'Từ chối'].map(key_).indexOf(key_(row.TRANG_THAI)) !== -1) return;
    var left = Math.round((new Date(expiry.getFullYear(), expiry.getMonth(), expiry.getDate()) - today) / 86400000), marker = Utilities.formatDate(expiry, Session.getScriptTimeZone(), 'dd/MM/yyyy');
    if (left > FORM_REMIND_DAYS || String(row.DA_NHAC_HAN || '').indexOf(marker) !== -1) return;
    var title = (row.TIEU_DE || row.TEN_BIEU_MAU || 'Phiếu') + (row.SO_VAN_BAN ? ' (' + row.SO_VAN_BAN + ')' : '');
    var sent = formSendMail_(formNotifyEmails_(ss, { usernames: [row.NGUOI_TAO], approvers: true }), '[PHI LONG HR] Nhắc hạn: ' + title, 'Văn bản "' + title + '" ' + (left < 0 ? 'đã hết hạn ' + (-left) + ' ngày' : left === 0 ? 'hết hạn hôm nay' : 'còn ' + left + ' ngày nữa hết hạn') + ' (ngày hết hạn ' + marker + ').' + (row.DOI_TAC ? '\nĐối tác: ' + row.DOI_TAC : ''));
    if (!sent) return;
    var found = { sheet: sheet, meta: meta, rowNumber: index + 2, data: row };
    if (meta.columns.DA_NHAC_HAN) sheet.getRange(index + 2, meta.columns.DA_NHAC_HAN).setValue(marker + ' · ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'));
    formHistoryWrite_(found, formHistoryEntry_(null, 'Nhắc hạn', 'Đã gửi email cho ' + sent + ' người'));
    reminded++;
  });
  return { success: true, reminded: reminded, contracts: contracts };
}

/** Hợp đồng chính đang hiệu lực còn đúng 30/15/7/1/0 ngày → một thư tổng hợp cho người có quyền duyệt (mỗi ngày tối đa một thư). */
const CONTRACT_REMIND_DAYS = [30, 15, 7, 1, 0];
function remindContractExpiry_(ss) {
  if (!ss.getSheetByName('HOP_DONG_LAO_DONG')) return 0;
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var store = PropertiesService.getScriptProperties(), mark = 'CONTRACT_REMIND_' + Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  if (store.getProperty(mark)) return 0;
  var people = {}; readSheet_(ss, 'DM_NHAN_VIEN').rows.forEach(function (row) { people[key_(row.MA_NHAN_VIEN)] = row; });
  var latest = {};
  readSheet_(ss, 'HOP_DONG_LAO_DONG').rows.forEach(function (row) {
    if (row.LA_PHU_LUC === 'Có' || row.TRANG_THAI !== 'Hiệu lực') return;
    var k = key_(row.MA_NHAN_VIEN); try { if (!latest[k] || dateKey_(row.NGAY_HIEU_LUC) > dateKey_(latest[k].NGAY_HIEU_LUC)) latest[k] = row; } catch (e) {}
  });
  var lines = [];
  Object.keys(latest).forEach(function (k) {
    var row = latest[k], person = people[k];
    if (!row.NGAY_HET_HAN || !person || key_(person.TRANG_THAI) === key_('Nghỉ việc')) return;
    var end; try { end = parseAttendanceDate_(row.NGAY_HET_HAN, 'Ngày hết hạn'); } catch (e) { return; }
    var left = Math.round((end - today) / 86400000);
    if (CONTRACT_REMIND_DAYS.indexOf(left) === -1) return;
    lines.push('- ' + row.MA_NHAN_VIEN + ' ' + (person.HO_VA_TEN || '') + ': HĐ số ' + row.SO_HOP_DONG + ' (' + row.LOAI_HD + ') hết hạn ' + row.NGAY_HET_HAN + (left ? ' – còn ' + left + ' ngày' : ' – HẾT HẠN HÔM NAY'));
  });
  if (!lines.length) return 0;
  var emails = [];
  authAccountRows_(ss).forEach(function (item) {
    var row = item.data, email = String(row.EMAIL || '').trim();
    if (!email || !authActive_(row.TRANG_THAI)) return;
    if (key_(row.MA_VAI_TRO) === 'role-admin' || (authCan_(ss, row.MA_VAI_TRO, 'NHAN_SU', 'SUA') && sensitiveLevel_(row.MA_VAI_TRO) >= 1)) emails.push(email);
  });
  var sent = formSendMail_(emails, '[PHI LONG HR] ' + lines.length + ' hợp đồng lao động sắp hết hạn',
    'Các hợp đồng lao động sau sắp hết hạn, cần gia hạn, ký hợp đồng mới hoặc làm thủ tục chấm dứt (báo trước theo Điều 45 BLLĐ 2019):\n\n' + lines.join('\n') + '\n\nXem chi tiết: Tổng quan → Hợp đồng sắp hết hạn.');
  if (sent) store.setProperty(mark, '1');
  return lines.length;
}

/* ===================== Bước 4 – Chấm công: ca làm việc, chấm công ngày, tăng ca, bảng công tháng ===================== */
const ATT_STATUSES = { 'Đi làm': 1, 'Nửa công': 0.5, 'Công tác': 1, 'Làm tại nhà': 1, 'Vắng': 0 };
const TIMESHEET_PAID_LEAVE = ['Nghỉ phép năm', 'Nghỉ việc riêng'];
const TIMESHEET_EXTRA_HEADERS = ['MA_PHONG_BAN', 'CONG_CHUAN', 'NGAY_PHEP_CO_LUONG', 'NGAY_NGHI_KHONG_LUONG', 'NGAY_LE', 'NGUOI_CHOT', 'NGAY_LAP'];
/** Giới hạn làm thêm giờ (Điều 107 BLLĐ 2019, Điều 60 NĐ 145/2020): ≤ 40 giờ/tháng, ≤ 300 giờ/năm (thường ≤ 200), tổng giờ trong ngày ≤ 12. */
const OT_MONTH_MAX = 40, OT_YEAR_MAX = 300, OT_YEAR_NORMAL = 200, OT_DAY_MAX = 4;

function attHm_(value, label, required) {
  var text = String(value == null ? '' : value).trim();
  if (!text) { if (required) throw new Error('Vui lòng nhập ' + label + '.'); return ''; }
  var m = text.match(/^(\d{1,2}):(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(label.charAt(0).toUpperCase() + label.slice(1) + ' phải có dạng HH:mm.');
  return ('0' + Number(m[1])).slice(-2) + ':' + m[2];
}
function attMinutes_(hm) { var p = String(hm).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
function attSpanHours_(from, to) { var d = attMinutes_(to) - attMinutes_(from); if (d <= 0) d += 1440; return Math.round(d / 6) / 10; }
function attDmy_(date) { return Utilities.formatDate(date, Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy'); }
function attMonthKey_(month, year) {
  var m = Number(month), y = Number(year);
  if (!(m >= 1 && m <= 12) || !(y >= 2000 && y <= 2100)) throw new Error('Tháng/năm không hợp lệ.');
  return { m: m, y: y, prefix: y + '-' + ('0' + m).slice(-2), days: new Date(y, m, 0).getDate() };
}
function attWorkDays_(value) {
  var list = String(value || '1,2,3,4,5,6').split(',').map(function (x) { return Number(String(x).trim()); }).filter(function (x) { return x >= 0 && x <= 6; });
  return list.length ? list : [1, 2, 3, 4, 5, 6];
}
function attMonthLocked_(ss, month, year) {
  if (!ss.getSheetByName('CC_BANG_CONG_THANG')) return false;
  return readSheet_(ss, 'CC_BANG_CONG_THANG').rows.some(function (row) { return Number(row.THANG) === Number(month) && Number(row.NAM) === Number(year) && row.TRANG_THAI === 'Đã chốt'; });
}
/** Ghi nhiều dòng một lần (nhanh hơn ghi từng dòng trên Google Sheets). */
function attAppendRows_(sheet, meta, records) {
  if (!records.length) return;
  var start = Math.max(2, sheet.getLastRow() + 1), range = sheet.getRange(start, 1, records.length, meta.headers.length);
  range.setNumberFormat('@');
  range.setValues(records.map(function (record) {
    return meta.headers.map(function (header) { return header ? (record[header] == null ? '' : sheetText_(record[header])) : ''; });
  }));
}
function attEmployees_(ss, auth) {
  var check = scopeChecker_(ss, auth);
  return readSheet_(ss, 'DM_NHAN_VIEN').rows.filter(function (row) { return row.MA_NHAN_VIEN && check.canSee(row.MA_NHAN_VIEN); });
}

function saveShift(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'SUA'), isNew = !String(input.ID_CA || '').trim();
  var name = String(input.TEN_CA || '').trim(), from = attHm_(input.GIO_VAO, 'giờ vào', true), to = attHm_(input.GIO_RA, 'giờ ra', true);
  var status = String(input.TRANG_THAI || 'Hoạt động').trim(), rest = Number(String(input.NGHI_GIUA_CA || '0').replace(',', '.')) || 0;
  if (!name || name.length > 60) throw new Error('Vui lòng nhập tên ca (tối đa 60 ký tự).');
  if (CATALOG_STATUSES.indexOf(status) === -1) throw new Error('Trạng thái không hợp lệ.');
  var hours = String(input.SO_GIO_CONG || '').trim() ? Number(String(input.SO_GIO_CONG).replace(',', '.')) : Math.max(0, attSpanHours_(from, to) - rest);
  if (!(hours > 0 && hours <= 12)) throw new Error('Số giờ công của ca phải trong khoảng 0–12.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = ensureAttendanceSheet_(ss, 'CC_CA_LAM_VIEC'), meta = headers_(sheet), rows = readSheet_(ss, 'CC_CA_LAM_VIEC').rows;
    var record = { TEN_CA: name, GIO_VAO: from, GIO_RA: to, SO_GIO_CONG: hours, TRANG_THAI: status, GHI_CHU: String(input.GHI_CHU || '').trim().slice(0, 300), NGAY_CAP_NHAT: attDmy_(new Date()) };
    if (rows.some(function (row) { return key_(row.TEN_CA) === key_(name) && key_(row.ID_CA) !== key_(input.ID_CA); })) throw new Error('Tên ca "' + name + '" đã có.');
    if (isNew) { record.ID_CA = 'CA-' + Utilities.getUuid().slice(0, 8).toUpperCase(); attAppendRows_(sheet, meta, [record]); }
    else {
      var row = rows.find(function (item) { return key_(item.ID_CA) === key_(input.ID_CA); });
      if (!row) throw new Error('Không tìm thấy ca cần sửa.');
      record.ID_CA = row.ID_CA;
      Object.keys(record).forEach(function (field) { authWriteField_(sheet, meta, row.__row, field, sheetText_(record[field]), '@'); });
    }
    writeSystemLog_(ss, auth, 'NGHI_PHEP', isNew ? 'THEM' : 'SUA', record.ID_CA, null, record, isNew ? 'Thêm ca làm việc.' : 'Sửa ca làm việc.');
    return { success: true, id: record.ID_CA };
  } finally { lock.releaseLock(); }
}

/** Chấm công theo ngày (ghi đè theo nhân viên + ngày). items: [{MA_NHAN_VIEN, TRANG_THAI, CA_LAM_VIEC, GIO_VAO, GIO_RA, SO_CONG, GHI_CHU}] */
function saveAttendanceDay(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'THEM'), date = parseAttendanceDate_(input.NGAY_CONG, 'Ngày công');
  var items = Array.isArray(input.items) ? input.items : [];
  if (!items.length) throw new Error('Không có dòng chấm công nào.');
  if (items.length > 500) throw new Error('Mỗi lần lưu tối đa 500 dòng.');
  return attWrite_(auth, items.map(function (item) { return Object.assign({}, item, { NGAY_CONG: attDmy_(date) }); }), 'Chấm công ngày ' + attDmy_(date) + '.');
}

/** Nhập chấm công từ Excel: rows [{MA_NHAN_VIEN, NGAY_CONG, ...}] – mỗi dòng một người một ngày. Trả lỗi theo dòng, dòng đúng vẫn được lưu. */
function importAttendance(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'THEM'), rows = Array.isArray(input.rows) ? input.rows : [];
  if (!rows.length) throw new Error('File không có dòng dữ liệu.');
  if (rows.length > 3000) throw new Error('Mỗi lần nhập tối đa 3.000 dòng.');
  return attWrite_(auth, rows, 'Nhập chấm công từ Excel.');
}

function attWrite_(auth, items, note) {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), check = scopeChecker_(ss, auth), people = {};
  readSheet_(ss, 'DM_NHAN_VIEN').rows.forEach(function (row) { people[key_(row.MA_NHAN_VIEN)] = row; });
  var shifts = {}; if (ss.getSheetByName('CC_CA_LAM_VIEC')) readSheet_(ss, 'CC_CA_LAM_VIEC').rows.forEach(function (row) { shifts[key_(row.TEN_CA)] = row; });
  var errors = [], clean = [], locked = {};
  items.forEach(function (item, index) {
    try {
      var code = String(item.MA_NHAN_VIEN || '').trim(), person = people[key_(code)];
      if (!person) throw new Error('không có mã nhân viên ' + (code || '(trống)'));
      if (!check.canSee(code)) throw new Error(code + ' ngoài phạm vi dữ liệu');
      var date = parseAttendanceDate_(item.NGAY_CONG, 'Ngày công'), dmy = attDmy_(date), mk = date.getMonth() + 1 + '/' + date.getFullYear();
      if (locked[mk] === undefined) locked[mk] = attMonthLocked_(ss, date.getMonth() + 1, date.getFullYear());
      if (locked[mk]) throw new Error('tháng ' + mk + ' đã chốt công');
      var status = String(item.TRANG_THAI || 'Đi làm').trim();
      if (!Object.prototype.hasOwnProperty.call(ATT_STATUSES, status)) throw new Error('trạng thái "' + status + '" không hợp lệ (' + Object.keys(ATT_STATUSES).join(', ') + ')');
      var shift = String(item.CA_LAM_VIEC || '').trim();
      if (shift && !shifts[key_(shift)]) throw new Error('không có ca "' + shift + '"');
      var gin = attHm_(item.GIO_VAO, 'giờ vào', false), gout = attHm_(item.GIO_RA, 'giờ ra', false);
      var cong = String(item.SO_CONG == null ? '' : item.SO_CONG).trim() === '' ? ATT_STATUSES[status] : Number(String(item.SO_CONG).replace(',', '.'));
      if (!(cong >= 0 && cong <= 1.5)) throw new Error('số công phải từ 0 đến 1,5');
      clean.push({ MA_NHAN_VIEN: person.MA_NHAN_VIEN, HO_VA_TEN: person.HO_VA_TEN || '', NGAY_CONG: dmy, CA_LAM_VIEC: shift ? shifts[key_(shift)].TEN_CA : '', GIO_VAO: gin, GIO_RA: gout, SO_CONG: cong, TRANG_THAI: status, GHI_CHU: String(item.GHI_CHU || '').trim().slice(0, 300) });
    } catch (error) { errors.push({ row: item.__row || index + 1, message: String(error && error.message || error) }); }
  });
  var lock = LockService.getScriptLock(), inserted = 0, updated = 0;
  lock.waitLock(30000);
  try {
    var sheet = ensureAttendanceSheet_(ss, 'CC_CHAM_CONG'), meta = headers_(sheet), existing = {}, actor = auth.username || 'Hệ thống', now = new Date();
    readSheet_(ss, 'CC_CHAM_CONG').rows.forEach(function (row) { existing[key_(row.MA_NHAN_VIEN) + '|' + String(row.NGAY_CONG).trim()] = row; });
    var fresh = [];
    clean.forEach(function (record) {
      var old = existing[key_(record.MA_NHAN_VIEN) + '|' + record.NGAY_CONG];
      if (old) {
        ['CA_LAM_VIEC', 'GIO_VAO', 'GIO_RA', 'SO_CONG', 'TRANG_THAI', 'GHI_CHU'].forEach(function (field) { if (String(old[field]) !== String(record[field])) authWriteField_(sheet, meta, old.__row, field, sheetText_(record[field]), '@'); });
        updated++;
      } else {
        record.ID_CHAM_CONG = 'CC_' + Utilities.getUuid(); record.NGUOI_TAO = actor; record.NGAY_TAO = attDmy_(now);
        existing[key_(record.MA_NHAN_VIEN) + '|' + record.NGAY_CONG] = record; fresh.push(record); inserted++;
      }
    });
    attAppendRows_(sheet, meta, fresh);
    if (inserted || updated) writeSystemLog_(ss, auth, 'NGHI_PHEP', 'SUA', 'CHAM_CONG', null, { them: inserted, sua: updated, loi: errors.length }, note);
  } finally { lock.releaseLock(); }
  return { success: true, inserted: inserted, updated: updated, errors: errors.slice(0, 200), errorCount: errors.length };
}

/** Lập công nhanh cả tháng: mọi ngày làm việc (đến hôm nay) chưa chấm và không nghỉ cả ngày → "Đi làm"; ngày nghỉ nửa buổi → 0,5 công. Không ghi đè ngày đã chấm. */
function fillAttendanceMonth(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'THEM'), mk = attMonthKey_(input.THANG, input.NAM), workDays = attWorkDays_(input.NGAY_LAM_VIEC);
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (attMonthLocked_(ss, mk.m, mk.y)) throw new Error('Tháng ' + mk.m + '/' + mk.y + ' đã chốt công.');
  var today = dateKey_(new Date()), holidays = attHolidays_(input.NGAY_LE, mk), leave = attLeaveMap_(ss, mk);
  var done = {}; if (ss.getSheetByName('CC_CHAM_CONG')) readSheet_(ss, 'CC_CHAM_CONG').rows.forEach(function (row) { done[key_(row.MA_NHAN_VIEN) + '|' + String(row.NGAY_CONG).trim()] = true; });
  var items = [];
  attEmployees_(ss, auth).forEach(function (person) {
    if (key_(person.TRANG_THAI) === key_('Nghỉ việc')) return;
    var start = ''; try { start = person.NGAY_VAO_LAM ? dateKey_(person.NGAY_VAO_LAM) : ''; } catch (e) {}
    for (var d = 1; d <= mk.days; d++) {
      var date = new Date(mk.y, mk.m - 1, d), iso = dateKey_(date), dmy = attDmy_(date);
      if (iso > today || workDays.indexOf(date.getDay()) === -1 || holidays[iso] || (start && iso < start)) continue;
      if (done[key_(person.MA_NHAN_VIEN) + '|' + dmy]) continue;
      var off = leave[key_(person.MA_NHAN_VIEN) + '|' + iso] || 0;
      if (off >= 1) continue;
      items.push({ MA_NHAN_VIEN: person.MA_NHAN_VIEN, NGAY_CONG: dmy, TRANG_THAI: off ? 'Nửa công' : 'Đi làm', SO_CONG: off ? 0.5 : 1, GHI_CHU: 'Lập công nhanh' });
    }
  });
  if (!items.length) return { success: true, inserted: 0, updated: 0, errors: [], errorCount: 0 };
  return attWrite_(auth, items, 'Lập công nhanh tháng ' + mk.m + '/' + mk.y + '.');
}

function attHolidays_(value, mk) {
  var map = {};
  String(value || '').split(/[,;\s]+/).filter(Boolean).forEach(function (text) {
    var m = text.match(/^(\d{1,2})(?:\/(\d{1,2}))?(?:\/(\d{4}))?$/); if (!m) throw new Error('Ngày lễ "' + text + '" không hợp lệ (ví dụ: 2/9 hoặc 02/09/2026).');
    var d = Number(m[1]), month = m[2] ? Number(m[2]) : mk.m, year = m[3] ? Number(m[3]) : mk.y;
    if (month !== mk.m || year !== mk.y || d < 1 || d > mk.days) throw new Error('Ngày lễ ' + text + ' không thuộc tháng ' + mk.m + '/' + mk.y + '.');
    map[mk.prefix + '-' + ('0' + d).slice(-2)] = true;
  });
  return map;
}
/** Ngày nghỉ đã duyệt theo người + ngày trong tháng: 1 (cả ngày) hoặc 0,5 (nửa buổi); kèm loại nghỉ. */
function attLeaveMap_(ss, mk, withType) {
  var map = {}; if (!ss.getSheetByName('CC_NGHI_PHEP')) return map;
  readSheet_(ss, 'CC_NGHI_PHEP').rows.forEach(function (row) {
    if (key_(row.TRANG_THAI) !== key_('Đã duyệt')) return;
    var from, to; try { from = parseAttendanceDate_(row.TU_NGAY); to = parseAttendanceDate_(row.DEN_NGAY); } catch (e) { return; }
    var part = row.BUOI_NGHI && row.BUOI_NGHI !== 'Cả ngày' ? 0.5 : 1;
    for (var d = new Date(from.getTime()); d <= to; d.setDate(d.getDate() + 1)) {
      var iso = dateKey_(d); if (iso.slice(0, 7) !== mk.prefix) continue;
      var k = key_(row.MA_NHAN_VIEN) + '|' + iso; map[k] = Math.min(1, (map[k] || 0) + part);
      if (withType) map[k + '|type'] = row.LOAI_NGHI;
    }
  });
  return map;
}

function saveOvertime(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'THEM'), code = String(input.MA_NHAN_VIEN || '').trim();
  if (!code) throw new Error('Vui lòng chọn nhân viên.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (!scopeChecker_(ss, auth).canSee(code)) throw new Error(authScope_(auth) === 'self' ? 'Tài khoản chỉ được đăng ký tăng ca cho chính mình.' : 'Nhân viên này ngoài phạm vi dữ liệu của tài khoản.');
  var date = parseAttendanceDate_(input.NGAY_TANG_CA, 'Ngày tăng ca'), from = attHm_(input.TU_GIO, 'giờ bắt đầu', true), to = attHm_(input.DEN_GIO, 'giờ kết thúc', true), hours = attSpanHours_(from, to);
  var reason = String(input.LY_DO || '').trim();
  if (!reason) throw new Error('Vui lòng nhập lý do tăng ca.');
  if (hours > 12) throw new Error('Một lần tăng ca không quá 12 giờ.');
  if (attMonthLocked_(ss, date.getMonth() + 1, date.getFullYear())) throw new Error('Tháng đã chốt công, không đăng ký thêm được.');
  var person = readSheet_(ss, 'DM_NHAN_VIEN').rows.find(function (row) { return key_(row.MA_NHAN_VIEN) === key_(code); });
  if (!person) throw new Error('Không tìm thấy nhân viên.');
  var lock = LockService.getScriptLock(), warning = '';
  lock.waitLock(15000);
  try {
    var sheet = ensureAttendanceSheet_(ss, 'CC_TANG_CA'), meta = headers_(sheet), rows = readSheet_(ss, 'CC_TANG_CA').rows, iso = dateKey_(date);
    var mine = rows.filter(function (row) { var s = key_(row.TRANG_THAI); return key_(row.MA_NHAN_VIEN) === key_(code) && s !== key_('Từ chối') && s !== key_('Đã hủy'); });
    var sum = function (filter) { return mine.reduce(function (t, row) { try { return filter(dateKey_(row.NGAY_TANG_CA)) ? t + Number(row.SO_GIO || 0) : t; } catch (e) { return t; } }, 0); };
    var day = sum(function (k) { return k === iso; }) + hours, month = sum(function (k) { return k.slice(0, 7) === iso.slice(0, 7); }) + hours, year = sum(function (k) { return k.slice(0, 4) === iso.slice(0, 4); }) + hours;
    if (month > OT_MONTH_MAX) throw new Error('Vượt giới hạn ' + OT_MONTH_MAX + ' giờ làm thêm/tháng (Điều 107 BLLĐ 2019): tháng này sẽ là ' + month + ' giờ.');
    if (year > OT_YEAR_MAX) throw new Error('Vượt giới hạn ' + OT_YEAR_MAX + ' giờ làm thêm/năm: năm nay sẽ là ' + year + ' giờ.');
    if (day > OT_DAY_MAX) warning = 'Lưu ý: ngày ' + attDmy_(date) + ' có ' + day + ' giờ làm thêm; tổng giờ làm trong ngày không được quá 12 giờ.';
    else if (year > OT_YEAR_NORMAL) warning = 'Lưu ý: năm nay đã ' + year + ' giờ làm thêm (> 200 giờ chỉ áp dụng cho ngành, công việc được phép theo Điều 107 khoản 3).';
    var record = { ID_TANG_CA: 'TC_' + Utilities.getUuid(), MA_NHAN_VIEN: person.MA_NHAN_VIEN, HO_VA_TEN: person.HO_VA_TEN || '', NGAY_TANG_CA: attDmy_(date), TU_GIO: from, DEN_GIO: to, SO_GIO: hours, LY_DO: reason.slice(0, 500), TRANG_THAI: 'Chờ duyệt', NGUOI_TAO: auth.username || 'Hệ thống', NGAY_TAO: attDmy_(new Date()) };
    attAppendRows_(sheet, meta, [record]);
    writeSystemLog_(ss, auth, 'NGHI_PHEP', 'THEM', record.ID_TANG_CA, null, record, 'Đăng ký tăng ca.');
    return { success: true, id: record.ID_TANG_CA, hours: hours, warning: warning };
  } finally { lock.releaseLock(); }
}

function updateOvertimeStatus(input) {
  input = input || {};
  var status = String(input.TRANG_THAI || '').trim(), cancel = status === 'Đã hủy';
  if (['Đã duyệt', 'Từ chối', 'Đã hủy'].indexOf(status) === -1) throw new Error('Trạng thái không hợp lệ.');
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', cancel ? 'THEM' : 'DUYET'), ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = ensureAttendanceSheet_(ss, 'CC_TANG_CA'), meta = headers_(sheet), row = readSheet_(ss, 'CC_TANG_CA').rows.find(function (item) { return key_(item.ID_TANG_CA) === key_(input.ID_TANG_CA); });
    if (!row) throw new Error('Không tìm thấy phiếu tăng ca.');
    if (!scopeChecker_(ss, auth).canSee(row.MA_NHAN_VIEN)) throw new Error('Phiếu tăng ca ngoài phạm vi dữ liệu của tài khoản.');
    if (row.TRANG_THAI !== 'Chờ duyệt') throw new Error('Chỉ xử lý được phiếu đang "Chờ duyệt".');
    var mine = key_(row.NGUOI_TAO) === key_(auth.username) || key_(row.MA_NHAN_VIEN) === key_(auth.employeeCode);
    if (cancel && !mine && !authIsAdmin_(auth)) throw new Error('Chỉ người đăng ký được hủy phiếu.');
    if (!cancel && mine && !authIsAdmin_(auth)) throw new Error('Không được tự duyệt phiếu tăng ca của mình.');
    try { if (attMonthLocked_(ss, parseAttendanceDate_(row.NGAY_TANG_CA).getMonth() + 1, parseAttendanceDate_(row.NGAY_TANG_CA).getFullYear())) throw new Error('Tháng đã chốt công.'); } catch (e) { if (/chốt/.test(e.message)) throw e; }
    var note = String(input.GHI_CHU_DUYET || '').trim().slice(0, 300);
    [['TRANG_THAI', status], ['NGUOI_DUYET', auth.username || ''], ['NGAY_DUYET', attDmy_(new Date())], ['GHI_CHU_DUYET', note]].forEach(function (pair) { authWriteField_(sheet, meta, row.__row, pair[0], sheetText_(pair[1]), '@'); });
    writeSystemLog_(ss, auth, 'NGHI_PHEP', cancel ? 'SUA' : 'DUYET', row.ID_TANG_CA, { TRANG_THAI: row.TRANG_THAI }, { TRANG_THAI: status, GHI_CHU_DUYET: note }, 'Cập nhật phiếu tăng ca.');
    return { success: true };
  } finally { lock.releaseLock(); }
}

/** Lập (hoặc lập lại) bảng công tháng cho nhân viên trong phạm vi. Không lập lại được khi tháng đã chốt. */
function buildTimesheet(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'SUA'), mk = attMonthKey_(input.THANG, input.NAM), workDays = attWorkDays_(input.NGAY_LAM_VIEC);
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (attMonthLocked_(ss, mk.m, mk.y)) throw new Error('Tháng ' + mk.m + '/' + mk.y + ' đã chốt; mở chốt trước khi lập lại.');
  var holidays = attHolidays_(input.NGAY_LE, mk), leave = attLeaveMap_(ss, mk, true), standard = 0;
  for (var d = 1; d <= mk.days; d++) if (workDays.indexOf(new Date(mk.y, mk.m - 1, d).getDay()) !== -1) standard++;
  var work = {}, ot = {};
  if (ss.getSheetByName('CC_CHAM_CONG')) readSheet_(ss, 'CC_CHAM_CONG').rows.forEach(function (row) { try { var iso = dateKey_(row.NGAY_CONG); if (iso.slice(0, 7) === mk.prefix && !holidays[iso]) work[key_(row.MA_NHAN_VIEN)] = (work[key_(row.MA_NHAN_VIEN)] || 0) + Number(row.SO_CONG || 0); } catch (e) {} });
  if (ss.getSheetByName('CC_TANG_CA')) readSheet_(ss, 'CC_TANG_CA').rows.forEach(function (row) { try { if (row.TRANG_THAI === 'Đã duyệt' && dateKey_(row.NGAY_TANG_CA).slice(0, 7) === mk.prefix) ot[key_(row.MA_NHAN_VIEN)] = (ot[key_(row.MA_NHAN_VIEN)] || 0) + Number(row.SO_GIO || 0); } catch (e) {} });
  var people = attEmployees_(ss, auth).filter(function (person) {
    var k = key_(person.MA_NHAN_VIEN); if (work[k] || ot[k]) return true;
    if (key_(person.TRANG_THAI) === key_('Nghỉ việc')) return false;
    try { return !person.NGAY_VAO_LAM || dateKey_(person.NGAY_VAO_LAM).slice(0, 7) <= mk.prefix; } catch (e) { return true; }
  });
  var round = function (n) { return Math.round(n * 100) / 100; }, now = attDmy_(new Date()), records = people.map(function (person) {
    var k = key_(person.MA_NHAN_VIEN), paid = 0, unpaid = 0, all = 0, hol = 0, start = '';
    try { start = person.NGAY_VAO_LAM ? dateKey_(person.NGAY_VAO_LAM) : ''; } catch (e) {}
    for (var day = 1; day <= mk.days; day++) {
      var date = new Date(mk.y, mk.m - 1, day), iso = dateKey_(date); if (workDays.indexOf(date.getDay()) === -1 || (start && iso < start)) continue;
      if (holidays[iso]) { hol++; continue; }
      var off = leave[k + '|' + iso]; if (!off) continue;
      all += off; if (TIMESHEET_PAID_LEAVE.indexOf(leave[k + '|' + iso + '|type']) !== -1) paid += off; else unpaid += off;
    }
    var normal = round(work[k] || 0);
    return { ID_BANG_CONG: 'BC_' + mk.prefix + '_' + person.MA_NHAN_VIEN, THANG: mk.m, NAM: mk.y, MA_NHAN_VIEN: person.MA_NHAN_VIEN, HO_VA_TEN: person.HO_VA_TEN || '', MA_PHONG_BAN: person.MA_PHONG_BAN || '',
      CONG_CHUAN: standard, CONG_THUONG: normal, NGAY_NGHI: round(all), NGAY_PHEP_CO_LUONG: round(paid), NGAY_NGHI_KHONG_LUONG: round(unpaid), NGAY_LE: hol,
      GIO_TANG_CA: round(ot[k] || 0), TONG_CONG: round(normal + paid + hol), TRANG_THAI: 'Nháp', NGAY_LAP: now, GHI_CHU: 'Ngày làm việc: ' + workDays.map(function (x) { return x ? 'T' + (x + 1) : 'CN'; }).join(',') + (Object.keys(holidays).length ? ' · Lễ: ' + Object.keys(holidays).map(function (x) { return x.slice(8) + '/' + x.slice(5, 7); }).join(', ') : '') };
  });
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = ensureAttendanceSheet_(ss, 'CC_BANG_CONG_THANG'); ensureColumns_(sheet, ATTENDANCE_SHEET_HEADERS.CC_BANG_CONG_THANG.concat(TIMESHEET_EXTRA_HEADERS));
    var meta = headers_(sheet), existing = readSheet_(ss, 'CC_BANG_CONG_THANG').rows, byId = {}, mine = {};
    people.forEach(function (p) { mine[key_(p.MA_NHAN_VIEN)] = true; });
    existing.forEach(function (row) { if (Number(row.THANG) === mk.m && Number(row.NAM) === mk.y) byId[key_(row.MA_NHAN_VIEN)] = row; });
    var fresh = [];
    records.forEach(function (record) {
      var old = byId[key_(record.MA_NHAN_VIEN)];
      if (old) Object.keys(record).forEach(function (field) { if (String(old[field]) !== String(record[field])) authWriteField_(sheet, meta, old.__row, field, sheetText_(record[field]), '@'); });
      else fresh.push(record);
    });
    attAppendRows_(sheet, meta, fresh);
    writeSystemLog_(ss, auth, 'NGHI_PHEP', 'SUA', 'BANG_CONG:' + mk.prefix, null, { nhan_vien: records.length, cong_chuan: standard }, 'Lập bảng công tháng ' + mk.m + '/' + mk.y + '.');
  } finally { lock.releaseLock(); }
  return { success: true, count: records.length, standard: standard };
}

/** Chốt bảng công (khóa chấm công, tăng ca của tháng); mở chốt chỉ Quản trị. */
function setTimesheetLock(input) {
  input = input || {};
  var lockIt = input.lock !== false, mk = attMonthKey_(input.THANG, input.NAM);
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'DUYET');
  if (!lockIt && !authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được mở chốt bảng công.');
  if (authScope_(auth) !== 'all') throw new Error('Chốt bảng công cần phạm vi dữ liệu Toàn công ty.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = ensureAttendanceSheet_(ss, 'CC_BANG_CONG_THANG'); ensureColumns_(sheet, ATTENDANCE_SHEET_HEADERS.CC_BANG_CONG_THANG.concat(TIMESHEET_EXTRA_HEADERS));
    var meta = headers_(sheet), rows = readSheet_(ss, 'CC_BANG_CONG_THANG').rows.filter(function (row) { return Number(row.THANG) === mk.m && Number(row.NAM) === mk.y; });
    if (!rows.length) throw new Error('Chưa lập bảng công tháng ' + mk.m + '/' + mk.y + '.');
    rows.forEach(function (row) { [['TRANG_THAI', lockIt ? 'Đã chốt' : 'Nháp'], ['NGAY_CHOT', lockIt ? attDmy_(new Date()) : ''], ['NGUOI_CHOT', lockIt ? auth.username || '' : '']].forEach(function (pair) { authWriteField_(sheet, meta, row.__row, pair[0], pair[1], '@'); }); });
    writeSystemLog_(ss, auth, 'NGHI_PHEP', 'DUYET', 'BANG_CONG:' + mk.prefix, null, { TRANG_THAI: lockIt ? 'Đã chốt' : 'Mở chốt' }, (lockIt ? 'Chốt' : 'Mở chốt') + ' bảng công tháng ' + mk.m + '/' + mk.y + '.');
    return { success: true, count: rows.length };
  } finally { lock.releaseLock(); }
}

/** Nhập hợp đồng hàng loạt (từ Excel): mỗi dòng gọi đúng quy tắc của saveEmployeeContract; dòng lỗi không chặn dòng khác. */
function importEmployeeContracts(input) {
  input = input || {};
  requirePermission_(input._sessionToken, 'NHAN_SU', 'THEM');
  var rows = Array.isArray(input.rows) ? input.rows : [];
  if (!rows.length) throw new Error('File không có dòng dữ liệu.');
  if (rows.length > 100) throw new Error('Mỗi lần gửi tối đa 100 hợp đồng.');
  var results = rows.map(function (row, index) {
    try { var res = saveEmployeeContract(Object.assign({}, row, { _sessionToken: input._sessionToken, ID_HOP_DONG: '' })); return { row: row.__row || index + 1, ok: true, warning: res.warning || '' }; }
    catch (error) { return { row: row.__row || index + 1, ok: false, message: String(error && error.message || error) }; }
  });
  return { success: true, saved: results.filter(function (r) { return r.ok; }).length, results: results };
}

/* ===================== Lương: tham số, khoản cộng/trừ, bảng lương tháng (chỉ mức bảo mật 2) ===================== */
const PAYROLL_HEADERS = ['ID_BANG_LUONG', 'THANG', 'NAM', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'MA_PHONG_BAN', 'LOAI_HD', 'SO_HOP_DONG', 'LUONG_CO_BAN', 'PHU_CAP', 'LUONG_DONG_BHXH', 'CONG_CHUAN', 'TONG_CONG', 'LUONG_THEO_CONG', 'PHU_CAP_THEO_CONG',
  'GIO_TC_THUONG', 'GIO_TC_NGHI', 'GIO_TC_LE', 'TIEN_TANG_CA', 'TANG_CA_MIEN_THUE', 'THUONG', 'KHOAN_CONG_KHAC', 'TONG_THU_NHAP', 'BHXH', 'BHYT', 'BHTN', 'TONG_BH', 'NGUOI_PHU_THUOC', 'GIAM_TRU_GIA_CANH',
  'THU_NHAP_TINH_THUE', 'THUE_TNCN', 'TAM_UNG', 'KHOAN_TRU_KHAC', 'THUC_LINH', 'CTY_DONG_BH', 'TRANG_THAI', 'GHI_CHU', 'NGAY_LAP', 'NGUOI_CHOT', 'NGAY_CHOT'];
const PAYROLL_ADJ_HEADERS = ['ID_DIEU_CHINH', 'THANG', 'NAM', 'MA_NHAN_VIEN', 'HO_VA_TEN', 'THUONG', 'KHOAN_CONG_KHAC', 'TAM_UNG', 'KHOAN_TRU_KHAC', 'NGUOI_PHU_THUOC', 'GHI_CHU', 'NGUOI_CAP_NHAT', 'NGAY_CAP_NHAT'];
/** Mặc định theo quy định hiện hành (cần kế toán xác nhận); sửa trên giao diện, lưu trong thuộc tính PAYROLL_CONFIG. */
const PAYROLL_DEFAULTS = {
  CHIA_CONG: 'chuan', CONG_CO_DINH: 26, TC_THUONG: 150, TC_NGHI: 200, TC_LE: 300,
  BHXH: 8, BHYT: 1.5, BHTN: 1, CTY_BH: 21.5, TRAN_BHXH: 46800000, TRAN_BHTN: 99200000,
  GIAM_TRU_BAN_THAN: 15500000, GIAM_TRU_PHU_THUOC: 6200000,
  BAC_THUE: [[10000000, 5], [30000000, 10], [60000000, 20], [100000000, 30], [0, 35]],
  THUE_KHAU_TRU_10: ['Hợp đồng thời vụ', 'Hợp đồng khoán việc', 'Cộng tác viên'], NGUONG_KHAU_TRU_10: 2000000, KHONG_DONG_BH: ['Thử việc', 'Hợp đồng thời vụ', 'Hợp đồng khoán việc', 'Cộng tác viên']
};
function payrollConfig_() {
  var saved = {}; try { saved = JSON.parse(PropertiesService.getScriptProperties().getProperty('PAYROLL_CONFIG') || '{}') || {}; } catch (e) {}
  var cfg = {}; Object.keys(PAYROLL_DEFAULTS).forEach(function (k) { cfg[k] = saved[k] !== undefined ? saved[k] : PAYROLL_DEFAULTS[k]; }); return cfg;
}
function payrollAuth_(token, action) {
  var auth = requirePermission_(token, 'LUONG', action || 'XEM');
  if (authLevel_(auth) < 2) throw new Error('Chỉ tài khoản mức bảo mật 2 được xem và lập bảng lương.');
  return auth;
}
function ensurePayrollSheet_(ss, name) {
  var sheet = ss.getSheetByName(name), created = !sheet; if (created) sheet = ss.insertSheet(name);
  ensureColumns_(sheet, name === 'BANG_LUONG' ? PAYROLL_HEADERS : PAYROLL_ADJ_HEADERS); if (created) sheet.setFrozenRows(1); return sheet;
}
function payrollLocked_(ss, m, y) { return !!ss.getSheetByName('BANG_LUONG') && readSheet_(ss, 'BANG_LUONG').rows.some(function (r) { return Number(r.THANG) === m && Number(r.NAM) === y && r.TRANG_THAI === 'Đã chốt'; }); }
function payNum_(v) { var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; }

function getPayrollConfig(input) { payrollAuth_(input && input._sessionToken || input); return { config: payrollConfig_(), defaults: PAYROLL_DEFAULTS }; }
function savePayrollConfig(input) {
  input = input || {}; var auth = payrollAuth_(input._sessionToken, 'SUA');
  if (!authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được đổi tham số lương.');
  var src = input.config || {}, cfg = {}, num = function (k, min, max) { var n = Number(src[k]); if (!isFinite(n) || n < min || n > max) throw new Error('Tham số ' + k + ' không hợp lệ.'); cfg[k] = n; };
  cfg.CHIA_CONG = src.CHIA_CONG === 'codinh' ? 'codinh' : 'chuan';
  num('CONG_CO_DINH', 20, 31); num('TC_THUONG', 100, 500); num('TC_NGHI', 100, 500); num('TC_LE', 100, 600); num('BHXH', 0, 20); num('BHYT', 0, 10); num('BHTN', 0, 10); num('CTY_BH', 0, 40);
  num('TRAN_BHXH', 0, 1e9); num('TRAN_BHTN', 0, 1e9); num('GIAM_TRU_BAN_THAN', 0, 1e9); num('GIAM_TRU_PHU_THUOC', 0, 1e9); num('NGUONG_KHAU_TRU_10', 0, 1e9);
  var brackets = Array.isArray(src.BAC_THUE) ? src.BAC_THUE : []; if (brackets.length < 1 || brackets.length > 10) throw new Error('Biểu thuế phải có 1–10 bậc.');
  cfg.BAC_THUE = brackets.map(function (b, i) { var top = Number(b[0]), rate = Number(b[1]); if (!(rate >= 0 && rate <= 50) || !(top >= 0)) throw new Error('Bậc thuế ' + (i + 1) + ' không hợp lệ.'); return [i === brackets.length - 1 ? 0 : top, rate]; });
  ['THUE_KHAU_TRU_10', 'KHONG_DONG_BH'].forEach(function (k) { cfg[k] = (Array.isArray(src[k]) ? src[k] : String(src[k] || '').split(',')).map(function (x) { return String(x).trim(); }).filter(Boolean).slice(0, 20); });
  PropertiesService.getScriptProperties().setProperty('PAYROLL_CONFIG', JSON.stringify(cfg));
  writeSystemLog_(SpreadsheetApp.openById(SPREADSHEET_ID), auth, 'LUONG', 'SUA', 'PAYROLL_CONFIG', null, cfg, 'Đổi tham số lương.');
  return { success: true, config: cfg };
}
function payrollTax_(taxable, cfg) {
  if (taxable <= 0) return 0; var tax = 0, prev = 0;
  for (var i = 0; i < cfg.BAC_THUE.length; i++) { var top = cfg.BAC_THUE[i][0] || Infinity, rate = cfg.BAC_THUE[i][1] / 100; if (taxable > prev) tax += (Math.min(taxable, top) - prev) * rate; prev = top; if (taxable <= top) break; }
  return Math.round(tax);
}

function savePayrollAdjustments(input) {
  input = input || {}; var auth = payrollAuth_(input._sessionToken, 'SUA'), mk = attMonthKey_(input.THANG, input.NAM), items = Array.isArray(input.items) ? input.items : [];
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (payrollLocked_(ss, mk.m, mk.y)) throw new Error('Bảng lương tháng ' + mk.m + '/' + mk.y + ' đã chốt.');
  var check = scopeChecker_(ss, auth), people = {}; readSheet_(ss, 'DM_NHAN_VIEN').rows.forEach(function (r) { people[key_(r.MA_NHAN_VIEN)] = r; });
  var lock = LockService.getScriptLock(), saved = 0; lock.waitLock(15000);
  try {
    var sheet = ensurePayrollSheet_(ss, 'LUONG_DIEU_CHINH'), meta = headers_(sheet), existing = {}, fresh = [], now = attDmy_(new Date());
    readSheet_(ss, 'LUONG_DIEU_CHINH').rows.forEach(function (r) { if (Number(r.THANG) === mk.m && Number(r.NAM) === mk.y) existing[key_(r.MA_NHAN_VIEN)] = r; });
    items.forEach(function (item) {
      var p = people[key_(item.MA_NHAN_VIEN)]; if (!p) throw new Error('Không có nhân viên ' + item.MA_NHAN_VIEN + '.'); if (!check.canSee(p.MA_NHAN_VIEN)) throw new Error(p.MA_NHAN_VIEN + ' ngoài phạm vi dữ liệu.');
      var rec = { THUONG: contractMoney_(item.THUONG), KHOAN_CONG_KHAC: contractMoney_(item.KHOAN_CONG_KHAC), TAM_UNG: contractMoney_(item.TAM_UNG), KHOAN_TRU_KHAC: contractMoney_(item.KHOAN_TRU_KHAC), NGUOI_PHU_THUOC: String(Math.max(0, Math.min(20, parseInt(item.NGUOI_PHU_THUOC, 10) || 0))), GHI_CHU: String(item.GHI_CHU || '').trim().slice(0, 300), NGUOI_CAP_NHAT: auth.username || '', NGAY_CAP_NHAT: now };
      var old = existing[key_(p.MA_NHAN_VIEN)];
      if (old) Object.keys(rec).forEach(function (f) { if (String(old[f]) !== String(rec[f])) authWriteField_(sheet, meta, old.__row, f, sheetText_(rec[f]), '@'); });
      else fresh.push(Object.assign({ ID_DIEU_CHINH: 'DC_' + mk.prefix + '_' + p.MA_NHAN_VIEN, THANG: mk.m, NAM: mk.y, MA_NHAN_VIEN: p.MA_NHAN_VIEN, HO_VA_TEN: p.HO_VA_TEN || '' }, rec));
      saved++;
    });
    attAppendRows_(sheet, meta, fresh);
    writeSystemLog_(ss, auth, 'LUONG', 'SUA', 'DIEU_CHINH:' + mk.prefix, null, { dong: saved }, 'Cập nhật khoản cộng/trừ lương tháng ' + mk.m + '/' + mk.y + '.');
  } finally { lock.releaseLock(); }
  return { success: true, saved: saved };
}

/** Lập bảng lương từ bảng công ĐÃ CHỐT + hợp đồng hiệu lực trong tháng + tăng ca đã duyệt + khoản cộng/trừ. */
function buildPayroll(input) {
  input = input || {}; var auth = payrollAuth_(input._sessionToken, 'SUA'), mk = attMonthKey_(input.THANG, input.NAM), cfg = payrollConfig_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (payrollLocked_(ss, mk.m, mk.y)) throw new Error('Bảng lương tháng ' + mk.m + '/' + mk.y + ' đã chốt; mở chốt trước khi lập lại.');
  var sheetRows = ss.getSheetByName('CC_BANG_CONG_THANG') ? readSheet_(ss, 'CC_BANG_CONG_THANG').rows.filter(function (r) { return Number(r.THANG) === mk.m && Number(r.NAM) === mk.y; }) : [];
  if (!sheetRows.length) throw new Error('Chưa có bảng công tháng ' + mk.m + '/' + mk.y + '.');
  if (sheetRows.some(function (r) { return r.TRANG_THAI !== 'Đã chốt'; })) throw new Error('Bảng công tháng ' + mk.m + '/' + mk.y + ' chưa chốt. Chốt bảng công trước khi lập lương.');
  var check = scopeChecker_(ss, auth), monthEnd = mk.prefix + '-' + ('0' + mk.days).slice(-2), contracts = {};
  if (ss.getSheetByName('HOP_DONG_LAO_DONG')) readSheet_(ss, 'HOP_DONG_LAO_DONG').rows.forEach(function (r) {
    if (r.LA_PHU_LUC === 'Có' || r.TRANG_THAI === 'Đã chấm dứt') return; var from; try { from = dateKey_(r.NGAY_HIEU_LUC); } catch (e) { return; } if (from > monthEnd) return;
    var k = key_(r.MA_NHAN_VIEN); if (!contracts[k] || from > contracts[k]._from) { r._from = from; contracts[k] = r; }
  });
  var people = {}; readSheet_(ss, 'DM_NHAN_VIEN').rows.forEach(function (r) { people[key_(r.MA_NHAN_VIEN)] = r; });
  var adj = {}, lastNpt = {};
  if (ss.getSheetByName('LUONG_DIEU_CHINH')) readSheet_(ss, 'LUONG_DIEU_CHINH').rows.forEach(function (r) {
    var k = key_(r.MA_NHAN_VIEN), when = Number(r.NAM) * 12 + Number(r.THANG); if (Number(r.THANG) === mk.m && Number(r.NAM) === mk.y) adj[k] = r;
    if (when <= mk.y * 12 + mk.m && (!lastNpt[k] || when > lastNpt[k].when)) lastNpt[k] = { when: when, n: Number(r.NGUOI_PHU_THUOC || 0) };
  });
  // Ngày làm việc + ngày lễ của tháng lấy từ ghi chú bảng công (khi lập bảng công).
  var note = String(sheetRows[0].GHI_CHU || ''), wd = (note.match(/Ngày làm việc: ([^·]+)/) || [, 'T2,T3,T4,T5,T6,T7'])[1].split(',').map(function (x) { x = x.trim(); return x === 'CN' ? 0 : Number(x.slice(1)) - 1; });
  var hol = {}; ((note.match(/Lễ: ([^·]+)/) || [, ''])[1]).split(',').forEach(function (x) { var p = x.trim().split('/'); if (p.length === 2) hol[mk.prefix + '-' + ('0' + p[0]).slice(-2)] = true; });
  var ot = {}; if (ss.getSheetByName('CC_TANG_CA')) readSheet_(ss, 'CC_TANG_CA').rows.forEach(function (r) {
    if (r.TRANG_THAI !== 'Đã duyệt') return; var d; try { d = parseAttendanceDate_(r.NGAY_TANG_CA); } catch (e) { return; } var iso = dateKey_(d); if (iso.slice(0, 7) !== mk.prefix) return;
    var k = key_(r.MA_NHAN_VIEN), o = ot[k] || (ot[k] = { thuong: 0, nghi: 0, le: 0 }), h = Number(r.SO_GIO || 0);
    if (hol[iso]) o.le += h; else if (wd.indexOf(d.getDay()) === -1) o.nghi += h; else o.thuong += h;
  });
  var now = attDmy_(new Date()), r0 = function (n) { return Math.round(n); }, records = [];
  sheetRows.forEach(function (ts) {
    var k = key_(ts.MA_NHAN_VIEN); if (!check.canSee(ts.MA_NHAN_VIEN)) return;
    var p = people[k] || {}, ct = contracts[k], a = adj[k] || {}, notes = [];
    var base = payNum_(ct && ct.LUONG_CO_BAN || p.LUONG_CO_BAN), allow = payNum_(ct && ct.PHU_CAP), ins = payNum_(ct && ct.LUONG_DONG_BHXH || p.LUONG_DONG_BHXH), type = ct ? ct.LOAI_HD : (p.LOAI_HD || '');
    if (!ct) notes.push('Chưa có hợp đồng – lấy lương trong hồ sơ'); if (!base) notes.push('Chưa có lương cơ bản');
    var std = cfg.CHIA_CONG === 'codinh' ? Number(cfg.CONG_CO_DINH) : Number(ts.CONG_CHUAN || 0), work = Number(ts.TONG_CONG || 0);
    var byWork = std ? r0(base * work / std) : 0, allowWork = std ? r0(allow * Math.min(work, std) / std) : 0, hourly = std ? base / std / 8 : 0;
    var o = ot[k] || { thuong: 0, nghi: 0, le: 0 }, otPay = r0(hourly * (o.thuong * cfg.TC_THUONG + o.nghi * cfg.TC_NGHI + o.le * cfg.TC_LE) / 100), otExempt = r0(otPay - hourly * (o.thuong + o.nghi + o.le));
    var bonus = payNum_(a.THUONG), plus = payNum_(a.KHOAN_CONG_KHAC), gross = byWork + allowWork + otPay + bonus + plus;
    var noIns = (cfg.KHONG_DONG_BH || []).indexOf(type) !== -1 || !ins;
    if (!ins && (cfg.KHONG_DONG_BH || []).indexOf(type) === -1) notes.push('Chưa có lương đóng BHXH trong hợp đồng – chưa trừ bảo hiểm');
    var capS = Math.min(ins, cfg.TRAN_BHXH || ins), capU = Math.min(ins, cfg.TRAN_BHTN || ins);
    var bhxh = noIns ? 0 : r0(capS * cfg.BHXH / 100), bhyt = noIns ? 0 : r0(capS * cfg.BHYT / 100), bhtn = noIns ? 0 : r0(capU * cfg.BHTN / 100), insTotal = bhxh + bhyt + bhtn;
    var npt = a.NGUOI_PHU_THUOC !== undefined && a.NGUOI_PHU_THUOC !== '' ? Number(a.NGUOI_PHU_THUOC) : (lastNpt[k] ? lastNpt[k].n : 0);
    var flat = (cfg.THUE_KHAU_TRU_10 || []).indexOf(type) !== -1, relief = flat ? 0 : cfg.GIAM_TRU_BAN_THAN + npt * cfg.GIAM_TRU_PHU_THUOC;
    var taxable = flat ? gross - otExempt : Math.max(0, gross - otExempt - insTotal - relief);
    var tax = flat ? (gross >= cfg.NGUONG_KHAU_TRU_10 ? r0(gross * 0.1) : 0) : payrollTax_(taxable, cfg);
    if (flat) notes.push('Khấu trừ 10% (' + type + ')');
    var advance = payNum_(a.TAM_UNG), minus = payNum_(a.KHOAN_TRU_KHAC);
    records.push({ ID_BANG_LUONG: 'BL_' + mk.prefix + '_' + ts.MA_NHAN_VIEN, THANG: mk.m, NAM: mk.y, MA_NHAN_VIEN: ts.MA_NHAN_VIEN, HO_VA_TEN: ts.HO_VA_TEN || p.HO_VA_TEN || '', MA_PHONG_BAN: ts.MA_PHONG_BAN || p.MA_PHONG_BAN || '', LOAI_HD: type, SO_HOP_DONG: ct ? ct.SO_HOP_DONG : '',
      LUONG_CO_BAN: base, PHU_CAP: allow, LUONG_DONG_BHXH: ins, CONG_CHUAN: std, TONG_CONG: work, LUONG_THEO_CONG: byWork, PHU_CAP_THEO_CONG: allowWork, GIO_TC_THUONG: o.thuong, GIO_TC_NGHI: o.nghi, GIO_TC_LE: o.le, TIEN_TANG_CA: otPay, TANG_CA_MIEN_THUE: otExempt,
      THUONG: bonus, KHOAN_CONG_KHAC: plus, TONG_THU_NHAP: gross, BHXH: bhxh, BHYT: bhyt, BHTN: bhtn, TONG_BH: insTotal, NGUOI_PHU_THUOC: npt, GIAM_TRU_GIA_CANH: relief, THU_NHAP_TINH_THUE: taxable, THUE_TNCN: tax,
      TAM_UNG: advance, KHOAN_TRU_KHAC: minus, THUC_LINH: gross - insTotal - tax - advance - minus, CTY_DONG_BH: noIns ? 0 : r0(capS * cfg.CTY_BH / 100), TRANG_THAI: 'Nháp', GHI_CHU: notes.join('; '), NGAY_LAP: now });
  });
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var sheet = ensurePayrollSheet_(ss, 'BANG_LUONG'), meta = headers_(sheet), old = {}, fresh = [];
    readSheet_(ss, 'BANG_LUONG').rows.forEach(function (r) { if (Number(r.THANG) === mk.m && Number(r.NAM) === mk.y) old[key_(r.MA_NHAN_VIEN)] = r; });
    records.forEach(function (rec) { var o = old[key_(rec.MA_NHAN_VIEN)]; if (o) Object.keys(rec).forEach(function (f) { if (String(o[f]) !== String(rec[f])) authWriteField_(sheet, meta, o.__row, f, sheetText_(rec[f]), '@'); }); else fresh.push(rec); });
    attAppendRows_(sheet, meta, fresh);
    writeSystemLog_(ss, auth, 'LUONG', 'SUA', 'BANG_LUONG:' + mk.prefix, null, { nhan_vien: records.length }, 'Lập bảng lương tháng ' + mk.m + '/' + mk.y + '.');
  } finally { lock.releaseLock(); }
  return { success: true, count: records.length, total: records.reduce(function (t, r) { return t + r.THUC_LINH; }, 0) };
}

function setPayrollLock(input) {
  input = input || {}; var lockIt = input.lock !== false, mk = attMonthKey_(input.THANG, input.NAM), auth = payrollAuth_(input._sessionToken, 'DUYET');
  if (!lockIt && !authIsAdmin_(auth)) throw new Error('Chỉ Quản trị hệ thống được mở chốt bảng lương.');
  if (authScope_(auth) !== 'all') throw new Error('Chốt bảng lương cần phạm vi dữ liệu Toàn công ty.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sheet = ensurePayrollSheet_(ss, 'BANG_LUONG'), meta = headers_(sheet), list = readSheet_(ss, 'BANG_LUONG').rows.filter(function (r) { return Number(r.THANG) === mk.m && Number(r.NAM) === mk.y; });
    if (!list.length) throw new Error('Chưa lập bảng lương tháng ' + mk.m + '/' + mk.y + '.');
    list.forEach(function (r) { [['TRANG_THAI', lockIt ? 'Đã chốt' : 'Nháp'], ['NGUOI_CHOT', lockIt ? auth.username || '' : ''], ['NGAY_CHOT', lockIt ? attDmy_(new Date()) : '']].forEach(function (pair) { authWriteField_(sheet, meta, r.__row, pair[0], pair[1], '@'); }); });
    writeSystemLog_(ss, auth, 'LUONG', 'DUYET', 'BANG_LUONG:' + mk.prefix, null, { TRANG_THAI: lockIt ? 'Đã chốt' : 'Mở chốt' }, (lockIt ? 'Chốt' : 'Mở chốt') + ' bảng lương tháng ' + mk.m + '/' + mk.y + '.');
    return { success: true, count: list.length };
  } finally { lock.releaseLock(); }
}

/** Chạy một lần trong trình sửa Apps Script để cài lịch nhắc hạn lúc 8 giờ sáng mỗi ngày. */
function setupFormReminderTrigger() {
  requireEditorRun_();
  ScriptApp.getProjectTriggers().forEach(function (trigger) { if (trigger.getHandlerFunction() === 'remindFormExpiry') ScriptApp.deleteTrigger(trigger); });
  ScriptApp.newTrigger('remindFormExpiry').timeBased().everyDays(1).atHour(8).create();
  return { success: true, message: 'Đã cài nhắc hạn biểu mẫu lúc 8 giờ sáng hằng ngày.' };
}

function setupAttendanceData() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  Object.keys(ATTENDANCE_SHEET_HEADERS).forEach(function (name) { ensureAttendanceSheet_(ss, name); });
  SpreadsheetApp.flush();
  return { success: true, message: 'Đã sẵn sàng dữ liệu Chấm công – Nghỉ phép.' };
}

function parseAttendanceDate_(value, label) {
  var text = String(value == null ? '' : value).trim();
  var match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/) || text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) throw new Error((label || 'Ngày') + ' không hợp lệ.');
  var year = match.length === 4 && match[1].length === 4 ? Number(match[1]) : Number(match[3]);
  var month = match.length === 4 && match[1].length === 4 ? Number(match[2]) : Number(match[2]);
  var day = match.length === 4 && match[1].length === 4 ? Number(match[3]) : Number(match[1]);
  var date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) throw new Error((label || 'Ngày') + ' không tồn tại.');
  return date;
}

function dateKey_(value) {
  var date = value instanceof Date ? value : parseAttendanceDate_(value, 'Ngày');
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

/** Loại nghỉ và buổi nghỉ hợp lệ (trùng danh sách trên giao diện). */
const LEAVE_TYPES = ['Nghỉ phép năm', 'Nghỉ ốm đau', 'Nghỉ thai sản', 'Nghỉ không lương', 'Nghỉ việc riêng', 'Khác'];
const LEAVE_HALF_DAYS = ['Cả ngày', 'Buổi sáng', 'Buổi chiều'];

/* Đợt B: dữ liệu mẫu chuẩn cho danh mục còn trống + số dư phép năm (Điều 113, 114 BLLĐ 2019). */
const CATALOG_SEEDS = {
  DM_LOAI_HOP_DONG: [
    ['THUVIEC', 'Thử việc', { THOI_HAN_MAC_DINH_THANG: '2', GHI_CHU: 'Tối đa 60 ngày (cao đẳng trở lên), 30 ngày (trung cấp), 6 ngày (công việc khác) – Điều 25 BLLĐ 2019.' }],
    ['XDTH', 'Xác định thời hạn', { THOI_HAN_MAC_DINH_THANG: '12', GHI_CHU: 'Không quá 36 tháng; chỉ ký thêm 1 lần, lần tiếp theo phải là HĐ không xác định thời hạn – Điều 20.' }],
    ['KXDTH', 'Không xác định thời hạn', { GHI_CHU: 'Không ghi thời hạn chấm dứt – Điều 20.' }],
    ['THOIVU', 'Hợp đồng thời vụ', { THOI_HAN_MAC_DINH_THANG: '3', GHI_CHU: 'BLLĐ 2019 không còn loại này; chỉ dùng tra cứu hợp đồng cũ.' }],
    ['KHOANVIEC', 'Hợp đồng khoán việc', { GHI_CHU: 'Hợp đồng dịch vụ theo Bộ luật Dân sự, không phải hợp đồng lao động.' }],
    ['CTV', 'Cộng tác viên', { GHI_CHU: 'Hợp đồng dịch vụ/cộng tác, không phải hợp đồng lao động.' }]
  ],
  DM_CHINH_SACH_PHEP: [
    ['CSP_CHUAN', 'Phép năm tiêu chuẩn', { SO_NGAY_PHEP_NAM: '12', DOI_TUONG_AP_DUNG: 'Tất cả nhân viên (mặc định)', GHI_CHU: 'Điều 113 BLLĐ 2019; cứ đủ 5 năm làm việc được thêm 1 ngày (Điều 114).' }],
    ['CSP_14', 'Phép năm 14 ngày', { SO_NGAY_PHEP_NAM: '14', DOI_TUONG_AP_DUNG: 'Người chưa thành niên, người khuyết tật, công việc nặng nhọc – độc hại – nguy hiểm', GHI_CHU: 'Điều 113 khoản 1 điểm b.' }],
    ['CSP_16', 'Phép năm 16 ngày', { SO_NGAY_PHEP_NAM: '16', DOI_TUONG_AP_DUNG: 'Công việc đặc biệt nặng nhọc – độc hại – nguy hiểm', GHI_CHU: 'Điều 113 khoản 1 điểm c.' }]
  ],
  DM_CHI_NHANH: [['PHILONG', 'PHI LONG', { GHI_CHU: 'Đơn vị công tác' }], ['ATOMA', 'ATOMA', { GHI_CHU: 'Đơn vị công tác' }]],
  DM_DIA_DIEM: [['HAMNGHI', 'Trụ sở Hàm Nghi', { MA_CHI_NHANH: 'PHILONG', DIA_CHI: '152-158 Hàm Nghi, P. Thanh Khê, TP. Đà Nẵng' }]]
};

function seedCatalogDefaults(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'DANH_MUC', 'THEM');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), added = {};
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    Object.keys(CATALOG_SEEDS).forEach(function (name) {
      if (input.sheet && input.sheet !== name) return;
      var def = CATALOG_DEFS[name], sheet = ss.getSheetByName(name);
      if (!def) return;
      if (!sheet) { sheet = ss.insertSheet(name); sheet.setFrozenRows(1); }
      ensureColumns_(sheet, [def.id, def.code, def.name].concat(def.fields.filter(function (f) { return f !== 'GHI_CHU'; }), ['TRANG_THAI', 'GHI_CHU', 'NGAY_CAP_NHAT']));
      var meta = headers_(sheet), rows = readSheet_(ss, name).rows, n = 0;
      CATALOG_SEEDS[name].forEach(function (seed) {
        // Không ghi đè: bỏ qua mục đã có cùng mã hoặc cùng tên.
        if (rows.some(function (row) { return key_(row[def.code]) === key_(seed[0]) || key_(row[def.name]) === key_(seed[1]); })) return;
        var record = {}; Object.keys(seed[2]).forEach(function (k) { record[k] = seed[2][k]; });
        record[def.code] = seed[0]; record[def.name] = seed[1]; record[def.id] = def.prefix + '-' + Utilities.getUuid().slice(0, 8).toUpperCase();
        record.TRANG_THAI = 'Hoạt động'; record.NGAY_CAP_NHAT = today;
        appendFormRecord_(sheet, meta, record); n++;
      });
      if (n) added[name] = n;
    });
    SpreadsheetApp.flush();
    if (Object.keys(added).length) writeSystemLog_(ss, auth, 'DANH_MUC', 'THEM', 'MAU_CHUAN', null, added, 'Nạp danh mục mẫu chuẩn.');
  } finally {
    lock.releaseLock();
  }
  return { ok: true, added: added };
}

function leaveWorkdays_(from, to, part, year, workDays) {
  var n = 0;
  for (var d = new Date(from.getTime()); d <= to; d.setDate(d.getDate() + 1)) if (d.getFullYear() === year && workDays.indexOf(d.getDay()) !== -1) n += part;
  return n;
}

// Số dư phép năm: được hưởng (theo chính sách, tỷ lệ theo tháng nếu vào làm trong năm, +1 ngày mỗi đủ 5 năm), đã nghỉ (đơn Đã duyệt), chờ duyệt.
function leaveBalanceCore_(ss, people, year) {
  var policies = ss.getSheetByName('DM_CHINH_SACH_PHEP') ? readSheet_(ss, 'DM_CHINH_SACH_PHEP').rows.filter(function (r) { return r.MA_CHINH_SACH_PHEP && key_(r.TRANG_THAI) !== key_('Ngừng hoạt động'); }) : [];
  var byCode = {}; policies.forEach(function (r) { byCode[key_(r.MA_CHINH_SACH_PHEP)] = r; });
  var fallback = byCode[key_('CSP_CHUAN')] || policies.filter(function (r) { return plain_(r.DOI_TUONG_AP_DUNG).indexOf('tat ca') !== -1; })[0] || null;
  var workDays = attWorkDays_(), used = {}, pending = {};
  if (ss.getSheetByName('CC_NGHI_PHEP')) readSheet_(ss, 'CC_NGHI_PHEP').rows.forEach(function (row) {
    if (key_(row.LOAI_NGHI) !== key_('Nghỉ phép năm')) return;
    var st = key_(row.TRANG_THAI), bucket = st === key_('Đã duyệt') ? used : (st === key_('Chờ duyệt') ? pending : null);
    if (!bucket) return;
    var from, to; try { from = parseAttendanceDate_(row.TU_NGAY); to = parseAttendanceDate_(row.DEN_NGAY); } catch (e) { return; }
    var k = key_(row.MA_NHAN_VIEN);
    bucket[k] = (bucket[k] || 0) + leaveWorkdays_(from, to, row.BUOI_NGHI && row.BUOI_NGHI !== 'Cả ngày' ? 0.5 : 1, year, workDays);
  });
  return people.map(function (p) {
    var policy = (p.MA_CHINH_SACH_PHEP && byCode[key_(p.MA_CHINH_SACH_PHEP)]) || fallback, base = policy ? Number(String(policy.SO_NGAY_PHEP_NAM).replace(',', '.')) : 12;
    if (!isFinite(base) || base <= 0) base = 12;
    var start = null; try { start = p.NGAY_VAO_LAM ? parseAttendanceDate_(p.NGAY_VAO_LAM) : null; } catch (e) {}
    var months = 12, senior = 0;
    if (start) {
      if (start.getFullYear() > year) months = 0;
      else if (start.getFullYear() === year) months = Math.max(0, 12 - start.getMonth() - (start.getDate() > 15 ? 1 : 0));
      var yearsAtEnd = year - start.getFullYear(); // tính đến 31/12 của năm
      senior = Math.max(0, Math.floor(yearsAtEnd / 5));
    }
    var entitled = Math.round(base * months / 12 * 2) / 2 + (months === 12 ? senior : 0);
    var k = key_(p.MA_NHAN_VIEN), u = used[k] || 0, w = pending[k] || 0;
    return { MA_NHAN_VIEN: p.MA_NHAN_VIEN, HO_VA_TEN: String(p.HO_VA_TEN || ''), MA_PHONG_BAN: p.MA_PHONG_BAN || '', CHINH_SACH: policy ? policy.TEN_CHINH_SACH_PHEP : 'Mặc định 12 ngày',
      CO_BAN: base, SO_THANG: months, THAM_NIEN: months === 12 ? senior : 0, DUOC_HUONG: entitled, DA_NGHI: u, CHO_DUYET: w, CON_LAI: entitled - u, CON_LAI_SAU_DUYET: entitled - u - w, THIEU_NGAY_VAO_LAM: !start };
  });
}

function getLeaveBalances(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'XEM');
  var year = Number(input.year) || new Date().getFullYear();
  if (year < 2000 || year > 2100) throw new Error('Năm không hợp lệ.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), code = String(input.code || '').trim();
  var people = attEmployees_(ss, auth).filter(function (p) { return key_(p.TRANG_THAI) !== key_('Nghỉ việc') && (!code || key_(p.MA_NHAN_VIEN) === key_(code)); });
  return { year: year, items: leaveBalanceCore_(ss, people, year) };
}

function saveLeaveRequest(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'THEM');
  var employeeCode = String(input.MA_NHAN_VIEN || '').trim();
  var leaveType = String(input.LOAI_NGHI || '').trim();
  var halfDay = String(input.BUOI_NGHI || 'Cả ngày').trim();
  if (!employeeCode) throw new Error('Vui lòng chọn nhân viên.');
  // Chỉ gửi đơn nghỉ cho nhân viên trong phạm vi dữ liệu (phạm vi Bản thân: chính mình).
  if (!scopeChecker_(null, auth).canSee(employeeCode)) throw new Error(authScope_(auth) === 'self' ? 'Tài khoản chỉ được gửi đơn nghỉ cho chính mình.' : 'Nhân viên này ngoài phạm vi dữ liệu của tài khoản.');
  if (!leaveType) throw new Error('Vui lòng chọn loại nghỉ.');
  if (LEAVE_TYPES.indexOf(leaveType) === -1) throw new Error('Loại nghỉ không hợp lệ.');
  if (LEAVE_HALF_DAYS.indexOf(halfDay) === -1) throw new Error('Buổi nghỉ không hợp lệ.');
  var fromDate = parseAttendanceDate_(input.TU_NGAY, 'Từ ngày');
  var toDate = parseAttendanceDate_(input.DEN_NGAY, 'Đến ngày');
  if (toDate.getTime() < fromDate.getTime()) throw new Error('Đến ngày phải bằng hoặc sau Từ ngày.');
  if (halfDay !== 'Cả ngày' && dateKey_(fromDate) !== dateKey_(toDate)) throw new Error('Nghỉ buổi chỉ áp dụng cho một ngày.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var employee = masterRowByCode_(ss, 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', employeeCode);
    if (!employee) throw new Error('Không tìm thấy nhân viên đã chọn.');
    var sheet = ensureAttendanceSheet_(ss, 'CC_NGHI_PHEP');
    var existing = readSheet_(ss, 'CC_NGHI_PHEP').rows;
    var fromKey = dateKey_(fromDate), toKey = dateKey_(toDate);
    var overlap = existing.some(function (row) {
      var status = plain_(row.TRANG_THAI);
      if (key_(row.MA_NHAN_VIEN) !== key_(employeeCode) || status.indexOf('tu choi') !== -1 || status.indexOf('huy') !== -1) return false;
      try {
        var rowFrom = dateKey_(row.TU_NGAY), rowTo = dateKey_(row.DEN_NGAY);
        return rowFrom <= toKey && rowTo >= fromKey;
      } catch (error) {
        return false;
      }
    });
    if (overlap) throw new Error('Nhân viên đã có đơn nghỉ trong khoảng thời gian này.');
    var meta = headers_(sheet), days = Math.round((toDate.getTime() - fromDate.getTime()) / 86400000) + 1;
    if (halfDay !== 'Cả ngày') days = 0.5;
    var actor = auth.username || auth.email || 'Hệ thống';
    var record = { ID_DON_NGHI:'NP_'+Utilities.getUuid(), MA_NHAN_VIEN:employeeCode, HO_VA_TEN:employee.HO_VA_TEN||'', LOAI_NGHI:leaveType, TU_NGAY:fromDate, DEN_NGAY:toDate, BUOI_NGHI:halfDay, SO_NGAY_NGHI:days, LY_DO:sheetText_(String(input.LY_DO||'').trim().slice(0,2000)), TEP_DINH_KEM:sheetText_(String(input.TEP_DINH_KEM||'').trim().slice(0,500)), TRANG_THAI:'Chờ duyệt', NGUOI_TAO:actor, NGAY_TAO:new Date(), NGUOI_DUYET:'', NGAY_DUYET:'', GHI_CHU_DUYET:'' };
    var rowNumber = Math.max(2, sheet.getLastRow() + 1);
    sheet.getRange(rowNumber, 1, 1, meta.headers.length).setValues([meta.headers.map(function (header) { return header ? (record[header] == null ? '' : record[header]) : ''; })]);
    ['ID_DON_NGHI', 'MA_NHAN_VIEN'].forEach(function (field) { if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('@'); });
    ['TU_NGAY', 'DEN_NGAY'].forEach(function (field) { if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('dd/MM/yyyy'); });
    if (meta.columns.NGAY_TAO) sheet.getRange(rowNumber, meta.columns.NGAY_TAO).setNumberFormat('dd/MM/yyyy HH:mm');
    writeSystemLog_(ss, auth, 'NGHI_PHEP', 'THEM', record.ID_DON_NGHI, null, record, 'Tạo đơn nghỉ.');
    var warning = '';
    if (leaveType === 'Nghỉ phép năm') {
      SpreadsheetApp.flush();
      var balance = leaveBalanceCore_(ss, [employee], fromDate.getFullYear())[0];
      if (balance && balance.CON_LAI_SAU_DUYET < 0) warning = 'Vượt số ngày phép năm ' + fromDate.getFullYear() + ': được hưởng ' + balance.DUOC_HUONG + ', đã nghỉ ' + balance.DA_NGHI + ', chờ duyệt ' + balance.CHO_DUYET + ' ngày.';
    }
    return { success:true, id:record.ID_DON_NGHI, warning: warning };
  } finally {
    lock.releaseLock();
  }
}

function updateLeaveRequestStatus(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NGHI_PHEP', 'DUYET');
  var id = String(input.ID_DON_NGHI || '').trim(), status = String(input.TRANG_THAI || '').trim();
  if (!id) throw new Error('Thiếu đơn nghỉ cần xử lý.');
  if (['Đã duyệt', 'Từ chối', 'Đã hủy'].indexOf(status) === -1) throw new Error('Trạng thái đơn nghỉ không hợp lệ.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
  var sheet = ensureAttendanceSheet_(ss, 'CC_NGHI_PHEP'), meta = headers_(sheet);
  var values = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, meta.headers.length).getDisplayValues() : [];
  var index = values.findIndex(function (row) { return key_(row[meta.columns.ID_DON_NGHI - 1]) === key_(id); });
  if (index === -1) throw new Error('Không tìm thấy đơn nghỉ.');
  var rowNumber = index + 2, actor = auth.username || auth.email || 'Hệ thống', before = objectFromRow_(meta, values[index]);
  // Chỉ xử lý đơn đang chờ duyệt (khớp các nút trên giao diện); đơn đã duyệt/từ chối/hủy không đổi lại được.
  if (plain_(before.TRANG_THAI) !== 'cho duyet') throw new Error('Đơn nghỉ đang ở trạng thái "' + (before.TRANG_THAI || 'chưa có') + '", không thể chuyển sang "' + status + '".');
  if (!scopeChecker_(ss, auth).canSee(before.MA_NHAN_VIEN)) throw new Error('Đơn nghỉ của nhân viên ngoài phạm vi dữ liệu của tài khoản.');
  // Không tự duyệt đơn của mình (trừ Quản trị hệ thống).
  if (!authIsAdmin_(auth) && ((auth.employeeCode && key_(before.MA_NHAN_VIEN) === key_(auth.employeeCode)) || key_(before.NGUOI_TAO) === key_(auth.username))) throw new Error('Không được tự xử lý đơn nghỉ của mình hoặc do mình gửi.');
  sheet.getRange(rowNumber, meta.columns.TRANG_THAI).setValue(status);
  if (meta.columns.NGUOI_DUYET) sheet.getRange(rowNumber, meta.columns.NGUOI_DUYET).setValue(actor);
  if (meta.columns.NGAY_DUYET) sheet.getRange(rowNumber, meta.columns.NGAY_DUYET).setValue(new Date()).setNumberFormat('dd/MM/yyyy HH:mm');
  if (meta.columns.GHI_CHU_DUYET) sheet.getRange(rowNumber, meta.columns.GHI_CHU_DUYET).setValue(sheetText_(String(input.GHI_CHU_DUYET || '').trim().slice(0, 1000)));
  var after = objectFromRow_(meta, sheet.getRange(rowNumber, 1, 1, meta.headers.length).getDisplayValues()[0]);
  } finally {
    lock.releaseLock();
  }
  writeSystemLog_(ss, auth, 'NGHI_PHEP', 'DUYET', id, before, after, 'Cập nhật trạng thái đơn nghỉ.');
  return { success:true };
}

function workHistoryType_(before, after) {
  if (key_(before.MA_PHONG_BAN) !== key_(after.MA_PHONG_BAN)) return 'Điều chuyển phòng ban';
  if (key_(before.MA_BO_PHAN) !== key_(after.MA_BO_PHAN)) return 'Điều chuyển bộ phận';
  if (key_(before.MA_NHOM) !== key_(after.MA_NHOM)) return 'Điều chuyển nhóm';
  if (key_(before.MA_CHUC_VU) !== key_(after.MA_CHUC_VU)) return 'Thay đổi chức vụ';
  if (key_(before.TRANG_THAI) !== key_(after.TRANG_THAI)) {
    if (plain_(after.TRANG_THAI).indexOf('nghi viec') !== -1) return 'Nghỉ việc';
    if (plain_(before.TRANG_THAI).indexOf('nghi viec') !== -1) return 'Quay lại làm việc';
    if (plain_(after.TRANG_THAI).indexOf('tam nghi') !== -1) return 'Tạm nghỉ';
    return 'Cập nhật trạng thái';
  }
  if(key_(before.LOAI_HD)!==key_(after.LOAI_HD))return 'Thay đổi loại hợp đồng';
  if(String(before.LUONG_CO_BAN||'').replace(/[^0-9]/g,'')!==String(after.LUONG_CO_BAN||'').replace(/[^0-9]/g,''))return 'Cập nhật lương';
  return '';
}

function appendWorkHistory_(ss, before, after, input, auth) {
  var type = workHistoryType_(before, after);
  if (!type) return false;
  var sheet = ensureWorkHistorySheet_(ss);
  var meta = headers_(sheet);
  var now = new Date();
  var effective = String(input.NGAY_HIEU_LUC || '').trim() ? parseAttendanceDate_(input.NGAY_HIEU_LUC, 'Ngày hiệu lực') : now;
  var actor = auth && (auth.username || auth.email) || Session.getActiveUser().getEmail() || 'Hệ thống';
  var record = {
    ID_LICH_SU: 'LS_' + Utilities.getUuid(),
    MA_NHAN_VIEN: after.MA_NHAN_VIEN || before.MA_NHAN_VIEN || '',
    HO_VA_TEN: after.HO_VA_TEN || before.HO_VA_TEN || '',
    NGAY_HIEU_LUC: effective,
    LOAI_BIEN_DONG: type,
    MA_PHONG_BAN_CU: before.MA_PHONG_BAN || '', MA_BO_PHAN_CU: before.MA_BO_PHAN || '',
    MA_NHOM_CU: before.MA_NHOM || '', MA_CHUC_VU_CU: before.MA_CHUC_VU || '',
    MA_PHONG_BAN_MOI: after.MA_PHONG_BAN || '', MA_BO_PHAN_MOI: after.MA_BO_PHAN || '',
    MA_NHOM_MOI: after.MA_NHOM || '', MA_CHUC_VU_MOI: after.MA_CHUC_VU || '',
    TRANG_THAI_CU: before.TRANG_THAI || '', TRANG_THAI_MOI: after.TRANG_THAI || '',
    SO_QUYET_DINH: String(input.SO_QUYET_DINH || '').trim(),
    GHI_CHU: String(input.GHI_CHU_LICH_SU || '').trim() || (type==='Cập nhật lương'?'Lương cơ bản: '+String(before.LUONG_CO_BAN||'—')+' → '+String(after.LUONG_CO_BAN||'—'):''),
    LOAI_HD_CU:before.LOAI_HD||'', LOAI_HD_MOI:after.LOAI_HD||'', LUONG_CU:before.LUONG_CO_BAN||'', LUONG_MOI:after.LUONG_CO_BAN||'',
    NGUOI_TAO: actor, NGAY_TAO: now, TRANG_THAI: 'Đã ghi nhận'
  };
  var rowNumber = Math.max(2, sheet.getLastRow() + 1);
  var values = meta.headers.map(function (header) { return header ? (record[header] == null ? '' : record[header]) : ''; });
  sheet.getRange(rowNumber, 1, 1, meta.headers.length).setValues([values]);
  ['ID_LICH_SU', 'MA_NHAN_VIEN', 'SO_QUYET_DINH'].forEach(function (field) {
    if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('@');
  });
  ['NGAY_HIEU_LUC', 'NGAY_TAO'].forEach(function (field) {
    if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('dd/MM/yyyy HH:mm');
  });
  return true;
}

function saveTransferProposal(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'LUAN_CHUYEN', 'THEM');
  var code = String(input.MA_NHAN_VIEN || '').trim();
  if (!code) throw new Error('Vui lòng chọn nhân viên.');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (String(input.MA_PHONG_BAN || '').trim()) input.MA_PHONG_BAN = requireMasterCode_(ss, 'DM_PHONG_BAN', 'MA_PHONG_BAN', input.MA_PHONG_BAN, 'phòng ban');
  if (String(input.MA_CHUC_VU || '').trim()) input.MA_CHUC_VU = requireMasterCode_(ss, 'DM_CHUC_VU', 'MA_CHUC_VU', input.MA_CHUC_VU, 'chức vụ');
  if (String(input.MA_BO_PHAN || '').trim()) input.MA_BO_PHAN = requireMasterCode_(ss, 'DM_BO_PHAN', 'MA_BO_PHAN', input.MA_BO_PHAN, 'bộ phận');
  // Ghi dòng mới trong khóa: hai đề xuất cùng lúc không ghi đè cùng một dòng.
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
  var employeeSheet = ss.getSheetByName('DM_NHAN_VIEN');
  if (!employeeSheet) throw new Error('Không tìm thấy sheet DM_NHAN_VIEN.');
  var employeeMeta = headers_(employeeSheet);
  var values = employeeSheet.getDataRange().getDisplayValues();
  var row = values.slice(1).map(function (r, i) { return { row: r, number: i + 2 }; }).filter(function (item) { return key_(item.row[employeeMeta.columns.MA_NHAN_VIEN - 1]) === key_(code); })[0];
  if (!row) throw new Error('Không tìm thấy nhân viên.');
  if (!scopeChecker_(ss, auth).canSee(code)) throw new Error('Nhân viên này ngoài phạm vi dữ liệu của tài khoản.');
  var before = objectFromRow_(employeeMeta, row.row), sheet = ensureWorkHistorySheet_(ss), meta = headers_(sheet), now = new Date();
  var record = { ID_LICH_SU:'LS_'+Utilities.getUuid(), MA_NHAN_VIEN:before.MA_NHAN_VIEN, HO_VA_TEN:before.HO_VA_TEN, NGAY_HIEU_LUC:(String(input.NGAY_HIEU_LUC||'').trim()?parseAttendanceDate_(input.NGAY_HIEU_LUC,'Ngày hiệu lực'):now), LOAI_BIEN_DONG:'Đề xuất điều chuyển', MA_PHONG_BAN_CU:before.MA_PHONG_BAN||'', MA_BO_PHAN_CU:before.MA_BO_PHAN||'', MA_NHOM_CU:before.MA_NHOM||'', MA_CHUC_VU_CU:before.MA_CHUC_VU||'', MA_PHONG_BAN_MOI:input.MA_PHONG_BAN||'', MA_BO_PHAN_MOI:input.MA_BO_PHAN||'', MA_NHOM_MOI:before.MA_NHOM||'', MA_CHUC_VU_MOI:input.MA_CHUC_VU||'', SO_QUYET_DINH:recruitText_(input.SO_QUYET_DINH,100), GHI_CHU:recruitText_(input.GHI_CHU_LICH_SU,1000), NGUOI_TAO:auth.username||auth.email||'Hệ thống', NGAY_TAO:now, TRANG_THAI:'Chờ duyệt' };
  sheet.getRange(Math.max(2,sheet.getLastRow()+1),1,1,meta.headers.length).setValues([meta.headers.map(function(h){return h ? (record[h]||'') : '';})]);
  } finally {
    lock.releaseLock();
  }
  writeSystemLog_(ss, auth, 'LUAN_CHUYEN', 'THEM', record.ID_LICH_SU, null, record, 'Tạo đề xuất điều chuyển.');
  return { success:true };
}

/** Chạy một lần để tạo danh mục Phòng ban → Bộ phận → Nhóm, không xóa dữ liệu cũ. */
function setupOrganizationHierarchy() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var definitions = {
    DM_BO_PHAN: ['ID_BO_PHAN', 'MA_BO_PHAN', 'TEN_BO_PHAN', 'MA_PHONG_BAN', 'TRANG_THAI', 'GHI_CHU', 'NGAY_CAP_NHAT'],
    DM_NHOM: ['ID_NHOM', 'MA_NHOM', 'TEN_NHOM', 'MA_BO_PHAN', 'TRANG_THAI', 'GHI_CHU', 'NGAY_CAP_NHAT']
  };
  var created = [];
  Object.keys(definitions).forEach(function (name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      created.push(name);
    }
    ensureColumns_(sheet, definitions[name]);
    sheet.setFrozenRows(1);
  });
  var employees = ss.getSheetByName('DM_NHAN_VIEN');
  if (!employees) throw new Error('Không tìm thấy sheet DM_NHAN_VIEN.');
  ensureColumns_(employees, ['MA_BO_PHAN', 'MA_NHOM']);
  SpreadsheetApp.flush();
  return {
    success: true,
    createdSheets: created,
    message: 'Đã sẵn sàng danh mục DM_BO_PHAN, DM_NHOM và hai cột liên kết trong DM_NHAN_VIEN.'
  };
}

function readSheet_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) return { headers: [], rows: [], missing: true };
  var values = sheet.getDataRange().getDisplayValues();
  if (!values.length) return { headers: [], rows: [], meta: { headers: [], columns: {} } };
  var meta = headersFromRow_(values[0]);
  if (values.length < 2) return { headers: meta.headers.filter(String), rows: [], meta: meta };
  var rows = [];
  values.slice(1).forEach(function (row, offset) {
    if (!row.some(function (value) { return String(value || '').trim() !== ''; })) return;
    var item = {};
    meta.headers.forEach(function (header, index) {
      if (header) item[header] = row[index] || '';
    });
    Object.defineProperty(item, '__row', { value: offset + 2, enumerable: false });
    rows.push(item);
  });
  return { headers: meta.headers.filter(String), rows: rows, meta: meta };
}

function authCanSheet_(auth, name) {
  if (authIsAdmin_(auth)) return true;
  var modules = AUTH_SHEET_MODULES[name], perms = auth && auth.permissions;
  if (!modules) return true;
  if (!perms) return false;
  var list = modules === '*' ? Object.keys(perms) : modules;
  return list.some(function (code) { return String(perms[code] || '').charAt(0) === '1'; });
}

function requestedDataSheets_(names) {
  if (!Array.isArray(names) || !names.length) return APP_BOOTSTRAP_SHEETS.slice();
  var allowed = {}, seen = {}, result = [];
  DATA_SHEETS.forEach(function (name) { allowed[name] = true; });
  names.forEach(function (name) {
    var value = String(name || '').trim();
    if (allowed[value] && !seen[value]) { seen[value] = true; result.push(value); }
  });
  return result.length ? result : APP_BOOTSTRAP_SHEETS.slice();
}

function getAppData(input) {
  var startedAt = Date.now(), isRequest = input && typeof input === 'object', sessionToken = isRequest ? input._sessionToken : input;
  var auth = requireAuth_(sessionToken), requested = isRequest ? requestedDataSheets_(input.sheets) : DATA_SHEETS.slice();
  var data = {};
  // Máy chủ lọc theo quyền XEM: ẩn menu thôi chưa đủ, sheet không được phép trả về rỗng.
  requested = requested.filter(function (name) {
    if (authCanSheet_(auth, name)) return true;
    data[name] = { headers: [], rows: [], denied: true };
    return false;
  });
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    // Bổ sung mẫu mặc định theo kiểu không phá dữ liệu cũ; chỉ chạy khi danh mục trong mã nguồn đổi.
    if (['DM_BIEU_MAU', 'PHIEU_BIEU_MAU', 'DM_DIEU_KHOAN', 'DM_CONG_TY'].some(function (name) { return requested.indexOf(name) !== -1; })) ensureFormCatalog_(ss);
    if (['TUYEN_DUNG_NHU_CAU', 'TUYEN_DUNG_UNG_VIEN', 'TUYEN_DUNG_PHONG_VAN'].some(function (name) { return requested.indexOf(name) !== -1; })) { try { ensureRecruitSheets_(ss); } catch (error) {} }
    if (requested.indexOf('HOP_DONG_LAO_DONG') !== -1) ensureContractSheet_(ss);
    ['BANG_LUONG', 'LUONG_DIEU_CHINH'].forEach(function (name) { if (requested.indexOf(name) !== -1) ensurePayrollSheet_(ss, name); });
    var cachedNames = requested.filter(function (name) { return SHEET_CACHE_NAMES_.indexOf(name) !== -1; });
    if (cachedNames.length) {
      try {
        var cached = readSheetsCached_(ss, cachedNames, isRequest && input.fresh === true);
        cachedNames.forEach(function (name) { data[name] = cached[name]; });
      } catch (error) {}
    }
    requested.forEach(function (name) {
      if (data[name]) return;
      try {
        data[name] = readSheet_(ss, name);
      } catch (error) {
        // Một danh mục lỗi không được làm danh bạ nhân viên ngừng chạy.
        data[name] = { headers: [], rows: [], error: String(error && error.message || error) };
      }
    });
  } catch (error) {
    var message = String(error && error.message || error);
    data.DM_NHAN_VIEN = {
      headers: [],
      rows: [],
      error: 'Không mở được bảng dữ liệu. Hãy triển khai Web App với mục “Thực thi ứng dụng với tư cách: Tôi” và cấp quyền cho Apps Script. Chi tiết: ' + message
    };
  }
  try { recruitFilterData_(SpreadsheetApp.openById(SPREADSHEET_ID), auth, data); } catch (error) { ['TUYEN_DUNG_NHU_CAU', 'TUYEN_DUNG_UNG_VIEN', 'TUYEN_DUNG_PHONG_VAN'].forEach(function (name) { if (data[name]) data[name] = { headers: [], rows: [], error: String(error && error.message || error) }; }); }
  var level = authLevel_(auth);
  if (data.DM_NHAN_VIEN && Array.isArray(data.DM_NHAN_VIEN.rows) && level < 2) {
    var hidden = hiddenEmployeeFields_(level);
    data.DM_NHAN_VIEN.rows = data.DM_NHAN_VIEN.rows.map(function (row) { return stripEmployeeRow_(row, level); });
    if (Array.isArray(data.DM_NHAN_VIEN.headers)) data.DM_NHAN_VIEN.headers = data.DM_NHAN_VIEN.headers.filter(function (header) { return !isFieldInList_(header, hidden); });
    delete data.DM_NHAN_VIEN.meta;
  }
  ['BANG_LUONG', 'LUONG_DIEU_CHINH'].forEach(function (name) { if (data[name] && level < 2) data[name] = { headers: [], rows: [], denied: true }; else if (data[name]) delete data[name].meta; });
  if (data.HOP_DONG_LAO_DONG && Array.isArray(data.HOP_DONG_LAO_DONG.rows)) {
    if (level < 1) data.HOP_DONG_LAO_DONG.rows = [];
    else if (level < 2) data.HOP_DONG_LAO_DONG.rows = data.HOP_DONG_LAO_DONG.rows.map(function (row) { var copy = {}; Object.keys(row).forEach(function (k) { if (CONTRACT_SALARY_FIELDS.indexOf(k) === -1) copy[k] = row[k]; }); return copy; });
    delete data.HOP_DONG_LAO_DONG.meta;
  }
  // Lọc theo phạm vi dữ liệu của vai trò (Toàn công ty / Phòng ban / Bản thân). Tuyển dụng có bộ lọc riêng ở trên.
  var scopeCheck = authScope_(auth) === 'all' ? null : scopeChecker_(null, auth);
  if (scopeCheck) {
    Object.keys(data).forEach(function (name) {
      if (!data[name] || !Array.isArray(data[name].rows) || /^TUYEN_DUNG_/.test(name)) return;
      data[name].rows = data[name].rows.filter(function (row) {
        if (name === 'PHIEU_BIEU_MAU') return formRowVisible_(auth, row, scopeCheck);
        if (name === 'DM_NHAN_VIEN') return scopeCheck.canSee(row.MA_NHAN_VIEN) || scopeCheck.canSeeDept(row.MA_PHONG_BAN);
        return !Object.prototype.hasOwnProperty.call(row, 'MA_NHAN_VIEN') || scopeCheck.canSee(row.MA_NHAN_VIEN);
      });
    });
  }
  // Đo thời gian máy chủ: xem trong Apps Script > Lần thực thi.
  console.log('getAppData ' + (Date.now() - startedAt) + ' ms: ' + requested.join(','));
  return data;
}

/**
 * Chuyển sang Cloudflare: chạy MỘT LẦN trong trình soạn thảo Apps Script (Run → exportAllData).
 * Xuất mọi sheet (giá trị hiển thị) ra một tệp JSON trong Drive của chủ dự án, KHÔNG chia sẻ.
 * Tệp chứa dữ liệu nhân sự và mã băm mật khẩu: tải về để nhập vào Cloudflare rồi XÓA khỏi Drive.
 * Không xuất phiên đăng nhập; ghi kèm danh sách tệp ảnh/PDF trên Drive để chuyển ở đợt sau.
 */
function exportAllData() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), sheets = [], files = {};
  ss.getSheets().forEach(function (sheet) {
    var values = sheet.getLastRow() ? sheet.getDataRange().getDisplayValues() : [];
    var headers = values.length ? values[0] : [];
    sheets.push({ name: sheet.getName(), headers: headers, rows: values.slice(1) });
    headers.forEach(function (header, index) {
      if (['ANH_DAI_DIEN', 'LINK_PDF', 'LINK_CV', 'TEP_DINH_KEM'].indexOf(String(header).trim()) === -1) return;
      values.slice(1).forEach(function (row) {
        var match = String(row[index] || '').match(/(?:\/d\/|[?&]id=)([A-Za-z0-9_-]{15,})/) || String(row[index] || '').match(/^([A-Za-z0-9_-]{25,})$/);
        if (match) files[match[1]] = sheet.getName() + '.' + header;
      });
    });
  });
  var props = PropertiesService.getScriptProperties().getProperties(), keep = {};
  Object.keys(props).forEach(function (key) { if (key.indexOf(AUTH_SESSION_PREFIX) !== 0) keep[key] = props[key]; });
  var payload = JSON.stringify({ exportedAt: new Date().toISOString(), spreadsheet: ss.getName(), sheets: sheets, props: keep, driveFiles: files });
  var name = 'PHI LONG HR - xuat du lieu ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH-mm') + '.json';
  var file = DriveApp.createFile(Utilities.newBlob(payload, 'application/json', name));
  var summary = sheets.map(function (item) { return item.name + ': ' + item.rows.length; }).join(', ');
  Logger.log('Đã xuất ' + sheets.length + ' sheet (' + summary + '). Tệp: ' + file.getUrl() + ' — tải về rồi xóa khỏi Drive.');
  return { success: true, file: file.getUrl(), sheets: sheets.length, driveFiles: Object.keys(files).length };
}

/**
 * Chuyển sang Cloudflare (sau exportAllData): xuất nội dung tệp Drive của biểu mẫu (văn bản soạn tự do, PDF đã lưu)
 * thành các tệp JSON (base64) trong Drive của chủ dự án. Mỗi lần chạy xuất tối đa ~20 MB / 4 phút;
 * nhật ký ghi "CHẠY LẠI" khi còn tệp chưa xuất. Chạy resetExportFormFiles() để làm lại từ đầu.
 */
function exportFormFiles() {
  requireEditorRun_();
  var started = Date.now(), store = PropertiesService.getScriptProperties(), cursor = Number(store.getProperty('EXPORT_FORM_FILES_CURSOR') || 0);
  var rows = readSheet_(SpreadsheetApp.openById(SPREADSHEET_ID), 'PHIEU_BIEU_MAU').rows, refs = [];
  rows.forEach(function (row) {
    var detail = {};
    try { detail = JSON.parse(String(row.DU_LIEU_MAU_JSON || '{}')) || {}; } catch (error) { detail = {}; }
    if (detail.free && detail.free.file) refs.push({ id: String(detail.free.file), phieu: row.ID_PHIEU, kind: 'free' });
    var pdf = driveFileIdSafe_(row.LINK_PDF);
    if (pdf) refs.push({ id: pdf, phieu: row.ID_PHIEU, kind: 'pdf' });
  });
  var out = [], size = 0, errors = [];
  while (cursor < refs.length && size < 20 * 1024 * 1024 && Date.now() - started < 240000) {
    var ref = refs[cursor++];
    try {
      var file = DriveApp.getFileById(ref.id), blob = file.getBlob(), data = Utilities.base64Encode(blob.getBytes());
      out.push({ driveId: ref.id, phieu: ref.phieu, kind: ref.kind, name: file.getName(), mime: blob.getContentType() || file.getMimeType(), base64: data });
      size += data.length;
    } catch (error) { errors.push(ref.phieu + ' (' + ref.kind + '): ' + (error && error.message || error)); }
  }
  store.setProperty('EXPORT_FORM_FILES_CURSOR', String(cursor));
  var url = '';
  if (out.length) {
    var name = 'PHI LONG HR - tep bieu mau ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH-mm-ss') + '.json';
    url = DriveApp.createFile(Utilities.newBlob(JSON.stringify({ files: out }), 'application/json', name)).getUrl();
  }
  var done = cursor >= refs.length;
  Logger.log('Đã xuất ' + out.length + ' tệp (' + cursor + '/' + refs.length + ')' + (url ? ': ' + url : '') + (errors.length ? '. Lỗi: ' + errors.join('; ') : '') + (done ? '. ĐÃ XONG.' : '. CHẠY LẠI exportFormFiles để xuất tiếp.'));
  return { success: true, exported: out.length, progress: cursor + '/' + refs.length, done: done, file: url, errors: errors };
}

function resetExportFormFiles() {
  requireEditorRun_();
  PropertiesService.getScriptProperties().deleteProperty('EXPORT_FORM_FILES_CURSOR');
  return { success: true };
}

/** Chạy hàm này một lần trong Apps Script để kiểm tra kết nối bảng dữ liệu. */
function testConnection() {
  requireEditorRun_();
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName('DM_NHAN_VIEN');
  if (!sheet) throw new Error('Không tìm thấy sheet DM_NHAN_VIEN trong bảng dữ liệu.');
  return {
    success: true,
    spreadsheet: ss.getName(),
    sheet: sheet.getName(),
    rows: Math.max(0, sheet.getLastRow() - 1),
    message: 'Kết nối dữ liệu thành công.'
  };
}

function getEmployeeByKey(code, sessionToken) {
  var auth = requirePermission_(sessionToken, 'NHAN_SU', 'XEM');
  var rows = readSheet_(SpreadsheetApp.openById(SPREADSHEET_ID), 'DM_NHAN_VIEN').rows;
  var wanted = key_(code);
  // Chỉ xem hồ sơ trong phạm vi dữ liệu (cùng quy tắc với getAppData).
  var target = rows.find(function (row) { return key_(row.MA_NHAN_VIEN) === wanted || key_(row.ID_NHAN_VIEN) === wanted; });
  if (target && !scopeChecker_(null, auth).canSee(target.MA_NHAN_VIEN)) throw new Error('Không có quyền xem nhân viên này.');
  var found = rows.find(function (row) {
    return key_(row.MA_NHAN_VIEN) === wanted || key_(row.ID_NHAN_VIEN) === wanted;
  }) || null;
  return stripEmployeeRow_(found, authLevel_(auth));
}

/**
 * Nhập danh sách nhân viên từ Excel (trình duyệt đã đọc file, đổi tên phòng ban/chức vụ sang mã).
 * Mỗi dòng đi qua writeEmployee_ như khi thêm/sửa tay: cùng kiểm quyền, kiểm dữ liệu, nhật ký.
 * Dòng có code = cập nhật nhân viên đó; không có code = thêm mới (mã tự cấp). Tối đa 25 dòng mỗi lần gọi.
 */
/** ===== Văn bản nhân sự: cấp số quyết định tăng dần theo năm, lưu PHIEU_BIEU_MAU, ghi ngược hồ sơ khi được chọn ===== */
const HR_DOC_TYPES = {
  raise: { id: 'FMV_QUYET_DINH_TANG_LUONG', name: 'Quyết định nâng lương', numbered: true },
  terminate: { id: 'FMV_QUYET_DINH_CHAM_DUT_HDLD', name: 'Quyết định chấm dứt hợp đồng lao động', numbered: true },
  unpaid: { id: 'FMV_QUYET_DINH_NGHI_KHONG_LUONG', name: 'Quyết định nghỉ không hưởng lương', numbered: true },
  sunday: { id: 'FMV_CAM_KET_LAM_CHU_NHAT', name: 'Cam kết làm việc ngày Chủ nhật', numbered: false }
};
const HR_DOC_SUFFIX = '/QĐ-PL';

function hrDocAuth_(token) {
  var user = requireAuth_(token);
  if (key_(user.roleCode) === 'role-admin') return user;
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  // Cấp số quyết định là ban hành văn bản: cần quyền XUẤT FILE và quyền THÊM ở Hồ sơ hoặc Danh sách nhân viên.
  var canPrint = authCan_(ss, user.roleCode, 'HO_SO', 'XUAT_FILE') || authCan_(ss, user.roleCode, 'NHAN_SU', 'XUAT_FILE');
  var canIssue = authCan_(ss, user.roleCode, 'HO_SO', 'THEM') || authCan_(ss, user.roleCode, 'NHAN_SU', 'THEM');
  if (canPrint && canIssue) return user;
  throw new Error('Tài khoản không có quyền ban hành văn bản nhân sự (cần quyền Xuất file và Thêm ở Hồ sơ/Nhân sự).');
}

/** Số lớn nhất đã dùng trong năm (dạng 25/2026/QĐ-PL), tính trên PHIEU_BIEU_MAU. */
function hrDocLastNumber_(sheet, meta, year) {
  var column = meta.columns.SO_VAN_BAN, last = sheet.getLastRow(), max = 0;
  if (!column || last < 2) return 0;
  var pattern = new RegExp('^\\s*(\\d+)\\s*/\\s*' + year + '\\s*/\\s*QĐ-PL\\s*$', 'i');
  sheet.getRange(2, column, last - 1, 1).getDisplayValues().forEach(function (row) {
    var match = String(row[0] || '').match(pattern);
    if (match) max = Math.max(max, Number(match[1]));
  });
  return max;
}

/**
 * input: { kind, signDate (yyyy-mm-dd), effectiveDate, docs: [{ codes: [], names: '', payload: {...} }],
 *          writeBack: bool, salaries: [{ code, salary }], termination: { code, endDate, reason } }
 * Trả về số đã cấp cho từng văn bản (theo thứ tự docs) và kết quả ghi hồ sơ.
 */
function issueHrDocuments(input) {
  input = input || {};
  var auth = hrDocAuth_(input._sessionToken), type = HR_DOC_TYPES[input.kind];
  if (!type) throw new Error('Loại văn bản không hợp lệ.');
  var docs = Array.isArray(input.docs) ? input.docs.slice(0, 200) : [];
  if (!docs.length) throw new Error('Chưa có văn bản nào để in.');
  var scopeCheck = scopeChecker_(null, auth), outside = [];
  docs.forEach(function (doc) { (doc && doc.codes || []).forEach(function (code) { if (String(code || '').trim() && !scopeCheck.canSee(code)) outside.push(code); }); });
  [input.termination && input.termination.code].concat((input.salaries || []).map(function (item) { return item && item.code; })).forEach(function (code) { if (code && !scopeCheck.canSee(code)) outside.push(code); });
  if (outside.length) throw new Error('Nhân viên ngoài phạm vi dữ liệu của tài khoản: ' + outside.slice(0, 5).join(', ') + '.');
  if (input.kind === 'raise' && authLevel_(auth) < 2) throw new Error('Quyết định nâng lương cần quyền xem lương (mức 2).');
  var signDate = parseAttendanceDate_(input.signDate, 'Ngày ký'), year = signDate.getFullYear();
  var effective = input.effectiveDate ? parseAttendanceDate_(input.effectiveDate, 'Ngày hiệu lực') : '';
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID), numbers = [], ids = [], now = new Date();
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = ensureFormSheet_(ss, 'PHIEU_BIEU_MAU'), meta = headers_(sheet), next = type.numbered ? hrDocLastNumber_(sheet, meta, year) : 0;
    docs.forEach(function (doc) {
      var number = type.numbered ? (++next) + '/' + year + HR_DOC_SUFFIX : '', codes = (doc.codes || []).map(function (code) { return String(code || '').trim(); }).filter(Boolean);
      var payload = JSON.stringify({ hrDoc: input.kind, number: number, signDate: input.signDate, payload: doc.payload || {} });
      if (payload.length > 45000) throw new Error('Nội dung văn bản quá dài để lưu.');
      var record = {
        ID_PHIEU: 'PH_' + Utilities.getUuid(), ID_BIEU_MAU: type.id, TEN_BIEU_MAU: type.name,
        MA_NHAN_VIEN: codes.length === 1 ? codes[0] : codes.slice(0, 20).join(', '), HO_VA_TEN: String(doc.names || '').slice(0, 300),
        NGAY_LAP: signDate, TIEU_DE: type.name + (doc.names ? ' – ' + String(doc.names).slice(0, 120) : ''), NOI_DUNG: '',
        TRANG_THAI: 'Đã in', NGUOI_TAO: auth.username || auth.email || 'Hệ thống', NGAY_TAO: now, NGUOI_DUYET: '', NGAY_DUYET: '',
        GHI_CHU: codes.length > 1 ? codes.length + ' nhân viên' : '', DU_LIEU_MAU_JSON: payload,
        SO_VAN_BAN: number, LOAI_VAN_BAN: type.numbered ? 'Quyết định' : 'Cam kết', NGAY_HIEU_LUC: effective || '',
        LICH_SU: JSON.stringify([formHistoryEntry_(auth, 'In văn bản', number || type.name)])
      };
      var rowNumber = appendFormRecord_(sheet, meta, record);
      ['ID_PHIEU', 'ID_BIEU_MAU', 'MA_NHAN_VIEN', 'SO_VAN_BAN'].forEach(function (field) { if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('@'); });
      ['NGAY_LAP', 'NGAY_TAO'].forEach(function (field) { if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('dd/MM/yyyy HH:mm'); });
      if (meta.columns.NGAY_HIEU_LUC && effective) sheet.getRange(rowNumber, meta.columns.NGAY_HIEU_LUC).setNumberFormat('dd/MM/yyyy');
      numbers.push(number); ids.push(record.ID_PHIEU);
    });
  } finally {
    lock.releaseLock();
  }
  writeSystemLog_(ss, auth, 'HO_SO', 'XUAT_FILE', ids.join(','), null, { loai: type.name, so: numbers.join(', ') }, 'In văn bản nhân sự.');
  var applied = { salaries: 0, resigned: 0, lockedAccounts: 0, errors: [] };
  if (input.writeBack) hrDocWriteBack_(ss, auth, input, numbers[0] || '', applied);
  return { success: true, numbers: numbers, ids: ids, applied: applied };
}

/** Ghi ngược hồ sơ: lương mới (+ lịch sử “Nâng lương”) hoặc chuyển “Nghỉ việc” (lịch sử + khóa tài khoản do writeEmployee_ lo). */
function hrDocWriteBack_(ss, auth, input, number, applied) {
  var employees = readSheet_(ss, 'DM_NHAN_VIEN').rows, find = function (code) { return employees.find(function (row) { return key_(row.MA_NHAN_VIEN) === key_(code); }); };
  if (input.kind === 'raise') {
    var history = ensureWorkHistorySheet_(ss), meta = headers_(history), effective = input.effectiveDate ? parseAttendanceDate_(input.effectiveDate, 'Ngày hiệu lực') : new Date();
    (input.salaries || []).slice(0, 200).forEach(function (item) {
      var person = find(item && item.code), salary = String(item && item.salary || '').replace(/[^\d]/g, '');
      if (!person || !salary) { applied.errors.push((item && item.code || '?') + ': không tìm thấy nhân viên hoặc thiếu lương mới.'); return; }
      try {
        writeEmployee_({ _sessionToken: input._sessionToken, _originalCode: person.MA_NHAN_VIEN, HO_VA_TEN: person.HO_VA_TEN, LUONG_CO_BAN: salary }, true, true);
        var record = {
          ID_LICH_SU: 'LS_' + Utilities.getUuid(), MA_NHAN_VIEN: person.MA_NHAN_VIEN, HO_VA_TEN: person.HO_VA_TEN || '', NGAY_HIEU_LUC: effective,
          LOAI_BIEN_DONG: 'Nâng lương', MA_PHONG_BAN_CU: person.MA_PHONG_BAN || '', MA_BO_PHAN_CU: person.MA_BO_PHAN || '', MA_NHOM_CU: person.MA_NHOM || '', MA_CHUC_VU_CU: person.MA_CHUC_VU || '',
          MA_PHONG_BAN_MOI: person.MA_PHONG_BAN || '', MA_BO_PHAN_MOI: person.MA_BO_PHAN || '', MA_NHOM_MOI: person.MA_NHOM || '', MA_CHUC_VU_MOI: person.MA_CHUC_VU || '',
          TRANG_THAI_CU: person.TRANG_THAI || '', TRANG_THAI_MOI: person.TRANG_THAI || '', SO_QUYET_DINH: number,
          GHI_CHU: 'Lương cơ bản: ' + (person.LUONG_CO_BAN || '—') + ' → ' + Number(salary).toLocaleString('vi-VN'), NGUOI_TAO: auth.username || auth.email || 'Hệ thống', NGAY_TAO: new Date(), TRANG_THAI: 'Đã ghi nhận'
        };
        var rowNumber = Math.max(2, history.getLastRow() + 1);
        history.getRange(rowNumber, 1, 1, meta.headers.length).setValues([meta.headers.map(function (header) { return header ? (record[header] == null ? '' : record[header]) : ''; })]);
        ['ID_LICH_SU', 'MA_NHAN_VIEN', 'SO_QUYET_DINH'].forEach(function (field) { if (meta.columns[field]) history.getRange(rowNumber, meta.columns[field]).setNumberFormat('@'); });
        ['NGAY_HIEU_LUC', 'NGAY_TAO'].forEach(function (field) { if (meta.columns[field]) history.getRange(rowNumber, meta.columns[field]).setNumberFormat('dd/MM/yyyy HH:mm'); });
        applied.salaries++;
      } catch (error) { applied.errors.push(person.MA_NHAN_VIEN + ': ' + (error && error.message || error)); }
    });
  } else if (input.kind === 'terminate') {
    var t = input.termination || {}, person = find(t.code);
    if (!person) { applied.errors.push('Không tìm thấy nhân viên cần chuyển nghỉ việc.'); return; }
    try {
      var end = parseAttendanceDate_(t.endDate, 'Ngày chấm dứt'), text = Utilities.formatDate(end, Session.getScriptTimeZone(), 'dd/MM/yyyy') + ' – ' + String(t.reason || '').trim();
      var result = writeEmployee_({ _sessionToken: input._sessionToken, _originalCode: person.MA_NHAN_VIEN, HO_VA_TEN: person.HO_VA_TEN, TRANG_THAI: 'Nghỉ việc', THOI_DIEM_CHAM_DUT_HD_VA_LY_DO: text, NGAY_HIEU_LUC: t.endDate, SO_QUYET_DINH: number, GHI_CHU_LICH_SU: String(t.reason || '').trim() }, true);
      applied.resigned = 1; applied.lockedAccounts = result.lockedAccounts || 0;
    } catch (error) { applied.errors.push(person.MA_NHAN_VIEN + ': ' + (error && error.message || error)); }
  }
}

function importEmployees(input) {
  input = input || {};
  requireAuth_(input._sessionToken);
  var items = Array.isArray(input.items) ? input.items.slice(0, 25) : [], results = [];
  if (!items.length) throw new Error('Không có dòng nào để nhập.');
  items.forEach(function (item) {
    var data = Object.assign({}, item && item.data || {}), code = String(item && item.code || '').trim();
    data._sessionToken = input._sessionToken;
    if (code) data._originalCode = code;
    try {
      var result = writeEmployee_(data, !!code);
      results.push({ line: item.line, ok: true, code: result.code, updated: !!code, lockedAccounts: result.lockedAccounts || 0 });
    } catch (error) {
      results.push({ line: item.line, ok: false, error: String(error && error.message || error) });
    }
  });
  return { success: true, results: results };
}

function saveEmployee(input) {
  return writeEmployee_(input, false);
}

function updateEmployee(input) {
  return writeEmployee_(input, true);
}

function writeEmployee_(input, editing, skipSalaryHistory) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'NHAN_SU', editing ? 'SUA' : 'THEM');
  if (!String(input.HO_VA_TEN || '').trim()) throw new Error('Vui lòng nhập họ và tên.');
  // R72: tài khoản không đủ cấp thì bỏ qua cột nhạy cảm, giữ nguyên giá trị đang có trong Sheet.
  hiddenEmployeeFields_(authLevel_(auth)).forEach(function (field) { delete input[field]; });
  if (Object.prototype.hasOwnProperty.call(input, 'TRANG_THAI') && String(input.TRANG_THAI || '').trim() && EMPLOYEE_STATUS_VALUES.indexOf(String(input.TRANG_THAI).trim()) === -1) {
    throw new Error('Trạng thái nhân viên không hợp lệ.');
  }
  if (String(input.EMAIL || '').trim() && !/^[^@\s,]+@[^@\s,]+\.[A-Za-z.]{2,}$/.test(String(input.EMAIL).trim())) throw new Error('Email chưa đúng định dạng.');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName('DM_NHAN_VIEN');
    if (!sheet) throw new Error('Không tìm thấy sheet DM_NHAN_VIEN.');
    if (Object.prototype.hasOwnProperty.call(input, 'LUONG_DONG_BHXH') && !headers_(sheet).columns.LUONG_DONG_BHXH) ensureColumns_(sheet, ['LUONG_DONG_BHXH']);
    var meta = headers_(sheet);
    if (!meta.columns.MA_NHAN_VIEN || !meta.columns.HO_VA_TEN) {
      throw new Error('DM_NHAN_VIEN phải có cột MA_NHAN_VIEN và HO_VA_TEN.');
    }
    if (Object.prototype.hasOwnProperty.call(input, 'ANH_DAI_DIEN') && !meta.columns.ANH_DAI_DIEN) {
      throw new Error('DM_NHAN_VIEN chưa có cột ANH_DAI_DIEN để lưu ảnh đại diện.');
    }
    if (Object.prototype.hasOwnProperty.call(input, 'MA_PHONG_BAN')) {
      input.MA_PHONG_BAN = requireMasterCode_(ss, 'DM_PHONG_BAN', 'MA_PHONG_BAN', input.MA_PHONG_BAN, 'phòng ban');
    }
    if (Object.prototype.hasOwnProperty.call(input, 'MA_CHUC_VU') && String(input.MA_CHUC_VU || '').trim()) {
      input.MA_CHUC_VU = requireMasterCode_(ss, 'DM_CHUC_VU', 'MA_CHUC_VU', input.MA_CHUC_VU, 'chức vụ');
    }
    if (Object.prototype.hasOwnProperty.call(input, 'MA_BO_PHAN') && String(input.MA_BO_PHAN || '').trim()) {
      input.MA_BO_PHAN = requireMasterCode_(ss, 'DM_BO_PHAN', 'MA_BO_PHAN', input.MA_BO_PHAN, 'bộ phận');
    }
    if (Object.prototype.hasOwnProperty.call(input, 'MA_NHOM') && String(input.MA_NHOM || '').trim()) {
      input.MA_NHOM = requireMasterCode_(ss, 'DM_NHOM', 'MA_NHOM', input.MA_NHOM, 'nhóm');
    }
    if (input.MA_BO_PHAN && input.MA_PHONG_BAN) {
      var unit = masterRowByCode_(ss, 'DM_BO_PHAN', 'MA_BO_PHAN', input.MA_BO_PHAN);
      if (!unit || key_(unit.MA_PHONG_BAN) !== key_(input.MA_PHONG_BAN)) {
        throw new Error('Bộ phận đã chọn không thuộc phòng ban đã chọn.');
      }
    }
    if (input.MA_NHOM && input.MA_BO_PHAN) {
      var team = masterRowByCode_(ss, 'DM_NHOM', 'MA_NHOM', input.MA_NHOM);
      if (!team || key_(team.MA_BO_PHAN) !== key_(input.MA_BO_PHAN)) {
        throw new Error('Nhóm đã chọn không thuộc bộ phận đã chọn.');
      }
    }
    var code = String(input._originalCode || '').trim();
    var rowNumber;
    var before = null;
    var rowValues;
    var currentFormulas = [];
    var lastRow = sheet.getLastRow();
    var displayCodes = lastRow > 1
      ? sheet.getRange(2, meta.columns.MA_NHAN_VIEN, lastRow - 1, 1).getDisplayValues().map(function (row) { return row[0]; })
      : [];

    if (editing) {
      if (!code) throw new Error('Thiếu mã nhân viên cần sửa.');
      var matches = [];
      displayCodes.forEach(function (item, index) {
        if (key_(item) === key_(code)) matches.push(index + 2);
      });
      if (matches.length !== 1) {
        throw new Error(matches.length ? 'Mã nhân viên bị trùng, không thể xác định bản ghi cần sửa.' : 'Không tìm thấy nhân viên cần sửa.');
      }
      rowNumber = matches[0];
      var currentRange = sheet.getRange(rowNumber, 1, 1, meta.headers.length);
      before = objectFromRow_(meta, currentRange.getDisplayValues()[0]);
      // Phạm vi dữ liệu: chỉ sửa hồ sơ trong phạm vi; phạm vi Phòng ban không chuyển nhân viên sang phòng khác.
      var scopeCheck = scopeChecker_(ss, auth);
      if (!scopeCheck.canSee(before.MA_NHAN_VIEN)) throw new Error('Nhân viên này ngoài phạm vi dữ liệu của tài khoản.');
      if (input.MA_PHONG_BAN && !scopeCheck.canSeeDept(input.MA_PHONG_BAN) && key_(input.MA_PHONG_BAN) !== key_(before.MA_PHONG_BAN) && authScope_(auth) !== 'all') throw new Error('Không chuyển được nhân viên sang phòng ban ngoài phạm vi dữ liệu của tài khoản.');
      rowValues = currentRange.getValues()[0];
      currentFormulas = currentRange.getFormulas()[0];
    } else {
      // Thêm mới: phạm vi Phòng ban chỉ thêm vào phòng của mình; phạm vi Bản thân không thêm hồ sơ người khác.
      if (authScope_(auth) === 'self') throw new Error('Tài khoản có phạm vi dữ liệu "Bản thân" không thêm được hồ sơ nhân viên.');
      if (authScope_(auth) === 'dept' && !scopeChecker_(ss, auth).canSeeDept(input.MA_PHONG_BAN)) throw new Error('Chỉ thêm được nhân viên vào phòng ban của mình.');
      var max = displayCodes.reduce(function (current, item) {
        var match = String(item).match(/^NV(\d+)$/i);
        return match ? Math.max(current, Number(match[1])) : current;
      }, 0);
      code = 'NV' + String(max + 1).padStart(3, '0');
      var newIdNumber = max + 1;
      rowNumber = Math.max(2, lastRow + 1);
      rowValues = [];
      for (var blankIndex = 0; blankIndex < meta.headers.length; blankIndex++) rowValues.push('');
    }

    var fields = ['HO_VA_TEN', 'GIOI_TINH', 'NGAY_SINH', 'QUOC_TICH', 'SO_CCCD', 'NGAY_CAP', 'SO_DIEN_THOAI', 'EMAIL', 'DIA_CHI', 'GHI_CHU', 'MA_PHONG_BAN', 'MA_BO_PHAN', 'MA_NHOM', 'MA_CHUC_VU', 'NGAY_VAO_LAM', 'TRANG_THAI', 'ANH_DAI_DIEN', 'LUONG_DONG_BHXH', 'LOAI_HD', 'NOI_LAM_VIEC', 'MA_SO_BHXH', 'NGAY_THAM_GIA_BHXH', 'LUONG_CO_BAN', 'THOI_DIEM_CHAM_DUT_HD_VA_LY_DO', 'TRINH_DO_CHUYEN_MON', 'BAC_KY_NANG_NGHE'];
    var touchedFields = {};
    fields.forEach(function (field) {
      var column = headerColumn_(meta, field);
      if (!Object.prototype.hasOwnProperty.call(input, field) || !column) return;
      touchedFields[meta.headers[column - 1]] = true;
      var value = String(input[field] == null ? '' : input[field]).trim();
      if (field === 'LUONG_CO_BAN' || field === 'LUONG_DONG_BHXH') {
        var digits = value.replace(/[^\d]/g, '');
        value = digits ? Number(digits) : '';
      } else if (field === 'ANH_DAI_DIEN') {
        value = normalizeEmployeeImage_(value);
      } else if (/^NGAY_/.test(field) && value) {
        var parts = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!parts) throw new Error('Ngày không hợp lệ: ' + field + '.');
        var date = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
        if (date.getFullYear() !== Number(parts[1]) || date.getMonth() !== Number(parts[2]) - 1 || date.getDate() !== Number(parts[3])) throw new Error('Ngày không tồn tại: ' + field + '.');
        if (field === 'NGAY_SINH' && (date.getTime() > Date.now() || date.getFullYear() < 1900)) throw new Error(date.getFullYear() < 1900 ? 'Năm sinh không hợp lệ.' : 'Ngày sinh không được sau ngày hôm nay.');
        value = date;
      } else {
        if (field === 'SO_DIEN_THOAI' && value && !(before && String(before.SO_DIEN_THOAI || '').replace(/^'/, '').trim() === value)) {
          var phoneDigits = value.replace(/\D/g, '');
          if (/[^\d\s.+()-]/.test(value) || phoneDigits.length < 9 || phoneDigits.length > 12) throw new Error('Số điện thoại không hợp lệ (9–12 chữ số).');
        }
        // Chặn chèn công thức: chuỗi bắt đầu bằng = + - @ được lưu dạng chữ (dấu ' không hiển thị trên Sheet).
        value = /^[=+@-]/.test(value) ? "'" + value : value;
      }
      rowValues[column - 1] = value;
    });
    // R72: đồng bộ các cột tên (TEN_*) theo mã danh mục vừa chọn, không ghi đè nếu cột đó là công thức.
    [['MA_PHONG_BAN', 'TEN_PHONG_BAN', 'DM_PHONG_BAN', 'TEN_PHONG_BAN'], ['MA_BO_PHAN', 'TEN_MA_BO_PHAN', 'DM_BO_PHAN', 'TEN_BO_PHAN'], ['MA_CHUC_VU', 'TEN_MA_CHUC_VU', 'DM_CHUC_VU', 'TEN_CHUC_VU'], ['MA_NHOM', 'TEN_MA_NHOM', 'DM_NHOM', 'TEN_NHOM']].forEach(function (map) {
      var codeColumn = meta.columns[map[0]], nameColumn = meta.columns[map[1]];
      if (!touchedFields[map[0]] || !codeColumn || !nameColumn || currentFormulas[nameColumn - 1]) return;
      var selectedCode = String(rowValues[codeColumn - 1] || '').trim(), master = selectedCode ? masterRowByCode_(ss, map[2], map[0], selectedCode) : null;
      rowValues[nameColumn - 1] = master ? (master[map[3]] || '') : '';
      touchedFields[map[1]] = true;
    });
    if (meta.columns.MA_NHAN_VIEN) rowValues[meta.columns.MA_NHAN_VIEN - 1] = code;
    if (!editing && meta.columns.ID_NHAN_VIEN) rowValues[meta.columns.ID_NHAN_VIEN - 1] = 'NV_' + String(newIdNumber).padStart(6, '0');
    if (meta.columns.NGAY_CAP_NHAT) {
      touchedFields.NGAY_CAP_NHAT = true;
      rowValues[meta.columns.NGAY_CAP_NHAT - 1] = new Date();
    }
    if (editing && currentFormulas.length) currentFormulas.forEach(function (formula, index) {
      var header = meta.headers[index];
      if (formula && !touchedFields[header]) rowValues[index] = formula;
    });
    // Đặt định dạng văn bản trước khi ghi để không mất số 0 đầu (CCCD, điện thoại, mã BHXH).
    ['SO_CCCD', 'SO_DIEN_THOAI', 'MA_SO_BHXH'].forEach(function (field) {
      if (meta.columns[field] && touchedFields[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('@');
    });
    sheet.getRange(rowNumber, 1, 1, meta.headers.length).setValues([rowValues]);
    ['MA_NHAN_VIEN', 'ID_NHAN_VIEN', 'SO_CCCD', 'SO_DIEN_THOAI', 'MA_PHONG_BAN', 'MA_BO_PHAN', 'MA_NHOM', 'MA_CHUC_VU', 'ANH_DAI_DIEN', 'MA_SO_BHXH'].forEach(function (field) {
      if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('@');
    });
    ['NGAY_SINH', 'NGAY_VAO_LAM', 'NGAY_CAP', 'NGAY_THAM_GIA_BHXH'].forEach(function (field) {
      if (meta.columns[field]) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('dd/MM/yyyy');
    });
    if (meta.columns.NGAY_CAP_NHAT) sheet.getRange(rowNumber, meta.columns.NGAY_CAP_NHAT).setNumberFormat('dd/MM/yyyy HH:mm');
    var after = objectFromRow_(meta, sheet.getRange(rowNumber, 1, 1, meta.headers.length).getDisplayValues()[0]);
    if (editing && before && !(skipSalaryHistory && workHistoryType_(before,after)==='Cập nhật lương')) appendWorkHistory_(ss, before, after, input, auth);
    writeSystemLog_(ss, auth, 'NHAN_SU', editing ? 'SUA' : 'THEM', code, before, after, editing ? 'Cập nhật hồ sơ nhân viên.' : 'Tạo hồ sơ nhân viên.');
    var lockedAccounts = plain_(after && after.TRANG_THAI) === 'nghi viec' && plain_(before && before.TRANG_THAI) !== 'nghi viec' ? authLockResignedAccounts_(ss, auth, code) : 0;
    return { success: true, code: code, lockedAccounts: lockedAccounts };
  } finally {
    lock.releaseLock();
  }
}

const LABOR_EMPLOYEE_FIELDS = ['TRINH_DO_CHUYEN_MON','BAC_KY_NANG_NGHE'];
/** Chạy một lần trong trình biên tập để chuyển dữ liệu sheet cũ sang danh mục nhân viên. */
function migrateLaborRegisterToEmployees() {
  requireEditorRun_();
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID),employees=ss.getSheetByName('DM_NHAN_VIEN');
    if(!employees)throw new Error('Không tìm thấy DM_NHAN_VIEN.');
    ensureColumns_(employees,LABOR_EMPLOYEE_FIELDS);
    var old=ss.getSheetByName('SO_QUAN_LY_LAO_DONG');
    if(!old)return {success:true,migrated:0,message:'Không có sheet cũ; hai cột đã có trong DM_NHAN_VIEN.'};
    var em=headers_(employees),om=headers_(old),employeeRows=employees.getLastRow()>1?employees.getRange(2,1,employees.getLastRow()-1,em.headers.length).getDisplayValues():[],oldRows=old.getLastRow()>1?old.getRange(2,1,old.getLastRow()-1,om.headers.length).getDisplayValues():[];
    if(!oldRows.some(function(row){return row.some(function(value){return String(value||'').trim();});})){ss.deleteSheet(old);return {success:true,migrated:0,deletedEmptySheet:true,message:'Đã xóa sheet SO_QUAN_LY_LAO_DONG không có dữ liệu.'};}
    var positions={},seen={},conflicts=[],missing=[],updates=[];
    employeeRows.forEach(function(row,i){var code=key_(row[em.columns.MA_NHAN_VIEN-1]);if(!code)return;if(positions[code])throw new Error('Trùng mã nhân viên trong DM_NHAN_VIEN: '+code);positions[code]=i+2;});
    oldRows.forEach(function(row){var code=key_(row[(om.columns.MA_NHAN_VIEN||0)-1]);if(!code)return;if(seen[code])throw new Error('Trùng mã nhân viên trong SO_QUAN_LY_LAO_DONG: '+code);seen[code]=true;var rowNumber=positions[code];if(!rowNumber){missing.push(code);return;}
      LABOR_EMPLOYEE_FIELDS.forEach(function(field){var sourceColumn=om.columns[field],targetColumn=em.columns[field];if(!sourceColumn)return;var source=String(row[sourceColumn-1]||'').trim(),target=String(employeeRows[rowNumber-2][targetColumn-1]||'').trim();if(!source)return;if(target&&target!==source){conflicts.push(code+' / '+field);return;}if(!target)updates.push({row:rowNumber,column:targetColumn,value:source});});
    });
    if(conflicts.length||missing.length)return {success:false,migrated:0,conflicts:conflicts,missing:missing,message:'Có dữ liệu cần đối chiếu; chưa chuyển hoặc lưu trữ sheet cũ.'};
    updates.forEach(function(item){employees.getRange(item.row,item.column).setValue(/^[=+@]/.test(item.value)?"'"+item.value:item.value);});
    SpreadsheetApp.flush();
    if(!ss.getSheetByName('SO_QUAN_LY_LAO_DONG_BACKUP'))old.setName('SO_QUAN_LY_LAO_DONG_BACKUP');
    old.hideSheet();
    return {success:true,migrated:updates.length,employees:Object.keys(seen).length,message:'Đã chuyển dữ liệu; sheet cũ được ẩn làm bản sao lưu.'};
  }finally{lock.releaseLock();}
}
function getLaborRegister(input) {
  input=input||{};
  var auth=requirePermission_(input._sessionToken,'NHAN_SU','XEM'),ss=SpreadsheetApp.openById(SPREADSHEET_ID),code=String(input.code||'').trim(),level=authLevel_(auth);
  var supplements=readSheet_(ss,'DM_NHAN_VIEN').rows;
  var scopeCheck=scopeChecker_(ss,auth);
  if(code&&!scopeCheck.canSee(code))throw new Error('Không có quyền xem nhân viên này.');
  if(!code)return {supplements:supplements.filter(function(r){return scopeCheck.canSee(r.MA_NHAN_VIEN);}).map(function(r){return {MA_NHAN_VIEN:r.MA_NHAN_VIEN,TRINH_DO_CHUYEN_MON:r.TRINH_DO_CHUYEN_MON||'',BAC_KY_NANG_NGHE:r.BAC_KY_NANG_NGHE||''};})};
  var person=supplements.find(function(r){return key_(r.MA_NHAN_VIEN)===key_(code);});
  if(!person)throw new Error('Không tìm thấy nhân viên.');
  var events=[],historyAllowed=authCanSheet_(auth,'LICH_SU_CONG_VIEC'),docsAllowed=authCanSheet_(auth,'PHIEU_BIEU_MAU');
  if(historyAllowed&&ss.getSheetByName('LICH_SU_CONG_VIEC'))readSheet_(ss,'LICH_SU_CONG_VIEC').rows.forEach(function(r){
    if(key_(r.MA_NHAN_VIEN)!==key_(code))return;
    if(level<2&&/lương|luong/i.test(r.LOAI_BIEN_DONG||''))return;
    events.push({source:'Lịch sử công việc',date:r.NGAY_HIEU_LUC||r.NGAY_TAO||'',type:r.LOAI_BIEN_DONG||'',number:r.SO_QUYET_DINH||'',status:r.TRANG_THAI||'',before:[r.MA_PHONG_BAN_CU,r.MA_BO_PHAN_CU,r.MA_NHOM_CU,r.MA_CHUC_VU_CU,r.TRANG_THAI_CU].filter(Boolean).join(' · '),after:[r.MA_PHONG_BAN_MOI,r.MA_BO_PHAN_MOI,r.MA_NHOM_MOI,r.MA_CHUC_VU_MOI,r.TRANG_THAI_MOI].filter(Boolean).join(' · '),note:level>=2?r.GHI_CHU||'':'',oldSalary:level>=2?r.LUONG_CU||'':'',newSalary:level>=2?r.LUONG_MOI||'':'',oldContract:level>=1?r.LOAI_HD_CU||'':'',newContract:level>=1?r.LOAI_HD_MOI||'':''});
  });
  if(docsAllowed&&level>=1&&ss.getSheetByName('PHIEU_BIEU_MAU'))readSheet_(ss,'PHIEU_BIEU_MAU').rows.forEach(function(r){
    var raw=String(r.DU_LIEU_MAU_JSON||'');if(key_(r.MA_NHAN_VIEN)!==key_(code)&&raw.toUpperCase().indexOf(String(code).toUpperCase())===-1)return;
    var saved;try{saved=JSON.parse(raw||'{}');}catch(e){return;}
    var payload=saved.payload||{},members=payload.people||[],matches=key_(r.MA_NHAN_VIEN)===key_(code)||(payload.person&&key_(payload.person.code)===key_(code))||members.some(function(p){return key_(p.code)===key_(code);});
    if(!matches||(!saved.hrDoc&&!/HOP_DONG/i.test(r.ID_BIEU_MAU||'')))return;
    if(level<2&&saved.hrDoc==='raise')return;
    events.push({source:'Văn bản đã lưu',date:saved.signDate||r.NGAY_LAP||r.NGAY_TAO||'',type:saved.hrDoc==='raise'?'Quyết định nâng lương':saved.hrDoc==='terminate'?'Quyết định nghỉ việc':r.TIEU_DE||r.ID_BIEU_MAU||'Văn bản',number:saved.number||r.SO_VAN_BAN||'',status:r.TRANG_THAI||'',before:'',after:'',note:''});
  });
  var supplement=supplements.find(function(r){return key_(r.MA_NHAN_VIEN)===key_(code);})||{};
  return {supplement:{MA_NHAN_VIEN:code,TRINH_DO_CHUYEN_MON:supplement.TRINH_DO_CHUYEN_MON||'',BAC_KY_NANG_NGHE:supplement.BAC_KY_NANG_NGHE||''},events:events,historyAllowed:historyAllowed,docsAllowed:docsAllowed};
}
function saveLaborRegister(input) {
  input=input||{};var auth=requirePermission_(input._sessionToken,'NHAN_SU','SUA'),code=String(input.code||'').trim();
  if(!scopeChecker_(null,auth).canSee(code))throw new Error('Không có quyền sửa nhân viên này.');
  var lock=LockService.getScriptLock();lock.waitLock(15000);
  try{var ss=SpreadsheetApp.openById(SPREADSHEET_ID),sheet=ss.getSheetByName('DM_NHAN_VIEN');if(!sheet)throw new Error('Không tìm thấy DM_NHAN_VIEN.');
    ensureColumns_(sheet,LABOR_EMPLOYEE_FIELDS);var meta=headers_(sheet),values=sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,meta.headers.length).getDisplayValues():[],matches=values.map(function(r,i){return key_(r[meta.columns.MA_NHAN_VIEN-1])===key_(code)?i+2:0;}).filter(Boolean);
    if(matches.length!==1)throw new Error(matches.length?'Mã nhân viên bị trùng.':'Không tìm thấy nhân viên.');
    var row=matches[0],before=objectFromRow_(meta,values[row-2]),record={};LABOR_EMPLOYEE_FIELDS.forEach(function(field){record[field]=String(input[field]||'').trim().slice(0,1000);var value=record[field];sheet.getRange(row,meta.columns[field]).setValue(/^[=+@]/.test(value)?"'"+value:value);});
    if(meta.columns.NGAY_CAP_NHAT)sheet.getRange(row,meta.columns.NGAY_CAP_NHAT).setValue(new Date());
    writeSystemLog_(ss,auth,'NHAN_SU','SUA',code,before,record,'Cập nhật trình độ trong DM_NHAN_VIEN.');return {success:true};
  }finally{lock.releaseLock();}
}

/* ===================== TUYỂN DỤNG – ĐỢT 1: vị trí tuyển dụng (đề nghị, duyệt) và ứng viên (nhập, chuyển vòng) ===================== */
const RECRUIT_NEED_HEADERS = ['ID_NHU_CAU', 'MA_PHONG_BAN', 'MA_BO_PHAN', 'MA_CHUC_VU', 'HINH_THUC', 'SO_LUONG', 'DA_TUYEN', 'HAN_TUYEN', 'LUONG_TU', 'LUONG_DEN',
  'LY_DO', 'GHI_CHU_LY_DO', 'YEU_CAU', 'NGUOI_DE_NGHI', 'MA_NV_DE_NGHI', 'NGAY_DE_NGHI', 'NGUOI_DUYET', 'NGAY_DUYET', 'Y_KIEN_DUYET', 'TRANG_THAI', 'NGUOI_TAO', 'NGAY_TAO', 'NGAY_CAP_NHAT'];
const RECRUIT_CANDIDATE_HEADERS = ['ID_UNG_VIEN', 'ID_NHU_CAU', 'MA_PHONG_BAN', 'HO_VA_TEN', 'NGAY_SINH', 'GIOI_TINH', 'DIEN_THOAI', 'EMAIL', 'TRINH_DO', 'KINH_NGHIEM', 'LUONG_MONG_MUON',
  'NGUON', 'NGAY_NOP', 'LINK_CV', 'GHI_CHU', 'DONG_Y_DU_LIEU', 'VONG', 'NGAY_CHUYEN_VONG', 'LY_DO_LOAI', 'LICH_SU_VONG', 'MA_NHAN_VIEN', 'NGUOI_TAO', 'NGAY_TAO', 'NGAY_CAP_NHAT',
  'SO_THU_MOI', 'NGAY_GUI_THU', 'LUONG_DE_NGHI', 'NGAY_DI_LAM', 'GIO_DI_LAM', 'THU_VIEC_NGAY', 'LUONG_THU_VIEC_PT', 'DIA_DIEM_LAM_VIEC', 'THOI_GIAN_LAM_VIEC', 'PHU_CAP_PHUC_LOI', 'HO_SO_NHAN_VIEC', 'HAN_PHAN_HOI', 'NGUOI_LIEN_HE', 'PHAN_HOI', 'NGAY_PHAN_HOI'];
const RECRUIT_INTERVIEW_HEADERS = ['ID_PHONG_VAN', 'ID_UNG_VIEN', 'ID_NHU_CAU', 'MA_PHONG_BAN', 'HO_VA_TEN', 'LAN', 'NGAY', 'GIO', 'HINH_THUC', 'DIA_DIEM', 'NGUOI_PHONG_VAN', 'GHI_CHU',
  'DIEM_CHUYEN_MON', 'DIEM_KY_NANG', 'DIEM_THAI_DO', 'DIEM_TB', 'KET_LUAN', 'NHAN_XET', 'NGUOI_DANH_GIA', 'NGAY_DANH_GIA', 'TRANG_THAI', 'NGUOI_TAO', 'NGAY_TAO', 'NGAY_CAP_NHAT'];
const RECRUIT_STAGES = ['Mới', 'Sàng lọc', 'Phỏng vấn', 'Đề nghị nhận việc', 'Nhận việc', 'Loại'];
const RECRUIT_SALARY_FIELDS = ['LUONG_TU', 'LUONG_DEN', 'LUONG_MONG_MUON', 'LUONG_DE_NGHI'];
const RECRUIT_DATE_FIELDS = ['HAN_TUYEN', 'NGAY_DE_NGHI', 'NGAY_DUYET', 'NGAY_SINH', 'NGAY_NOP', 'NGAY_CHUYEN_VONG', 'NGAY_GUI_THU', 'NGAY_DI_LAM', 'HAN_PHAN_HOI', 'NGAY_PHAN_HOI', 'NGAY', 'NGAY_DANH_GIA'];
/** Hồ sơ ứng viên không trúng tuyển được xóa sau ngần này tháng kể từ lần cập nhật vòng cuối (cam kết trong ô đồng ý dữ liệu cá nhân). */
const RECRUIT_KEEP_MONTHS = 12;

function ensureRecruitSheet_(ss, name) {
  var headers = name === 'TUYEN_DUNG_NHU_CAU' ? RECRUIT_NEED_HEADERS : name === 'TUYEN_DUNG_PHONG_VAN' ? RECRUIT_INTERVIEW_HEADERS : RECRUIT_CANDIDATE_HEADERS;
  var sheet = ss.getSheetByName(name), created = !sheet;
  if (created) sheet = ss.insertSheet(name);
  ensureColumns_(sheet, headers);
  if (created) sheet.setFrozenRows(1);
  var meta = headers_(sheet), idField = headers[0], column = meta.columns[idField], last = sheet.getLastRow();
  // Dòng nhập tay từ trước (chưa có mã) được cấp mã để sửa/duyệt được trên phần mềm.
  if (column && last >= 2) {
    var values = sheet.getRange(2, 1, last - 1, meta.headers.length).getDisplayValues(), ids = values.map(function (row) { return row[column - 1]; }), changed = false;
    values.forEach(function (row, index) {
      if (String(ids[index] || '').trim() || !row.some(function (value) { return String(value || '').trim(); })) return;
      ids[index] = recruitNextId_(ids, name === 'TUYEN_DUNG_NHU_CAU' ? 'TD' : name === 'TUYEN_DUNG_PHONG_VAN' ? 'PV' : 'UV');
      changed = true;
    });
    if (changed) sheet.getRange(2, column, ids.length, 1).setValues(ids.map(function (id) { return [id]; }));
  }
  return sheet;
}

function ensureRecruitSheets_(ss) {
  var store = PropertiesService.getScriptProperties(), signature = [RECRUIT_NEED_HEADERS, RECRUIT_CANDIDATE_HEADERS, RECRUIT_INTERVIEW_HEADERS].map(function (list) { return list.join('|'); }).join('#');
  if (store.getProperty('RECRUIT_SCHEMA') === signature && ss.getSheetByName('TUYEN_DUNG_NHU_CAU') && ss.getSheetByName('TUYEN_DUNG_UNG_VIEN') && ss.getSheetByName('TUYEN_DUNG_PHONG_VAN')) return;
  ensureRecruitSheet_(ss, 'TUYEN_DUNG_NHU_CAU');
  ensureRecruitSheet_(ss, 'TUYEN_DUNG_UNG_VIEN');
  ensureRecruitSheet_(ss, 'TUYEN_DUNG_PHONG_VAN');
  store.setProperty('RECRUIT_SCHEMA', signature);
}

/** Mã TD-2026-001 / UV-2026-0001, tăng dần trong năm. */
function recruitNextId_(ids, prefix) {
  var year = new Date().getFullYear(), head = prefix + '-' + year + '-', max = 0;
  ids.forEach(function (id) { var text = String(id || '').trim(); if (text.indexOf(head) === 0) max = Math.max(max, parseInt(text.slice(head.length), 10) || 0); });
  // Nhớ số lớn nhất đã cấp để hồ sơ bị xóa không làm mã cũ bị cấp lại (nhật ký vẫn trỏ đúng người).
  var store = PropertiesService.getScriptProperties(), seqKey = 'RECRUIT_SEQ_' + prefix + '_' + year, next = Math.max(max, parseInt(store.getProperty(seqKey), 10) || 0) + 1;
  store.setProperty(seqKey, String(next));
  return head + String(next).padStart(prefix === 'UV' || prefix === 'PV' ? 4 : 3, '0');
}

function recruitCan_(auth, action) {
  if (authIsAdmin_(auth)) return true;
  return String(auth && auth.permissions && auth.permissions.TUYEN_DUNG || '').charAt(SYSTEM_PERMISSION_ACTIONS.indexOf(action)) === '1';
}

/** Giám đốc (quyền Duyệt) và HR (quyền Xóa) thấy toàn công ty; người khác chỉ thấy phòng ban của mình và bản ghi mình tạo. */
function recruitScope_(ss, auth) {
  if (recruitCan_(auth, 'DUYET') || recruitCan_(auth, 'XOA')) return { all: true, username: auth.username };
  var person = auth.employeeCode ? masterRowByCode_(ss, 'DM_NHAN_VIEN', 'MA_NHAN_VIEN', auth.employeeCode) : null;
  return { all: false, dept: person ? String(person.MA_PHONG_BAN || '').trim() : '', username: auth.username };
}

function recruitVisible_(scope, row) {
  return scope.all || (scope.dept && key_(row.MA_PHONG_BAN) === key_(scope.dept)) || key_(row.NGUOI_TAO) === key_(scope.username);
}

/** Lọc phạm vi + ẩn cột lương cho dữ liệu tuyển dụng trả về trình duyệt. */
function recruitFilterData_(ss, auth, data) {
  var names = ['TUYEN_DUNG_NHU_CAU', 'TUYEN_DUNG_UNG_VIEN', 'TUYEN_DUNG_PHONG_VAN'].filter(function (name) { return data[name] && Array.isArray(data[name].rows); });
  if (!names.length) return;
  var scope = recruitScope_(ss, auth), level = authLevel_(auth);
  names.forEach(function (name) {
    var table = data[name];
    table.rows = table.rows.filter(function (row) { return recruitVisible_(scope, row); });
    if (level < 2) {
      table.rows = table.rows.map(function (row) { var copy = {}; Object.keys(row).forEach(function (key) { if (RECRUIT_SALARY_FIELDS.indexOf(key) === -1) copy[key] = row[key]; }); return copy; });
      table.headers = (table.headers || []).filter(function (header) { return RECRUIT_SALARY_FIELDS.indexOf(header) === -1; });
    }
    delete table.meta;
  });
}

function recruitText_(value, max) {
  var text = String(value == null ? '' : value).trim().slice(0, max || 500);
  return /^[=+@-]/.test(text) && !/^-?\d/.test(text) ? "'" + text : text;
}

function recruitMoney_(value) {
  var text = String(value == null ? '' : value).replace(/[^\d]/g, '');
  return text ? Number(text) : '';
}

function recruitStamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
}

/** Ghi các trường trong record vào dòng (mới hoặc có sẵn); trường không có trong record giữ nguyên. */
function recruitWriteRow_(sheet, rowNumber, record) {
  var meta = headers_(sheet), width = meta.headers.length, row;
  if (rowNumber) row = sheet.getRange(rowNumber, 1, 1, width).getValues()[0];
  else { rowNumber = Math.max(2, sheet.getLastRow() + 1); row = meta.headers.map(function () { return ''; }); }
  Object.keys(record).forEach(function (field) { var column = meta.columns[field]; if (column) row[column - 1] = record[field]; });
  sheet.getRange(rowNumber, 1, 1, width).setValues([row]);
  RECRUIT_DATE_FIELDS.forEach(function (field) { if (meta.columns[field] && Object.prototype.hasOwnProperty.call(record, field)) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('dd/MM/yyyy'); });
  ['NGAY_TAO', 'NGAY_CAP_NHAT'].forEach(function (field) { if (meta.columns[field] && Object.prototype.hasOwnProperty.call(record, field)) sheet.getRange(rowNumber, meta.columns[field]).setNumberFormat('dd/MM/yyyy HH:mm'); });
  return rowNumber;
}

function recruitFind_(ss, name, idField, id) {
  var table = readSheet_(ss, name), wanted = key_(id);
  return { table: table, row: wanted ? table.rows.find(function (row) { return key_(row[idField]) === wanted; }) || null : null };
}

function saveRecruitmentNeed(input) {
  input = input || {};
  var source = input.record || {}, id = String(source.ID_NHU_CAU || '').trim();
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', id ? 'SUA' : 'THEM'), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var sheet = ss.getSheetByName('TUYEN_DUNG_NHU_CAU'), found = recruitFind_(ss, 'TUYEN_DUNG_NHU_CAU', 'ID_NHU_CAU', id), scope = recruitScope_(ss, auth), level = authLevel_(auth);
    var before = found.row, now = new Date();
    if (id && !before) throw new Error('Không tìm thấy đề nghị ' + id + '.');
    if (before && !recruitVisible_(scope, before)) throw new Error('Đề nghị này thuộc phòng ban khác.');
    var status = before ? String(before.TRANG_THAI || '').trim() : '';
    if (before && status === 'Hủy') throw new Error('Đề nghị đã hủy, không sửa được.');
    if (before && !scope.all && ['Nháp', 'Chờ duyệt', 'Từ chối', ''].indexOf(status) === -1) throw new Error('Đề nghị đã duyệt; liên hệ HR hoặc Giám đốc để điều chỉnh.');
    var dept = String(source.MA_PHONG_BAN || '').trim(), position = String(source.MA_CHUC_VU || '').trim();
    if (!dept) throw new Error('Vui lòng chọn phòng ban.');
    if (!position) throw new Error('Vui lòng chọn vị trí tuyển.');
    if (!scope.all) {
      if (!scope.dept) throw new Error('Tài khoản chưa gắn với nhân viên/phòng ban nên chưa lập được đề nghị. Liên hệ Quản trị.');
      if (key_(dept) !== key_(scope.dept)) throw new Error('Chỉ được lập đề nghị cho phòng ban của mình.');
    }
    var quantity = parseInt(source.SO_LUONG, 10);
    if (!(quantity >= 1 && quantity <= 200)) throw new Error('Số lượng cần tuyển từ 1 đến 200.');
    var deadline = parseAttendanceDate_(source.HAN_TUYEN, 'Hạn tuyển');
    var record = {
      MA_PHONG_BAN: dept, MA_BO_PHAN: recruitText_(source.MA_BO_PHAN, 60), MA_CHUC_VU: position, HINH_THUC: recruitText_(source.HINH_THUC, 60),
      SO_LUONG: quantity, HAN_TUYEN: deadline, LY_DO: recruitText_(source.LY_DO, 100), GHI_CHU_LY_DO: recruitText_(source.GHI_CHU_LY_DO, 500),
      YEU_CAU: recruitText_(source.YEU_CAU, 3000), NGAY_CAP_NHAT: now
    };
    // Tài khoản không được xem lương: không thấy giá trị cũ nên chỉ ghi khi có nhập, tránh xóa mất khung lương.
    ['LUONG_TU', 'LUONG_DEN'].forEach(function (field) { var value = recruitMoney_(source[field]); if (level >= 2 || value !== '' || !before) record[field] = value; });
    var low = record.LUONG_TU !== undefined ? record.LUONG_TU : '', high = record.LUONG_DEN !== undefined ? record.LUONG_DEN : '';
    if (low !== '' && high !== '' && low > high) throw new Error('Lương từ không được lớn hơn lương đến.');
    if (!before) {
      record.ID_NHU_CAU = recruitNextId_(found.table.rows.map(function (row) { return row.ID_NHU_CAU; }), 'TD');
      record.DA_TUYEN = 0;
      record.NGUOI_DE_NGHI = auth.displayName || auth.username;
      record.MA_NV_DE_NGHI = auth.employeeCode || '';
      record.NGAY_DE_NGHI = now;
      record.NGUOI_TAO = auth.username;
      record.NGAY_TAO = now;
      record.TRANG_THAI = input.submit ? 'Chờ duyệt' : 'Nháp';
    } else if (input.submit && ['Nháp', 'Từ chối', 'Chờ duyệt', ''].indexOf(status) !== -1) {
      record.TRANG_THAI = 'Chờ duyệt';
    }
    recruitWriteRow_(sheet, before ? before.__row : 0, record);
    var key = before ? before.ID_NHU_CAU : record.ID_NHU_CAU;
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', before ? 'SUA' : 'THEM', key, before, record, input.submit ? 'Gửi duyệt đề nghị tuyển dụng.' : 'Lưu đề nghị tuyển dụng.');
    return { success: true, id: key, status: record.TRANG_THAI || status };
  } finally {
    lock.releaseLock();
  }
}

/** approve / reject (quyền Duyệt); pause / resume / close / cancel (quyền Sửa). */
function decideRecruitmentNeed(input) {
  input = input || {};
  var rules = {
    approve: { action: 'DUYET', from: ['Chờ duyệt'], to: 'Đang tuyển', label: 'Duyệt đề nghị' },
    reject: { action: 'DUYET', from: ['Chờ duyệt'], to: 'Từ chối', label: 'Từ chối đề nghị', note: true },
    pause: { action: 'SUA', from: ['Đang tuyển'], to: 'Tạm dừng', label: 'Tạm dừng tuyển' },
    resume: { action: 'SUA', from: ['Tạm dừng'], to: 'Đang tuyển', label: 'Tiếp tục tuyển' },
    close: { action: 'SUA', from: ['Đang tuyển', 'Tạm dừng'], to: 'Đã đủ', label: 'Đóng vị trí (đã đủ)' },
    cancel: { action: 'SUA', from: ['Nháp', 'Chờ duyệt', 'Từ chối', 'Tạm dừng', ''], to: 'Hủy', label: 'Hủy đề nghị' }
  }, rule = rules[input.decision];
  if (!rule) throw new Error('Thao tác không hợp lệ.');
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', rule.action), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var sheet = ss.getSheetByName('TUYEN_DUNG_NHU_CAU'), found = recruitFind_(ss, 'TUYEN_DUNG_NHU_CAU', 'ID_NHU_CAU', input.id), before = found.row;
    if (!before) throw new Error('Không tìm thấy đề nghị.');
    if (!recruitVisible_(recruitScope_(ss, auth), before)) throw new Error('Đề nghị này thuộc phòng ban khác.');
    var status = String(before.TRANG_THAI || '').trim(), note = recruitText_(input.note, 1000);
    if (rule.from.indexOf(status) === -1) throw new Error('Đề nghị đang ở trạng thái "' + (status || 'chưa có') + '", không thể ' + rule.label.toLowerCase() + '.');
    if (rule.note && !note) throw new Error('Vui lòng ghi lý do từ chối.');
    if (rule.action === 'DUYET' && !authIsAdmin_(auth) && (key_(before.NGUOI_TAO) === key_(auth.username) || (auth.employeeCode && key_(before.MA_NV_DE_NGHI) === key_(auth.employeeCode)))) throw new Error('Không được tự duyệt đề nghị tuyển dụng do mình lập.');
    var record = { TRANG_THAI: rule.to, NGAY_CAP_NHAT: new Date() };
    if (rule.action === 'DUYET') { record.NGUOI_DUYET = auth.displayName || auth.username; record.NGAY_DUYET = new Date(); record.Y_KIEN_DUYET = note; }
    recruitWriteRow_(sheet, before.__row, record);
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', rule.action, before.ID_NHU_CAU, { TRANG_THAI: status }, record, rule.label + (note ? ': ' + note : '') + '.');
    return { success: true, status: rule.to };
  } finally {
    lock.releaseLock();
  }
}

function saveCandidate(input) {
  input = input || {};
  var source = input.record || {}, id = String(source.ID_UNG_VIEN || '').trim();
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', id ? 'SUA' : 'THEM'), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    purgeOldCandidates_(ss, auth);
    var sheet = ss.getSheetByName('TUYEN_DUNG_UNG_VIEN'), found = recruitFind_(ss, 'TUYEN_DUNG_UNG_VIEN', 'ID_UNG_VIEN', id), scope = recruitScope_(ss, auth), level = authLevel_(auth);
    var before = found.row, now = new Date();
    if (id && !before) throw new Error('Không tìm thấy ứng viên ' + id + '.');
    if (before && !recruitVisible_(scope, before)) throw new Error('Ứng viên này thuộc phòng ban khác.');
    var need = recruitFind_(ss, 'TUYEN_DUNG_NHU_CAU', 'ID_NHU_CAU', source.ID_NHU_CAU).row;
    if (!need) throw new Error('Vui lòng chọn vị trí ứng tuyển.');
    if (!recruitVisible_(scope, need)) throw new Error('Vị trí này thuộc phòng ban khác.');
    var changedNeed = !before || key_(before.ID_NHU_CAU) !== key_(need.ID_NHU_CAU);
    if (changedNeed && String(need.TRANG_THAI || '').trim() !== 'Đang tuyển') throw new Error('Vị trí ' + need.ID_NHU_CAU + ' không ở trạng thái "Đang tuyển".');
    var name = recruitText_(source.HO_VA_TEN, 120), phone = String(source.DIEN_THOAI || '').replace(/[^\d+]/g, ''), digits = phone.replace(/\D/g, ''), email = String(source.EMAIL || '').trim();
    if (!name) throw new Error('Vui lòng nhập họ và tên ứng viên.');
    if (digits.length < 9 || digits.length > 12) throw new Error('Số điện thoại không hợp lệ.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email không hợp lệ.');
    if (!source.DONG_Y_DU_LIEU) throw new Error('Cần có sự đồng ý của ứng viên cho xử lý dữ liệu cá nhân trước khi lưu hồ sơ.');
    var link = String(source.LINK_CV || '').trim();
    if (link && !/^https:\/\//i.test(link)) throw new Error('Link CV phải là đường dẫn https (Google Drive).');
    if (!input.allowDuplicate && !(before && String(before.DIEN_THOAI || '').replace(/\D/g, '') === digits)) {
      var same = found.table.rows.find(function (row) { return row !== before && String(row.DIEN_THOAI || '').replace(/\D/g, '') === digits; });
      if (same) {
        var sameNeed = recruitFind_(ss, 'TUYEN_DUNG_NHU_CAU', 'ID_NHU_CAU', same.ID_NHU_CAU).row;
        return { success: false, duplicate: { HO_VA_TEN: same.HO_VA_TEN, MA_CHUC_VU: sameNeed ? sameNeed.MA_CHUC_VU : '', NGAY_NOP: same.NGAY_NOP, VONG: same.VONG, LY_DO_LOAI: same.LY_DO_LOAI } };
      }
    }
    var record = {
      ID_NHU_CAU: need.ID_NHU_CAU, MA_PHONG_BAN: need.MA_PHONG_BAN, HO_VA_TEN: name, GIOI_TINH: recruitText_(source.GIOI_TINH, 10), DIEN_THOAI: "'" + phone, EMAIL: recruitText_(email, 120),
      TRINH_DO: recruitText_(source.TRINH_DO, 60), KINH_NGHIEM: recruitText_(source.KINH_NGHIEM, 60), NGUON: recruitText_(source.NGUON, 60), LINK_CV: recruitText_(link, 500),
      GHI_CHU: recruitText_(source.GHI_CHU, 1000), NGAY_SINH: String(source.NGAY_SINH || '').trim() ? parseAttendanceDate_(source.NGAY_SINH, 'Ngày sinh') : '',
      NGAY_NOP: String(source.NGAY_NOP || '').trim() ? parseAttendanceDate_(source.NGAY_NOP, 'Ngày nộp hồ sơ') : now, NGAY_CAP_NHAT: now
    };
    var salary = recruitMoney_(source.LUONG_MONG_MUON);
    if (level >= 2 || salary !== '' || !before) record.LUONG_MONG_MUON = salary;
    if (!before || !String(before.DONG_Y_DU_LIEU || '').trim()) record.DONG_Y_DU_LIEU = 'Đồng ý ' + recruitStamp_();
    if (!before) {
      record.ID_UNG_VIEN = recruitNextId_(found.table.rows.map(function (row) { return row.ID_UNG_VIEN; }), 'UV');
      record.VONG = 'Mới';
      record.NGAY_CHUYEN_VONG = now;
      record.LICH_SU_VONG = recruitStamp_() + ' · ' + (auth.displayName || auth.username) + ' · Tạo hồ sơ (Mới)';
      record.NGUOI_TAO = auth.username;
      record.NGAY_TAO = now;
    }
    recruitWriteRow_(sheet, before ? before.__row : 0, record);
    var key = before ? before.ID_UNG_VIEN : record.ID_UNG_VIEN, logged = {}; Object.keys(record).forEach(function (field) { if (RECRUIT_SALARY_FIELDS.indexOf(field) === -1) logged[field] = record[field]; });
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', before ? 'SUA' : 'THEM', key, before ? { HO_VA_TEN: before.HO_VA_TEN, ID_NHU_CAU: before.ID_NHU_CAU } : null, logged, before ? 'Cập nhật hồ sơ ứng viên.' : 'Thêm ứng viên.');
    return { success: true, id: key };
  } finally {
    lock.releaseLock();
  }
}

function moveCandidateStage(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', 'SUA'), stage = String(input.stage || '').trim(), lock = LockService.getScriptLock();
  if (RECRUIT_STAGES.indexOf(stage) === -1) throw new Error('Vòng không hợp lệ.');
  if (stage === 'Nhận việc') throw new Error('Chuyển sang "Nhận việc" bằng nút Tiếp nhận nhân viên (tạo hồ sơ nhân viên, hợp đồng thử việc).');
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var sheet = ss.getSheetByName('TUYEN_DUNG_UNG_VIEN'), before = recruitFind_(ss, 'TUYEN_DUNG_UNG_VIEN', 'ID_UNG_VIEN', input.id).row;
    if (!before) throw new Error('Không tìm thấy ứng viên.');
    if (!recruitVisible_(recruitScope_(ss, auth), before)) throw new Error('Ứng viên này thuộc phòng ban khác.');
    var current = String(before.VONG || 'Mới').trim();
    if (current === 'Nhận việc') throw new Error('Ứng viên đã nhận việc, không chuyển vòng được.');
    if (current === stage) throw new Error('Ứng viên đang ở vòng ' + stage + '.');
    var reason = recruitText_(input.reason, 120), note = recruitText_(input.note, 500);
    if (stage === 'Loại' && !reason) throw new Error('Vui lòng chọn lý do loại.');
    var when = String(input.date || '').trim() ? parseAttendanceDate_(input.date, 'Ngày') : new Date();
    var record = recruitStageRecord_(before, stage, reason, note, auth, when, '');
    recruitWriteRow_(sheet, before.__row, record);
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', 'SUA', before.ID_UNG_VIEN, { VONG: current }, { VONG: stage, LY_DO_LOAI: record.LY_DO_LOAI }, 'Chuyển vòng ứng viên ' + before.HO_VA_TEN + ': ' + current + ' → ' + stage + '.');
    return { success: true, stage: stage };
  } finally {
    lock.releaseLock();
  }
}


/** Trường cần ghi khi đổi vòng ứng viên, kèm một dòng lịch sử "thời điểm · người · cũ → mới (lý do): ghi chú". */
function recruitStageRecord_(before, stage, reason, note, auth, when, extra) {
  var current = String(before.VONG || 'Mới').trim(), history = String(before.LICH_SU_VONG || '').trim();
  var line = recruitStamp_() + ' · ' + (auth.displayName || auth.username) + ' · ' + (current === stage ? (extra || stage) : current + ' → ' + stage + (stage === 'Loại' && reason ? ' (' + reason + ')' : '') + (extra ? ' – ' + extra : '')) + (note ? ': ' + note : '');
  var record = { LICH_SU_VONG: (history ? history + '\n' : '') + line, NGAY_CAP_NHAT: new Date() };
  if (current !== stage) { record.VONG = stage; record.NGAY_CHUYEN_VONG = when || new Date(); record.LY_DO_LOAI = stage === 'Loại' ? reason : ''; }
  return record;
}

/** Xóa hồ sơ ứng viên không trúng tuyển quá RECRUIT_KEEP_MONTHS tháng; chạy tối đa 1 lần/ngày khi có người lưu ứng viên. */
function purgeOldCandidates_(ss, auth) {
  var store = PropertiesService.getScriptProperties(), today = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  if (store.getProperty('RECRUIT_PURGE_DAY') === today) return 0;
  store.setProperty('RECRUIT_PURGE_DAY', today);
  var sheet = ss.getSheetByName('TUYEN_DUNG_UNG_VIEN');
  if (!sheet) return 0;
  var table = readSheet_(ss, 'TUYEN_DUNG_UNG_VIEN'), limit = new Date(); limit.setMonth(limit.getMonth() - RECRUIT_KEEP_MONTHS);
  var old = table.rows.filter(function (row) {
    if (String(row.VONG || '').trim() === 'Nhận việc' || String(row.MA_NHAN_VIEN || '').trim()) return false;
    var text = String(row.NGAY_CHUYEN_VONG || row.NGAY_NOP || '').trim();
    try { return text && parseAttendanceDate_(text.split(' ')[0], 'Ngày') < limit; } catch (error) { return false; }
  });
  old.map(function (row) { return row.__row; }).sort(function (a, b) { return b - a; }).forEach(function (number) { sheet.deleteRow(number); });
  if (old.length) writeSystemLog_(ss, auth || { username: 'Hệ thống' }, 'TUYEN_DUNG', 'XOA', 'TUYEN_DUNG_UNG_VIEN', null, { SO_HO_SO: old.length }, 'Tự xóa ' + old.length + ' hồ sơ ứng viên không trúng tuyển quá ' + RECRUIT_KEEP_MONTHS + ' tháng (bảo vệ dữ liệu cá nhân).');
  return old.length;
}

/* ===================== TUYỂN DỤNG – ĐỢT 2: phỏng vấn (lịch, chấm điểm) và thư mời nhận việc ===================== */
const RECRUIT_INTERVIEW_FORMS = ['Trực tiếp', 'Trực tuyến', 'Điện thoại'];
const RECRUIT_CONCLUSIONS = ['Đạt', 'Không đạt', 'Cân nhắc'];

function recruitCandidateFor_(ss, auth, id) {
  var found = recruitFind_(ss, 'TUYEN_DUNG_UNG_VIEN', 'ID_UNG_VIEN', id), row = found.row;
  if (!row) throw new Error('Không tìm thấy ứng viên.');
  if (!recruitVisible_(recruitScope_(ss, auth), row)) throw new Error('Ứng viên này thuộc phòng ban khác.');
  return row;
}

function recruitTime_(value) {
  var text = String(value || '').trim(), match = text.match(/^(\d{1,2}):(\d{2})/);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) throw new Error('Giờ phỏng vấn không hợp lệ (dạng 09:00).');
  return "'" + String(match[1]).padStart(2, '0') + ':' + match[2];
}

/** Đặt lịch mới hoặc sửa lịch chưa đánh giá. Ứng viên đang Mới/Sàng lọc được chuyển sang Phỏng vấn. */
function saveInterview(input) {
  input = input || {};
  var source = input.record || {}, id = String(source.ID_PHONG_VAN || '').trim();
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', id ? 'SUA' : 'THEM'), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var sheet = ss.getSheetByName('TUYEN_DUNG_PHONG_VAN'), found = recruitFind_(ss, 'TUYEN_DUNG_PHONG_VAN', 'ID_PHONG_VAN', id), before = found.row;
    if (id && !before) throw new Error('Không tìm thấy lịch phỏng vấn.');
    if (before && String(before.TRANG_THAI || '').trim() !== 'Đã lên lịch') throw new Error('Lịch đã ' + String(before.TRANG_THAI || '').toLowerCase() + ', không sửa được.');
    var candidate = recruitCandidateFor_(ss, auth, before ? before.ID_UNG_VIEN : source.ID_UNG_VIEN), stage = String(candidate.VONG || 'Mới').trim();
    if (stage === 'Loại' || stage === 'Nhận việc') throw new Error('Ứng viên đang ở vòng ' + stage + ', không đặt lịch phỏng vấn được.');
    var date = parseAttendanceDate_(source.NGAY, 'Ngày phỏng vấn'), time = recruitTime_(source.GIO), form = String(source.HINH_THUC || '').trim();
    if (RECRUIT_INTERVIEW_FORMS.indexOf(form) === -1) throw new Error('Vui lòng chọn hình thức phỏng vấn.');
    var people = recruitText_(source.NGUOI_PHONG_VAN, 300);
    if (!people) throw new Error('Vui lòng nhập người phỏng vấn.');
    var record = { NGAY: date, GIO: time, HINH_THUC: form, DIA_DIEM: recruitText_(source.DIA_DIEM, 300), NGUOI_PHONG_VAN: people, GHI_CHU: recruitText_(source.GHI_CHU, 500), NGAY_CAP_NHAT: new Date() };
    if (!before) {
      var rounds = found.table.rows.filter(function (row) { return key_(row.ID_UNG_VIEN) === key_(candidate.ID_UNG_VIEN) && String(row.TRANG_THAI || '').trim() !== 'Hủy'; }).length;
      record.ID_PHONG_VAN = recruitNextId_(found.table.rows.map(function (row) { return row.ID_PHONG_VAN; }), 'PV');
      record.ID_UNG_VIEN = candidate.ID_UNG_VIEN; record.ID_NHU_CAU = candidate.ID_NHU_CAU; record.MA_PHONG_BAN = candidate.MA_PHONG_BAN; record.HO_VA_TEN = candidate.HO_VA_TEN;
      record.LAN = rounds + 1; record.TRANG_THAI = 'Đã lên lịch'; record.NGUOI_TAO = auth.username; record.NGAY_TAO = new Date();
    }
    recruitWriteRow_(sheet, before ? before.__row : 0, record);
    var lan = before ? before.LAN : record.LAN, when = Utilities.formatDate(date, Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy') + ' ' + time.slice(1);
    var candidateSheet = ss.getSheetByName('TUYEN_DUNG_UNG_VIEN');
    recruitWriteRow_(candidateSheet, candidate.__row, recruitStageRecord_(candidate, stage === 'Mới' || stage === 'Sàng lọc' ? 'Phỏng vấn' : stage, '', '', auth, new Date(), (before ? 'Đổi lịch' : 'Đặt lịch') + ' phỏng vấn lần ' + lan + ' lúc ' + when + ' (' + form + ')'));
    var key = before ? before.ID_PHONG_VAN : record.ID_PHONG_VAN;
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', before ? 'SUA' : 'THEM', key, before ? { NGAY: before.NGAY, GIO: before.GIO } : null, record, (before ? 'Đổi lịch' : 'Đặt lịch') + ' phỏng vấn ' + candidate.HO_VA_TEN + '.');
    return { success: true, id: key, round: lan };
  } finally {
    lock.releaseLock();
  }
}

function cancelInterview(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', 'SUA'), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var before = recruitFind_(ss, 'TUYEN_DUNG_PHONG_VAN', 'ID_PHONG_VAN', input.id).row;
    if (!before) throw new Error('Không tìm thấy lịch phỏng vấn.');
    if (!recruitVisible_(recruitScope_(ss, auth), before)) throw new Error('Lịch này thuộc phòng ban khác.');
    if (String(before.TRANG_THAI || '').trim() !== 'Đã lên lịch') throw new Error('Chỉ hủy được lịch chưa đánh giá.');
    var note = recruitText_(input.note, 300);
    recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_PHONG_VAN'), before.__row, { TRANG_THAI: 'Hủy', GHI_CHU: [before.GHI_CHU, note ? 'Hủy: ' + note : 'Đã hủy'].filter(String).join(' · '), NGAY_CAP_NHAT: new Date() });
    var candidate = recruitFind_(ss, 'TUYEN_DUNG_UNG_VIEN', 'ID_UNG_VIEN', before.ID_UNG_VIEN).row;
    if (candidate) recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_UNG_VIEN'), candidate.__row, recruitStageRecord_(candidate, String(candidate.VONG || 'Mới').trim(), '', note, auth, null, 'Hủy lịch phỏng vấn lần ' + before.LAN));
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', 'SUA', before.ID_PHONG_VAN, { TRANG_THAI: before.TRANG_THAI }, { TRANG_THAI: 'Hủy' }, 'Hủy lịch phỏng vấn ' + before.HO_VA_TEN + (note ? ': ' + note : '') + '.');
    return { success: true };
  } finally {
    lock.releaseLock();
  }
}

/** Chấm 3 tiêu chí (1–5), kết luận; tùy chọn chuyển vòng ứng viên ngay (Đề nghị nhận việc / Loại). */
function evaluateInterview(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', 'SUA'), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var before = recruitFind_(ss, 'TUYEN_DUNG_PHONG_VAN', 'ID_PHONG_VAN', input.id).row;
    if (!before) throw new Error('Không tìm thấy lịch phỏng vấn.');
    if (!recruitVisible_(recruitScope_(ss, auth), before)) throw new Error('Lịch này thuộc phòng ban khác.');
    if (String(before.TRANG_THAI || '').trim() === 'Hủy') throw new Error('Lịch phỏng vấn đã hủy.');
    var scores = ['DIEM_CHUYEN_MON', 'DIEM_KY_NANG', 'DIEM_THAI_DO'].map(function (field) {
      var value = parseInt(input[field], 10);
      if (!(value >= 1 && value <= 5)) throw new Error('Chấm đủ 3 tiêu chí, mỗi tiêu chí từ 1 đến 5 điểm.');
      return value;
    });
    var conclusion = String(input.KET_LUAN || '').trim();
    if (RECRUIT_CONCLUSIONS.indexOf(conclusion) === -1) throw new Error('Vui lòng chọn kết luận.');
    var moveTo = String(input.moveTo || '').trim(), reason = recruitText_(input.reason, 120);
    if (moveTo && ['Phỏng vấn', 'Đề nghị nhận việc', 'Loại'].indexOf(moveTo) === -1) throw new Error('Vòng chuyển tiếp không hợp lệ.');
    if (moveTo === 'Loại' && !reason) throw new Error('Vui lòng chọn lý do loại.');
    var average = Math.round((scores[0] + scores[1] + scores[2]) / 3 * 10) / 10;
    var record = { DIEM_CHUYEN_MON: scores[0], DIEM_KY_NANG: scores[1], DIEM_THAI_DO: scores[2], DIEM_TB: average, KET_LUAN: conclusion, NHAN_XET: recruitText_(input.NHAN_XET, 2000), NGUOI_DANH_GIA: auth.displayName || auth.username, NGAY_DANH_GIA: new Date(), TRANG_THAI: 'Đã đánh giá', NGAY_CAP_NHAT: new Date() };
    recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_PHONG_VAN'), before.__row, record);
    var candidate = recruitFind_(ss, 'TUYEN_DUNG_UNG_VIEN', 'ID_UNG_VIEN', before.ID_UNG_VIEN).row;
    if (candidate) {
      var stage = String(candidate.VONG || 'Mới').trim(), target = moveTo && stage !== 'Nhận việc' && stage !== moveTo ? moveTo : stage;
      recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_UNG_VIEN'), candidate.__row, recruitStageRecord_(candidate, target, reason, '', auth, new Date(), 'Phỏng vấn lần ' + before.LAN + ': ' + conclusion + ' (' + String(average).replace('.', ',') + '/5)'));
    }
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', 'SUA', before.ID_PHONG_VAN, null, record, 'Đánh giá phỏng vấn ' + before.HO_VA_TEN + ': ' + conclusion + '.');
    return { success: true, average: average };
  } finally {
    lock.releaseLock();
  }
}

/** Số thư mời dạng 01/2026/TM-PL, tăng dần trong năm, không cấp lại. */
function recruitOfferNumber_(rows) {
  var year = new Date().getFullYear(), max = 0, pattern = new RegExp('^\\s*(\\d+)\\s*/\\s*' + year + '\\s*/\\s*TM-PL\\s*$', 'i');
  rows.forEach(function (row) { var match = String(row.SO_THU_MOI || '').match(pattern); if (match) max = Math.max(max, Number(match[1])); });
  var store = PropertiesService.getScriptProperties(), key = 'RECRUIT_SEQ_TM_' + year, next = Math.max(max, parseInt(store.getProperty(key), 10) || 0) + 1;
  store.setProperty(key, String(next));
  return String(next).padStart(2, '0') + '/' + year + '/TM-PL';
}

/** Lập / cập nhật thư mời nhận việc. Có lương nên cần tài khoản được xem lương (mức 2). */
function saveOffer(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', 'SUA'), lock = LockService.getScriptLock(), source = input.record || {};
  if (authLevel_(auth) < 2) throw new Error('Thư mời có mức lương nên cần tài khoản được xem lương (mức 2).');
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var candidate = recruitCandidateFor_(ss, auth, input.id), stage = String(candidate.VONG || 'Mới').trim();
    if (stage === 'Loại' || stage === 'Nhận việc') throw new Error('Ứng viên đang ở vòng ' + stage + ', không lập thư mời được.');
    var salary = recruitMoney_(source.LUONG_DE_NGHI);
    if (!salary) throw new Error('Vui lòng nhập mức lương chính thức.');
    var days = parseInt(source.THU_VIEC_NGAY, 10); if (isNaN(days)) days = 0;
    if (days < 0 || days > 180) throw new Error('Thời gian thử việc tối đa 180 ngày (Điều 25 Bộ luật Lao động).');
    var rate = parseInt(source.LUONG_THU_VIEC_PT, 10); if (isNaN(rate)) rate = 100;
    if (days > 0 && (rate < 85 || rate > 100)) throw new Error('Lương thử việc ít nhất 85% lương chính thức (Điều 26 Bộ luật Lao động).');
    var start = parseAttendanceDate_(source.NGAY_DI_LAM, 'Ngày bắt đầu làm việc'), deadline = parseAttendanceDate_(source.HAN_PHAN_HOI, 'Hạn phản hồi');
    if (deadline > start) throw new Error('Hạn phản hồi phải trước hoặc bằng ngày bắt đầu làm việc.');
    var record = {
      LUONG_DE_NGHI: salary, THU_VIEC_NGAY: days, LUONG_THU_VIEC_PT: days > 0 ? rate : '', NGAY_DI_LAM: start, GIO_DI_LAM: recruitTime_(source.GIO_DI_LAM || '08:00'),
      DIA_DIEM_LAM_VIEC: recruitText_(source.DIA_DIEM_LAM_VIEC, 300), THOI_GIAN_LAM_VIEC: recruitText_(source.THOI_GIAN_LAM_VIEC, 300), PHU_CAP_PHUC_LOI: recruitText_(source.PHU_CAP_PHUC_LOI, 1500),
      HO_SO_NHAN_VIEC: recruitText_(source.HO_SO_NHAN_VIEC, 1500), HAN_PHAN_HOI: deadline, NGUOI_LIEN_HE: recruitText_(source.NGUOI_LIEN_HE, 200), NGAY_GUI_THU: new Date(), PHAN_HOI: 'Chờ phản hồi', NGAY_PHAN_HOI: ''
    };
    var number = String(candidate.SO_THU_MOI || '').trim() || recruitOfferNumber_(readSheet_(ss, 'TUYEN_DUNG_UNG_VIEN').rows);
    record.SO_THU_MOI = number;
    var stageRecord = recruitStageRecord_(candidate, 'Đề nghị nhận việc', '', '', auth, new Date(), (candidate.SO_THU_MOI ? 'Cập nhật' : 'Lập') + ' thư mời nhận việc số ' + number);
    Object.keys(stageRecord).forEach(function (field) { record[field] = stageRecord[field]; });
    recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_UNG_VIEN'), candidate.__row, record);
    var logged = {}; Object.keys(record).forEach(function (field) { if (RECRUIT_SALARY_FIELDS.indexOf(field) === -1 && field !== 'LICH_SU_VONG') logged[field] = record[field]; });
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', 'SUA', candidate.ID_UNG_VIEN, null, logged, 'Thư mời nhận việc ' + number + ' cho ' + candidate.HO_VA_TEN + '.');
    return { success: true, number: number };
  } finally {
    lock.releaseLock();
  }
}

/** Ghi phản hồi của ứng viên với thư mời: Đồng ý (chờ tiếp nhận) / Từ chối (chuyển Loại). */
function respondOffer(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', 'SUA'), response = String(input.response || '').trim(), lock = LockService.getScriptLock();
  if (['Đồng ý', 'Từ chối'].indexOf(response) === -1) throw new Error('Phản hồi không hợp lệ.');
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureRecruitSheets_(ss);
    var candidate = recruitCandidateFor_(ss, auth, input.id);
    if (!String(candidate.SO_THU_MOI || '').trim()) throw new Error('Ứng viên chưa có thư mời nhận việc.');
    if (String(candidate.VONG || '').trim() === 'Nhận việc') throw new Error('Ứng viên đã nhận việc.');
    var note = recruitText_(input.note, 300), record = recruitStageRecord_(candidate, response === 'Từ chối' ? 'Loại' : String(candidate.VONG || 'Mới').trim(), 'Ứng viên từ chối', note, auth, new Date(), 'Ứng viên ' + response.toLowerCase() + ' thư mời ' + candidate.SO_THU_MOI);
    record.PHAN_HOI = response; record.NGAY_PHAN_HOI = new Date();
    recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_UNG_VIEN'), candidate.__row, record);
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', 'SUA', candidate.ID_UNG_VIEN, { PHAN_HOI: candidate.PHAN_HOI }, { PHAN_HOI: response }, candidate.HO_VA_TEN + ' ' + response.toLowerCase() + ' thư mời nhận việc.');
    return { success: true };
  } finally {
    lock.releaseLock();
  }
}

/* ===================== TUYỂN DỤNG – ĐỢT 3: tiếp nhận ứng viên thành nhân viên ===================== */
function recruitIsoDate_(value) {
  var text = String(value || '').trim(), dmy = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/), iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] + '-' + iso[2] + '-' + iso[3];
  return dmy ? dmy[3] + '-' + String(dmy[2]).padStart(2, '0') + '-' + String(dmy[1]).padStart(2, '0') : '';
}

/**
 * Tiếp nhận: tạo hồ sơ DM_NHAN_VIEN (qua writeEmployee_, cần quyền Thêm ở Nhân sự), ghi Lịch sử công việc "Tiếp nhận",
 * chuyển ứng viên sang Nhận việc, cập nhật số đã tuyển của vị trí (đủ thì đóng "Đã đủ").
 */
function hireCandidate(input) {
  input = input || {};
  var auth = requirePermission_(input._sessionToken, 'TUYEN_DUNG', 'SUA'), source = input.record || {};
  requirePermission_(input._sessionToken, 'NHAN_SU', 'THEM');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ensureRecruitSheets_(ss);
  var candidate = recruitCandidateFor_(ss, auth, input.id), stage = String(candidate.VONG || '').trim();
  if (String(candidate.MA_NHAN_VIEN || '').trim()) throw new Error('Ứng viên đã được tiếp nhận (mã ' + candidate.MA_NHAN_VIEN + ').');
  if (stage !== 'Đề nghị nhận việc') throw new Error('Chỉ tiếp nhận ứng viên ở vòng Đề nghị nhận việc.');
  if (String(candidate.PHAN_HOI || '').trim() === 'Từ chối') throw new Error('Ứng viên đã từ chối thư mời.');
  var need = recruitFind_(ss, 'TUYEN_DUNG_NHU_CAU', 'ID_NHU_CAU', candidate.ID_NHU_CAU).row;
  if (!need) throw new Error('Không tìm thấy vị trí tuyển dụng của ứng viên.');
  if (['Đang tuyển', 'Tạm dừng'].indexOf(String(need.TRANG_THAI || '').trim()) === -1) throw new Error('Vị trí ' + need.ID_NHU_CAU + ' đang ở trạng thái "' + need.TRANG_THAI + '", không tiếp nhận thêm.');
  var start = parseAttendanceDate_(source.NGAY_VAO_LAM, 'Ngày vào làm'), days = parseInt(source.THU_VIEC_NGAY, 10);
  if (isNaN(days)) days = parseInt(candidate.THU_VIEC_NGAY, 10) || 0;
  if (days < 0 || days > 180) throw new Error('Thời gian thử việc tối đa 180 ngày (Điều 25 Bộ luật Lao động).');
  var contract = days > 0 ? 'Thử việc' : String(source.LOAI_HD || '').trim();
  if (!contract) throw new Error('Vui lòng chọn loại hợp đồng.');
  var cccd = String(source.SO_CCCD || '').replace(/\s/g, '');
  if (cccd && !/^\d{9}$|^\d{12}$/.test(cccd)) throw new Error('Số CCCD/CMND phải gồm 12 (hoặc 9) chữ số.');
  var phone = String(candidate.DIEN_THOAI || '').replace(/\D/g, '');
  if (!input.allowDuplicate) {
    var same = readSheet_(ss, 'DM_NHAN_VIEN').rows.find(function (row) {
      return (cccd && String(row.SO_CCCD || '').replace(/\s/g, '') === cccd) || (phone.length >= 9 && String(row.SO_DIEN_THOAI || '').replace(/\D/g, '') === phone);
    });
    if (same) return { success: false, duplicate: { MA_NHAN_VIEN: same.MA_NHAN_VIEN, HO_VA_TEN: same.HO_VA_TEN, TRANG_THAI: same.TRANG_THAI } };
  }
  var employee = {
    _sessionToken: input._sessionToken, HO_VA_TEN: String(candidate.HO_VA_TEN || '').replace(/^'/, ''), GIOI_TINH: candidate.GIOI_TINH || '', NGAY_SINH: recruitIsoDate_(candidate.NGAY_SINH),
    SO_DIEN_THOAI: phone, EMAIL: candidate.EMAIL || '', MA_PHONG_BAN: need.MA_PHONG_BAN, MA_BO_PHAN: need.MA_BO_PHAN || '', MA_CHUC_VU: need.MA_CHUC_VU || '',
    NGAY_VAO_LAM: recruitIsoDate_(source.NGAY_VAO_LAM), TRANG_THAI: days > 0 ? 'Thử việc' : 'Đang hoạt động', LOAI_HD: contract,
    NOI_LAM_VIEC: String(source.NOI_LAM_VIEC || candidate.DIA_DIEM_LAM_VIEC || '').trim(), SO_CCCD: cccd, NGAY_CAP: recruitIsoDate_(source.NGAY_CAP),
    DIA_CHI: String(source.DIA_CHI || '').trim(), QUOC_TICH: String(source.QUOC_TICH || 'Việt Nam').trim(),
    // GHI_CHU của DM_NHAN_VIEN đang dùng làm cột "Đơn vị" (PHI LONG / ATOMA) ở Danh sách nhân viên.
    GHI_CHU: String(source.DON_VI || 'PHI LONG').trim()
  };
  var salary = recruitMoney_(source.LUONG_CO_BAN !== undefined && String(source.LUONG_CO_BAN).trim() ? source.LUONG_CO_BAN : candidate.LUONG_DE_NGHI);
  if (salary) employee.LUONG_CO_BAN = salary;
  var created = writeEmployee_(employee, false), code = created.code, lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var staffSheet = ss.getSheetByName('DM_NHAN_VIEN'), staffMeta = headers_(staffSheet);
    if (candidate.TRINH_DO && staffMeta.columns.TRINH_DO_CHUYEN_MON) {
      var staffRow = readSheet_(ss, 'DM_NHAN_VIEN').rows.find(function (row) { return key_(row.MA_NHAN_VIEN) === key_(code); });
      if (staffRow && !String(staffRow.TRINH_DO_CHUYEN_MON || '').trim()) staffSheet.getRange(staffRow.__row, staffMeta.columns.TRINH_DO_CHUYEN_MON).setValue(candidate.TRINH_DO);
    }
    var historySheet = ensureWorkHistorySheet_(ss), now = new Date();
    recruitWriteRow_(historySheet, 0, {
      ID_LICH_SU: 'LS_' + Utilities.getUuid(), MA_NHAN_VIEN: code, HO_VA_TEN: employee.HO_VA_TEN, NGAY_HIEU_LUC: start, LOAI_BIEN_DONG: 'Tiếp nhận',
      MA_PHONG_BAN_MOI: need.MA_PHONG_BAN, MA_BO_PHAN_MOI: need.MA_BO_PHAN || '', MA_CHUC_VU_MOI: need.MA_CHUC_VU || '', TRANG_THAI_MOI: employee.TRANG_THAI, LOAI_HD_MOI: contract,
      SO_QUYET_DINH: candidate.SO_THU_MOI ? "'" + candidate.SO_THU_MOI : '', GHI_CHU: 'Tiếp nhận từ tuyển dụng (' + need.ID_NHU_CAU + ')' + (days > 0 ? '; thử việc ' + days + ' ngày' : ''),
      NGUOI_TAO: auth.username, NGAY_TAO: now, TRANG_THAI: 'Đã ghi nhận'
    });
    var fresh = recruitFind_(ss, 'TUYEN_DUNG_UNG_VIEN', 'ID_UNG_VIEN', candidate.ID_UNG_VIEN), row = fresh.row;
    var record = recruitStageRecord_(row, 'Nhận việc', '', '', auth, start, 'Tiếp nhận thành nhân viên ' + code);
    record.MA_NHAN_VIEN = "'" + code;
    if (String(row.SO_THU_MOI || '').trim() && String(row.PHAN_HOI || '').trim() !== 'Đồng ý') { record.PHAN_HOI = 'Đồng ý'; record.NGAY_PHAN_HOI = now; }
    recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_UNG_VIEN'), row.__row, record);
    var hired = fresh.table.rows.filter(function (item) { return key_(item.ID_NHU_CAU) === key_(need.ID_NHU_CAU) && (item === row || String(item.VONG || '').trim() === 'Nhận việc'); }).length;
    var freshNeed = recruitFind_(ss, 'TUYEN_DUNG_NHU_CAU', 'ID_NHU_CAU', need.ID_NHU_CAU).row, quantity = parseInt(freshNeed.SO_LUONG, 10) || 0, full = quantity && hired >= quantity;
    var needRecord = { DA_TUYEN: hired, NGAY_CAP_NHAT: now };
    if (full) needRecord.TRANG_THAI = 'Đã đủ';
    recruitWriteRow_(ss.getSheetByName('TUYEN_DUNG_NHU_CAU'), freshNeed.__row, needRecord);
    writeSystemLog_(ss, auth, 'TUYEN_DUNG', 'SUA', candidate.ID_UNG_VIEN, { VONG: stage }, { VONG: 'Nhận việc', MA_NHAN_VIEN: code, DA_TUYEN: hired }, 'Tiếp nhận ' + employee.HO_VA_TEN + ' thành nhân viên ' + code + (full ? '; vị trí ' + need.ID_NHU_CAU + ' đã đủ.' : '.'));
    return { success: true, code: code, hired: hired, quantity: quantity, full: !!full };
  } finally {
    lock.releaseLock();
  }
}
