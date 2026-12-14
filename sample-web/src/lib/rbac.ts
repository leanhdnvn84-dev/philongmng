import type { Action, ModuleKey, Role } from './schema';

// Quyền theo vai trò. Đây là phân quyền ở phía giao diện để demo.
// Ứng dụng thật phải kiểm tra quyền ở máy chủ và qua RLS, không thể chỉ dựa vào giao diện.
const EDITABLE_BY_STAFF: ModuleKey[] = ['maintenance', 'equipment'];
const EDITABLE_BY_MANAGER: ModuleKey[] = ['buildings', 'rooms', 'tenants', 'contracts', 'maintenance', 'equipment'];

export function can(role: Role, moduleKey: ModuleKey, action: Action | 'read'): boolean {
  if (action === 'read') return true;
  if (role === 'admin') return true;
  if (role === 'viewer') return false;
  if (moduleKey === 'staff') return false; // chỉ quản trị viên quản lý nhân sự
  if (action === 'delete') return false; // quản lý và nhân viên không được xóa
  if (role === 'manager') return EDITABLE_BY_MANAGER.includes(moduleKey);
  if (role === 'staff') return EDITABLE_BY_STAFF.includes(moduleKey);
  return false;
}

export function canUseSystem(role: Role): boolean {
  return role === 'admin';
}
