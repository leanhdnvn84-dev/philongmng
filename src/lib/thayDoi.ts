'use client'
import { supabaseBrowser } from '@/lib/supabase/browser'

/**
 * Báo khi một bảng vừa có người thêm / sửa / xóa, để trang đang mở tải lại ngay.
 * Chính: Supabase Realtime trên bảng thay_doi (mỗi bảng một dòng, tăng phiên bản sau mỗi lệnh ghi).
 * Dự phòng: hỏi /api/thay_doi. Realtime đang chạy đúng: 60 giây một lần. Chưa kết nối, hoặc đã bỏ lỡ một thay đổi
 * (lần hỏi thấy thay đổi mà Realtime không báo): 5 giây một lần. Luôn hỏi khi quay lại tab.
 */
type Nghe = (bang: string) => void
const nghe = new Set<Nghe>()
let daBatDau = false
let trucTiep = false
let hoatDong = true // false khi máy chủ chưa có bảng thay_doi: trang tự làm mới 30 giây như cũ
let phienBan: Record<string, number> | null = null
let lanHoi = 0
let loTin = false // Realtime đã bỏ lỡ ít nhất một thay đổi: không tin nó nữa, hỏi nhanh

const bao = (bang: string) => nghe.forEach((f) => { try { f(bang) } catch { /* một trang lỗi không chặn trang khác */ } })

async function kiemTra() {
  if (typeof document !== 'undefined' && document.hidden) return
  lanHoi = Date.now()
  try {
    const r = await fetch('/api/thay_doi')
    if (r.status === 401) return
    const j = await r.json()
    if (!j?.success) { hoatDong = false; return }
    hoatDong = true
    const moi = j.data as Record<string, number>
    if (phienBan) for (const [b, v] of Object.entries(moi)) if (phienBan[b] !== v) { if (trucTiep) loTin = true; bao(b) }
    phienBan = moi
  } catch { /* mất mạng: lần sau hỏi lại */ }
}

function batDau() {
  if (daBatDau || typeof window === 'undefined') return
  daBatDau = true
  kiemTra()
  noiRealtime()
  setInterval(() => { if (Date.now() - lanHoi >= (trucTiep && !loTin ? 60_000 : 5_000)) kiemTra() }, 2_500)
  const quayLai = () => { if (!document.hidden && Date.now() - lanHoi > 3_000) kiemTra() }
  document.addEventListener('visibilitychange', quayLai)
  window.addEventListener('focus', quayLai)
  window.addEventListener('online', () => kiemTra())
}

/** Nối Realtime bằng phiên đăng nhập: nối trước khi có phiên thì máy chủ coi là khách và không gửi tin của bảng chỉ người đăng nhập đọc được. */
async function noiRealtime() {
  try {
    const sb = supabaseBrowser()
    const { data } = await sb.auth.getSession()
    const token = data.session?.access_token
    if (!token) return // không đọc được phiên trong trình duyệt: chỉ dùng cách hỏi 5 giây
    await sb.realtime.setAuth(token)
    sb.channel('thay-doi')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'thay_doi' }, (p: any) => {
        const b = p?.new?.bang
        if (!b) return
        if (phienBan) phienBan[b] = Number(p.new.phien_ban)
        bao(b)
      })
      .subscribe((s: string) => {
        const truoc = trucTiep
        trucTiep = s === 'SUBSCRIBED'
        // vừa nối lại sau khi rớt: có thể đã lỡ tin, hỏi lại một lần
        if (trucTiep && !truoc && phienBan) kiemTra()
      })
  } catch { trucTiep = false }
}

/** Đăng ký nghe; trả về hàm hủy. */
export function ngheThayDoi(f: Nghe): () => void {
  batDau()
  nghe.add(f)
  return () => { nghe.delete(f) }
}

/** false khi máy chủ chưa hỗ trợ (chưa chạy migration): nơi gọi tự làm mới theo giờ như cũ. */
export const thayDoiHoatDong = () => hoatDong

/** Bảng mà mỗi danh sách cần theo dõi ngoài bảng chính của nó (danh sách đọc từ view gộp nhiều bảng). */
export const BANG_LIEN_QUAN: Record<string, string[]> = {
  vat_tu: ['nhap_xuat_kho', 'de_xuat_chi_tiet'],
  nhap_xuat_kho: ['vat_tu'],
  de_xuat: ['de_xuat_chi_tiet', 'nhap_xuat_kho'],
  de_xuat_chi_tiet: ['de_xuat'],
  lich_bao_tri: ['nhat_ky_bao_tri', 'hang_muc_bao_tri'],
  nhat_ky_bao_tri: ['lich_bao_tri'],
  khach_thue: ['thue_mat_bang'],
  thiet_bi: ['lich_su_chuyen_thiet_bi', 'thu_hoi'],
  cong_viec: ['hinh_anh_tien_do'],
}
