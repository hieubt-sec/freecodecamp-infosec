# freeCodeCamp – Information Security Certification

Lời giải cho 5 project cuối khóa của chứng chỉ **Information Security** trên freeCodeCamp.

## Danh sách project

| # | Project | Thư mục |
|---|---------|---------|
| 1 | Port Scanner | [`01-port-scanner/`](01-port-scanner/) |
| 2 | SHA-1 Password Cracker | [`02-sha1-password-cracker/`](02-sha1-password-cracker/) |
| 3 | Secure Real Time Multiplayer Game | [`03-secure-multiplayer-game/`](03-secure-multiplayer-game/) |
| 4 | Anonymous Message Board | [`04-anonymous-message-board/`](04-anonymous-message-board/) |
| 5 | Stock Price Checker | `05-stock-price-checker/` |

## Project 1 – Port Scanner

Quét cổng TCP trên một IP/hostname trong phạm vi cho trước.

```python
from port_scanner import get_open_ports

get_open_ports("127.0.0.1", [8000, 8000])        # [8000]
get_open_ports("scanme.nmap.org", [20, 80], True)
```

```text
Open ports for scanme.nmap.org (45.33.32.156)
PORT     SERVICE
22       ssh
80       http
```

Chạy test:

```bash
cd 01-port-scanner
python -m unittest test_module -v
```

> Lưu ý: một số test quét host thật (`scanme.nmap.org`, `209.216.230.240`), cần mạng cho phép outbound tới các đích này.

## Giấy phép

MIT
