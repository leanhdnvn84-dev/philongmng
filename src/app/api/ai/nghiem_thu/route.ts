import { NextRequest } from 'next/server'
import { guard, ok, fail } from '@/lib/http'
import { dataDb } from '@/lib/dataDb'
import { aiConfigured, soanNghiemThu } from '@/lib/ai'
import { layAnh } from '@/lib/aiAnh'
import { audit } from '@/lib/crud'
import { PROPOSAL_KINDS } from '@/lib/resources'

export const dynamic = 'force-dynamic'
export const maxDuration = 120
const ID = /^[A-Za-z0-9_.-]{1,64}$/
const BANG = ['cong_viec', 'de_xuat'] as const

/** Nháp biên bản nghiệm thu cho một công việc hoặc đề xuất: hồ sơ + ảnh trước/sau → AI soạn, người dùng sửa rồi in. Không lưu gì. */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null)
  if (!form) return fail('Dữ liệu không hợp lệ')
  const bang = String(form.get('bang') ?? ''), id = String(form.get('id') ?? '')
  if (!(BANG as readonly string[]).includes(bang) || !ID.test(id)) return fail('Không hợp lệ')
  const g = await guard(bang, 'create'); if (g instanceof Response) return g
  if (!aiConfigured()) return fail('Chưa bật AI: quản trị viên cần đặt khóa ANTHROPIC_API_KEY trong Cloudflare', 503)
  const truoc = await layAnh(form, 'truoc', 4); if (typeof truoc === 'string') return fail(truoc)
  const sau = await layAnh(form, 'sau', 4); if (typeof sau === 'string') return fail(sau)
  if (!truoc.length && !sau.length) return fail('Chọn ít nhất một ảnh')

  const hs = await hoSo(bang as (typeof BANG)[number], id)
  if (!hs) return fail('Không tìm thấy bản ghi', 404)
  try {
    const data = await soanNghiemThu(hs.text, truoc, sau)
    await audit(g.auth, bang, id, 'ai_nghiem_thu', { anh_truoc: truoc.length, anh_sau: sau.length })
    return ok({ data, ho_so: hs.info })
  } catch (e: any) { return fail(e.message || 'AI không soạn được', 502) }
}

const dong = (k: string, v: unknown) => (v == null || v === '' ? '' : `${k}: ${String(v).replace(/\s+/g, ' ').trim()}\n`)

/** Hồ sơ gửi AI: thông tin bản ghi, các dòng đề xuất và phiếu xuất kho gắn với nó. */
async function hoSo(bang: 'cong_viec' | 'de_xuat', id: string) {
  const db = dataDb()
  const ten = async (ids: (string | null)[]) => {
    const list = ids.filter(Boolean) as string[]; if (!list.length) return new Map<string, string>()
    const { data } = await db.from('nhan_vien').select('id, ho_ten').in('id', list)
    return new Map(((data ?? []) as any[]).map((r) => [r.id, r.ho_ten]))
  }
  let text = '', info: Record<string, string | null> = {}
  if (bang === 'cong_viec') {
    const { data: r } = await db.from('cong_viec').select('*').eq('id', id).maybeSingle()
    if (!r) return null
    const nv = await ten([r.id_nguoi_giao, r.id_nguoi_thuc_hien])
    info = { ma: r.id, ten: r.noi_dung, khu_vuc: r.khu_vuc, thuc_hien: nv.get(r.id_nguoi_thuc_hien) ?? null, ngay: r.ngay_hoan_thanh ?? r.deadline ?? r.ngay_giao ?? null }
    text = `Công việc ${r.id}\n` + dong('Nội dung', r.noi_dung) + dong('Khu vực', r.khu_vuc) + dong('Người giao', nv.get(r.id_nguoi_giao)) + dong('Người thực hiện', nv.get(r.id_nguoi_thuc_hien))
      + dong('Làm cùng', r.nguoi_lam_cung) + dong('Ngày giao', r.ngay_giao) + dong('Hạn', r.deadline) + dong('Ngày hoàn thành', r.ngay_hoan_thanh)
      + dong('Trạng thái', r.trang_thai) + dong('Tiến độ', r.tien_do) + dong('Kết quả', r.ket_qua) + dong('Ghi chú', r.ghi_chu)
  } else {
    const { data: r } = await db.from('de_xuat').select('*').eq('id', id).maybeSingle()
    if (!r) return null
    const nv = await ten([r.id_nguoi_de_xuat])
    const { data: ct } = await db.from('de_xuat_chi_tiet').select('ten, dvt, so_luong, don_gia').eq('id_de_xuat', id).limit(100)
    info = { ma: r.id, ten: r.muc_dich_ly_do || PROPOSAL_KINDS[r.loai_de_xuat] || 'Đề xuất', khu_vuc: null, thuc_hien: nv.get(r.id_nguoi_de_xuat) ?? null, ngay: r.ngay_de_xuat ?? null }
    text = `Đề xuất ${r.id}\n` + dong('Loại', PROPOSAL_KINDS[r.loai_de_xuat] ?? r.loai_de_xuat) + dong('Người đề xuất', nv.get(r.id_nguoi_de_xuat)) + dong('Ngày', r.ngay_de_xuat)
      + dong('Mục đích / lý do', r.muc_dich_ly_do) + dong('Trạng thái', r.trang_thai) + dong('Ghi chú', r.ghi_chu)
      + ((ct ?? []).length ? 'Các dòng đề xuất:\n' + (ct as any[]).map((l) => `- ${l.ten} | ${l.so_luong ?? ''} ${l.dvt ?? ''} | đơn giá ${l.don_gia ?? ''}`).join('\n') + '\n' : '')
  }
  const { data: kho } = await db.from('nhap_xuat_kho').select('ngay, loai_giao_dich, so_luong, id_vat_tu, noi_dung').eq('id_chung_tu', id).limit(100)
  if ((kho ?? []).length) {
    const ids = [...new Set((kho as any[]).map((k) => k.id_vat_tu))]
    const { data: vt } = await db.from('vat_tu').select('id, ten_vat_tu, dvt').in('id', ids)
    const m = new Map(((vt ?? []) as any[]).map((v) => [v.id, v]))
    text += 'Phiếu kho gắn với hồ sơ:\n' + (kho as any[]).map((k) => `- ${k.ngay} ${k.loai_giao_dich === 'XUAT' ? 'Xuất' : 'Nhập'} ${m.get(k.id_vat_tu)?.ten_vat_tu ?? k.id_vat_tu} ${k.so_luong} ${m.get(k.id_vat_tu)?.dvt ?? ''}`).join('\n') + '\n'
  }
  return { text, info }
}
