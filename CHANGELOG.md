# Lịch sử phiên bản (đã hợp nhất vào V4)
- V1: game gốc (3D góc nhìn thứ nhất, bà lão AI, tủ/giường để trốn, vật phẩm, 4 mức đồ họa, FPS, chơi đơn, online co-op / chơi bà lão qua WebSocket).
- V2: sửa AI kẹt/đi vòng lặp (bỏ điểm lùi tâm ô, phát hiện kẹt + phục hồi, chống lặp tuần tra, mục tiêu không tới được → tìm kiếm); chat theo phòng; tên người chơi.
- V3: chọn độ khó Easy/Normal/Nightmare khi tạo phòng; server giữ độ khó và quyền chủ phòng; độ khó ảnh hưởng tốc độ, nghe, tầm nhìn, thời gian phản ứng, mất dấu, số chỗ trốn bị kiểm tra, thời gian trốn tối đa.
- V4: bẫy (bà lão tự đặt / người chơi bà lão bấm R), kẹt bẫy, nhấn liên tục để thoát (Space hoặc nút THOÁT), đồng đội bấm E để hỗ trợ, đồng bộ qua mạng.
- V4-complete: hợp nhất + bộ kiểm thử `npm test` (điều hướng, bẫy, tích hợp server↔shim↔game, smoke test toàn bộ script).
- V5 (đa tầng): bản đồ 3 tầng (hầm / tầng 1 / tầng 2) nối bằng 2 cầu thang 3D đi bộ được (độ cao liên tục, không dịch chuyển); 20 công tắc đèn; 2 cửa/kệ sách bí mật (tự đóng sau 10 giây, AI chỉ đi qua khi đã bị lộ); vật phẩm, bẫy, chỗ trốn, cửa, công tắc theo tầng và đồng bộ qua mạng; AI bà lão định tuyến qua cầu thang (tuần tra, truy đuổi, tìm kiếm, nghe tiếng động theo tầng); chỉ báo tầng + bản đồ nhỏ; âm môi trường riêng cho hầm và tầng 2; bộ kiểm thử `tools/v5-test.js`.
