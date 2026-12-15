# HOLO Salon — ghi chú cho Claude

- Phần mềm quán tóc vãng lai: chỉ nhập phiếu SAU KHI CẮT XONG, lưu phiếu thì tự xoay tua thợ. Nghiệp vụ và mã quy tắc (XT, PH, TC) ở `docs/02-dac-ta.md`; test đặt tên theo mã quy tắc.
- Monorepo pnpm: `apps/server` (Fastify 5 + node:sqlite), `apps/web` (React 19 + Vite 7 + Tailwind 4), `packages/shared` (alias `@sl/shared`). Dựng từ khuôn HOLO Content (`D:/ai_code/content_holoai/docs/KHUON-DU-AN.md`).
- Node 26 portable trên máy dev: `export PATH="/d/ai_code/pos_local/.tools/node:$PATH"` (dạng `D:/` không chạy trong Git Bash).
- Kiểm tra trước khi commit: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
- Giao diện tiếng Việt qua `t()`; câu mới phải có bản tiếng Anh: `node scripts/i18n.mjs missing` rồi `merge`.
- Mọi route API nằm trong `apps/server/src/http/routes.ts`; kiểm quyền bằng `requirePerm` (`app/perm.ts`) theo bảng quyền `packages/shared/src/roles.ts`.
- Tiền lưu số nguyên đồng. Thời gian lưu mili-giây UTC.
- Migration chỉ thêm mới trong `db/migrations.ts`, không sửa migration đã phát hành.
- Máy chủ đọc `index.html` một lần lúc khởi động: build lại web thì phải khởi động lại máy chủ.
- Tài liệu sản phẩm: `docs/`.
