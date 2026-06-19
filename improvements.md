# Kế hoạch Cải thiện Bảo mật và Chất lượng Frontend

Kế hoạch này phác thảo các cải tiến quan trọng về bảo mật, chất lượng, trải nghiệm người dùng (usability) và giao diện (design) cần thiết cho phần frontend của ứng dụng Asana Clone.

## Yêu cầu Người dùng Xem xét (User Review Required)

> [!IMPORTANT]
> **Chuyển đổi sang HTTP-Only Cookies**
> Việc lưu trữ mã xác thực (auth token) trong `localStorage` khiến nó dễ bị đánh cắp thông qua các cuộc tấn công Cross-Site Scripting (XSS). Chuyển sang sử dụng cookie `HttpOnly` và `Secure` yêu cầu phải thay đổi cả các trình xử lý phía backend (đăng nhập, đăng ký, middleware) lẫn cấu hình axios của frontend (`withCredentials: true`). Sự phối hợp này là rất quan trọng để bảo vệ phiên làm việc một cách mạnh mẽ.

## Câu hỏi Mở (Open Questions)

- Chúng ta có nên thực hiện thay đổi HTTP-only cookies ngay trong kế hoạch này không, hay nên lên lịch cho một task phối hợp riêng giữa backend/frontend?
- Giới hạn kích thước tệp tối đa được ưu tiên cho các tệp đính kèm tải lên ở frontend là bao nhiêu (trong kế hoạch này mặc định là 10MB)?

---

## Các Thay đổi Đề xuất (Proposed Changes)

### Thành phần 1: Ngăn chặn XSS & Tiêu đề Bảo mật (Security Headers)

#### [MODIFY] [board-card.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/components/board/board-card.tsx)
- Làm sạch (sanitize) mã HTML mô tả công việc được hiển thị qua `dangerouslySetInnerHTML` bằng cách sử dụng `dompurify` (sau khi kiểm tra thư viện qua `scan_dependencies`).
```tsx
import DOMPurify from 'dompurify';
// ...
dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(task.description) }}
```

#### [MODIFY] [next.config.ts](file:///home/hoangtv/dev/asana-clone/frontend/next.config.ts)
- Thêm các tiêu đề HTTP bảo mật bao gồm Content-Security-Policy (CSP) nghiêm ngặt, X-Frame-Options (DENY), X-Content-Type-Options (nosniff), Referrer-Policy, và Permissions-Policy.

---

### Thành phần 2: Quản lý Phiên làm việc & Vòng đời An toàn

#### [MODIFY] [api.ts](file:///home/hoangtv/dev/asana-clone/frontend/src/lib/api.ts)
- Cấu hình API client để truyền credentials:
```typescript
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});
```
- Loại bỏ logic phân tích token từ `localStorage` trong interceptor của request sau khi backend chuyển sang tự động thiết lập cookies.

#### [MODIFY] [authStore.ts](file:///home/hoangtv/dev/asana-clone/frontend/src/stores/authStore.ts)
- Loại bỏ `localStorage.setItem('token', ...)` và `localStorage.removeItem('token')`.
- Khi `logout()`, thực hiện tải lại toàn bộ trang (`window.location.href = '/login'`) để xóa sạch các store phía client, state context và bộ nhớ đệm (cache) của trình duyệt.

---

### Thành phần 3: Hộp thoại Xác nhận Không Chặn Luồng (Thay thế confirm())

#### [NEW] [confirm-dialog.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/components/ui/confirm-dialog.tsx)
- Triển khai component modal/hộp thoại xác nhận tùy chỉnh có thể tái sử dụng bằng `@radix-ui/react-dialog` (không gây chặn luồng xử lý chính của trình duyệt) thay vì dùng `confirm()` mặc định.

#### [MODIFY] [board-column.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/components/board/board-column.tsx)
- Thay thế hàm `confirm()` mặc định khi xóa cột bằng component hộp thoại xác nhận mới.

#### [MODIFY] [list-row.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/components/list/list-row.tsx)
- Thay thế hàm `confirm()` mặc định khi xóa công việc bằng component hộp thoại xác nhận mới.

#### [MODIFY] [projects/page.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/app/(dashboard)/admin/projects/page.tsx)
- Thay thế hàm `confirm()` mặc định khi xóa dự án bằng component hộp thoại xác nhận mới.

#### [MODIFY] [users/page.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/app/(dashboard)/admin/users/page.tsx)
- Thay thế hàm `confirm()` mặc định khi xóa người dùng bằng component hộp thoại xác nhận mới.

---

### Thành phần 4: Xác thực Dữ liệu & Giao diện Người dùng

#### [MODIFY] [task-detail-modal.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/components/task/task-detail-modal.tsx)
- Thực thi giới hạn kích thước tệp được chọn để tải lên (tối đa 10MB mỗi tệp) và hiển thị thông báo lỗi phía client (toast) nếu tệp vượt quá giới hạn.

#### [MODIFY] [register/page.tsx](file:///home/hoangtv/dev/asana-clone/frontend/src/app/(auth)/register/page.tsx)
- Tăng độ dài mật khẩu tối thiểu lên 8 ký tự (khuyến nghị 12+) và hiển thị chỉ báo độ mạnh mật khẩu đơn giản khi đăng ký.

#### [MODIFY] Đồng bộ Chế độ Tối (Dark Mode)
- Cập nhật màu nền, màu chữ và màu viền trong `board-column.tsx`, `board-card.tsx`, `add-section-button.tsx`, `list-view.tsx`, và `list-row.tsx` theo thiết kế tối đã được đề xuất trong `improvements.md`.

---

## Kế hoạch Xác minh (Verification Plan)

### Kiểm tra Bảo mật Tự động (Automated Security Check)

- **Security Scanner**: Quét tất cả các file mới được tạo để phát hiện lỗ hổng phổ biến (ví dụ: XSS, SQL injection). Nếu phát hiện lỗi, tự động sửa và lưu lại kết quả.
- **Security Audit**: Kiểm tra mã mới về các vấn đề bảo mật ở mức thiết kế (xác thực đầu vào, xử lý khóa bí mật, kiểm tra quyền truy cập). Tài liệu hóa phát hiện và khắc phục trong `walkthrough.md` bằng cách sử dụng công cụ `generate_security_audit_report`.

### Xác minh Thủ công (Manual Verification)
1. Kiểm tra tính năng chống XSS bằng cách lưu mô tả công việc chứa mã độc (ví dụ: `<img src=x onerror=alert(1)>`) và đảm bảo nó được làm sạch, hiển thị an toàn trên giao diện bảng mà không bị thực thi.
2. Kiểm tra các tiêu đề bảo mật (CSP, X-Frame-Options...) được trả về trong HTTP Response qua DevTools trình duyệt.
3. Test quy trình đăng xuất để xác nhận tất cả trạng thái lưu trữ (stores) đã được reset và trang được reload cứng về trang đăng nhập.
4. Tải lên tệp lớn hơn 10MB để xác minh giao diện ngăn chặn thành công và đưa ra cảnh báo lỗi thân thiện.
5. Kiểm tra các giao diện ở chế độ Dark Mode để đảm bảo các thành phần hiển thị hài hòa, không có hiện tượng chói mắt hay lỗi phối màu.
