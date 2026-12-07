-- ============================================
-- PHI LONG BUILDING MANAGEMENT SYSTEM
-- Database Schema v1.0 - Cloudflare D1 (SQLite) port of schema.sql
-- ============================================
-- Conversion notes (Postgres -> SQLite/D1):
--   UUID (gen_random_uuid)  -> TEXT, default lower(hex(randomblob(16)))
--   TIMESTAMPTZ             -> TEXT, ISO-8601 UTC, default strftime(...)
--   DATE                    -> TEXT 'YYYY-MM-DD'
--   NUMERIC (money, VND)    -> INTEGER (VND has no minor units)
--   NUMERIC (room size m2)  -> REAL
--   BOOLEAN                 -> INTEGER 0/1 with CHECK
--   JSONB                   -> TEXT with json_valid() CHECK
--   auth.users FK           -> dropped (D1 has no Supabase Auth)
--   RLS policies / auth.*() -> dropped (D1 has no RLS; enforce access in app layer)
--   CREATE EXTENSION        -> dropped (not needed)
-- Run: wrangler d1 execute <db-name> --remote --file=src/db/schema.d1.sql

-- ============================================
-- NHOM SYSTEM: Users & Roles
-- ============================================

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                     -- was FK to auth.users; Supabase Auth no longer used
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  phone TEXT,
  role_id TEXT REFERENCES roles(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS permissions (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  can_view INTEGER NOT NULL DEFAULT 0 CHECK (can_view IN (0, 1)),
  can_create INTEGER NOT NULL DEFAULT 0 CHECK (can_create IN (0, 1)),
  can_edit INTEGER NOT NULL DEFAULT 0 CHECK (can_edit IN (0, 1)),
  can_delete INTEGER NOT NULL DEFAULT 0 CHECK (can_delete IN (0, 1)),
  UNIQUE(role_id, module)
);

-- ============================================
-- NHOM CONTRACTS/TENANTS: Buildings & Structure
-- ============================================

CREATE TABLE IF NOT EXISTS buildings (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT,
  phone TEXT,
  total_floors INTEGER,
  manager_id TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS floors (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  building_id TEXT NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  floor_no INTEGER NOT NULL,
  total_rooms INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  floor_id TEXT NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
  room_no TEXT NOT NULL,
  size REAL,
  type TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================
-- NHOM CONTRACTS/TENANTS: Tenants & Contracts
-- ============================================

CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  id_number TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL REFERENCES rooms(id),
  start_date TEXT NOT NULL,                -- 'YYYY-MM-DD'
  end_date TEXT NOT NULL,                  -- 'YYYY-MM-DD'
  monthly_fee INTEGER NOT NULL CHECK (monthly_fee >= 0),  -- VND
  deposit INTEGER CHECK (deposit IS NULL OR deposit >= 0), -- VND
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'terminated')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================
-- NHOM MAINTENANCE
-- ============================================

CREATE TABLE IF NOT EXISTS maintenance_jobs (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  room_id TEXT REFERENCES rooms(id),
  assigned_to TEXT REFERENCES users(id),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  completed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  job_id TEXT NOT NULL REFERENCES maintenance_jobs(id) ON DELETE CASCADE,
  technician_id TEXT REFERENCES users(id),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================
-- NHOM WAREHOUSE: Equipment & Inventory
-- ============================================

CREATE TABLE IF NOT EXISTS equipment (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  category TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit TEXT,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'damaged')),
  serial_number TEXT,
  purchase_date TEXT,                      -- 'YYYY-MM-DD'
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS equipment_assignments (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  equipment_id TEXT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  assigned_to TEXT REFERENCES users(id),
  assigned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  returned_at TEXT,
  notes TEXT
);

-- ============================================
-- NHOM PERSONNEL: Additional info
-- ============================================

CREATE TABLE IF NOT EXISTS contractors (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  specialty TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================
-- AUDIT LOG
-- ============================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id TEXT REFERENCES users(id),
  table_name TEXT,
  record_id TEXT,
  action TEXT,
  changes TEXT CHECK (changes IS NULL OR json_valid(changes)),  -- was JSONB
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_tenants_email ON tenants(email);
CREATE INDEX IF NOT EXISTS idx_contracts_tenant_id ON contracts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_contracts_room_id ON contracts(room_id);
CREATE INDEX IF NOT EXISTS idx_rooms_floor_id ON rooms(floor_id);
CREATE INDEX IF NOT EXISTS idx_floors_building_id ON floors(building_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_jobs_status ON maintenance_jobs(status);
CREATE INDEX IF NOT EXISTS idx_equipment_category ON equipment(category);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

-- ============================================
-- INITIAL DATA (idempotent)
-- ============================================

INSERT OR IGNORE INTO roles (name, description) VALUES
  ('admin', 'Quản trị viên hệ thống'),
  ('manager', 'Quản lý tòa nhà'),
  ('technician', 'Kỹ thuật viên bảo trì'),
  ('staff', 'Nhân viên');

INSERT OR IGNORE INTO permissions (role_id, module, can_view, can_create, can_edit, can_delete)
SELECT r.id, m.module, 1, 1, 1, 1
FROM roles r
CROSS JOIN (
  SELECT 'buildings' AS module
  UNION ALL SELECT 'tenants'
  UNION ALL SELECT 'contracts'
  UNION ALL SELECT 'maintenance'
  UNION ALL SELECT 'equipment'
) m
WHERE r.name = 'admin';
