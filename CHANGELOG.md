# Lịch sử phiên bản (đã hợp nhất vào V4)
- V1: game gốc (3D góc nhìn thứ nhất, bà lão AI, tủ/giường để trốn, vật phẩm, 4 mức đồ họa, FPS, chơi đơn, online co-op / chơi bà lão qua WebSocket).
- V2: sửa AI kẹt/đi vòng lặp (bỏ điểm lùi tâm ô, phát hiện kẹt + phục hồi, chống lặp tuần tra, mục tiêu không tới được → tìm kiếm); chat theo phòng; tên người chơi.
- V3: chọn độ khó Easy/Normal/Nightmare khi tạo phòng; server giữ độ khó và quyền chủ phòng; độ khó ảnh hưởng tốc độ, nghe, tầm nhìn, thời gian phản ứng, mất dấu, số chỗ trốn bị kiểm tra, thời gian trốn tối đa.
- V4: bẫy (bà lão tự đặt / người chơi bà lão bấm R), kẹt bẫy, nhấn liên tục để thoát (Space hoặc nút THOÁT), đồng đội bấm E để hỗ trợ, đồng bộ qua mạng.
- V4-complete: hợp nhất + bộ kiểm thử `npm test` (điều hướng, bẫy, tích hợp server↔shim↔game, smoke test toàn bộ script).
