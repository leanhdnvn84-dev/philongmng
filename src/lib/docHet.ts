/**
 * Đọc hết kết quả một truy vấn theo lô 1.000 dòng (giới hạn mỗi lần đọc của Supabase).
 * `q` tạo lại truy vấn cho từng lô; truy vấn cần sắp xếp theo khóa để không lặp hoặc sót dòng.
 * `loi` đổi lỗi cơ sở dữ liệu thành thứ sẽ được ném ra (mặc định ném nguyên lỗi).
 */
export async function docHet<T = any>(q: () => any, loi: (e: { message: string }) => unknown = (e) => e): Promise<T[]> {
  const out: T[] = []
  for (let f = 0; ; f += 1000) {
    const { data, error } = await q().range(f, f + 999)
    if (error) throw loi(error)
    out.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  return out
}
