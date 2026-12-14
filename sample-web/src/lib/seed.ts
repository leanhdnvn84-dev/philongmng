import type { ModuleKey, Row } from './schema';

// Dữ liệu mẫu hoàn toàn hư cấu. Không phải thông tin của khách thật.
export const SEED: Record<ModuleKey, Row[]> = {
  buildings: [
    { id: 'b1', name: 'Tòa A (Mẫu)', address: '123 Đường Mẫu', city: 'Hồ Chí Minh', total_floors: 10 },
    { id: 'b2', name: 'Tòa B (Mẫu)', address: '45 Đường Thử Nghiệm', city: 'Hồ Chí Minh', total_floors: 6 },
  ],
  rooms: [
    { id: 'r1', building_id: 'b1', floor: 5, code: 'A-501', area_m2: 48, status: 'occupied' },
    { id: 'r2', building_id: 'b1', floor: 5, code: 'A-502', area_m2: 36, status: 'vacant' },
    { id: 'r3', building_id: 'b1', floor: 10, code: 'A-1001', area_m2: 80, status: 'occupied' },
    { id: 'r4', building_id: 'b1', floor: 10, code: 'A-1002', area_m2: 52, status: 'maintenance' },
    { id: 'r5', building_id: 'b2', floor: 2, code: 'B-201', area_m2: 30, status: 'occupied' },
    { id: 'r6', building_id: 'b2', floor: 3, code: 'B-301', area_m2: 40, status: 'vacant' },
  ],
  tenants: [
    { id: 't1', full_name: 'Nguyễn Văn Mẫu', company: 'Công ty Mẫu Một', phone: '0900000001', email: 'mau1@example.com', id_number: '079000000001' },
    { id: 't2', full_name: 'Trần Thị Thử', company: 'Công ty Thử Hai', phone: '0900000002', email: 'thu2@example.com', id_number: '079000000002' },
    { id: 't3', full_name: 'Lê Minh Ví Dụ', company: null, phone: '0900000003', email: null, id_number: '079000000003' },
  ],
  contracts: [
    { id: 'c1', tenant_id: 't1', room_id: 'r1', start_date: '2025-06-01', end_date: '2027-01-10', monthly_rent: 12000000, status: 'active' },
    { id: 'c2', tenant_id: 't2', room_id: 'r3', start_date: '2026-03-01', end_date: '2028-02-28', monthly_rent: 22000000, status: 'active' },
    { id: 'c3', tenant_id: 't3', room_id: 'r5', start_date: '2024-01-01', end_date: '2026-06-30', monthly_rent: 8000000, status: 'terminated' },
  ],
  maintenance: [
    { id: 'm1', title: 'Rò rỉ nước nhà vệ sinh', room_id: 'r4', priority: 'high', status: 'in_progress', assignee: 'Kỹ thuật viên A', reported_at: '2026-12-01', description: 'Nước rò từ đường ống dưới bồn cầu.' },
    { id: 'm2', title: 'Thay bóng đèn hành lang', room_id: 'r1', priority: 'low', status: 'open', assignee: null, reported_at: '2026-12-10', description: '' },
    { id: 'm3', title: 'Kiểm tra điều hòa', room_id: 'r3', priority: 'medium', status: 'done', assignee: 'Kỹ thuật viên B', reported_at: '2026-11-20', description: '' },
  ],
  equipment: [
    { id: 'e1', name: 'Bóng đèn LED 1.2m', category: 'electric', building_id: 'b1', quantity: 4, min_quantity: 10 },
    { id: 'e2', name: 'Bình chữa cháy ABC', category: 'safety', building_id: 'b1', quantity: 12, min_quantity: 6 },
    { id: 'e3', name: 'Bộ lọc điều hòa', category: 'hvac', building_id: 'b2', quantity: 3, min_quantity: 3 },
  ],
  staff: [
    { id: 's1', full_name: 'Phạm Quản Trị', email: 'admin@example.com', phone: '0911000001', department: 'Ban điều hành', role: 'admin' },
    { id: 's2', full_name: 'Hoàng Quản Lý', email: 'manager@example.com', phone: '0911000002', department: 'Vận hành', role: 'manager' },
    { id: 's3', full_name: 'Đỗ Nhân Viên', email: 'staff@example.com', phone: '0911000003', department: 'Kỹ thuật', role: 'staff' },
    { id: 's4', full_name: 'Vũ Chỉ Xem', email: 'viewer@example.com', phone: '0911000004', department: 'Kế toán', role: 'viewer' },
  ],
};
