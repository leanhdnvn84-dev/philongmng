'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useStore } from '@/lib/store';
import { canUseSystem } from '@/lib/rbac';
import { MODULES, MODULE_ORDER, ROLE_LABEL, type Role } from '@/lib/schema';

export default function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, setUser, ready } = useStore();
  const current = state.data.staff.find((s) => s.id === state.currentUserId);
  const role = (current?.role ?? 'viewer') as Role;

  const links = [
    { href: '/', label: 'Tổng quan' },
    ...MODULE_ORDER.map((k) => ({ href: `/${k}/`, label: MODULES[k].label })),
    ...(canUseSystem(role) ? [{ href: '/system/', label: 'Hệ thống & nhật ký' }] : []),
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <strong>Phi Long</strong>
          <span>Bản mẫu quản lý tòa nhà</span>
        </div>
        <nav aria-label="Điều hướng">
          {links.map((l) => {
            const active = l.href === '/' ? pathname === '/' : pathname?.startsWith(l.href.replace(/\/$/, ''));
            return (
              <Link key={l.href} href={l.href} className={active ? 'nav active' : 'nav'}>
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="userbox">
          <label>
            <span className="muted small">Đang đăng nhập với</span>
            <select
              className="input"
              value={state.currentUserId}
              onChange={(e) => setUser(e.target.value)}
              disabled={!ready}
            >
              {state.data.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {String(s.full_name)} ({ROLE_LABEL[s.role as keyof typeof ROLE_LABEL]})
                </option>
              ))}
            </select>
          </label>
          <p className="muted small">Vai trò: {ROLE_LABEL[role as keyof typeof ROLE_LABEL]}</p>
        </div>
      </aside>
      <main className="content">
        <div className="demo-banner">
          Đây là dữ liệu mẫu, lưu trên trình duyệt này. Phân quyền chỉ là mô phỏng trên giao diện.
        </div>
        {children}
      </main>
    </div>
  );
}
