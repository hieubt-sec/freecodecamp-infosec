# freeCodeCamp: Information Security

Đây là bài làm 5 project cuối khóa Information Security trên freeCodeCamp. Mỗi project nằm trong một thư mục riêng.

| # | Project | Thư mục |
|---|---------|---------|
| 1 | Port Scanner | [`01-port-scanner/`](01-port-scanner/) |
| 2 | SHA-1 Password Cracker | [`02-sha1-password-cracker/`](02-sha1-password-cracker/) |
| 3 | Secure Real Time Multiplayer Game | [`03-secure-multiplayer-game/`](03-secure-multiplayer-game/) |
| 4 | Anonymous Message Board | [`04-anonymous-message-board/`](04-anonymous-message-board/) |
| 5 | Stock Price Checker | [`05-stock-price-checker/`](05-stock-price-checker/) |

## Ghi chú

- `01-port-scanner`: quét port TCP trong khoảng cho trước, có chế độ verbose in tên service. Vài test quét host thật nên cần mạng, kết quả có thể thay đổi theo host.
- `02-sha1-password-cracker`: tra hash SHA-1 trong file 10.000 mật khẩu phổ biến, xử lý cả salt đặt trước và sau mật khẩu.
- `03-secure-multiplayer-game`: game 2D dùng Socket.io, set các header bảo mật theo yêu cầu của đề.
- `04-anonymous-message-board`: API board, thread, reply; xoá bằng mật khẩu và có report. Không có `DB` thì chạy bằng MongoDB in-memory.
- `05-stock-price-checker`: lấy giá qua proxy của freeCodeCamp, fallback sang Finnhub. Like lưu theo hash IP.

## Chạy thử

Python:

```bash
cd 01-port-scanner
python main.py
```

Node:

```bash
cd 03-secure-multiplayer-game
npm install
npm start
```

Project 4 và 5 cũng chạy bằng `npm install` rồi `npm start`. Tạo file `.env` từ `sample.env` trước khi chạy. Project 5 cần thêm `IP_HASH_SECRET`, muốn dùng Finnhub thì thêm `FINNHUB_API_KEY`.

## Test

```bash
(cd 01-port-scanner && python -m unittest test_module -v)
(cd 02-sha1-password-cracker && python -m unittest test_module -v)
(cd 03-secure-multiplayer-game && npm test)
(cd 04-anonymous-message-board && npm test)
```

Project 5 chạy test bằng cách đặt `NODE_ENV=test` trong `.env` rồi `npm start`.

## Giấy phép

MIT
