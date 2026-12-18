import Anthropic from '@anthropic-ai/sdk'

// AI đọc ảnh (giai đoạn 1): đọc hóa đơn / báo giá / giấy viết tay thành dòng đề xuất, và soạn nháp biên bản nghiệm thu.
// Chỉ chạy trên máy chủ. Khóa đặt trong Cloudflare: ANTHROPIC_API_KEY. AI không tự lưu gì, người dùng xem lại rồi mới lưu.

export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY)
// mặc định Opus 5.5 (đọc chính xác nhất); đặt AI_MODEL=claude-haiku-5-5 để giảm chi phí khoảng 40 lần
const MODEL = () => process.env.AI_MODEL || 'claude-opus-5-5'

export type Anh = { mime: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'; data: string }
export const MIME_ANH = /^image\/(jpeg|png|webp|gif)$/

const sNull = { type: ['string', 'null'] }
const nNull = { type: ['number', 'null'] }
const obj = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties })

/** Gọi Claude với ảnh + lời dặn, bắt trả JSON đúng khuôn. Trả về đối tượng đã đọc. */
async function hoi<T>(system: string, text: string, anh: Anh[], schema: Record<string, unknown>, maxTokens = 8000): Promise<T> {
  const client = new Anthropic({ maxRetries: 1, timeout: 90_000 })
  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    ...anh.map((a) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: a.mime, data: a.data } })),
    { type: 'text', text },
  ]
  let msg: Anthropic.Beta.BetaMessage
  try {
    const model = MODEL()
    msg = await client.beta.messages.create({
      model, max_tokens: maxTokens, system,
      // AI từ chối thì máy chủ Anthropic tự chạy lại bằng mô hình dự phòng (Haiku không có dự phòng)
      ...(model.startsWith('claude-haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
      messages: [{ role: 'user', content }],
    })
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error('Khóa AI không đúng hoặc đã bị thu hồi')
    if (e instanceof Anthropic.RateLimitError) throw new Error('AI đang quá tải, thử lại sau ít phút')
    if (e instanceof Anthropic.BadRequestError) throw new Error('AI không nhận yêu cầu (ảnh quá lớn hoặc sai định dạng)')
    if (e instanceof Anthropic.APIError) throw new Error(`AI lỗi ${e.status ?? ''}`.trim())
    throw new Error('Không kết nối được AI')
  }
  if (msg.stop_reason === 'refusal') throw new Error('AI từ chối đọc ảnh này')
  if (msg.stop_reason === 'max_tokens') throw new Error('Ảnh có quá nhiều dòng, hãy chụp từng phần')
  const t = msg.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')?.text
  try { return JSON.parse(t ?? '') as T } catch { throw new Error('AI trả kết quả không đọc được') }
}

// ---------- 1. Đọc ảnh thành dòng đề xuất ----------

export type DongDoc = { ten: string; id_vat_tu: string | null; dvt: string | null; so_luong: number | null; don_gia: number | null; thanh_tien: number | null; chua_chac: string[] }
export type KetQuaDoc = { nha_cung_cap: string | null; ngay: string | null; ghi_chu: string | null; dong: DongDoc[] }

const TRUONG = ['ten', 'dvt', 'so_luong', 'don_gia', 'thanh_tien'] as const
const SCHEMA_DOC = obj({
  nha_cung_cap: sNull, ngay: sNull, ghi_chu: sNull,
  dong: { type: 'array', items: obj({ ten: { type: 'string' }, id_vat_tu: sNull, dvt: sNull, so_luong: nNull, don_gia: nNull, thanh_tien: nNull,
    chua_chac: { type: 'array', items: { type: 'string', enum: [...TRUONG] } } }) },
})

const SYS_DOC = `Bạn đọc ảnh chứng từ mua hàng của một tòa nhà văn phòng ở Việt Nam (hóa đơn, báo giá, phiếu giao hàng, giấy viết tay) để điền sẵn phiếu đề xuất mua vật tư. Người dùng sẽ xem lại và sửa trước khi lưu.
- Mỗi mặt hàng là một dòng. Bỏ dòng tổng cộng, thuế, chiết khấu, phí vận chuyển.
- Số tiền là đồng Việt Nam, số nguyên. Dấu chấm hoặc phẩy trong số tiền là dấu ngăn nghìn (1.250.000 = 1250000). Số lượng có thể lẻ (2,5 = 2.5).
- Không đoán. Chữ mờ, bị che, hoặc bạn tự suy ra thì vẫn điền giá trị khả dĩ nhất nhưng ghi tên trường đó vào chua_chac. Không đọc được thì để null và ghi vào chua_chac.
- id_vat_tu: chỉ điền khi mặt hàng chắc chắn là một mục trong danh mục kho được cung cấp (cùng loại hàng, cùng quy cách). Không chắc thì để null.
- ngay: ngày trên chứng từ, dạng YYYY-MM-DD, không có thì null.
- ghi_chu: một câu ngắn nếu có điều người dùng cần biết (ví dụ ảnh bị cắt mất phần dưới), không thì null.`

export async function docChungTu(anh: Anh[], danhMuc: { id: string; ten: string; dvt: string | null }[]): Promise<KetQuaDoc> {
  const dm = danhMuc.map((v) => `${v.id} | ${v.ten}${v.dvt ? ` | ${v.dvt}` : ''}`).join('\n')
  const r = await hoi<KetQuaDoc>(SYS_DOC, `Danh mục kho (mã | tên | ĐVT):\n${dm || '(trống)'}\n\nĐọc ${anh.length > 1 ? `${anh.length} ảnh trên (cùng một chứng từ)` : 'ảnh trên'} và trả về các dòng hàng.`, anh, SCHEMA_DOC)
  return chuanHoaDoc(r, new Set(danhMuc.map((v) => v.id)))
}

/** Giữ kết quả trong khuôn: số âm/NaN thành null, mã kho lạ bị bỏ, tối đa 100 dòng. */
export function chuanHoaDoc(r: KetQuaDoc, maKho: Set<string>): KetQuaDoc {
  const so = (v: unknown) => { const n = Number(v); return v == null || !Number.isFinite(n) || n < 0 ? null : n }
  const chu = (v: unknown, n: number) => (v == null ? null : String(v).replace(/\s+/g, ' ').trim().slice(0, n) || null)
  const ngay = chu(r?.ngay, 10)
  return {
    nha_cung_cap: chu(r?.nha_cung_cap, 150), ngay: ngay && /^\d{4}-\d{2}-\d{2}$/.test(ngay) ? ngay : null, ghi_chu: chu(r?.ghi_chu, 300),
    dong: (Array.isArray(r?.dong) ? r.dong : []).slice(0, 100).map((d) => {
      const id = d?.id_vat_tu && maKho.has(String(d.id_vat_tu)) ? String(d.id_vat_tu) : null
      const sl = so(d?.so_luong), dg = so(d?.don_gia)
      const nghi = new Set((Array.isArray(d?.chua_chac) ? d.chua_chac : []).filter((x) => (TRUONG as readonly string[]).includes(x)))
      if (sl == null) nghi.add('so_luong'); if (dg == null) nghi.add('don_gia')
      return { ten: chu(d?.ten, 150) ?? '', id_vat_tu: id, dvt: chu(d?.dvt, 30), so_luong: sl, don_gia: dg != null ? Math.round(dg) : null, thanh_tien: so(d?.thanh_tien), chua_chac: [...nghi] }
    }).filter((d) => d.ten),
  }
}

// ---------- 2. Soạn nháp biên bản nghiệm thu ----------

export type NghiemThu = { tieu_de: string; noi_dung: string; khoi_luong: { ten: string; dvt: string; so_luong: number | null; ghi_chu: string }[]; danh_gia: string; ket_luan: string }

const SCHEMA_NT = obj({
  tieu_de: { type: 'string' }, noi_dung: { type: 'string' },
  khoi_luong: { type: 'array', items: obj({ ten: { type: 'string' }, dvt: { type: 'string' }, so_luong: nNull, ghi_chu: { type: 'string' } }) },
  danh_gia: { type: 'string' }, ket_luan: { type: 'string' },
})

const SYS_NT = `Bạn soạn nháp biên bản nghiệm thu công việc cho ban quản lý một tòa nhà văn phòng ở Việt Nam. Người dùng sẽ sửa rồi in để các bên ký.
- Viết tiếng Việt, văn phong hành chính, ngắn gọn, đúng sự việc.
- Chỉ dùng thông tin trong hồ sơ và những gì thấy rõ trong ảnh. Không bịa số liệu, tên người, thương hiệu hay kết quả đo. Thiếu thông tin thì để trống hoặc ghi "(bổ sung)".
- tieu_de: tên ngắn của hạng mục nghiệm thu.
- noi_dung: các việc đã thực hiện, mỗi ý một dòng bắt đầu bằng "- ".
- khoi_luong: vật tư, thiết bị đã dùng hoặc khối lượng đã làm, lấy từ hồ sơ (phiếu đề xuất, phiếu xuất kho); có thể thêm hạng mục thấy rõ trong ảnh với so_luong null.
- danh_gia: nhận xét chất lượng dựa trên ảnh trước/sau (sạch sẽ, hoàn thiện, còn tồn tại gì). Ảnh không đủ để kết luận thì nói rõ.
- ket_luan: một câu, ví dụ "Đạt yêu cầu, đồng ý nghiệm thu đưa vào sử dụng." hoặc nêu việc cần khắc phục.`

export async function soanNghiemThu(hoSo: string, anhTruoc: Anh[], anhSau: Anh[]): Promise<NghiemThu> {
  const text = `Hồ sơ:\n${hoSo}\n\nCó ${anhTruoc.length} ảnh TRƯỚC khi làm${anhTruoc.length ? ' (các ảnh đầu)' : ''} và ${anhSau.length} ảnh SAU khi làm${anhSau.length ? ' (các ảnh cuối)' : ''}. Soạn nháp biên bản nghiệm thu.`
  const r = await hoi<NghiemThu>(SYS_NT, text, [...anhTruoc, ...anhSau], SCHEMA_NT)
  const chu = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
  return {
    tieu_de: chu(r?.tieu_de, 200), noi_dung: chu(r?.noi_dung, 4000), danh_gia: chu(r?.danh_gia, 2000), ket_luan: chu(r?.ket_luan, 500),
    khoi_luong: (Array.isArray(r?.khoi_luong) ? r.khoi_luong : []).slice(0, 50).map((k) => ({ ten: chu(k?.ten, 200), dvt: chu(k?.dvt, 30), so_luong: Number.isFinite(Number(k?.so_luong)) && k?.so_luong != null ? Number(k.so_luong) : null, ghi_chu: chu(k?.ghi_chu, 300) })).filter((k) => k.ten),
  }
}
