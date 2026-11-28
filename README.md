# Todo App — Quản Lý Công Việc

Ứng dụng web quản lý công việc đơn giản gồm đủ **Frontend + Backend + Database (PostgreSQL)**:
- Xem danh sách công việc và lọc theo trạng thái (`Tất cả`, `Chưa xong`, `Đã xong`).
- Thêm công việc mới.
- Đánh dấu hoàn thành / chưa hoàn thành.
- Xóa công việc.

## Cấu trúc thư mục
```text
todo-app/
├── backend/
│   ├── package.json
│   ├── server.js
│   ├── .env.example
│   └── .env           # Không đẩy lên Git
├── frontend/
│   └── index.html
├── .gitignore
└── README.md
```

## Chạy thử trên máy tính
```bash
cd backend
npm install
npm start
```
Sau đó mở `frontend/index.html` bằng trình duyệt (hoặc Live Server trong VS Code).
- Nếu chưa điền `DATABASE_URL` vào `backend/.env`, backend sẽ tự chạy chế độ lưu tạm trên RAM để test nhanh.
- Khi có chuỗi kết nối PostgreSQL từ **Neon**, điền `DATABASE_URL=...` vào `backend/.env` để lưu dữ liệu lâu dài.
