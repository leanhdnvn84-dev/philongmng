'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { can } from '@/lib/rbac';
import { MODULES, type FieldDef, type ModuleKey, type Role, type Row } from '@/lib/schema';
import { daysBetween, displayValue, downloadFile, stamp, titleOf, todayISO, toCSV, type Data } from '@/lib/format';
import { Badge, Modal } from './ui';

type Values = Record<string, string | number | null>;

/** Cảnh báo theo nghiệp vụ, hiển thị cạnh bản ghi. */
function alertsFor(moduleKey: ModuleKey, row: Row, today: string): { text: string; tone: 'warn' | 'danger' }[] {
  const out: { text: string; tone: 'warn' | 'danger' }[] = [];
  if (moduleKey === 'contracts' && row.status === 'active' && typeof row.end_date === 'string') {
    const left = daysBetween(today, row.end_date);
    if (left < 0) out.push({ text: 'Đã quá hạn', tone: 'danger' });
    else if (left <= 60) out.push({ text: `Còn ${left} ngày`, tone: 'warn' });
  }
  if (moduleKey === 'equipment' && Number(row.quantity) < Number(row.min_quantity)) {
    out.push({ text: 'Dưới mức tối thiểu', tone: 'danger' });
  }
  if (moduleKey === 'maintenance' && row.priority === 'high' && row.status !== 'done') {
    out.push({ text: 'Ưu tiên cao', tone: 'warn' });
  }
  return out;
}

function emptyValues(fields: FieldDef[]): Values {
  const v: Values = {};
  for (const f of fields) v[f.key] = f.key === 'status' && f.options ? f.options[0].value : null;
  return v;
}

function toValues(fields: FieldDef[], row: Row): Values {
  const v: Values = {};
  for (const f of fields) v[f.key] = row[f.key] ?? null;
  return v;
}

export default function ModulePage({ moduleKey }: { moduleKey: ModuleKey }) {
  const { state, create, update, remove, log } = useStore();
  const def = MODULES[moduleKey];
  const role = (state.data.staff.find((s) => s.id === state.currentUserId)?.role ?? 'viewer') as Role;
  const data = state.data as Data;
  const today = todayISO();

  const canCreate = can(role, moduleKey, 'create');
  const canUpdate = can(role, moduleKey, 'update');
  const canDelete = can(role, moduleKey, 'delete');

  const [query, setQuery] = useState('');
  const [filterField] = useState<FieldDef | undefined>(() => def.fields.find((f) => f.type === 'select' && f.inList));
  const [filterValue, setFilterValue] = useState('');
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const [values, setValues] = useState<Values>({});
  const [error, setError] = useState<string | null>(null);

  const listFields = def.fields.filter((f) => f.inList);
  const rows = state.data[moduleKey];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filterField && filterValue && String(r[filterField.key] ?? '') !== filterValue) return false;
      if (!q) return true;
      return listFields.some((f) => displayValue(f, r[f.key], data).toLowerCase().includes(q));
    });
  }, [rows, query, filterField, filterValue, listFields, data]);

  function openNew() {
    setValues(emptyValues(def.fields));
    setError(null);
    setEditing('new');
  }

  function openEdit(row: Row) {
    setValues(toValues(def.fields, row));
    setError(null);
    setEditing(row);
  }

  function save() {
    for (const f of def.fields) {
      const v = values[f.key];
      if (f.required && (v === null || v === '')) {
        setError(`Vui lòng nhập: ${f.label}`);
        return;
      }
      if (f.type === 'email' && v && !/^\S+@\S+\.\S+$/.test(String(v))) {
        setError(`Email không hợp lệ: ${f.label}`);
        return;
      }
      if (f.type === 'number' && v !== null && v !== '' && Number.isNaN(Number(v))) {
        setError(`Giá trị không phải số: ${f.label}`);
        return;
      }
    }
    const clean: Values = {};
    for (const f of def.fields) {
      const v = values[f.key];
      clean[f.key] = v === '' || v === undefined ? null : f.type === 'number' ? Number(v) : v;
    }
    if (editing === 'new') {
      const draft = { ...clean } as Values;
      create(moduleKey, draft, titleOf(moduleKey, { id: '', ...clean } as Row, data));
    } else if (editing) {
      update(moduleKey, editing.id, clean, titleOf(moduleKey, { id: editing.id, ...clean } as Row, data));
    }
    setEditing(null);
  }

  function onDelete(row: Row) {
    const label = titleOf(moduleKey, row, data);
    if (!window.confirm(`Xóa ${def.singular} "${label}"? Thao tác này được ghi vào nhật ký.`)) return;
    remove(moduleKey, row.id, label);
  }

  function exportCSV() {
    const headers = listFields.map((f) => f.label);
    const body = visible.map((r) => listFields.map((f) => displayValue(f, r[f.key], data)));
    downloadFile(`${moduleKey}-${stamp()}.csv`, toCSV(headers, body), 'text/csv;charset=utf-8');
    log({ action: 'export', module: def.label, label: `${visible.length} dòng (CSV)` });
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{def.label}</h1>
          <p className="muted">{rows.length} bản ghi</p>
        </div>
        <div className="actions">
          <button className="btn ghost" onClick={exportCSV} disabled={visible.length === 0}>
            Xuất CSV
          </button>
          {canCreate && (
            <button className="btn" onClick={openNew}>
              + Thêm {def.singular}
            </button>
          )}
        </div>
      </div>

      <div className="toolbar">
        <input
          className="input"
          placeholder="Tìm kiếm…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Tìm kiếm"
        />
        {filterField && (
          <select
            className="input"
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            aria-label={`Lọc theo ${filterField.label}`}
          >
            <option value="">Tất cả {filterField.label.toLowerCase()}</option>
            {filterField.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <span className="muted small">Hiển thị {visible.length} / {rows.length}</span>
      </div>

      {!canCreate && !canUpdate && !canDelete && (
        <p className="notice">Vai trò hiện tại chỉ được xem dữ liệu này.</p>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {listFields.map((f) => (
                <th key={f.key}>{f.label}</th>
              ))}
              <th>Cảnh báo</th>
              <th className="right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={listFields.length + 2} className="empty">
                  Không có dữ liệu.
                </td>
              </tr>
            )}
            {visible.map((r) => (
              <tr key={r.id}>
                {listFields.map((f) => (
                  <td key={f.key}>{displayValue(f, r[f.key], data)}</td>
                ))}
                <td>
                  {alertsFor(moduleKey, r, today).map((a) => (
                    <Badge key={a.text} tone={a.tone}>
                      {a.text}
                    </Badge>
                  ))}
                </td>
                <td className="right">
                  {canUpdate && (
                    <button className="link" onClick={() => openEdit(r)}>
                      Sửa
                    </button>
                  )}
                  {canDelete && (
                    <button className="link danger" onClick={() => onDelete(r)}>
                      Xóa
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal
          title={editing === 'new' ? `Thêm ${def.singular}` : `Sửa ${def.singular}`}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setEditing(null)}>
                Hủy
              </button>
              <button className="btn" onClick={save}>
                Lưu
              </button>
            </>
          }
        >
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            {def.fields.map((f) => (
              <label key={f.key} className={f.type === 'textarea' ? 'field wide' : 'field'}>
                <span>
                  {f.label}
                  {f.required && <em> *</em>}
                </span>
                <FieldInput
                  field={f}
                  value={values[f.key] ?? ''}
                  data={data}
                  onChange={(v) => setValues((prev) => ({ ...prev, [f.key]: v }))}
                />
              </label>
            ))}
            {error && <p className="error wide">{error}</p>}
          </form>
        </Modal>
      )}
    </div>
  );
}

function FieldInput({
  field,
  value,
  data,
  onChange,
}: {
  field: FieldDef;
  value: string | number | null;
  data: Data;
  onChange: (v: string) => void;
}) {
  const v = value === null ? '' : String(value);
  if (field.type === 'select') {
    return (
      <select className="input" value={v} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {field.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  if (field.type === 'relation' && field.relation) {
    const options = data[field.relation];
    return (
      <select className="input" value={v} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((r) => (
          <option key={r.id} value={r.id}>
            {titleOf(field.relation!, r, data)}
          </option>
        ))}
      </select>
    );
  }
  if (field.type === 'textarea') {
    return <textarea className="input" rows={3} value={v} onChange={(e) => onChange(e.target.value)} />;
  }
  const type = field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : 'text';
  return <input className="input" type={type} value={v} onChange={(e) => onChange(e.target.value)} />;
}
