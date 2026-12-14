import { MODULES, type FieldDef, type ModuleKey, type Row } from './schema';

export type Data = Record<ModuleKey, Row[]>;

/** Tên hiển thị của một bản ghi, dùng cho quan hệ và nhật ký. */
export function titleOf(moduleKey: ModuleKey, row: Row | undefined, data: Data): string {
  if (!row) return '—';
  if (moduleKey === 'contracts') {
    const tenant = data.tenants.find((t) => t.id === row.tenant_id);
    const room = data.rooms.find((r) => r.id === row.room_id);
    return `${tenant ? tenant.full_name : '?'} · ${room ? room.code : '?'}`;
  }
  const field = MODULES[moduleKey].titleField;
  return String(row[field] ?? row.id);
}

export function displayValue(field: FieldDef, value: Row[string], data: Data): string {
  if (value === null || value === undefined || value === '') return '—';
  if (field.type === 'relation' && field.relation) {
    const row = data[field.relation].find((r) => r.id === value);
    return titleOf(field.relation, row, data);
  }
  if (field.type === 'select' && field.options) {
    return field.options.find((o) => o.value === value)?.label ?? String(value);
  }
  if (field.mask) {
    const s = String(value);
    return s.length > 4 ? '•'.repeat(s.length - 4) + s.slice(-4) : s;
  }
  if (field.key.includes('rent') || field.key === 'monthly_rent') {
    return Number(value).toLocaleString('vi-VN') + ' ₫';
  }
  return String(value);
}

/** Chuỗi ngày theo YYYY-MM-DD, so sánh được bằng chuỗi. */
export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function daysBetween(fromISO: string, toISO: string): number {
  const a = new Date(fromISO + 'T00:00:00').getTime();
  const b = new Date(toISO + 'T00:00:00').getTime();
  return Math.round((b - a) / 86400000);
}

/** Tạo nội dung CSV, có BOM để Excel đọc đúng tiếng Việt. */
export function toCSV(headers: string[], rows: string[][]): string {
  const esc = (v: string) => (/[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
  return '﻿' + lines.join('\n');
}

export function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function stamp(): string {
  return new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
}
