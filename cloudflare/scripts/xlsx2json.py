# Chuyển bản xuất Excel của Google Sheets thành JSON {sheets:[{name,headers,rows}]} theo GIÁ TRỊ HIỂN THỊ
# (giống getDisplayValues của Apps Script). Dùng: python -I xlsx2json.py <vào.xlsx> <ra.json>
import sys, json, datetime, openpyxl
src, dst = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(src)
def disp(c):
    v, f = c.value, c.number_format or 'General'
    if v is None: return ''
    if isinstance(v, bool): return 'TRUE' if v else 'FALSE'
    if isinstance(v, datetime.time): return v.strftime('%H:%M:%S')
    if isinstance(v, (datetime.datetime, datetime.date)):
        d = v if isinstance(v, datetime.datetime) else datetime.datetime(v.year, v.month, v.day)
        has_time = bool(d.hour or d.minute or d.second)
        if f == 'd/m': return f'{d.day}/{d.month}'
        if f == 'd/m/yyyy': return f'{d.day}/{d.month}/{d.year}'
        if f in ('dd/MM/yyyy HH:mm:ss',): return d.strftime('%d/%m/%Y %H:%M:%S')
        if f in ('dd/MM/yyyy HH:mm',): return d.strftime('%d/%m/%Y %H:%M')
        if f in ('dd/MM/yyyy', 'dd/mm/yyyy'): return d.strftime('%d/%m/%Y')
        # 'mm-dd-yy' = định dạng ngày "tự động" của bảng tính (vi-VN): ngày, kèm giờ nếu có
        return d.strftime('%d/%m/%Y %H:%M:%S') if has_time else d.strftime('%d/%m/%Y')
    if isinstance(v, (int, float)):
        if f == '#,##0': return f'{round(v):,}'.replace(',', '.')
        if float(v).is_integer(): return str(int(v))
        return repr(float(v))
    return str(v)
out, report = [], []
for ws in wb.worksheets:
    rows = list(ws.iter_rows())
    if not rows: out.append({'name': ws.title, 'headers': [], 'rows': []}); continue
    headers = [disp(c) for c in rows[0]]
    while headers and headers[-1] == '': headers.pop()
    data = []
    for r in rows[1:]:
        vals = [disp(c) for c in r][:max(len(headers), 1)]
        if any(x.strip() for x in vals): data.append(vals)
    out.append({'name': ws.title, 'headers': headers, 'rows': data})
    report.append(f'{ws.title}: {len(data)}')
json.dump({'source': 'xlsx-export', 'exportedAt': datetime.datetime.utcnow().isoformat() + 'Z', 'sheets': out,
           'props': {'PHI_LONG_PERM_V2': '1'}}, open(dst, 'w', encoding='utf-8'), ensure_ascii=False)
print(' | '.join(report))
