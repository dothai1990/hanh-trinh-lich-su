# Hành Trình Lịch Sử

Một "phim hoạt hình tương tác" chạy ngay trên máy tính (và máy tính bảng của gia đình), kể cho bé nghe lịch sử từ **Vụ Nổ Lớn** đến ngày hôm nay.
Mỗi lần bé bấm chuột (hoặc chạm màn hình), một cảnh nhỏ được diễn ra: hình ảnh chuyển động, giọng kể tiếng Việt và phụ đề.
Không cần Internet khi xem.

## Cách mở (máy tính và máy tính bảng dùng chung một lối: `play.bat`)

1. Bấm đúp vào **`play.bat`** (cần có Python 3 trên máy).
2. Trình duyệt tự mở trang `http://127.0.0.1:8735/`. Một cửa sổ đen (máy chủ) hiện ra: **để nó mở trong khi xem**, đóng cửa sổ đó là tắt.
   Cửa sổ này cũng in sẵn hai địa chỉ cho máy tính bảng (IPv4 và IPv6).
3. Bấm nút **Bắt đầu** ở trang chủ (bước này cần thiết để trình duyệt cho phép phát tiếng).

Mở `play.bat` lần nữa thì máy chủ cũ của chính dự án này được đóng trước rồi mới mở máy chủ mới, nên không lo bị "kẹt".
Nên dùng Microsoft Edge hoặc Chrome. Không mở thẳng `index.html` bằng cách bấm đúp, vì trình duyệt sẽ chặn.

## Cách mở trên máy tính bảng (qua Wi-Fi nhà)

Máy tính là nơi "chạy", máy tính bảng chỉ mở trang web do máy tính phát ra. Dùng được với iPad (Safari) và máy tính bảng Android (Chrome). Không cần chạy file nào khác ngoài `play.bat`.

1. Máy tính và máy tính bảng phải **cùng một Wi-Fi của nhà mình**. Trên máy tính, nên để mạng ở chế độ **Riêng tư (Private)**, không phải "Public".
2. Bấm đúp **`play.bat`**. Lần đầu tiên, Windows hiện bảng hỏi có cho Python đi qua tường lửa không:
   **chỉ tick "Private networks" (mạng riêng)**, bỏ tick "Public networks", rồi bấm Allow.
3. Trên trang chủ ở máy tính, bấm **"📱 Mở trên máy tính bảng"**: hiện **hai mã QR** cạnh nhau, **"Mạng LAN (IPv4)"** và **"IPv6"**, mỗi mã có đường link ghi ngay bên dưới
   (dạng `http://192.168.x.y:8735/` và `http://[2001:...]:8735/`).
4. Trên máy tính bảng: mở **Máy ảnh (Camera)**, hướng vào **mã IPv4 trước**, chạm vào đường link hiện ra. Không mở được thì thử mã **IPv6**. Hoặc gõ tay đường link vào trình duyệt.
5. Muốn mở như một ứng dụng toàn màn hình: trong trình duyệt của máy tính bảng chọn **"Thêm vào Màn hình chính" (Add to Home Screen)**.
   iPad: nút Chia sẻ → "Thêm vào Màn hình chính". Android Chrome: menu ⋮ → "Thêm vào màn hình chính" / "Cài đặt ứng dụng".
   Lần sau chỉ cần chạm biểu tượng (máy tính vẫn phải đang chạy `play.bat`).

Lưu ý quan trọng:
- **Chỉ dùng ở Wi-Fi gia đình.** Máy chạy `play.bat` mở cổng cho cả mạng, nên đừng chạy khi máy tính đang ở mạng công ty hoặc quán cà phê.
  Không có mật khẩu/chìa khóa (cho đơn giản): ai cùng Wi-Fi biết địa chỉ đều mở được, nhưng chỉ lấy được các tệp của ứng dụng (không lấy được tài liệu, mã nguồn hay thư mục khác).
- Muốn tắt: **đóng cửa sổ đen**. Máy tính bảng không mở được nữa cho tới lần chạy sau.
- Máy tính bảng phải **cùng Wi-Fi** với máy tính (không dùng mạng khách/guest, không dùng 4G). Máy tính cắm dây mạng công ty (như `10.50.x.x`) mà tablet ở Wi-Fi nhà thì **không thấy nhau**: hãy chạy ở nhà, trên Wi-Fi nhà.
- Ô IPv6 ghi **"Máy chưa có IPv6 dùng được"** nghĩa là nhà/modem chưa cấp địa chỉ IPv6 cho máy tính: cứ dùng mã IPv4. Địa chỉ IPv6 có thể đổi sau vài ngày: mở lại `play.bat` để lấy mã mới.
- Nếu máy tính bảng không mở được dù cùng Wi-Fi: gần như luôn là tường lửa. Windows Security → Firewall & network protection → Allow an app through firewall → `python.exe` → tick **Private**.
- Máy tính ở mạng công ty thường chặn kết nối vào, nên không mở được từ máy tính bảng ở đó. Điều này bình thường.

### Chất lượng hình

Ở trang chủ, nút **"🎞️ Chất lượng hình"** đổi vòng tròn giữa ba mức:
- **Tự động** (mặc định): máy chạy chậm thì tự giảm một bậc (ít hạt bụi sao hơn, bỏ nhiễu hạt phim, ảnh nhẹ hơn) và nhớ lại cho lần sau. Không tự tăng lại để khỏi giật lên giật xuống.
- **Cao**: đẹp nhất, dành cho máy tính mạnh.
- **Tiết kiệm**: nhẹ nhất, dành cho máy tính bảng yếu. Cảnh vẫn giống hệt, chỉ ít hạt hơn và không có nhiễu hạt.

Trên máy tính bảng nên giữ **Tự động**; nếu vẫn giật thì chọn **Tiết kiệm**. Có nút **⛶** để xem toàn màn hình. Nếu máy đang để dọc, sẽ hiện gợi ý "Xoay ngang máy để xem to hơn" (không bắt buộc).

## Cách xem

- Chọn một chương trên dải thời gian, rồi chọn một "chương nhỏ" (cảnh). Dải thời gian có mũi tên ◀ ▶, lăn chuột hoặc vuốt ngang để xem hết các chương.
- Khi thấy **vòng tròn nhấp nháy** và dòng gợi ý, hãy **bấm vào bất cứ đâu** trên màn hình để chạy nhịp kể tiếp theo.
- Phải đợi hình và giọng kể xong thì mới sang nhịp mới (bấm khi đang chạy sẽ không có tác dụng; muốn nhanh hãy bấm **Tiếp ▶**).
- Khi thấy vòng tròn 🔍 nhấp nháy thì bé có thể bấm vào đó để "khám phá thêm" (xem mục bên dưới).
- Xem hết một cảnh sẽ được ⭐, tiến độ được nhớ lại trong trình duyệt (mỗi máy nhớ riêng; máy tính bảng và máy tính không chia sẻ tiến độ cho nhau).

| Nút / phím | Việc làm |
|---|---|
| Bấm chuột / chạm màn hình, `Space`, `Enter`, `→` | Nhịp tiếp theo |
| `←` hoặc nút **◀** | Nhịp trước |
| `R` hoặc nút **⟲** | Xem lại nhịp này |
| `M` hoặc nút **🔊 / 🔇** | Bật / tắt tiếng |
| Nút **CC** | Bật / tắt phụ đề |
| Nút **Tự chạy** | Tự sang nhịp sau, không cần bấm |
| Nút **⛶** | Toàn màn hình (nếu trình duyệt cho phép) |
| `Esc` hoặc nút **←** | Quay về chương (trong cảnh khám phá: quay lại cảnh chính) |

## 🔍 Khám phá thêm và 📖 Sổ sưu tập

Chương 1 (Vũ trụ ra đời) và chương 5 (Thời khủng long) có thêm hai thứ dành cho bé tò mò. Chương 2 đến 4, 6, 7, 9, 10 và 11 chưa có (sẽ làm sau, khi gia đình đồng ý).

### 🔍 Khám phá thêm (cảnh đào sâu)

Mỗi cảnh của chương 1 và 5 có **3 cảnh "Khám phá thêm"** ngắn (2 đến 3 nhịp, mỗi nhịp khoảng nửa phút), ví dụ "Brachiosaurus cao bằng tòa nhà 4 tầng" hay "Lịch vũ trụ: cả lịch sử trong một năm". Tổng cộng 33 cảnh. Bé có thể bỏ qua hoặc vào xem tùy thích.

Bé vào bằng ba đường:
1. **Vòng tròn xanh nhấp nháy có biểu tượng 🔍** hiện ngay trên một vật trong cảnh, lúc cảnh đang chờ bé bấm tiếp. Bấm **vào vòng tròn** thì mở cảnh khám phá; bấm **chỗ khác** thì câu chuyện chính vẫn đi tiếp như thường. Vòng tròn không hiện khi cảnh đang chạy.
2. **Thẻ "🔍 Khám phá thêm"** trên màn hình cuối cảnh (sau nhịp cuối).
3. **Các nút nhỏ dưới mỗi cảnh** ở trang chương (có dấu ✓ khi bé đã xem).

Xem xong một cảnh khám phá, bé bấm **"← Quay lại"** (hoặc phím `Esc`, hoặc dòng chữ ở thanh trên cùng, ví dụ "Kỷ Jura › Brachiosaurus") để về đúng chỗ cũ trong câu chuyện chính, ngay sau nhịp mình vừa xem, chờ bấm tiếp. Mỗi cảnh khám phá chỉ có một câu "Em có biết không?".

**Lau màn hình để lộ ra.** Có 6 nhịp bắt đầu bằng một lớp phủ (cát, bụi, sương, tro) che kín hình, ví dụ "Đào cát tìm xương nào!" hay "Lau kính cho sạch nào!". Bé **di chuột (hoặc lấy ngón tay xoa) lên màn hình** như đang lau, lớp phủ sẽ mờ đi. Khi lau được khoảng 60 % thì lớp phủ tan hẳn rồi hình và giọng kể mới bắt đầu. Bé không muốn lau? Bấm **Tiếp ▶**, hoặc cứ đợi 25 giây là nó tự tan. Xoa màn hình không làm câu chuyện nhảy sang nhịp khác.

### 📖 Sổ sưu tập (thẻ)

Ở trang chủ có nút **"📖 Sổ sưu tập (n/30)"**. Có 30 thẻ: các loài khủng long, bò sát biển và bay, và những "thẻ ý tưởng" của vũ trụ (Vụ Nổ Lớn, ngôi sao đầu tiên, kính viễn vọng James Webb...). Bé **nhận thẻ tự động** khi xem xong đúng nhịp có thẻ đó (một vài thẻ chỉ có trong cảnh "Khám phá thêm"). Lúc đó hiện thông báo "✨ Em nhận được thẻ mới: ..." kèm tiếng chuông nhỏ; bấm vào thông báo để mở thẻ.

- Trong sổ, thẻ **đã có** hiện đủ màu; thẻ **chưa có** là bóng đen có dấu "?" và gợi ý "Tìm ở: Kỷ Jura".
- Bấm một thẻ để xem to: hình, tên và biệt danh, thời kỳ, nơi sống, ăn gì, **hình so sánh kích thước với bé** (bé cao 1,2 m; thẻ dài hơn 6 m thì có thêm chiếc xe buýt), 3 điều thú vị, nút **🔊** để nghe đọc, nút **"🎬 Xem cảnh"** để về cảnh có thẻ đó. Vuốt ngang (hoặc phím mũi tên) để sang thẻ khác.
- Thẻ nào được nhận thì **nhớ trong trình duyệt của máy đó** (như ⭐): máy tính và máy tính bảng không chia sẻ cho nhau. Nếu xóa dữ liệu trình duyệt thì sổ về trống.

## Hiện có những chương nào?

| Chương | Nội dung | Trạng thái |
|---|---|---|
| 1. Vũ trụ ra đời | Vụ nổ lớn · Hạt và nguyên tử đầu tiên · Ngôi sao đầu tiên · Thiên hà · Bụi sao làm nên chúng ta (5 cảnh) | Có thể xem |
| 2. Mặt Trời & Trái Đất | Mặt Trời ra đời · Các hành tinh ra đời · Va chạm tạo Mặt Trăng · Trái Đất lửa · Mưa thành đại dương (5 cảnh) | Có thể xem |
| 3. Sự sống đầu tiên | Miệng phun dưới đáy biển · Vi khuẩn lam tạo ra oxy · Trái Đất quả cầu tuyết · Sinh vật đa bào · Bùng nổ kỷ Cambri (5 cảnh) | Có thể xem |
| 4. Lên đất liền | Cá có hàm · Cá bò lên bờ · Rừng than đá · Đại tuyệt chủng kỷ Permi (4 cảnh) | Có thể xem |
| 5. Thời khủng long | Những con khủng long đầu tiên · Người khổng lồ kỷ Jura · Bầu trời và biển cả · Bạo chúa T-rex · Khủng long hóa thành chim · Thiên thạch và cuộc đại tuyệt chủng (6 cảnh) | Có thể xem |
| 6. Thú có vú lên ngôi | Sau thảm họa · Cá voi trở về biển · Kỷ băng hà và voi ma mút (3 cảnh) | Có thể xem |
| 7. Tổ tiên loài người | Lucy đứng thẳng · Công cụ đá · Chinh phục lửa · Homo sapiens và tranh hang động · Rời châu Phi (5 cảnh, 3D) | Có thể xem |
| 8. Văn minh cổ đại | Nông nghiệp · Chữ viết Lưỡng Hà · Kim tự tháp Ai Cập · Hy Lạp – La Mã · Vạn Lý Trường Thành (5 cảnh, 3D, người mô hình A + B) | Có thể xem |
| 9. Việt Nam dựng nước & giữ nước | Văn Lang – trống đồng Đông Sơn · Hai Bà Trưng · Bạch Đằng 938 · Sông Như Nguyệt 1077 · Ba lần thắng Nguyên Mông · Đống Đa – Tết Kỷ Dậu (6 cảnh, 3D, người mô hình A + B) | Có thể xem |
| 10. Thế giới trung – cận đại | Con đường tơ lụa · Lâu đài và hiệp sĩ · Vượt đại dương · Máy hơi nước · Điện (5 cảnh) | Có thể xem |
| 11. Thế giới hiện đại | Máy bay · Hai cuộc thế chiến · Lên Mặt Trăng · Máy tính & Internet (4 cảnh) | Có thể xem |

Tổng cộng 53 cảnh chính, 271 nhịp kể; thêm 33 cảnh "Khám phá thêm" (93 nhịp) và 29 thẻ cho chương 1 và 5. Nội dung viết cho một em nhỏ (so sánh với những thứ bé biết: xe ô tô, chim bồ câu, móng tay). Cảnh có kịch tính nhưng không đáng sợ, không có máu me.
Chỗ nào khoa học chưa chắc chắn (Mặt Trăng ra đời thế nào, sự sống bắt đầu ra sao) thì lời kể nói rõ "các nhà khoa học cho rằng…".

Chương 6, 10 và 11 vừa làm xong (ngày 13/10/2026): chưa ai nghe thử giọng đọc các tên và từ khó (ví dụ tên các loài cá voi cổ và những tên nước ngoài mới), chưa thử trên máy tính bảng thật. Mỗi nhịp kể của ba chương này dài hơn (khoảng 21 giây). Cảnh "Hai cuộc thế chiến" được kể nhẹ nhàng, không có hình ảnh đánh nhau; nếu bố mẹ thấy chưa hợp với bé, hãy báo để sửa.
**Chương 6, 7, 9, 10 và 11 được dựng bằng đồ họa 3D (three.js)**, chạy ngay trong trình duyệt, vẫn không cần Internet; chương 1 đến 5 vẫn là hình vẽ 2D. Chương 7 (Tổ tiên loài người) mới làm xong ngày 16/10/2026; chương 6, 10, 11 làm lại bằng 3D nhưng giữ nguyên lời kể. Cảnh 3D cần máy hỗ trợ WebGL (hầu hết trình duyệt hiện nay đều có); nếu không có, cảnh hiện một khung báo nhẹ nhàng, lời kể vẫn chạy. Chưa ai thử các cảnh 3D trên máy tính bảng thật: nếu thấy giật, hãy chọn "Tiết kiệm" ở "Chất lượng hình" và báo lại. Chương 8 và cả sáu cảnh của chương 9 đã làm xong (16-26/10/2026, đã qua một vòng rà soát và sửa lỗi); người trong cảnh là mô hình 3D tròn trịa (nhân vật CC0 và người dựng bằng mã), chương 6, 7, 10, 11 sẽ đổi theo sau; cảnh cuối chương 11 có nhắc nhẹ đến "chương tiếp theo".

Chương 2 đến 4 làm trước đó: chưa ai nghe thử giọng đọc các tên khó (ví dụ "Đan-kli-ô-xtê-ớt" cho Dunkleosteus, "Tíc-ta-a-lích" cho Tiktaalik) và chưa thử trên máy tính bảng thật. Nếu nghe thấy đọc sai, hay thấy hình giật, hãy ghi lại để sửa.

## Nguồn ảnh và giọng đọc

Vũ trụ, ánh sáng, phong cảnh được vẽ bằng mã. Hình các loài sinh vật, hóa thạch, hành tinh và ảnh thật của NASA/ESA/NOAA là ảnh miễn phí
(Public Domain, CC0, CC BY, CC BY-SA) lấy từ Wikimedia Commons, đã cắt nền. Giọng kể là giọng nói tổng hợp `vi-VN-HoaiMyNeural` (Microsoft Edge TTS), tạo sẵn thành tệp mp3, hiệu ứng âm thanh tạo bằng mã.
Danh sách đầy đủ tác giả và giấy phép xem ngay trong ứng dụng: trang chủ, liên kết **Nguồn ảnh & âm thanh** (dữ liệu ở `assets/credits.json`).

## Hỏi nhanh

**Không có tiếng?**
Hãy bấm nút **Bắt đầu** ở trang chủ ít nhất một lần (trình duyệt chỉ cho phát tiếng sau khi người dùng bấm). Trên máy tính bảng, lần chạm đầu tiên sẽ mở khóa tiếng; nếu vẫn im, kiểm tra công tắc/nút giảm âm lượng của máy và chế độ im lặng của iPad. Kiểm tra biểu tượng loa không bị gạch (🔇), phím `M` bật tắt tiếng. Nếu mở thẳng cảnh bằng đường dẫn, hãy quay về trang chủ rồi bấm Bắt đầu.

**Màn hình trống / đen / báo lỗi?**
1. Cửa sổ đen của `play.bat` còn mở không? Nếu đã đóng thì chạy lại.
2. Nhấn `Ctrl+F5` để tải lại trang.
3. Có báo "Không tìm thấy Python" thì cài Python 3 từ python.org (nhớ tick "Add Python to PATH").
4. Không mở bằng cách bấm đúp `index.html`.

**Máy tính bảng không vào được?**
1. Cả hai máy cùng Wi-Fi nhà chưa? (Wi-Fi khách hoặc dữ liệu di động sẽ không được.)
2. Cửa sổ đen của `play.bat` còn mở không? Bảng QR trên máy tính có hiện đủ địa chỉ không? Nếu chưa, đóng cửa sổ đen và mở lại `play.bat`.
3. Windows có hỏi tường lửa mà bấm Hủy/chỉ tick Public không? Mở `play.bat` lại; nếu không còn hỏi, xem [docs/OPERATIONS.md](docs/OPERATIONS.md) mục "Tablet / LAN troubleshooting".
4. Quét lại mã QR mới nhất (mỗi lần chạy lại địa chỉ máy tính có thể đổi).

**Hình giật?** Đóng bớt tab khác. Trên máy tính bảng, đặt "Chất lượng hình" là **Tiết kiệm**. Trên máy yếu có thể thu nhỏ cửa sổ.

**Cảnh khám phá, thẻ hay giọng đọc mới có gì sai?** Chương 1 và 5 phần mới này chưa ai nghe thử bằng tai và chưa thử trên máy tính bảng thật (chỉ thử cảm ứng giả lập). Nếu nghe đọc sai tên khó, thấy chữ che mất hình, hoặc lau màn hình không mượt, hãy ghi lại để sửa.

**Muốn xem thêm chi tiết kỹ thuật?** Xem [docs/OPERATIONS.md](docs/OPERATIONS.md) (vận hành), [docs/MAINTAINERS.md](docs/MAINTAINERS.md) (bảo trì), [docs/decisions/ADR-0004-lan-tablet.md](docs/decisions/ADR-0004-lan-tablet.md) (vì sao chế độ máy tính bảng an toàn) và [docs/HANDOFF.md](docs/HANDOFF.md) (đang làm đến đâu).
