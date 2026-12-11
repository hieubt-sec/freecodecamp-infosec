import hashlib
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

_plain_lookup = None
_salted_lookup = None


def _read_lines(filename):
    with open(os.path.join(BASE_DIR, filename), encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip()]


def _load_plain():
    """hash -> password, cho danh sách 10.000 mật khẩu phổ biến."""
    global _plain_lookup
    if _plain_lookup is None:
        _plain_lookup = {
            hashlib.sha1(p.encode()).hexdigest(): p
            for p in _read_lines("top-10000-passwords.txt")
        }
    return _plain_lookup


def _load_salted():
    """hash(salt + password) và hash(password + salt) -> password."""
    global _salted_lookup
    if _salted_lookup is None:
        salts = _read_lines("known-salts.txt")
        table = {}
        for p in _read_lines("top-10000-passwords.txt"):
            for s in salts:
                table[hashlib.sha1((s + p).encode()).hexdigest()] = p
                table[hashlib.sha1((p + s).encode()).hexdigest()] = p
        _salted_lookup = table
    return _salted_lookup


def crack_sha1_hash(hash, use_salts=False):
    table = _load_salted() if use_salts else _load_plain()
    return table.get(hash, "PASSWORD NOT IN DATABASE")
