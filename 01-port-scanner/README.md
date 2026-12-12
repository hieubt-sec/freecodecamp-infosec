# Port Scanner

Quét port TCP trên IP hoặc hostname trong khoảng cho trước, có chế độ verbose in tên service.

```python
from port_scanner import get_open_ports

get_open_ports("127.0.0.1", [8000, 8000])        # [8000]
get_open_ports("scanme.nmap.org", [20, 80], True)
```

Kết quả verbose:

```text
Open ports for scanme.nmap.org (45.33.32.156)
PORT     SERVICE
22       ssh
80       http
```

Chạy `python main.py` để xem ví dụ. Test bằng `python -m unittest test_module -v`; vài test quét host thật nên cần mạng và kết quả có thể thay đổi.

Đề bài: https://www.freecodecamp.org/learn/information-security/information-security-projects/port-scanner
