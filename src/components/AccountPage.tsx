'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, ShieldCheck, Loader2, Eye, EyeOff, Camera, Trash2 } from 'lucide-react'
import PushToggle from '@/components/PushToggle'

const AVATAR_PX = 256
const MAX_FILE = 8 * 1024 * 1024

/** Vùng cắt vuông sao cho có mặt và vai: căn theo khuôn mặt nếu trình duyệt hỗ trợ, nếu không thì cắt lệch lên trên. */
async function framing(img: ImageBitmap): Promise<{ sx: number; sy: number; side: number }> {
  const W = img.width, H = img.height
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
  const FaceDetectorCtor = (window as any).FaceDetector
  if (FaceDetectorCtor) {
    try {
      const faces = await new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 1 }).detect(img)
      const box = faces[0]?.boundingBox
      if (box) {
        // khung rộng gấp ~2,6 lần mặt: đủ đầu và vai; mặt nằm khoảng 40% chiều cao khung
        const side = Math.min(W, H, box.width * 2.6)
        const cx = box.x + box.width / 2, cy = box.y + box.height / 2
        return { sx: clamp(cx - side / 2, 0, W - side), sy: clamp(cy - side * 0.4, 0, H - side), side }
      }
    } catch { /* không dò được mặt: dùng cách dự phòng */ }
  }
  // ảnh chân dung thường có mặt ở phần trên: lấy vuông giữa theo chiều ngang, lệch lên trên theo chiều dọc
  const side = Math.min(W, H)
  return { sx: (W - side) / 2, sy: (H - side) * 0.2, side }
}

/** Thu nhỏ ảnh ngay trên máy thành 256×256 JPEG (ảnh gửi lên chỉ vài chục KB). */
async function toAvatar(file: File): Promise<string> {
  const img = await createImageBitmap(file)
  const { sx, sy, side } = await framing(img)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = AVATAR_PX
  canvas.getContext('2d')!.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_PX, AVATAR_PX)
  img.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

export default function AccountPage({ name, email, role, avatar: initialAvatar = null, mustChange = false }: { name: string; email: string; role: string; avatar?: string | null; mustChange?: boolean }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [avatar, setAvatar] = useState<string | null>(initialAvatar)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarMsg, setAvatarMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [cur, setCur] = useState(''), [next, setNext] = useState(''), [again, setAgain] = useState('')
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const strength = (() => { let s = 0; if (next.length >= 8) s++; if (next.length >= 12) s++; if (/[A-Z]/.test(next) && /[a-z]/.test(next)) s++; if (/\d/.test(next)) s++; if (/[^A-Za-z0-9]/.test(next)) s++; return Math.min(4, s) })()
  const label = ['Rất yếu', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'][strength]
  const color = ['bg-red-500', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-green-600'][strength]

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null)
    if (next !== again) return setMsg({ ok: false, text: 'Hai lần nhập mật khẩu mới chưa giống nhau' })
    setBusy(true)
    try {
      const r = await fetch('/api/auth/doi_mat_khau', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current: cur, next }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.success) throw new Error(j.error || 'Không đổi được mật khẩu')
      setMsg({ ok: true, text: 'Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới.' }); setCur(''); setNext(''); setAgain('')
      if (mustChange) setTimeout(() => { window.location.href = '/' }, 1200)
    } catch (err: any) { setMsg({ ok: false, text: err.message }) } finally { setBusy(false) }
  }
  async function changeAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    setAvatarMsg(null)
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setAvatarMsg({ ok: false, text: 'Chỉ nhận ảnh JPG, PNG hoặc WebP' })
    if (file.size > MAX_FILE) return setAvatarMsg({ ok: false, text: 'Ảnh quá lớn (tối đa 8 MB)' })
    setAvatarBusy(true)
    try {
      const image = await toAvatar(file)
      const r = await fetch('/api/tai_khoan/anh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.success) throw new Error(j.error || 'Không lưu được ảnh')
      setAvatar(image); setAvatarMsg({ ok: true, text: 'Đã cập nhật ảnh đại diện.' }); router.refresh()
    } catch (err: any) { setAvatarMsg({ ok: false, text: err.message || 'Không đọc được ảnh này' }) } finally { setAvatarBusy(false) }
  }

  async function removeAvatar() {
    setAvatarBusy(true); setAvatarMsg(null)
    try {
      const r = await fetch('/api/tai_khoan/anh', { method: 'DELETE' })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.success) throw new Error(j.error || 'Không xóa được ảnh')
      setAvatar(null); setAvatarMsg({ ok: true, text: 'Đã xóa ảnh đại diện.' }); router.refresh()
    } catch (err: any) { setAvatarMsg({ ok: false, text: err.message }) } finally { setAvatarBusy(false) }
  }

  const field = 'input h-11 text-[16px] lg:h-10 lg:text-sm'
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-baseline gap-x-5 gap-y-1 border-b border-navy-200 bg-white px-4 py-2 lg:px-5">
        <span className="hidden lg:inline text-[12.5px] text-ink-mute">PHI LONG / <b className="text-navy-800">Tài khoản</b></span>
        <h1 className="text-[22px] font-black text-navy-900">Tài khoản của tôi</h1>
      </div>
      <div className="p-4 lg:p-5">
        {mustChange && <p role="alert" className="mx-auto mb-4 max-w-4xl rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[14px] font-semibold text-amber-900">Mật khẩu này do quản trị viên đặt. Hãy đổi sang mật khẩu của riêng bạn để tiếp tục dùng hệ thống.</p>}
    <div className="mx-auto grid max-w-4xl gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="card p-5">
        <div className="relative h-20 w-20 overflow-hidden rounded-full bg-navy-900 text-[22px] font-black text-white">
          {avatar ? <img src={avatar} alt="Ảnh đại diện" className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center">{(name.match(/\S+/g) ?? ['U']).slice(-2).map((w) => w[0]).join('').toUpperCase()}</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={changeAvatar} />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={avatarBusy} className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-[12.5px] font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50">
            {avatarBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}{avatar ? 'Đổi ảnh' : 'Thêm ảnh'}
          </button>
          {avatar && <button type="button" onClick={removeAvatar} disabled={avatarBusy} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Xóa ảnh</button>}
        </div>
        {avatarMsg && <p role="alert" className={`mt-2 text-[12.5px] font-semibold ${avatarMsg.ok ? 'text-green-700' : 'text-red-700'}`}>{avatarMsg.text}</p>}
        <div className="mt-3 text-[17px] font-extrabold text-navy-900">{name}</div>
        <div className="text-[13px] text-ink-mute break-all">{email}</div>
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[12px] font-bold text-blue-700"><ShieldCheck className="h-4 w-4" />{role}</div>
        <p className="mt-4 text-[12.5px] leading-relaxed text-ink-mute">Quyền hạn do quản trị viên cấp theo vai trò. Muốn đổi tên hoặc email, nhờ quản trị viên cập nhật trong mục Người dùng.</p>
      </div>
      <form onSubmit={submit} className="card p-5">
        <div className="flex items-center gap-2 text-[16px] font-extrabold text-navy-900"><KeyRound className="h-5 w-5 text-blue-600" />Đổi mật khẩu</div>
        <div className="mt-4 grid gap-3 sm:max-w-md">
          <label className="text-[12.5px] font-bold text-ink-mute">Mật khẩu hiện tại
            <input type={show ? 'text' : 'password'} autoComplete="current-password" className={`${field} mt-1`} value={cur} onChange={(e) => setCur(e.target.value)} required />
          </label>
          <label className="text-[12.5px] font-bold text-ink-mute">Mật khẩu mới (tối thiểu 8 ký tự, có chữ và số)
            <input type={show ? 'text' : 'password'} autoComplete="new-password" minLength={8} className={`${field} mt-1`} value={next} onChange={(e) => setNext(e.target.value)} required />
          </label>
          {next && <div><div className="h-1.5 overflow-hidden rounded-full bg-navy-100"><div className={`h-full ${color} transition-all`} style={{ width: `${(strength + 1) * 20}%` }} /></div><div className="mt-1 text-[11.5px] text-ink-mute">Độ mạnh: <b>{label}</b></div></div>}
          <label className="text-[12.5px] font-bold text-ink-mute">Nhập lại mật khẩu mới
            <input type={show ? 'text' : 'password'} autoComplete="new-password" className={`${field} mt-1`} value={again} onChange={(e) => setAgain(e.target.value)} required />
          </label>
          <button type="button" onClick={() => setShow((s) => !s)} className="inline-flex w-fit items-center gap-1.5 text-[12.5px] font-bold text-blue-700">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button>
        </div>
        {msg && <p role="alert" className={`mt-3 rounded-lg border px-3 py-2 text-[13px] font-semibold sm:max-w-md ${msg.ok ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-700'}`}>{msg.text}</p>}
        <button className="btn-primary mt-4 h-11 min-w-[160px]" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Đổi mật khẩu'}</button>
      </form>
      <PushToggle />
    </div>
      </div>
    </div>
  )
}
