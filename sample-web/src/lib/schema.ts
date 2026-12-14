// Định nghĩa các module, trường dữ liệu và quyền truy cập.
// Mọi màn hình danh sách/biểu mẫu đều được sinh ra từ file này.

export type ModuleKey =
  | 'buildings'
  | 'rooms'
  | 'tenants'
  | 'contracts'
  | 'maintenance'
  | 'equipment'
  | 'staff';

export type Role = 'admin' | 'manager' | 'staff' | 'viewer';
export type Action = 'create' | 'update' | 'delete';

export type Row = { id: string } & Record<string, string | number | null>;

export interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'email' | 'tel' | 'relation';
  required?: boolean;
  options?: { value: string; label: string }[];
  relation?: ModuleKey;
  inList?: boolean;
  /** Ẩn bớt khi hiển thị, chỉ lộ 4 ký tự cuối (dùng cho số định danh). */
  mask?: boolean;
}

export interface ModuleDef {
  key: ModuleKey;
  label: string;
  singular: string;
  titleField: string;
  fields: FieldDef[];
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Quản trị',
  manager: 'Quản lý',
  staff: 'Nhân viên',
  viewer: 'Chỉ xem',
};

export const STATUS_ROOM = [
  { value: 'vacant', label: 'Trống' },
  { value: 'occupied', label: 'Đang thuê' },
  { value: 'maintenance', label: 'Bảo trì' },
];

export const MODULES: Record<ModuleKey, ModuleDef> = {
  buildings: {
    key: 'buildings',
    label: 'Tòa nhà',
    singular: 'tòa nhà',
    titleField: 'name',
    fields: [
      { key: 'name', label: 'Tên tòa nhà', type: 'text', required: true, inList: true },
      { key: 'address', label: 'Địa chỉ', type: 'text', inList: true },
      { key: 'city', label: 'Thành phố', type: 'text' },
      { key: 'total_floors', label: 'Số tầng', type: 'number', inList: true },
    ],
  },
  rooms: {
    key: 'rooms',
    label: 'Phòng',
    singular: 'phòng',
    titleField: 'code',
    fields: [
      { key: 'building_id', label: 'Tòa nhà', type: 'relation', relation: 'buildings', required: true, inList: true },
      { key: 'floor', label: 'Tầng', type: 'number', required: true, inList: true },
      { key: 'code', label: 'Mã phòng', type: 'text', required: true, inList: true },
      { key: 'area_m2', label: 'Diện tích (m²)', type: 'number', inList: true },
      { key: 'status', label: 'Trạng thái', type: 'select', options: STATUS_ROOM, inList: true },
    ],
  },
  tenants: {
    key: 'tenants',
    label: 'Khách thuê',
    singular: 'khách thuê',
    titleField: 'full_name',
    fields: [
      { key: 'full_name', label: 'Họ tên', type: 'text', required: true, inList: true },
      { key: 'company', label: 'Công ty', type: 'text', inList: true },
      { key: 'phone', label: 'Điện thoại', type: 'tel', inList: true },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'id_number', label: 'Số CCCD/CMND', type: 'text', mask: true, inList: true },
    ],
  },
  contracts: {
    key: 'contracts',
    label: 'Hợp đồng',
    singular: 'hợp đồng',
    titleField: 'id',
    fields: [
      { key: 'tenant_id', label: 'Khách thuê', type: 'relation', relation: 'tenants', required: true, inList: true },
      { key: 'room_id', label: 'Phòng', type: 'relation', relation: 'rooms', required: true, inList: true },
      { key: 'start_date', label: 'Ngày bắt đầu', type: 'date', required: true, inList: true },
      { key: 'end_date', label: 'Ngày kết thúc', type: 'date', required: true, inList: true },
      { key: 'monthly_rent', label: 'Tiền thuê/tháng (VND)', type: 'number', inList: true },
      {
        key: 'status',
        label: 'Trạng thái',
        type: 'select',
        inList: true,
        options: [
          { value: 'active', label: 'Đang hiệu lực' },
          { value: 'terminated', label: 'Đã chấm dứt' },
        ],
      },
    ],
  },
  maintenance: {
    key: 'maintenance',
    label: 'Bảo trì',
    singular: 'yêu cầu bảo trì',
    titleField: 'title',
    fields: [
      { key: 'title', label: 'Nội dung', type: 'text', required: true, inList: true },
      { key: 'room_id', label: 'Phòng', type: 'relation', relation: 'rooms', inList: true },
      {
        key: 'priority',
        label: 'Mức độ',
        type: 'select',
        inList: true,
        options: [
          { value: 'low', label: 'Thấp' },
          { value: 'medium', label: 'Trung bình' },
          { value: 'high', label: 'Cao' },
        ],
      },
      {
        key: 'status',
        label: 'Tiến độ',
        type: 'select',
        inList: true,
        options: [
          { value: 'open', label: 'Mới' },
          { value: 'in_progress', label: 'Đang xử lý' },
          { value: 'done', label: 'Hoàn thành' },
        ],
      },
      { key: 'assignee', label: 'Người phụ trách', type: 'text', inList: true },
      { key: 'reported_at', label: 'Ngày báo', type: 'date', inList: true },
      { key: 'description', label: 'Mô tả', type: 'textarea' },
    ],
  },
  equipment: {
    key: 'equipment',
    label: 'Thiết bị & kho',
    singular: 'thiết bị',
    titleField: 'name',
    fields: [
      { key: 'name', label: 'Tên thiết bị', type: 'text', required: true, inList: true },
      {
        key: 'category',
        label: 'Loại',
        type: 'select',
        inList: true,
        options: [
          { value: 'electric', label: 'Điện' },
          { value: 'water', label: 'Nước' },
          { value: 'hvac', label: 'Điều hòa / thông gió' },
          { value: 'safety', label: 'An toàn' },
          { value: 'other', label: 'Khác' },
        ],
      },
      { key: 'building_id', label: 'Tòa nhà', type: 'relation', relation: 'buildings', inList: true },
      { key: 'quantity', label: 'Số lượng tồn', type: 'number', inList: true },
      { key: 'min_quantity', label: 'Mức tồn tối thiểu', type: 'number', inList: true },
    ],
  },
  staff: {
    key: 'staff',
    label: 'Nhân sự & người dùng',
    singular: 'nhân sự',
    titleField: 'full_name',
    fields: [
      { key: 'full_name', label: 'Họ tên', type: 'text', required: true, inList: true },
      { key: 'email', label: 'Email', type: 'email', required: true, inList: true },
      { key: 'phone', label: 'Điện thoại', type: 'tel' },
      { key: 'department', label: 'Bộ phận', type: 'text', inList: true },
      {
        key: 'role',
        label: 'Vai trò',
        type: 'select',
        required: true,
        inList: true,
        options: (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] })),
      },
    ],
  },
};

export const MODULE_ORDER: ModuleKey[] = [
  'buildings',
  'rooms',
  'tenants',
  'contracts',
  'maintenance',
  'equipment',
  'staff',
];
