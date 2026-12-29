#!/usr/bin/env python3
"""Generates crisp obsidian & volt-amber geometric PNG icons for FORJA PWA without extra deps."""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "public"


def write_png(path: Path, size: int) -> None:
    bg = (11, 12, 15, 255)      # #0B0C0F
    card = (19, 21, 26, 255)    # #13151A
    border = (39, 43, 54, 255)  # #272B36
    amber = (245, 166, 35, 255) # #F5A623
    white = (243, 244, 246, 255)

    def in_rounded_rect(x: float, y: float, x0: float, y0: float, x1: float, y1: float, r: float) -> bool:
        if x < x0 or x > x1 or y < y0 or y > y1:
            return False
        cx = min(max(x, x0 + r), x1 - r)
        cy = min(max(y, y0 + r), y1 - r)
        return (x - cx) ** 2 + (y - cy) ** 2 <= r ** 2

    rows = []
    for y in range(size):
        row = bytearray([0])  # filter type 0
        ny = (y + 0.5) / size
        for x in range(size):
            nx = (x + 0.5) / size
            color = bg

            # Subtle inner card frame
            if in_rounded_rect(nx, ny, 0.08, 0.08, 0.92, 0.92, 0.20):
                color = border
            if in_rounded_rect(nx, ny, 0.095, 0.095, 0.905, 0.905, 0.185):
                color = card

            # Barbell shaft (horizontal)
            if in_rounded_rect(nx, ny, 0.18, 0.468, 0.82, 0.532, 0.015):
                color = white

            # Outer plates (amber)
            if in_rounded_rect(nx, ny, 0.20, 0.34, 0.265, 0.66, 0.025):
                color = amber
            if in_rounded_rect(nx, ny, 0.735, 0.34, 0.80, 0.66, 0.025):
                color = amber

            # Inner large plates (amber)
            if in_rounded_rect(nx, ny, 0.285, 0.25, 0.365, 0.75, 0.028):
                color = amber
            if in_rounded_rect(nx, ny, 0.635, 0.25, 0.715, 0.75, 0.028):
                color = amber

            # Center collar spark accent
            if in_rounded_rect(nx, ny, 0.475, 0.425, 0.525, 0.575, 0.025):
                color = amber

            row.extend(color)
        rows.append(bytes(row))

    raw = b"".join(rows)

    def chunk(ctype: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", zlib.crc32(ctype + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    write_png(OUT_DIR / "icon-192.png", 192)
    write_png(OUT_DIR / "icon-512.png", 512)
    write_png(OUT_DIR / "apple-touch-icon.png", 180)
    print("Generated icon-192.png, icon-512.png, apple-touch-icon.png")


if __name__ == "__main__":
    main()
