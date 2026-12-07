# Post management

Màn hình quản lý bài viết được xây dựng với Next.js App Router, TypeScript, Mantine và Mantine React Table. Dữ liệu hiện được lưu trong `data/posts.json` để phục vụ việc học và demo CRUD.

## Chạy dự án

```bash
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

Các lệnh kiểm tra:

```bash
npm run format:check
npm run lint
npx tsc --noEmit
npm run build
```

## Chức năng

- Tìm kiếm có debounce và lọc theo trạng thái/loại bài viết.
- Phân trang server-side, chọn nhiều dòng và ghim cột thao tác.
- Thêm, sửa, bật/tắt trạng thái, xóa một hoặc nhiều bài viết.
- Validate form bằng React Hook Form + Zod.
- Tự động tạo slug từ tiêu đề và xem trước ảnh thumbnail.
- Trang xem chi tiết tại `/posts/[id]`.

## API

| Method   | Endpoint                                          | Mô tả                                      |
| -------- | ------------------------------------------------- | ------------------------------------------ |
| `GET`    | `/api/posts?q=&status=&category=&page=&pageSize=` | Tìm kiếm, lọc và phân trang                |
| `POST`   | `/api/posts`                                      | Tạo bài viết                               |
| `GET`    | `/api/posts/[id]`                                 | Lấy một bài viết                           |
| `PUT`    | `/api/posts/[id]`                                 | Cập nhật bài viết                          |
| `PATCH`  | `/api/posts/[id]/status`                          | Bật/tắt trạng thái                         |
| `DELETE` | `/api/posts/[id]`                                 | Xóa một bài viết                           |
| `POST`   | `/api/posts/bulk-delete`                          | Xóa nhiều bài viết với `{ "ids": [1, 2] }` |

## Cấu trúc chính

- `src/components/posts-manager.tsx`: giao diện màn quản lý.
- `src/components/post-form.tsx`: form thêm/sửa.
- `src/hooks/use-posts.ts`: state và thao tác dữ liệu phía client.
- `src/lib/posts-client.ts`: service gọi API phía client.
- `src/lib/posts.ts`: đọc/ghi file JSON phía server.
- `src/lib/validators/post.ts`: schema validate dùng chung.
- `src/app/api/posts`: API route handlers.
