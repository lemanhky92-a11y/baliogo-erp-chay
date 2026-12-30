# CLAUDE.md — ERP Baliogo

## Ghi chú riêng của dự án

- Áp dụng 4 nguyên tắc bên dưới cho mọi thay đổi ERP (anh Kỳ yêu cầu 18/12/2026).
- Giao diện sửa thẳng ở `v2/public/index.html`; máy chủ ở `v2/server.js`, chat ở `v2/chat.js`.
- Đẩy lên `main` sẽ tự deploy Render (`.github/workflows/deploy.yml`). Trước mỗi lần đẩy phải nạp thử trang, kiểm không lỗi cú pháp.
- Dữ liệu nhân sự, lương thật, mật khẩu, khoá không đưa vào Git.
- BỘ KIỂM TỰ ĐỘNG (anh Kỳ chốt 30/12/2026), bắt buộc trước MỖI lần đẩy lên `main`:
  1. Nạp bản sao dữ liệu thật vào Postgres cục bộ (làm lại mỗi phiên/mỗi ngày): `python3 v2/kiem/nap.py "<chuỗi kết nối>"` (cần biến `Chat_bot_key`). Dữ liệu chỉ nằm trong CSDL cục bộ, không ghi file vào repo (repo công khai).
  2. Chạy `node v2/kiem/chay.js "<chuỗi kết nối>"`. Có bài ✗ thì KHÔNG đẩy.
  3. Sửa một lỗi người dùng báo thì thêm một bài vào `BAI` trong `v2/kiem/chay.js` (ghi lỗi gốc), thử đưa lỗi cũ vào thấy bài báo ✗, rồi mới sửa. Kiểm theo quy luật trên mọi mã của cả hai nhà máy, không chỉ mã bị báo.

---

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
