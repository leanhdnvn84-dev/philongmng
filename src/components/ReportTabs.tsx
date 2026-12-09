import Link from 'next/link'

/** Một menu báo cáo, hai tab: Công việc, Tháng. Tiến độ công trình là menu riêng trong nhóm Công việc. */
const TABS = [
  { href: '/bao-cao-cong-viec', label: 'Công việc' },
  { href: '/bao-cao-thang', label: 'Tháng' },
]

export default function ReportTabs({ active }: { active: string }) {
  return (
    <nav aria-label="Các báo cáo" className="flex gap-1 border-b border-navy-200 bg-white px-4 pt-2 lg:px-5">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === active ? 'page' : undefined}
          className={`-mb-px border-b-2 px-3 py-1.5 text-[13.5px] font-bold ${t.href === active ? 'border-[#e11d2e] text-navy-900' : 'border-transparent text-ink-mute hover:text-navy-900'}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
