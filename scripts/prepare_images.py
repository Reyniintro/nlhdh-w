#!/usr/bin/env python3
"""
Tiền xử lý ảnh chụp màn hình đề thi thử Nguyên lý Hệ điều hành:
- Sắp xếp tăng dần theo tên file.
- Crop bỏ viền thừa của Windows Taskbar và giao diện MS Teams.
- Resize chiều rộng tối đa 1000px và chuyển sang định dạng WebP (quality=80).
- Xuất ảnh vào ./assets/questions/q_01.webp, q_02.webp, ...
- Sinh ./assets/manifest.json chứa danh sách đường dẫn tương đối.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from PIL import Image, ImageOps

SUPPORTED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}

DEFAULT_SOURCE_DIR = (
    r"D:\lbchi\Documents\Thien'sDocs\02_Year2_2026-2027\Semester-1\NLHDH\Cki - Anh thi thu"
)


def parse_args() -> argparse.Namespace:
    project_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Crop, resize, and convert exam screenshots to WebP."
    )
    parser.add_argument(
        "--src",
        type=Path,
        default=Path(DEFAULT_SOURCE_DIR),
        help="Thư mục chứa ảnh nguồn gốc.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=project_root / "assets" / "questions",
        help="Thư mục lưu ảnh WebP đầu ra.",
    )
    parser.add_argument(
        "--manifest",
        type=Path,
        default=project_root / "assets" / "manifest.json",
        help="Đường dẫn file manifest.json đầu ra.",
    )
    parser.add_argument("--crop-top", type=float, default=0.12, help="Tỉ lệ cắt mép trên (mặc định 0.12).")
    parser.add_argument("--crop-bottom", type=float, default=0.056, help="Tỉ lệ cắt mép dưới (mặc định 0.056).")
    parser.add_argument("--crop-left", type=float, default=0.22, help="Tỉ lệ cắt mép trái (mặc định 0.22).")
    parser.add_argument("--crop-right", type=float, default=0.18, help="Tỉ lệ cắt mép phải (mặc định 0.18).")
    parser.add_argument("--max-width", type=int, default=1000, help="Chiều rộng tối đa tính bằng px (mặc định 1000).")
    parser.add_argument("--quality", type=int, default=80, help="Chất lượng WebP 1-100 (mặc định 80).")
    return parser.parse_args()


def collect_source_images(src_dir: Path) -> list[Path]:
    if not src_dir.exists() or not src_dir.is_dir():
        raise FileNotFoundError(f"Không tìm thấy thư mục ảnh nguồn: {src_dir}")

    images = [
        p
        for p in src_dir.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    ]
    images.sort(key=lambda p: p.name.lower())
    return images


def process_image(
    src_path: Path,
    dest_path: Path,
    crop_top: float,
    crop_bottom: float,
    crop_left: float,
    crop_right: float,
    max_width: int,
    quality: int,
) -> tuple[int, int, int]:
    with Image.open(src_path) as raw_img:
        img = ImageOps.exif_transpose(raw_img)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")
        elif img.mode == "RGBA":
            background = Image.new("RGB", img.size, (255, 255, 255))
            background.paste(img, mask=img.split()[3])
            img = background

        w, h = img.size
        left = int(round(w * crop_left))
        top = int(round(h * crop_top))
        right = int(round(w * (1.0 - crop_right)))
        bottom = int(round(h * (1.0 - crop_bottom)))

        if left >= right or top >= bottom:
            raise ValueError(f"Thông số crop không hợp lệ cho ảnh {src_path.name}: {(left, top, right, bottom)}")

        cropped = img.crop((left, top, right, bottom))

        cw, ch = cropped.size
        if cw > max_width:
            scale = max_width / cw
            new_size = (max_width, max(1, int(round(ch * scale))))
            cropped = cropped.resize(new_size, Image.Resampling.LANCZOS)

        cropped.save(dest_path, format="WEBP", quality=quality, method=6)
        return cropped.size[0], cropped.size[1], dest_path.stat().st_size


def main() -> None:
    args = parse_args()
    project_root = Path(__file__).resolve().parent.parent

    source_images = collect_source_images(args.src)
    if not source_images:
        raise RuntimeError(f"Không có ảnh hợp lệ nào trong thư mục: {args.src}")

    args.out_dir.mkdir(parents=True, exist_ok=True)
    # Xóa ảnh cũ để tránh dư thừa khi chạy lại script
    for old_file in args.out_dir.glob("*.webp"):
        old_file.unlink()

    pad_width = max(2, len(str(len(source_images))))
    manifest_entries: list[str] = []
    total_bytes = 0

    for idx, src_path in enumerate(source_images, start=1):
        out_name = f"q_{idx:0{pad_width}d}.webp"
        dest_path = args.out_dir / out_name
        out_w, out_h, size_bytes = process_image(
            src_path=src_path,
            dest_path=dest_path,
            crop_top=args.crop_top,
            crop_bottom=args.crop_bottom,
            crop_left=args.crop_left,
            crop_right=args.crop_right,
            max_width=args.max_width,
            quality=args.quality,
        )
        total_bytes += size_bytes

        rel_path = dest_path.relative_to(project_root).as_posix()
        manifest_entries.append(f"./{rel_path}")
        print(f"[{idx:0{pad_width}d}/{len(source_images)}] {src_path.name} -> {out_name} ({out_w}x{out_h}, {size_bytes / 1024:.1f} KB)")

    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest_data = {
        "title": "Đề thi thử Nguyên lý Hệ điều hành",
        "count": len(manifest_entries),
        "images": manifest_entries,
    }
    args.manifest.write_text(
        json.dumps(manifest_data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    manifest_size = args.manifest.stat().st_size
    print("-" * 60)
    print(f"Hoàn tất! Đã xử lý {len(manifest_entries)} ảnh.")
    print(f"Tổng dung lượng ảnh: {total_bytes / 1024:.1f} KB ({total_bytes / (1024 * 1024):.2f} MB)")
    print(f"Manifest: {args.manifest} ({manifest_size} bytes)")


if __name__ == "__main__":
    main()
