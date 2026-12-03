'use client'
import { useEffect, useState } from 'react'
import { BellRing, BellOff, Loader2 } from 'lucide-react'

type State = 'checking' | 'unsupported' | 'ios' | 'off' | 'on'

/** Khóa VAPID dạng base64url -> bytes cho PushManager.subscribe. */
const toBytes = (s: string) => {
  const b64 = (s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

/** Bật/tắt thông báo đẩy trên thiết bị đang dùng (điện thoại hoặc máy tính). */
export default function PushToggle() {
  const [state, setState] = useState<State>('checking')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    (async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        // iPhone/iPad chỉ có thông báo đẩy khi app đã được thêm vào Màn hình chính
        return setState(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'unsupported')
      }
      const reg = await navigator.serviceWorker.getRegistration('/sw.js')
      const sub = await reg?.pushManager.getSubscription()
      setState(sub && Notification.permission === 'granted' ? 'on' : 'off')
    })().catch(() => setState('off'))
  }, [])

  async function bat() {
    setBusy(true); setMsg(null)
    try {
      if ((await Notification.requestPermission()) !== 'granted') throw new Error('Bạn chưa cho phép thông báo trong trình duyệt.')
      const reg = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready
      const k = await fetch('/api/push/khoa').then((r) => r.json())
      if (!k.success || !k.key) throw new Error(k.error || 'Máy chủ chưa bật thông báo đẩy.')
      const sub = (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(k.key) }))
      const r = await fetch('/api/push/dang_ky', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sub.toJSON()) })
      const j = await r.json()
      if (!j.success) throw new Error(j.error || 'Không lưu được đăng ký.')
      setState('on'); setMsg({ ok: true, text: 'Đã bật thông báo trên thiết bị này.' })
    } catch (e: any) {
      setMsg({ ok: false, text: e.message || 'Không bật được thông báo.' })
    } finally { setBusy(false) }
  }

  async function tat() {
    setBusy(true); setMsg(null)
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js')
      const sub = await reg?.pushManager.getSubscription()
      if (sub) {
        await fetch('/api/push/dang_ky', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) })
        await sub.unsubscribe()
      }
      setState('off'); setMsg({ ok: true, text: 'Đã tắt thông báo trên thiết bị này.' })
    } catch (e: any) {
      setMsg({ ok: false, text: e.message || 'Không tắt được thông báo.' })
    } finally { setBusy(false) }
  }

  return (
    <div className="card p-5 lg:col-span-2">
      <div className="flex items-center gap-2 text-[16px] font-extrabold text-navy-900"><BellRing className="h-5 w-5 text-blue-600" />Thông báo đẩy</div>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-mute">Nhận thông báo khi có tin nhắn mới trong Trao đổi nội bộ và khi có công việc, bảo trì cần xử lý. Cài đặt theo từng thiết bị.</p>
      {state === 'checking' && <p className="mt-3 text-[13px] text-ink-mute">Đang kiểm tra…</p>}
      {state === 'unsupported' && <p className="mt-3 text-[13px] font-semibold text-ink-mute">Trình duyệt này chưa hỗ trợ thông báo đẩy.</p>}
      {state === 'ios' && <p className="mt-3 text-[13px] font-semibold text-ink-mute">Trên iPhone, hãy thêm Phi Long vào Màn hình chính (nút Chia sẻ → Thêm vào Màn hình chính), rồi mở app từ biểu tượng đó để bật thông báo.</p>}
      {(state === 'off' || state === 'on') && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {state === 'off'
            ? <button type="button" onClick={bat} disabled={busy} className="btn-primary h-10 min-w-[160px]">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Bật thông báo'}</button>
            : <button type="button" onClick={tat} disabled={busy} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-navy-200 px-3 text-[13px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellOff className="h-4 w-4" />}Tắt trên thiết bị này</button>}
          <span className="text-[12.5px] font-semibold text-ink-mute">{state === 'on' ? 'Đang bật trên thiết bị này' : 'Đang tắt'}</span>
        </div>
      )}
      {msg && <p role="alert" className={`mt-2 text-[12.5px] font-semibold ${msg.ok ? 'text-green-700' : 'text-red-700'}`}>{msg.text}</p>}
    </div>
  )
}
