# Đội AI Agent — Phi Long Building Management System

Tài liệu này ánh xạ 15 vai trò điều hành (AI CEO → Assistant) sang 20 file Agent trong `.claude/agents/`, và ghi quyền ghi file của từng Agent.

## 1. Vai trò điều hành → file Agent

| Vai trò (yêu cầu) | File Agent | Ghi chú |
|---|---|---|
| AI CEO | Phiên Claude Code chính (không có file Agent) | Nhận yêu cầu, phân công, kiểm tra cuối. Không sửa code trực tiếp khi đã có Agent phụ trách. |
| AI Manager | `ai-leader` | Quản lý task và tiến độ |
| AI Analyst | `business-analyst` | Yêu cầu nghiệp vụ, gap list |
| AI Researcher | `business-analyst` (có WebSearch) | **Thiếu Agent riêng.** Tách khi cần nghiên cứu nhiều nguồn |
| AI Architect | `software-architect` | ADR, cấu trúc module |
| AI Designer | `ui-designer`, `ux-designer`, `design-system`, `responsive-designer` | Tách 4 Agent vì khác đầu ra |
| AI Developer | `frontend-developer`, `backend-developer`, `api-engineer`, `mobile-developer` (chưa kích hoạt) | |
| AI Database | `database-engineer` | Migration, RLS |
| AI Tester | `qa-tester` | Bằng chứng kiểm thử |
| AI Security | `security-engineer` | Chỉ đọc, báo cáo |
| AI DevOps | `devops-engineer`, `cloudflare-engineer` | Cloudflare cần phê duyệt |
| AI SEO | `seo-engineer` | |
| AI Content | `documentation-agent` (vai trò nội dung) | **Thiếu Agent riêng cho nội dung marketing.** Hiện nội dung người dùng do documentation-agent viết |
| AI Auditor | `code-reviewer` (độc lập) | Chỉ đọc, không sửa |
| AI Assistant | `documentation-agent` | Tổng hợp báo cáo, changelog |

Ngoài 15 vai trò, có `performance-engineer` (đo hiệu năng) — vì yêu cầu ban đầu có.

## 2. Quyền ghi file (một file – một Agent sở hữu)

| Agent | Được ghi | Không được ghi |
|---|---|---|
| ai-leader | docs/TASKS.md, docs/PROJECT_STATUS.md, handoffs | src/, migration |
| business-analyst | docs/TASKS.md (requirements), handoffs | src/ |
| software-architect | docs/ARCHITECTURE.md, docs/adr/* | src/ |
| ui-designer | docs/DESIGN_SYSTEM.md, tailwind.config.ts, globals.css | logic |
| ux-designer | tài liệu UX trong docs/ | src/ |
| design-system | src/components/ui/*, docs/DESIGN_SYSTEM.md | src/app/api |
| responsive-designer | class Tailwind trong component | logic |
| frontend-developer | src/app/** (trừ api), src/components/** | src/app/api, src/db |
| backend-developer | src/app/api/**, src/lib/** | src/db, UI |
| database-engineer | migration, docs/DATABASE.md | code route |
| api-engineer | docs/API.md | — |
| mobile-developer | public/manifest*, cấu hình PWA | tài khoản store |
| qa-tester | tests/, docs/TESTING.md | src/ (báo lỗi, không sửa) |
| security-engineer | docs/SECURITY.md, handoffs | src/ |
| performance-engineer | file được giao | — |
| code-reviewer | handoff review | mọi file mã |
| devops-engineer | Dockerfile, docker-compose.yml, .github/workflows, docs/DEPLOYMENT.md | secret |
| cloudflare-engineer | docs/DEPLOYMENT.md (mục Cloudflare) | DNS thật |
| seo-engineer | metadata, robots, sitemap | logic |
| documentation-agent | docs/** | src/ |

## 3. Giao tiếp giữa Agent
- Không có bộ nhớ chung giữa các lần gọi Agent. Mọi thông tin chuyển giao phải nằm trong file.
- Handoff: `.claude/team/handoffs/<task-id>.md` gồm: mục tiêu, file đã đổi, lệnh đã chạy + kết quả thật, việc còn lại, yêu cầu gửi Agent khác.
- Task board: `docs/TASKS.md`.
- Agent cần sửa file do Agent khác sở hữu: ghi yêu cầu vào handoff, không sửa trực tiếp.

## 4. Vòng đời một task
Tiếp nhận → phân tích (business-analyst) → kiến trúc (software-architect, nếu thay đổi cấu trúc) → thiết kế (ui/ux) → database/API → lập trình → qa-tester chạy kiểm thử → security-engineer kiểm tra (nếu chạm auth, dữ liệu, upload) → code-reviewer duyệt độc lập → documentation-agent cập nhật docs → người dùng phê duyệt triển khai.

Điều kiện "done": lint + tsc + build pass; test liên quan pass; code-reviewer APPROVE; không có lỗi Critical/High mở trong SECURITY.md.

## 5. Dashboard tập trung
Hiện là bảng trạng thái dạng file: `docs/TASKS.md` và `.claude/team/board.json` (đọc bằng `node scripts/team-board.mjs`). Dashboard web chưa xây; đề xuất ở mục 8.

## 6. Tự động hóa
- Quyền: `.claude/settings.json` cho phép lệnh kiểm tra, chặn lệnh phá hủy, chặn đọc `.env*`.
- Chưa có CI. Đề xuất: GitHub Actions chạy lint, tsc, build trên mỗi PR (cần phê duyệt tạo workflow).

## 7. Giám sát và xử lý lỗi
- Lỗi task: ghi vào TASKS.md với trạng thái `blocked` và lý do. Không tự bỏ qua.
- Agent không báo "done" nếu lệnh kiểm tra fail; ghi lỗi và chuyển owner.
- Ba lần sửa không thành công cùng một lỗi → dừng, báo người dùng.

## 8. Chưa làm / không thể làm trong phiên này
- Dashboard web: chưa làm. Phương án: trang `/admin/team` đọc `board.json`, chỉ cho vai trò admin (cần xác thực trước).
- CI/CD: chưa làm (cần phê duyệt tạo workflow và secret).
- Kiểm thử Docker image: không thể — daemon Docker không chạy trong môi trường hiện tại.
- Chi phí vận hành: không đo được trong phiên này (xem mục 9).

## 9. Chi phí vận hành (ước tính, chưa đo)
Chi phí phụ thuộc gói Claude Code của người dùng và số lần gọi Agent. Không có số liệu thực để ghi con số tiền. Cách ước lượng: (số task) × (số lần gọi Agent trung bình) × (token mỗi lần gọi). Cần đo bằng việc chạy thử 3–5 task thật rồi ghi lại.
Dịch vụ bên ngoài (Supabase, Cloudflare, domain, GitHub): kiểm tra bảng giá hiện hành trước khi dùng; không ghi số liệu khi chưa xác minh.

## 10. Dữ liệu còn thiếu từ người dùng
- Domain production và tài khoản Cloudflare.
- Quyết định deploy: Vercel hay VPS ZoneCloud.
- Quy tắc nghiệp vụ tài chính (tiền thuê, cọc, chu kỳ thanh toán).
- Nguồn dữ liệu cũ (Google Sheets) để migrate.
- Ai là người dùng thực tế và vai trò nào được truy cập module nào.
