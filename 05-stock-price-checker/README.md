# Stock Price Checker

Lấy giá chứng khoán qua proxy của freeCodeCamp, lỗi thì thử Finnhub. Like lưu theo hash IP.

Chạy `npm install` rồi `npm start`. Cần đặt `IP_HASH_SECRET` trong `.env` (bỏ dấu `#` ở dòng tương ứng trong `sample.env`); muốn dùng Finnhub thì thêm `FINNHUB_API_KEY`. Test bằng cách đặt `NODE_ENV=test` trong `.env` rồi `npm start`.

Đề bài: https://freecodecamp.org/learn/information-security/information-security-projects/stock-price-checker
