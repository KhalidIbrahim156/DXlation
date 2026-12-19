"""Generate the PWA's book icons using only the Python standard library."""
import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "public"
SEGMENTS = [(32,20,21,16),(21,16,10,17),(10,17,10,47),(10,47,21,46),
            (21,46,32,50),(32,50,43,46),(43,46,54,47),(54,47,54,17),
            (54,17,43,16),(43,16,32,20),(32,20,32,50)]

def distance(x, y, segment):
    a, b, c, d = segment
    t = max(0, min(1, ((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)))
    return math.hypot(x-a-t*(c-a), y-b-t*(d-b))

def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind+data) & 0xffffffff)

for size in (192, 512):
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            px, py = (x+.5)*64/size, (y+.5)*64/size
            alpha = max(0, min(1, (1.5-min(distance(px, py, s) for s in SEGMENTS))*size/64+.5))
            rows.extend(round(bg*(1-alpha)+fg*alpha) for bg, fg in zip((32,60,49),(240,211,147)))
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB",size,size,8,2,0,0,0))
    png += chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    (ROOT / f"icon-{size}.png").write_bytes(png)
