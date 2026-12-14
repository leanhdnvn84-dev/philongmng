'use client';

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { MODULE_ORDER, type ModuleKey, type Row } from './schema';
import { SEED } from './seed';

const STORAGE_KEY = 'sample-building-web:v1';
const MAX_AUDIT = 500;

export interface AuditEntry {
  id: string;
  at: string;
  userName: string;
  action: 'create' | 'update' | 'delete' | 'export' | 'import' | 'reset';
  module: string;
  label: string;
}

export interface AppState {
  data: Record<ModuleKey, Row[]>;
  audit: AuditEntry[];
  currentUserId: string;
}

type Values = Record<string, string | number | null>;
type AuditInput = Omit<AuditEntry, 'id' | 'at' | 'userName'>;

type Action =
  | { type: 'load'; state: AppState }
  | { type: 'create'; module: ModuleKey; row: Row; label: string }
  | { type: 'update'; module: ModuleKey; row: Row; label: string }
  | { type: 'delete'; module: ModuleKey; id: string; label: string }
  | { type: 'log'; entry: AuditInput }
  | { type: 'import'; data: Record<ModuleKey, Row[]> }
  | { type: 'reset' }
  | { type: 'setUser'; id: string };

function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function freshData(): Record<ModuleKey, Row[]> {
  return JSON.parse(JSON.stringify(SEED)) as Record<ModuleKey, Row[]>;
}

function initialState(): AppState {
  return { data: freshData(), audit: [], currentUserId: 's1' };
}

export function currentUserName(state: AppState): string {
  const u = state.data.staff.find((s) => s.id === state.currentUserId);
  return u ? String(u.full_name) : 'Không rõ';
}

function withAudit(state: AppState, entry: AuditInput): AuditEntry[] {
  const item: AuditEntry = {
    id: newId(),
    at: new Date().toISOString(),
    userName: currentUserName(state),
    ...entry,
  };
  return [item, ...state.audit].slice(0, MAX_AUDIT);
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'load':
      return action.state;
    case 'create':
      return {
        ...state,
        data: { ...state.data, [action.module]: [...state.data[action.module], action.row] },
        audit: withAudit(state, { action: 'create', module: action.module, label: action.label }),
      };
    case 'update':
      return {
        ...state,
        data: {
          ...state.data,
          [action.module]: state.data[action.module].map((r) => (r.id === action.row.id ? action.row : r)),
        },
        audit: withAudit(state, { action: 'update', module: action.module, label: action.label }),
      };
    case 'delete':
      return {
        ...state,
        data: { ...state.data, [action.module]: state.data[action.module].filter((r) => r.id !== action.id) },
        audit: withAudit(state, { action: 'delete', module: action.module, label: action.label }),
      };
    case 'log':
      return { ...state, audit: withAudit(state, action.entry) };
    case 'import':
      return {
        ...state,
        data: action.data,
        audit: withAudit(state, { action: 'import', module: 'hệ thống', label: 'Khôi phục từ file JSON' }),
      };
    case 'reset':
      return { data: freshData(), audit: [], currentUserId: state.currentUserId };
    case 'setUser':
      return { ...state, currentUserId: action.id };
  }
}

// Trả về dữ liệu đã kiểm tra, hoặc một chuỗi mô tả lỗi.
export function validateBackup(raw: unknown): Record<ModuleKey, Row[]> | string {
  if (!raw || typeof raw !== 'object') return 'File không đúng định dạng.';
  const obj = raw as Record<string, unknown>;
  for (const key of MODULE_ORDER) {
    if (!Array.isArray(obj[key])) return `Thiếu mục "${key}" trong file.`;
    for (const row of obj[key] as unknown[]) {
      if (!row || typeof row !== 'object' || typeof (row as Row).id !== 'string') {
        return `Mục "${key}" có dòng thiếu id.`;
      }
    }
  }
  return obj as unknown as Record<ModuleKey, Row[]>;
}

interface StoreValue {
  state: AppState;
  ready: boolean;
  create: (module: ModuleKey, values: Values, label: string) => void;
  update: (module: ModuleKey, id: string, values: Values, label: string) => void;
  remove: (module: ModuleKey, id: string, label: string) => void;
  log: (entry: AuditInput) => void;
  importData: (data: Record<ModuleKey, Row[]>) => void;
  reset: () => void;
  setUser: (id: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [ready, setReady] = useState(false);

  // Nạp dữ liệu đã lưu sau lần render đầu, tránh lệch giữa máy chủ và trình duyệt khi xuất tĩnh.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        const data = validateBackup(parsed.data);
        if (typeof data !== 'string') {
          dispatch({
            type: 'load',
            state: { data, audit: Array.isArray(parsed.audit) ? parsed.audit : [], currentUserId: parsed.currentUserId ?? 's1' },
          });
        }
      }
    } catch {
      // Dữ liệu đã lưu bị hỏng: giữ dữ liệu mẫu.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Bộ nhớ đầy hoặc bị chặn: vẫn chạy trong phiên hiện tại.
    }
  }, [state, ready]);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      ready,
      create: (module, values, label) =>
        dispatch({ type: 'create', module, row: { ...values, id: newId() } as Row, label }),
      update: (module, id, values, label) =>
        dispatch({ type: 'update', module, row: { ...values, id } as Row, label }),
      remove: (module, id, label) => dispatch({ type: 'delete', module, id, label }),
      log: (entry) => dispatch({ type: 'log', entry }),
      importData: (data) => dispatch({ type: 'import', data }),
      reset: () => dispatch({ type: 'reset' }),
      setUser: (id) => dispatch({ type: 'setUser', id }),
    }),
    [state, ready],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore phải được dùng bên trong StoreProvider');
  return ctx;
}
