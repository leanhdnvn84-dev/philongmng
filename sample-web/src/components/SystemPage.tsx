'use client';

import { useRef, useState } from 'react';
import { useStore, validateBackup } from '@/lib/store';
import { canUseSystem, can } from '@/lib/rbac';
import { MODULE_ORDER, MODULES, ROLE_LABEL, type Role } from '@/lib/schema';
import { downloadFile, stamp, toCSV } from '@/lib/format';
import { Badge } from './ui';

const ROLES: Role[] = ['admin', 'manager', 'staff', 'viewer'];
const ACTION_LABEL: Record<string, string> = {
  create: 'Thêm',
  update: 'Sửa',
  delete: 'Xóa',
  export: 'Xuất',
  import: 'Khôi phục',
  reset: 'Đặt lại',
};

export default function SystemPage() {
  const { state, importData, reset, log } = useStore();
  const role = (state.data.staff.find((s) => s.id === state.currentUserId)?.role ?? 'viewer') as Role;
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);
  const [filter, setFilter] = useState('');

  if (!canUseSystem(role)) {
    return (
      <div>
        <h1>Hệ thống</h1>
        <p className="notice">Chỉ quản trị viên được truy cập trang này.</p>
      </div>
    );
  }

  function exportBackup() {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), data: state.data }, null, 2);
    downloadFile(`sao-luu-${stamp()}.json`, payload, 'application/json');
    log({ action: 'export', module: 'hệ thống', label: 'Sao lưu toàn bộ dữ liệu (JSON)' });
    setMessage({ tone: 'ok', text: 'Đã tải file sao lưu. File này chứa toàn bộ dữ liệu mẫu, kể cả số CCCD mẫu.' });
  }

  function exportAudit() {
    const rows = state.audit.map((a) => [a.at, a.userName, ACTION_LABEL[a.action] ?? a.action, a.module, a.label]);
    downloadFile(
      `nhat-ky-${stamp()}.csv`,
      toCSV(['Thời điểm', 'Người thực hiện', 'Thao tác', 'Module', 'Nội dung'], rows),
      'text/csv;charset=utf-8',
    );
  }

  async function onImport(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: unknown };
      const checked = validateBackup(parsed.data ?? parsed);
      if (typeof checked === 'string') {
        setMessage({ tone: 'danger', text: checked });
        return;
      }
      if (!window.confirm('Khôi phục sẽ THAY THẾ toàn bộ dữ liệu hiện tại trên trình duyệt này. Tiếp tục?')) return;
      importData(checked);
      setMessage({ tone: 'ok', text: 'Đã khôi phục dữ liệu từ file.' });
    } catch {
      setMessage({ tone: 'danger', text: 'Không đọc được file JSON.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function onReset() {
    if (!window.confirm('Đặt lại về dữ liệu mẫu ban đầu? Mọi thay đổi sẽ mất.')) return;
    reset();
    setMessage({ tone: 'ok', text: 'Đã đặt lại dữ liệu mẫu.' });
  }

  const filteredAudit = state.audit.filter((a) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    return [a.userName, a.module, a.label, a.action].some((v) => v.toLowerCase().includes(q));
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Hệ thống & nhật ký</h1>
          <p className="muted">Phân quyền, nhật ký thao tác, sao lưu và khôi phục.</p>
        </div>
      </div>

      {message && <p className={message.tone === 'ok' ? 'notice ok' : 'notice danger'}>{message.text}</p>}

      <section className="card">
        <h2>Sao lưu và khôi phục</h2>
        <p className="muted">
          Sao lưu tạo một file JSON chứa toàn bộ dữ liệu trên trình duyệt này. Khôi phục sẽ thay thế dữ liệu hiện tại bằng file đã chọn.
        </p>
        <div className="actions">
          <button className="btn" onClick={exportBackup}>
            Tải file sao lưu
          </button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>
            Khôi phục từ file
          </button>
          <button className="btn ghost danger-outline" onClick={onReset}>
            Đặt lại dữ liệu mẫu
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImport(f);
            }}
          />
        </div>
      </section>

      <section className="card">
        <h2>Ma trận phân quyền</h2>
        <p className="muted">Mô phỏng trên giao diện. Ứng dụng thật phải kiểm tra quyền ở máy chủ.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Module</th>
                {ROLES.map((r) => (
                  <th key={r}>{ROLE_LABEL[r]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODULE_ORDER.map((m) => (
                <tr key={m}>
                  <td>{MODULES[m].label}</td>
                  {ROLES.map((r) => {
                    const c = can(r, m, 'create');
                    const u = can(r, m, 'update');
                    const d = can(r, m, 'delete');
                    const text = c || u || d ? [c && 'thêm', u && 'sửa', d && 'xóa'].filter(Boolean).join(', ') : 'chỉ xem';
                    return (
                      <td key={r}>
                        <Badge tone={c || u || d ? 'ok' : 'info'}>{text}</Badge>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="page-head">
          <h2>Nhật ký thao tác ({state.audit.length})</h2>
          <div className="actions">
            <input className="input" placeholder="Lọc nhật ký…" value={filter} onChange={(e) => setFilter(e.target.value)} />
            <button className="btn ghost" onClick={exportAudit} disabled={state.audit.length === 0}>
              Xuất nhật ký CSV
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thời điểm</th>
                <th>Người thực hiện</th>
                <th>Thao tác</th>
                <th>Module</th>
                <th>Nội dung</th>
              </tr>
            </thead>
            <tbody>
              {filteredAudit.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty">
                    Chưa có nhật ký.
                  </td>
                </tr>
              )}
              {filteredAudit.slice(0, 200).map((a) => (
                <tr key={a.id}>
                  <td>{new Date(a.at).toLocaleString('vi-VN')}</td>
                  <td>{a.userName}</td>
                  <td>{ACTION_LABEL[a.action] ?? a.action}</td>
                  <td>{a.module}</td>
                  <td>{a.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
