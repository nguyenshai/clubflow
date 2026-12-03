# ClubFlow PA#3 — các quyết định chung (Hải gửi cả nhóm)

Hạn nộp: **Thứ Hai 30/11, 22:00**. Mục tiêu nội bộ: xong **Chủ nhật 29/11**, nộp chiều thứ Hai.
Đây là các quyết định đã chốt, không cần họp. Ai muốn đổi thì nhắn trong nhóm trước khi sửa.

## 1. Việc của mỗi người và hạn

| Ai | Việc | Hạn |
|---|---|---|
| Hải | `docs/api/README.md`, `01-auth.md`, `02-campaigns.md`, `03-interview-setup.md`, `docs/design/data-story.md` (đã chỉnh theo contract của Trung, sắp gộp vào `main`) | tối thứ Tư 25/11 |
| Trung | `04-applications.md` (xong), mock và code applications (đang làm) | đã xong phần contract |
| Huy | `05-schedule.md`, `06-assessments-results.md` (C8, C9, C10, C11), và `07-after-confirm.md` cùng Trung | **tối thứ Tư 25/11** |
| Hải | `mock/server.mjs` + 4 mode + route 01–03, rồi nền React | trưa thứ Năm 26/11 |
| Trung, Huy | route mock của mình trong `mock/routes/` | trưa thứ Năm 26/11 |
| Cả nhóm | làm screen của mình | thứ Năm chiều → thứ Bảy 28/11 |
| Cả nhóm | tích hợp, kiểm 4 mode, 3 độ rộng | tối thứ Bảy 28/11 |
| Cả nhóm | `FRONTEND.md`, `brief.md`, `AI-LOG.md`, tự chấm, build, zip | Chủ nhật 29/11 |

## 2. Quy tắc làm việc (bắt buộc)

1. **Thứ tự commit: contract → mock → code React.** Rubric kiểm bằng `git log`. Không viết code gọi một endpoint khi contract của nó chưa được commit.
2. **Mỗi file contract một commit riêng**, commit dưới tên của chính người viết (`git config user.name` và `user.email` của mình).
3. **Commit trước mỗi lần nhờ AI.** Sau khi AI sửa xong, chạy `git diff -- docs/api mock`. Thay đổi nào ở đó mà mình không yêu cầu thì từ chối.
4. **Không sửa file của người khác.** Cần đổi contract của người khác thì nhắn họ. Đổi contract sau khi đã có code gọi endpoint thì thêm một dòng vào `## Changes` của file đó (ngày, đổi gì, vì sao).
5. **Ghi `AI-LOG.md` ngay sau mỗi task**, commit cùng lúc. Mỗi người ghi dưới `### Tên mình` trong `## PA#3`. Không sửa entry PA#2.
6. **Mỗi người một nhánh** (`hai/...`, `trung`, `huy/...`). `main` chỉ nhận nhánh đã xong, gộp bằng **`git merge --no-ff`** (không dùng Squash). Trước khi gộp, tự `git fetch origin` rồi `git rebase origin/main` trên nhánh của mình.
7. Front end chỉ gọi đường dẫn `/api` tương đối; không viết dữ liệu cứng vào component; mọi màn hình dữ liệu có loading, lỗi kèm Retry và trạng thái rỗng.

## 3. Quyết định chung về API (theo `04-applications.md` của Trung, README đã chỉnh cho khớp)

- **Base path** `/api`. Header `Authorization: Bearer <token>`. Token trong mock: `token-<user id>`.
- **Vai trò:** `executive`, `applicant`, `interviewer`. Vai trò lấy từ token.
- **Một dạng lỗi duy nhất, luôn đủ 4 trường:** `{"error": {"code": "VALIDATION", "message": "...", "fields": {}, "details": {}}}`. `code` viết hoa: `VALIDATION`, `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `FORBIDDEN`, `NOT_FOUND`, `CAMPAIGN_CLOSED`, `DUPLICATE_APPLICATION`, `SCHEDULE_CONFIRMED`, `CAMPAIGN_ALREADY_OPEN`, `SLOTS_IN_USE`, `SERVER_ERROR`. `fields` chỉ có nội dung ở lỗi 400, mỗi trường một thông báo; trường trong danh sách đặt tên theo đường dẫn (`departments.0.positions.1.quota`).
- **Mã trạng thái:** 400 sai dữ liệu, 401 chưa đăng nhập hoặc token sai, 403 sai vai trò hoặc không có quyền với mục đó, 404 không có hoặc bị ẩn, 409 xung đột trạng thái.
- **Danh sách luôn là `{"items": [...]}`**, một đối tượng bọc theo tên (`{"campaign": {...}}`). Lý do: mode `empty` của mock trả `[]` bên trong.
- **Ngày giờ** ISO 8601 có múi giờ `+07:00`; ngày `YYYY-MM-DD`; giờ `HH:mm`. Tên trường camelCase, id là chuỗi.
- **Trạng thái:** chiến dịch `draft` / `open` / `closed`; hồ sơ `submitted` / `shortlisted` / `rejected`; lịch `none` / `draft` / `confirmed`; buổi phỏng vấn `proposed` / `unassigned` / `conflict` / `confirmed`; kết quả `pass` / `fail`.
- **Đường dẫn chính:** `POST /api/campaigns/:id/close` (đóng đơn), `GET/PUT /api/interview-setup`, `GET /api/interview-setup/slots`, `GET /api/me/applications`, `POST /api/applications/:id/decision`. Cả nhóm chỉ có một chiến dịch đang chạy nên đường dẫn của phần phỏng vấn và lịch không có id chiến dịch.
- **Ghi chú nội bộ (`note`) không bao giờ xuất hiện** trong câu trả lời cho applicant hay interviewer.
- **Ví dụ trong contract:** khối `http`, token viết `{{token:tênTàiKhoản}}`, `…` nghĩa là "bất kỳ"; ví dụ chạy theo thứ tự file trên mock mới khởi động.

## 4. Quyết định chung về dữ liệu (xem `docs/design/data-story.md`)

- **Một chiến dịch** `c-2026` ("SAB Recruitment 2026"): mở đơn **16/11/2026**, đóng đơn **14/12/2026 23:59**, phỏng vấn **16/12/2026** từ 09:00 đến 11:00, mỗi buổi **20 phút** (6 slot `s-0900` … `s-1040`), 3 phòng (Room A, B, C). Mọi màn hình dùng đúng các mốc này.
- **Vị trí:** `p-content` (3 chỉ tiêu), `p-comms` (2), `p-events` (5), `p-design` (2). Chỉ Content và Communications có người phỏng vấn; hồ sơ Event hay Design được shortlist sẽ Unassigned với lý do "không có người phỏng vấn phù hợp".
- **Tài khoản demo:** `exec` (Phạm Ngọc Anh), `studentA`, `studentB`, `int-content` (Trần Quốc Bảo), `int-comms` (Lê Hải Yến). Email dạng `<tên>@clubflow.test`, mật khẩu `<tên>-demo`. Bảng đầy đủ trong `docs/design/data-story.md`.
- **Hồ sơ:** mock có `A01` đến `A12`. `A01` (Content) và `A02` (Communications) của Student A, `A12` của Student B. Hồ sơ mới là `A13`. Người trong dữ liệu mẫu không được vừa là applicant vừa là interviewer.
- **Dạng đối tượng hồ sơ:** theo `04-applications.md` (`ApplicantView`, `ListItem`, `ExecView`). `interview` và `result` của Huy phải đúng dạng Trung đã viết: `interview = {id, start, end, room {id, name}, interviewer {id, name}}`, `result = {decision, publishedAt}`.

## 5. Quyết định về nghiệp vụ mà brief chưa nói

- **Đóng đơn:** `POST /api/campaigns/:id/close`, để C5 chạy khi đơn đang mở và C9 chạy khi đã đóng. Tài liệu nhóm hiện không lưu URL bài đăng hoặc câu trả lời của product owners; vì vậy đây là quyết định của nhóm, không phải quyết định được trích dẫn từ product owners. Nếu nhận được phản hồi chính thức, cập nhật hành vi và thêm dòng vào `## Changes`.
- **Chỉ một chiến dịch open:** publish chiến dịch khác khi còn một chiến dịch open trả `409 CAMPAIGN_ALREADY_OPEN`; `GET /api/campaigns/current` trả chiến dịch open, nếu không có thì chiến dịch closed mở gần nhất.
- **Sau khi bị reject:** applicant chỉ thấy `rejected` ở vòng CV, không có lịch hay kết quả.
- **Xác nhận lịch cần:** đã đóng đơn, mọi hồ sơ đã duyệt, không còn Unassigned hay Conflict. Hai buổi liền kề (09:00–09:20 và 09:20–09:40) không xung đột; cùng một ứng viên ở hai buổi chồng giờ (kể cả hai vị trí khác nhau) thì xung đột.
- **Sau khi xác nhận lịch:** chiến dịch, thiết lập phỏng vấn, hồ sơ và lịch chỉ đọc; sửa thì trả 409 `SCHEDULE_CONFIRMED`. Ví dụ cho trường hợp này nằm trong `07-after-confirm.md` (Huy viết cùng Trung).
- **Xóa vị trí đã có hồ sơ:** trả 409 `POSITION_IN_USE`.

## 6. Thư viện và công cụ

- React + Vite trong `client/`, **React Router** (`BrowserRouter`), **Bootstrap** (import qua npm, dùng lại CSS PA#2 nếu tiện), **react-hook-form** cho form có nhiều dòng. Không thêm thư viện khác khi chưa báo nhóm.
- Mock chỉ dùng module có sẵn của Node: chạy `node mock/server.mjs`, không cần `npm install`.
- Không deploy lên đâu cả; bài chấm bằng zip và `client/dist/`.

## 7. Quy tắc cho file contract của Trung và Huy

Mỗi file theo khuôn của `01`–`03`: tiêu đề; với mỗi endpoint ghi **Who**, bảng **Body** (trường, kiểu, bắt buộc, giới hạn), **Success**, bảng **Errors**, ví dụ; cuối file có `## Changes`. Các dòng 04–06 của bảng endpoint trong `README.md` là đề xuất: sửa cho đúng ngay trong commit của file mình. Mỗi endpoint phải có ít nhất một ví dụ. Chạy được theo thứ tự file trên mock mới khởi động.
