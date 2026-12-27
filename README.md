# The Haunted House — V8 (cảnh quái vật bắt người 3D đồng bộ cả phòng)
Chạy cục bộ: `npm install && npm start` → http://localhost:3000   |   Kiểm thử: `npm test`

## Bản đồ
- **Tầng hầm (B):** phòng kho, phòng kỹ thuật, hành lang tối, phòng bí mật (vào bằng kệ sách), có cầu thang lên tầng 1 ở góc đông nam.
- **Tầng 1:** phòng khách, bếp, phòng ngủ, nhà vệ sinh, hành lang, kho/phòng ăn, xưởng, hầm khóa (cầu chì), cổng chính ở đầu hành lang phía đông. Cầu thang xuống hầm (trong xưởng) và lên tầng 2 (góc tây nam phòng khách).
- **Tầng 2:** 3 phòng ngủ, phòng làm việc, hành lang dài, kho, sảnh cầu thang, "ban công" (phòng góc đông nam), 1 lối tắt bí mật giữa hai phòng ngủ.
- Điều khiển: E tương tác (cửa, công tắc đèn, kệ sách bí mật, chỗ trốn, nhặt đồ, giúp gỡ bẫy), Space thoát bẫy, R ném chai (hoặc đặt bẫy nếu bạn là bà lão).
- Mục tiêu không đổi: tìm chìa khóa đồng (mở hầm khóa lấy cầu chì) và chìa khóa cổng, rồi mở cổng ra ngoài.

## Cảnh bị bắt (V8)
- Khi bà lão chạm người chơi, **chủ phòng gửi sự kiện bắt lên server**; server kiểm tra (chỉ chủ phòng, chống trùng mã) rồi phát cho **mọi máy**, nên tất cả cùng xem một cảnh: vồ → nâng lên bằng hai tay → giữ, giãy giụa → thả xuống → kết thúc (khoảng 3,9 giây).
- Quái vật: hàm dưới là khớp riêng, há và trượt ra trước, 3 lớp răng nhọn 3D, mắt trừng, lông mày cau. Nạn nhân: animation bị nâng/vùng vẫy rồi nằm bất động; thi thể ở lại 90 giây.
- Người bị bắt: camera nâng lên, rung nhẹ (có giới hạn), màn hình tối dần, âm thanh gầm riêng. Người vào giữa trận nhận trạng thái "đã bị hạ gục" từ server.
- Xem thử trong menu → **Xem nhân vật 3D** (các animation Vồ, Nâng giữ, Kết thúc, Bị nâng, Hạ gục).

## Nội thất, đồ vật và túi đồ (V7)
- Mỗi phòng có nội thất riêng (bếp: tủ lạnh, bếp, bồn rửa, quầy; phòng ăn: bàn ăn, tủ ly; phòng tắm: bồn tắm, toilet; xưởng: bàn thợ, kệ sắt; hầm: nồi hơi, máy phát điện, bảng điện, thùng, thùng phuy; phòng làm việc: giá sách, bàn, ghế sofa…), thảm và tranh riêng.
- **E**: mở/đóng ngăn kéo, tủ, rương, cửa sổ, cửa; nhặt đồ; bật/tắt đèn; trốn tủ quần áo/gầm giường. Nút E trên điện thoại tự đổi nhãn theo thứ đang nhìn.
- Đồ trong tủ/ngăn kéo/rương chỉ nhặt được khi đã mở. Rương ở phòng bí mật tầng hầm cần **chìa khóa bạc** (giấu đâu đó trong nhà).
- **Túi đồ** (phím **I** hoặc nút **Túi**): chung cho cả phòng, tối đa 6 món thường (chìa khóa và cầu chì không tính). Phím **1–9** chọn món để cầm trên tay, **X** hoặc nút **Dùng** để sử dụng, **Q** đặt xuống.
- Dùng: pin (nạp đèn pin), hộp thiếc (mở ra 2 pin), kìm (cắt bẫy cho mình hoặc đồng đội, hỏng sau 2 lần), bộ mở khóa (mở cửa hầm khóa thay cho chìa đồng — rất ồn), chai (ném đánh lạc hướng).

## Nhân vật 3D (V6)
- Bà lão và người chơi khác là mô hình 3D tự dựng bằng hình học (khoảng 55 và 43 mesh), có xương, khuôn mặt (mắt, mi, lông mày, mũi, miệng/hàm, tai), biểu cảm và animation. Không có ảnh PNG/JPG nào trong game.
- Menu chính → **Xem nhân vật 3D**: kéo để xoay nhiều góc, chọn animation và biểu cảm để kiểm tra từng nhân vật.
- Trong game bạn thấy tay và đèn pin của chính mình (góc nhìn thứ nhất); người chơi khác thấy cả thân người của bạn.
- Đồ họa Very Low/Low ẩn bớt chi tiết (ngón tay, tai, răng, tóc mai); nhân vật ở xa hơn 14 mét cũng tự ẩn chi tiết.

## Cấu trúc
- `server.js` — phát file trong `public/` + relay WebSocket `/ws` (phòng ≤ 8 người, chủ phòng, độ khó, chống spam).
- `public/index.html` — toàn bộ game (dữ liệu bản đồ nằm giữa `/*MAPDATA*/` và `/*ENDMAPDATA*/`). `public/room-shim.js` — kết nối WebSocket. `public/config.js` — địa chỉ server khi tách front-end.
- `tools/` — kiểm thử: `nav-test` (điều hướng AI), `trap-test` (bẫy), `v5-test` (bản đồ, cầu thang, AI qua tầng), `integration-test` (server↔shim↔game, nhiều người chơi ảo), `v6-test` (nhân vật 3D, xương, animation, khuôn mặt, avatar multiplayer), `v7-item-model-test` (mô hình vật phẩm/nội thất, vị trí trên sàn/bàn/tủ/tay, draw call), `v7-fix-test` (máy trạng thái tủ, nhấn lặp, nhặt xuyên tủ, hitbox nội thất, lối chui 2 chiều, đa người chơi phân xử), `v8-capture-test` (cảnh bắt: hàm/răng, các pha, camera, đồng bộ 2/4/8 người, vào giữa trận, mất kết nối), `v7-test` (tủ/ngăn kéo/cửa sổ, trốn, túi đồ, dụng cụ, âm thanh-AI, va chạm, đa người chơi), `env.js` (môi trường chạy nguyên game trong Node), `smoke-test` (chạy nguyên script game).

## Cập nhật GitHub + Render
1. Giải nén zip. Trong repo GitHub hiện có, **Add file → Upload files**, kéo toàn bộ nội dung thư mục `haunted-house` (gồm `server.js`, `package.json`, `public/`, `tools/`, README) vào, đặt tên commit và bấm Commit.
2. Render tự deploy lại khi có commit (Build: `npm install`, Start: `npm start`). Nếu không, vào dịch vụ → Manual Deploy → Deploy latest commit.
3. Mở link Render, tạo phòng và thử bằng 2 thiết bị. Lần mở đầu có thể chờ ~30 giây nếu gói miễn phí đang ngủ.
4. GitHub Pages (tùy chọn): chép `public/*` vào `docs/`, sửa `window.HH_WS` trong `config.js` thành `wss://TÊN-APP.onrender.com/ws`, và đặt biến môi trường `ALLOWED_ORIGINS` trên Render.

## Lỗi thường gặp
- "Online không khả dụng": đang mở file HTML tải về. Hãy mở bằng link web.
- "(mất kết nối)" trong chat: server Render đang ngủ hoặc mạng rớt; chờ rồi thử lại.
- Không vào được phòng: sai mã (4 ký tự chữ thường/số) hoặc chủ phòng chưa tạo phòng.
- Game giật trên điện thoại: vào Cài đặt, chọn đồ họa Very Low/Low và giới hạn 30 FPS. Game chỉ vẽ tầng hiện tại và các tầng liền kề.
- Sau khi deploy, mọi người nên tải lại trang để dùng cùng một phiên bản.
