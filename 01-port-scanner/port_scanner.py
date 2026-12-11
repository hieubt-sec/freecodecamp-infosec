import socket
import ipaddress
from common_ports import ports_and_services


def get_open_ports(target, port_range, verbose=False):
    open_ports = []

    # 1. Phân biệt IP / hostname + validate
    is_ip_like = all(c.isdigit() or c == '.' for c in target)

    if is_ip_like:
        try:
            ipaddress.ip_address(target)
        except ValueError:
            return "Error: Invalid IP address"
        ip = target
        try:  # reverse DNS: IP -> hostname (nếu có)
            host = socket.gethostbyaddr(ip)[0]
        except (socket.herror, socket.gaierror, OSError):
            host = None
    else:
        try:
            ip = socket.gethostbyname(target)
        except socket.gaierror:
            return "Error: Invalid hostname"
        host = target

    # 2. Quét TCP
    for port in range(port_range[0], port_range[1] + 1):
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(0.5)
        try:
            if sock.connect_ex((ip, port)) == 0:
                open_ports.append(port)
        finally:
            sock.close()

    if not verbose:
        return open_ports

    # 3. Dạng verbose (cột port rộng 9 ký tự)
    header = f"Open ports for {host} ({ip})" if host else f"Open ports for {ip}"
    result = f"{header}\nPORT     SERVICE"
    for port in open_ports:
        result += f"\n{port:<9}{ports_and_services.get(port, 'unknown')}"
    return result