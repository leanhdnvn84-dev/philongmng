import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import { D1_TABLES, d1CreateTable, d1Inserts } from '@/lib/d1Spec'
import { D1_VIEWS, d1ViewStmts, fmtNum } from '@/lib/d1Views'
import { taoD1Client, type D1Db, type D1Stmt } from '@/lib/d1Query'

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')

function d1Gia(sq: any): D1Db {
  const mk = (sql: string, p: unknown[] = []): D1Stmt => ({ bind: (...v: unknown[]) => mk(sql, v), all: async () => ({ results: sq.prepare(sql).all(...p) }), run: async () => sq.prepare(sql).run(...p) } as any)
  return { prepare: (sql) => mk(sql), batch: async (s) => Promise.all(s.map((x) => x.all())) }
}

/** ngày Việt Nam hôm nay ± n ngày, dạng YYYY-MM-DD */
const ngay = (n = 0) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10)

function tao(data: Record<string, Record<string, unknown>[]>) {
  const sq = new DatabaseSync(':memory:')
  for (const t of Object.keys(D1_TABLES)) sq.exec(d1CreateTable(t))
  for (const s of d1ViewStmts()) sq.exec(s)
  for (const [t, rows] of Object.entries(data)) for (const s of d1Inserts(t, rows)) sq.exec(s)
  return { sq, db: taoD1Client(d1Gia(sq), { choGhi: false, auth: () => null }) as any }
}

describe('view tính toán trên D1', () => {
  it('dựng được cả 6 view', () => {
    const { sq } = tao({})
    expect(sq.prepare("SELECT count(*) n FROM sqlite_master WHERE type='view'").get().n).toBe(Object.keys(D1_VIEWS).length)
  })

  it('fmt_num giống Postgres: dấu phẩy nghìn, tối đa 3 số lẻ, bỏ số 0 cuối', () => {
    const sq = new DatabaseSync(':memory:')
    const f = (n: unknown) => sq.prepare(`SELECT ${fmtNum(n === null ? 'NULL' : String(n))} AS s`).get().s
    expect(f(1234567)).toBe('1,234,567')
    expect(f(0)).toBe('0')
    expect(f(2.5)).toBe('2.5')
    expect(f(0.125)).toBe('0.125')
    expect(f(1234.5678)).toBe('1,234.568')
    expect(f(2.0001)).toBe('2.')
    expect(f(-1234.5)).toBe('-1,234.5')
    expect(f(-0.5)).toBe('-0.5')
    expect(f(null)).toBe('—')
  })

  it('v_cong_viec: số ngày còn lại, cảnh báo và thứ tự', async () => {
    const { db } = tao({ cong_viec: [
      { id: 'A', deadline: ngay(-2), trang_thai: 'Đang thực hiện' },
      { id: 'B', deadline: ngay(0), trang_thai: 'Đang thực hiện' },
      { id: 'C', deadline: ngay(2), trang_thai: 'Đang thực hiện' },
      { id: 'D', deadline: ngay(5), trang_thai: 'Chưa thực hiện' },
      { id: 'E', deadline: ngay(20), trang_thai: '' },
      { id: 'F', deadline: ngay(-9), trang_thai: 'Hoàn thành' },
      { id: 'G', deadline: ngay(-9), trang_thai: 'Chưa hoàn thành' },
      { id: 'H', deadline: null, trang_thai: 'Đang thực hiện', ket_qua: 'Đã xong' },
      { id: 'I', deadline: null, trang_thai: 'Đang thực hiện' },
    ] })
    const { data, error } = await db.from('v_cong_viec').select('id, so_ngay_con_lai, canh_bao, thu_tu_canh_bao').order('id')
    expect(error).toBeNull()
    expect(data.map((r: any) => [r.id, r.so_ngay_con_lai, r.canh_bao, r.thu_tu_canh_bao])).toEqual([
      ['A', -2, 'QUÁ HẠN', 0], ['B', 0, 'ĐẾN HẠN HÔM NAY', 1], ['C', 2, 'SẮP ĐẾN HẠN', 2], ['D', 5, 'CẦN LÀM NGAY', 3],
      ['E', 20, 'CHƯA BẮT ĐẦU', 5], ['F', -9, 'HOÀN THÀNH', 6], ['G', -9, 'QUÁ HẠN', 0], ['H', null, 'HOÀN THÀNH', 6], ['I', null, 'ĐANG LÀM', 4],
    ])
  })

  it('v_vat_tu: tồn hiện tại và cảnh báo dưới tối thiểu', async () => {
    const { db } = tao({
      vat_tu: [{ id: 'VT1', ton_dau: 10, ton_toi_thieu: 5 }, { id: 'VT2', ton_dau: 1, ton_toi_thieu: 0 }],
      nhap_xuat_kho: [{ id: 'K1', id_vat_tu: 'VT1', loai_giao_dich: 'NHAP', so_luong: 0.1 }, { id: 'K2', id_vat_tu: 'VT1', loai_giao_dich: 'NHAP', so_luong: 0.2 }, { id: 'K3', id_vat_tu: 'VT1', loai_giao_dich: 'XUAT', so_luong: 8 }],
    })
    const { data } = await db.from('v_vat_tu').select('id, tong_nhap, tong_xuat, ton_hien_tai, canh_bao').order('id')
    expect(data).toEqual([
      { id: 'VT1', tong_nhap: 0.3, tong_xuat: 8, ton_hien_tai: 2.3, canh_bao: 'DƯỚI TỒN TỐI THIỂU' },
      { id: 'VT2', tong_nhap: 0, tong_xuat: 0, ton_hien_tai: 1, canh_bao: '' },
    ])
  })

  it('v_de_xuat: gộp dòng chi tiết theo thứ tự tạo, định dạng số', async () => {
    const { db } = tao({
      de_xuat: [{ id: 'DX1' }, { id: 'DX2' }],
      vat_tu: [{ id: 'VT1', ten_vat_tu: 'Bóng đèn', dvt: 'cái' }],
      de_xuat_chi_tiet: [
        { id: 'C2', id_de_xuat: 'DX1', ten: 'Ống nước', so_luong: 2, don_gia: 15000, thanh_tien: 30000, created_at: '2026-12-02' },
        { id: 'C1', id_de_xuat: 'DX1', id_vat_tu: 'VT1', so_luong: 1.5, don_gia: 1234567, thanh_tien: 1851850.5, created_at: '2026-12-01' },
      ],
    })
    const { data } = await db.from('v_de_xuat').select('id, so_dong, tong_tien, ds_ten, ds_dvt, ds_so_luong, ds_thanh_tien').order('id')
    expect(data).toEqual([
      { id: 'DX1', so_dong: 2, tong_tien: 1881850.5, ds_ten: 'Bóng đèn\nỐng nước', ds_dvt: 'cái\n—', ds_so_luong: '1.5\n2', ds_thanh_tien: '1,851,850.5\n30,000' },
      { id: 'DX2', so_dong: 0, tong_tien: 0, ds_ten: null, ds_dvt: null, ds_so_luong: null, ds_thanh_tien: null },
    ])
  })

  it('v_lich_bao_tri và v_nhat_ky_bao_tri: ngày kế tiếp, cảnh báo, đã có lần sau', async () => {
    const { db } = tao({
      hang_muc_bao_tri: [{ id: 'HM1', ten_hang_muc: 'Thang máy', chu_ky_mac_dinh: 30, canh_bao_truoc_ngay: 7 }],
      khu_vuc: [{ id: 'KV1', ten_khu_vuc: 'Sảnh' }],
      lich_bao_tri: [{ id: 'L1', id_khu_vuc: 'KV1', id_hang_muc: 'HM1', trang_thai: 'Hoạt động' }, { id: 'L2', id_khu_vuc: 'KV2', id_hang_muc: 'HM1', trang_thai: 'Ngưng hoạt động' },
        { id: 'L3', id_khu_vuc: 'KV4', id_hang_muc: 'HM1', trang_thai: 'Hoạt động', chu_ky_ngay: 10, canh_bao_truoc_ngay: 2 },
        // chưa có lần nào: hạn đầu tiên = ngày tạo (giờ VN) + chu kỳ; 20:00 UTC là sáng hôm sau ở VN
        { id: 'L4', id_khu_vuc: 'KV5', id_hang_muc: 'HM1', trang_thai: 'Hoạt động', created_at: `${ngay(-36)}T20:00:00.123456+00:00` }],
      nhat_ky_bao_tri: [
        { id: 'N1', id_khu_vuc: 'KV1', id_hang_muc: 'HM1', ngay_thuc_hien: ngay(-60) },
        { id: 'N2', id_khu_vuc: 'KV1', id_hang_muc: 'HM1', ngay_thuc_hien: ngay(-25) },
        // ngày kế tiếp ghi sẵn từ file cũ không còn được dùng: luôn tính theo chu kỳ
        { id: 'N3', id_khu_vuc: 'KV3', id_hang_muc: 'HM1', ngay_thuc_hien: ngay(-1), extra: { NGAY_KE_TIEP: `${ngay(3)}T00:00:00` } },
        // chu kỳ và số ngày cảnh báo riêng của kế hoạch: còn 3 ngày nhưng chỉ cảnh báo trước 2 ngày
        { id: 'N4', id_khu_vuc: 'KV4', id_hang_muc: 'HM1', ngay_thuc_hien: ngay(-7) },
      ],
    })
    const lich = (await db.from('v_lich_bao_tri').select('id, chu_ky, ngay_goc_gan_nhat, ngay_ke_tiep, so_ngay_con_lai, canh_bao, ten_khu_vuc').order('id')).data
    expect(lich).toEqual([
      { id: 'L1', chu_ky: 30, ngay_goc_gan_nhat: ngay(-25), ngay_ke_tiep: ngay(5), so_ngay_con_lai: 5, canh_bao: 'SẮP ĐẾN HẠN', ten_khu_vuc: 'Sảnh' },
      { id: 'L2', chu_ky: 30, ngay_goc_gan_nhat: null, ngay_ke_tiep: null, so_ngay_con_lai: null, canh_bao: 'TẠM NGƯNG', ten_khu_vuc: null },
      { id: 'L3', chu_ky: 10, ngay_goc_gan_nhat: ngay(-7), ngay_ke_tiep: ngay(3), so_ngay_con_lai: 3, canh_bao: 'CÒN LỊCH', ten_khu_vuc: null },
      { id: 'L4', chu_ky: 30, ngay_goc_gan_nhat: null, ngay_ke_tiep: ngay(-5), so_ngay_con_lai: -5, canh_bao: 'TRỄ LỊCH', ten_khu_vuc: null },
    ])
    const nk = (await db.from('v_nhat_ky_bao_tri').select('id, ngay_ke_tiep, da_co_lan_sau, canh_bao').order('id')).data
    expect(nk).toEqual([
      { id: 'N1', ngay_ke_tiep: ngay(-30), da_co_lan_sau: true, canh_bao: 'ĐÃ BẢO TRÌ' },
      { id: 'N2', ngay_ke_tiep: ngay(5), da_co_lan_sau: false, canh_bao: 'SẮP ĐẾN HẠN' },
      { id: 'N3', ngay_ke_tiep: ngay(29), da_co_lan_sau: false, canh_bao: 'MỚI BẢO TRÌ' },
      { id: 'N4', ngay_ke_tiep: ngay(3), da_co_lan_sau: false, canh_bao: 'MỚI BẢO TRÌ' },
    ])
  })

  it('v_khach_thue và chặn ghi vào view', async () => {
    const { db } = tao({ khach_thue: [{ id: 'KT1', ngay_ket_thuc: ngay(30) }, { id: 'KT2', ngay_ket_thuc: ngay(-1) }, { id: 'KT3' }] })
    expect((await db.from('v_khach_thue').select('id, so_ngay_con_lai, canh_bao').order('id')).data).toEqual([
      { id: 'KT1', so_ngay_con_lai: 30, canh_bao: 'SẮP HẾT HẠN' }, { id: 'KT2', so_ngay_con_lai: -1, canh_bao: 'ĐÃ HẾT HẠN' }, { id: 'KT3', so_ngay_con_lai: null, canh_bao: '' },
    ])
    const w = taoD1Client(d1Gia(new DatabaseSync(':memory:')), { choGhi: true, auth: () => null }) as any
    expect((await w.from('v_khach_thue').delete().eq('id', 'KT1')).error?.message).toContain('chỉ đọc')
  })

  it('v_khu_vuc: khách đang thuê trên tầng của vị trí, theo hợp đồng', async () => {
    const { db } = tao({
      khach_thue: [{ id: 'KT1', ten_khach_thue: 'Lotte' }, { id: 'KT2', ten_khach_thue: 'Chubb' }, { id: 'KT3', ten_khach_thue: 'Hitachi' }],
      thue_mat_bang: [
        { id: 'h1', ma_hop_dong: 'HD0001', id_tang: 'NVL-T10', id_khach_thue: 'KT2', trang_thai: 'Đang thuê' },
        { id: 'h2', ma_hop_dong: 'HD0002', id_tang: 'NVL-T10', id_khach_thue: 'KT1', trang_thai: 'Đang thuê' },
        { id: 'h3', ma_hop_dong: 'HD0003', id_tang: 'NVL-T10', id_khach_thue: 'KT3', trang_thai: 'Đã trả' },
      ],
      khu_vuc: [{ id: 'KV1', id_tang: 'NVL-T10', ten_khu_vuc: 'Văn phòng tầng 10 – khu A' }, { id: 'KV2', ten_khu_vuc: 'Thang máy' }],
    })
    expect((await db.from('v_khu_vuc').select('id, khach_dang_thue').order('id')).data).toEqual([
      { id: 'KV1', khach_dang_thue: 'Chubb, Lotte' }, { id: 'KV2', khach_dang_thue: null },
    ])
  })
})
