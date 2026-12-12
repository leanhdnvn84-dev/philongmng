import Link from 'next/link'

/** Một menu báo cáo: Báo cáo công việc, Báo cáo tháng, Đánh giá kỹ thuật (chỉ Super Admin và Quản lý). Tiến độ công trình là menu riêng trong nhóm Công việc. */
const TABS = [
  { href: '/bao-cao-cong-viec', label: 'Báo cáo công việc' },
  { href: '/bao-cao-thang', label: 'Báo cáo tháng' },
  { href: '/danh-gia-ky-thuat', label: 'Đánh giá kỹ thuật', quanLy: true },
]

export default function ReportTabs({ active, quanLy = false }: { active: string; quanLy?: boolean }) {
  return (
    <nav aria-label="Các báo cáo" className="flex gap-1 border-b border-navy-200 bg-white px-4 pt-2 lg:px-5">
      {TABS.filter((t) => quanLy || !t.quanLy).map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === active ? 'page' : undefined}
          className={`-mb-px border-b-2 px-3 py-1.5 text-[13.5px] font-bold ${t.href === active ? 'border-[#e11d2e] text-navy-900' : 'border-transparent text-ink-mute hover:text-navy-900'}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
