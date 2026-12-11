# The Haunted House — V4 complete
Chạy cục bộ: `npm install && npm start` → http://localhost:3000   |   Kiểm thử: `npm test`

## Cấu trúc
- `server.js` — phát file trong `public/` + relay WebSocket `/ws` (phòng ≤ 8 người, chủ phòng, độ khó, chống spam).
- `public/index.html` — toàn bộ game. `public/room-shim.js` — kết nối WebSocket. `public/config.js` — địa chỉ server khi tách front-end.
- `tools/` — các bài kiểm thử.

## Cập nhật GitHub + Render
1. Giải nén zip. Trong repo GitHub hiện có, xóa nội dung cũ (hoặc để nguyên) rồi **Add file → Upload files**, kéo toàn bộ nội dung thư mục `haunted-house` (gồm `server.js`, `package.json`, `public/`, `tools/`) vào, đặt tên commit và bấm Commit.
2. Render tự deploy lại khi có commit (Build: `npm install`, Start: `npm start`). Nếu không, vào dịch vụ → Manual Deploy → Deploy latest commit.
3. Mở link Render, tạo phòng và thử bằng 2 thiết bị. Lần mở đầu có thể chờ ~30 giây nếu gói miễn phí đang ngủ.
4. GitHub Pages (tùy chọn): chép `public/*` vào thư mục `docs/`, sửa `window.HH_WS` trong `config.js` thành `wss://TÊN-APP.onrender.com/ws`, và đặt biến môi trường `ALLOWED_ORIGINS` trên Render.

## Lỗi thường gặp
- "Online không khả dụng": đang mở file HTML tải về. Hãy mở bằng link web.
- "(mất kết nối)" trong chat: server Render đang ngủ hoặc mạng rớt; chờ rồi thử lại.
- Không vào được phòng: sai mã (4 ký tự chữ thường/số) hoặc chủ phòng chưa tạo phòng.
- Sau khi deploy, mọi người nên tải lại trang để dùng cùng một phiên bản.
