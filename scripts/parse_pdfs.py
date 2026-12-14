#!/usr/bin/env python3
"""
Trích xuất ngân hàng câu hỏi trắc nghiệm sạch từ thư mục `Cki - PDF`
và xuất ra `./assets/pdf_bank.json`.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

import pymupdf

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

DEFAULT_PDF_DIR = (
    r"D:\lbchi\Documents\Thien'sDocs\02_Year2_2026-2027\Semester-1\NLHDH\Cki - PDF"
)

# Ký tự lỗi font bắt buộc loại bỏ trong Quality Gate
BAD_CHAR_RE = re.compile(r"[\u4e00-\u9fff\ufffd\ue000-\uf8ff]")

# Ký tự bullet PUA phổ biến ở đầu dòng phương án trong Word/PDF (vd: , , )
LEADING_BULLET_RE = re.compile(r"^[\s\uf0e8\uf0b7\uf0a7\uf0d8\uf0fc•►▸\-–—]+")

# Dòng rác / watermark của Studocu & Google Forms
NOISE_LINE_PATTERNS = [
    re.compile(r"^lOMoARcPSD\|\d+", re.I),
    re.compile(r"^Downloaded by ", re.I),
    re.compile(r"^Scan to open on Studocu", re.I),
    re.compile(r"^Studocu is not sponsored", re.I),
    re.compile(r"^https?://docs\.google\.com/forms", re.I),
    re.compile(r"^\d+/(?:[2-9]|\d{2,3})$"),  # Số trang kiểu 1/28, 12/28 (giữ lại 0/1 và 1/1 của Google Form)
    re.compile(r"^\d{1,2}/\d{1,2}/\d{2,4},\s*\d{1,2}:\d{2}\s*(AM|PM)$", re.I),
    re.compile(r"^NLHĐH\s*-\s*Cuối\s*kì$", re.I),
    re.compile(r"^Điểm\s*\d+/\d+", re.I),
    re.compile(r"^[-_=]{4,}$"),
]

# Từ khóa phân loại 4 cụm trọng tâm (inScope = true)
CHAPTER_KEYWORDS: list[tuple[str, bool, list[str]]] = [
    (
        "Đồng bộ hóa",
        True,
        [
            "semaphore",
            "miền găng",
            "đoạn găng",
            "vùng găng",
            "tài nguyên găng",
            "critical section",
            "peterson",
            "test-and-set",
            "test and set",
            "sleep",
            "wakeup",
            "wake up",
            "monitor",
            "deadlock",
            "bế tắc",
            "starvation",
            "triết gia",
            "khóa trong",
            "đồng bộ",
            "loại trừ lẫn nhau",
            "mutual exclusion",
            "busy waiting",
            "chờ bận",
            "luân phiên",
            "tranh đua",
            "race condition",
            "producer",
            "consumer",
            "điều độ",
            "banker",
            "nhà băng",
            "mutex",
        ],
    ),
    (
        "Quản lý bộ nhớ",
        True,
        [
            "trang",
            "page",
            "frame",
            "phân trang",
            "phân đoạn",
            "segment",
            "tlb",
            "lru",
            "fifo",
            "optimal",
            "nru",
            "second chance",
            "địa chỉ ảo",
            "địa chỉ vật lý",
            "địa chỉ vật lí",
            "địa chỉ logic",
            "phân mảnh",
            "swapping",
            "bộ nhớ ảo",
            "first-fit",
            "first fit",
            "best-fit",
            "best fit",
            "worst-fit",
            "worst fit",
            "thrashing",
            "copy-on-write",
            "cow",
            "mmu",
            "bộ nhớ chính",
            "cấp phát động",
            "phân vùng",
            "khung trang",
            "bảng trang",
            "dirty bit",
            "modified",
            "referenced",
            "bit r",
            "bit m",
            "buddy",
            "compaction",
        ],
    ),
    (
        "Vào/Ra & Đĩa",
        True,
        [
            "đĩa",
            "disk",
            "cylinder",
            "sector",
            "track",
            "head",
            "dma",
            "ngắt",
            "interrupt",
            "ssf",
            "sstf",
            "scan",
            "c-scan",
            "elevator",
            "thiết bị block",
            "thiết bị khối",
            "character",
            "thiết bị ký tự",
            "seek time",
            "recalibrate",
            "skew",
            "vào/ra",
            "vào / ra",
            "i/o",
            "driver",
            "raid",
            "spooling",
            "buffer",
            "bộ đệm",
            "bộ điều khiển",
            "controller",
            "bus",
            "daisy chain",
            "rotational",
            "trễ quay",
            "đầu từ",
            "đầu đọc",
            "cánh tay",
            "thiết bị ngoại vi",
        ],
    ),
    (
        "Hệ thống File",
        True,
        [
            "file",
            "tập tin",
            "tệp",
            "thư mục",
            "directory",
            "inode",
            "i-node",
            "fat",
            "fat32",
            "bitmap",
            "mbr",
            "partition",
            "boot",
            "boot block",
            "super block",
            "superblock",
            "unix",
            "quyền",
            "phân quyền",
            "rwx",
            "cd ",
            "magic number",
            "cấp phát liên tục",
            "cấp phát liên kết",
            "cấp phát chỉ mục",
            "defrag",
            "hard link",
            "soft link",
            "symbolic link",
            "chmod",
            "ntfs",
            "ext2",
            "ext3",
            "ext4",
            "master boot",
            "open",
            "create",
            "rename",
        ],
    ),
]

# Từ khóa riêng cho nhóm Đầu Ch2 (Tiến trình & CPU)
CH2_INTRO_KEYWORDS: list[str] = [
    "tiến trình",
    "process",
    "thread",
    "tiểu trình",
    "luồng",
    "pcb",
    "fork",
    "exec",
    "ready",
    "running",
    "blocked",
    "trạng thái",
    "lập lịch cpu",
    "điều phối",
    "sjf",
    "srtf",
    "round robin",
    "quantum",
    "priority",
    "độ ưu tiên",
    "burst",
    "gantt",
    "thời gian chờ",
    "context switch",
    "chuyển ngữ cảnh",
    "pstree",
]

ALL_SIX_CHAPTERS = (
    "Đồng bộ hóa",
    "Quản lý bộ nhớ",
    "Vào/Ra & Đĩa",
    "Hệ thống File",
    "Đầu Ch2 (Tiến trình & CPU)",
    "Ch1 & Khác",
)


def is_noise_line(text: str) -> bool:
    t = text.strip()
    if not t:
        return True
    for pat in NOISE_LINE_PATTERNS:
        if pat.match(t):
            return True
    return False


def clean_text(text: str) -> str:
    t = text.replace("\xa0", " ").replace("\u200b", "")
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in t.splitlines()]
    lines = [ln for ln in lines if ln]
    return "\n".join(lines).strip()


def normalize_for_dedup(text: str) -> str:
    t = text.lower()
    # Bỏ prefix "Câu 12:", "12.", "12/"
    t = re.sub(r"^(?:câu\s*\d+\s*[:\.\-/)]*|\d+\s*[:\.\-/)]\s*)", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def normalize_option_match(text: str) -> str:
    t = re.sub(r"\s+", " ", text.lower()).strip()
    t = re.sub(r"^[a-d][\.\)\:\-]\s*", "", t)
    return t.rstrip(".")


def has_bad_chars(text: str) -> bool:
    return bool(BAD_CHAR_RE.search(text))


def is_garbled_vietnamese(text: str) -> bool:
    """Loại bỏ văn bản lỗi dấu/tách chữ nặng từ một số trang PDF Studocu."""
    # Ví dụ: "tiề n trình", "tâ t ca ", "cu a ", "đồ ng bộ", "yều câ u"
    broken_hits = re.findall(
        r"\b(?:cu\s+a|tâ\s+t|tiề\s+n|đồ\s+ng|thề\s+|nhiề\s+u|quyề\s+n|câ\s+u|ba\s+ng|tra\s+ng|sư\s+dụng|thô\s+ng)\b",
        text.lower(),
    )
    return len(broken_hits) >= 2


def match_keyword(text: str, kw: str) -> bool:
    if len(kw) <= 4 or (kw.isascii() and " " not in kw and "/" not in kw and "-" not in kw):
        return bool(re.search(rf"(?<![a-z0-9_]){re.escape(kw)}(?![a-z0-9_])", text))
    return kw in text


def classify_chapter(question: str, options: dict[str, str]) -> tuple[str, bool]:
    combined = (question + " " + " ".join(options.values())).lower()

    # Ưu tiên câu đặc thù System call / chế độ user-kernel (Ch1) khi không dính từ khóa Ch4-6/Ch2-CPU
    if (
        re.search(r"\b(system\s*call|system\s*service|chế\s*độ\s*user|lệnh\s*trap|monolithic|microkernel)\b", combined)
        and not re.search(r"\b(đĩa|disk|cylinder|sector|track|trang|page|frame|file|tập tin|tệp|semaphore|deadlock|critical|sjf|srtf|round\s*robin|quantum|pcb|fork|thread)\b", combined)
    ):
        return ("Ch1 & Khác", False)

    # Ưu tiên câu đặc thù Lập lịch CPU / PCB / Fork / Thread (Đầu Ch2) khi không có từ khóa chuyên sâu Ch4-6/Đồng bộ
    if (
        re.search(r"\b(sjf|srtf|round\s*robin|priority\s*scheduling|cpu\s*burst|quantum|pcb|fork|exec|context\s*switch|chuyển\s*ngữ\s*cảnh|pstree|gantt|tiểu\s*trình|thread|luồng)\b", combined)
        and not re.search(r"\b(đĩa|disk|cylinder|sector|track|trang|page|frame|file|tập tin|tệp|semaphore|deadlock|critical|miền\s*găng|đoạn\s*găng|vùng\s*găng|mutex|peterson|banker)\b", combined)
    ):
        return ("Đầu Ch2 (Tiến trình & CPU)", False)

    scores: dict[str, int] = {}
    in_scope_map: dict[str, bool] = {}

    for chapter, in_scope, keywords in CHAPTER_KEYWORDS:
        in_scope_map[chapter] = in_scope
        score = 0
        for kw in keywords:
            if match_keyword(combined, kw):
                score += 2 if " " in kw else 1
        if score > 0:
            scores[chapter] = score

    if scores:
        best_chapter = max(scores.items(), key=lambda kv: kv[1])[0]
        return (best_chapter, in_scope_map[best_chapter])

    # Nếu không thuộc 4 cụm trọng tâm -> kiểm tra Đầu Ch2 (Tiến trình & CPU)
    ch2_score = sum(
        2 if " " in kw else 1
        for kw in CH2_INTRO_KEYWORDS
        if match_keyword(combined, kw)
    )
    if ch2_score > 0:
        return ("Đầu Ch2 (Tiến trình & CPU)", False)

    return ("Ch1 & Khác", False)


def validate_and_build(
    question: str,
    options: dict[str, str],
    correct: list[str],
    source_name: str,
    allow_all_four: bool = False,
) -> dict[str, Any] | None:
    q_clean = clean_text(question)
    # Bỏ prefix số thứ tự đầu câu
    q_clean = re.sub(r"^(?:Câu\s*\d+\s*[:\.\-/)]\s*|\d+\s*[\.\-/)]\s*)", "", q_clean, flags=re.I).strip()

    if len(q_clean) < 15 or len(q_clean) > 600:
        return None
    if re.match(r"^[e-hE-H][\.\)]\s+", q_clean):
        return None
    if has_bad_chars(q_clean) or is_garbled_vietnamese(q_clean):
        return None

    # Kiểm tra đủ 4 phương án A, B, C, D
    clean_opts: dict[str, str] = {}
    for letter in ("A", "B", "C", "D"):
        raw_val = options.get(letter, "")
        val = clean_text(raw_val)
        val = re.sub(r"^[A-Da-d][\.\)\:]\s*", "", val).strip()
        if not val or len(val) > 240 or has_bad_chars(val) or is_garbled_vietnamese(val):
            return None
        clean_opts[letter] = val

    # 4 phương án phải khác nhau
    norm_opts = {normalize_option_match(v) for v in clean_opts.values()}
    if len(norm_opts) < 4:
        return None

    # Đáp án hợp lệ thuộc ["A", "B", "C", "D"]
    valid_correct = sorted(
        {c.upper() for c in correct if c.upper() in ("A", "B", "C", "D")},
        key=lambda x: "ABCD".index(x),
    )
    if not valid_correct:
        return None
    if len(valid_correct) == 4 and not allow_all_four:
        return None

    chapter, in_scope = classify_chapter(q_clean, clean_opts)
    return {
        "id": 0,  # sẽ đánh lại sau khi deduplicate
        "chapter": chapter,
        "inScope": in_scope,
        "multi": len(valid_correct) > 1,
        "question": q_clean,
        "options": clean_opts,
        "correct": valid_correct,
        "explanation": (
            f"Nguồn: {source_name} "
            "(Đáp án tham khảo từ ngân hàng đề cũ — nên đối chiếu lại nếu là câu tính toán)."
        ),
        "source": source_name,
    }


# =====================================================================
# PARSER 1: GOOGLE FORMS VIEWSCORE PDF (`NLHĐH - Cuối kì (Google form).pdf`)
# =====================================================================
def parse_google_form_pdf(pdf_path: Path) -> list[dict[str, Any]]:
    doc = pymupdf.open(pdf_path)
    items: list[dict[str, Any]] = []

    # Gom toàn bộ dòng theo thứ tự (page, y, x) kèm thông tin màu & vùng tô xanh lá (1/1)
    stream: list[dict[str, Any]] = []

    for pi, page in enumerate(doc):
        # Tìm tọa độ y của các chấm/icon xanh lá (RGB ~ 0.12, 0.56, 0.24) đánh dấu đáp án đúng trên câu 1/1
        green_ys: list[tuple[float, float]] = []
        for d in page.get_drawings():
            fill = d.get("fill")
            if fill and len(fill) == 3:
                r, g, b = fill
                if g > 0.45 and g > r + 0.2 and g > b + 0.1:
                    rect = d["rect"]
                    green_ys.append((rect.y0, rect.y1))

        page_lines: list[dict[str, Any]] = []
        for b in page.get_text("dict")["blocks"]:
            if b.get("type") != 0:
                continue
            for l in b["lines"]:
                raw_txt = "".join(s["text"] for s in l["spans"]).strip()
                if not raw_txt or is_noise_line(raw_txt):
                    continue
                y0, y1 = l["bbox"][1], l["bbox"][3]
                x0 = l["bbox"][0]
                colors = {s["color"] for s in l["spans"] if s["text"].strip()}
                is_red = 0xD93025 in colors
                is_green = 0x1E8E3E in colors
                has_green_mark = any(
                    (gy0 <= y1 + 3 and gy1 >= y0 - 3) for gy0, gy1 in green_ys
                )
                page_lines.append(
                    {
                        "page": pi,
                        "y": y0,
                        "x": x0,
                        "text": raw_txt,
                        "is_red": is_red,
                        "is_green": is_green,
                        "has_green_mark": has_green_mark,
                    }
                )

        # Gộp các dòng có cùng y (trong 3px) như dòng câu hỏi + "0/1" bên phải
        page_lines.sort(key=lambda z: (round(z["y"] / 3.0), z["x"]))
        merged_page: list[dict[str, Any]] = []
        for ln in page_lines:
            if (
                merged_page
                and abs(merged_page[-1]["y"] - ln["y"]) <= 3.5
                and re.match(r"^[01]/1$", ln["text"])
            ):
                merged_page[-1]["score_tag"] = ln["text"]
                continue
            if re.match(r"^[01]/1$", ln["text"]):
                ln["score_tag"] = ln["text"]
                ln["text"] = ""
            merged_page.append(ln)

        stream.extend(merged_page)

    doc.close()

    # Chia thành từng khối câu hỏi dựa trên dòng bắt đầu câu hỏi (màu đỏ/xanh hoặc có score_tag)
    blocks: list[list[dict[str, Any]]] = []
    cur: list[dict[str, Any]] = []

    for ln in stream:
        is_q_start = bool(ln.get("score_tag"))
        if is_q_start:
            if cur:
                blocks.append(cur)
            cur = [ln]
        elif cur:
            cur.append(ln)
    if cur:
        blocks.append(cur)

    for blk in blocks:
        score_tag = blk[0].get("score_tag", "")
        q_lines: list[str] = []
        opt_lines: list[dict[str, Any]] = []
        correct_lines: list[str] = []
        phase = "question"

        for ln in blk:
            txt = ln["text"].strip()
            if not txt:
                continue
            if re.match(r"^Câu\s*trả\s*lời\s*đúng$", txt, re.I):
                phase = "correct"
                continue
            if phase == "correct":
                correct_lines.append(txt)
                continue
            if phase == "question":
                if ln["is_red"] or ln["is_green"]:
                    q_lines.append(txt)
                else:
                    phase = "options"
                    opt_lines.append(ln)
            else:
                # Nếu dòng có tọa độ y sát dòng option trước đó (< 19px) thì là dòng bọc của option trước
                if (
                    opt_lines
                    and ln["page"] == opt_lines[-1]["page"]
                    and 0 < (ln["y"] - opt_lines[-1]["y"]) < 20.5
                    and not ln["has_green_mark"]
                ):
                    opt_lines[-1]["text"] += " " + txt
                    opt_lines[-1]["y"] = ln["y"]
                else:
                    opt_lines.append(ln)

        if len(opt_lines) != 4:
            continue

        question_text = "\n".join(q_lines).strip()
        options_dict = {
            letter: opt_lines[idx]["text"].strip()
            for idx, letter in enumerate(("A", "B", "C", "D"))
        }

        correct_letters: list[str] = []
        if correct_lines:
            # Trường hợp 0/1: khớp văn bản dưới "Câu trả lời đúng" với 4 phương án
            full_corr_joined = normalize_option_match(" ".join(correct_lines))
            norm_corr_lines = [normalize_option_match(c) for c in correct_lines]
            for letter, opt_val in options_dict.items():
                n_opt = normalize_option_match(opt_val)
                if n_opt in norm_corr_lines or n_opt == full_corr_joined:
                    correct_letters.append(letter)
            # Nếu đáp án dài bị tách dòng, thử ghép từng cặp hoặc kiểm tra substring dài
            if not correct_letters and len(full_corr_joined) >= 6:
                for letter, opt_val in options_dict.items():
                    n_opt = normalize_option_match(opt_val)
                    if n_opt and (n_opt in full_corr_joined or full_corr_joined in n_opt):
                        correct_letters.append(letter)
        elif score_tag == "1/1":
            # Trường hợp 1/1: phương án có dấu tô xanh lá là đáp án đúng
            for idx, letter in enumerate(("A", "B", "C", "D")):
                if opt_lines[idx]["has_green_mark"]:
                    correct_letters.append(letter)

        built = validate_and_build(question_text, options_dict, correct_letters, pdf_path.name)
        if built:
            items.append(built)

    return items


# =====================================================================
# PARSER 2: GENERAL STYLED PDF (`HĐH-cuối-kỳ-1.pdf`, `tong-hop-sfsa.pdf`, ...)
# =====================================================================
OPT_LINE_RE = re.compile(r"^([A-Da-d])[\.\)\:]\s*(.+)$")
OPT_ONLY_RE = re.compile(r"^([A-Da-d])[\.\)\:]\s*$")
KEY_LINE_RE = re.compile(
    r"^(?:key|đáp\s*án|đáp\s*án\s*đúng|answer)\s*[:\-\=]?\s*([A-Da-d](?:\s*[,;&/\-\s]\s*[A-Da-d])*)\b",
    re.I,
)
Q_START_RE = re.compile(r"^(?:Câu\s*\d+\s*[:\.\-/)]|\d+\s*[\./)]\s*\S)", re.I)


def is_accent_color(color_int: int) -> bool:
    """Trả về True nếu màu chữ là màu nhấn (đỏ, xanh dương, xanh lá...) khác đen/xám trung tính."""
    r = (color_int >> 16) & 0xFF
    g = (color_int >> 8) & 0xFF
    b = color_int & 0xFF
    # Bỏ qua đen/xám trung tính (#000000, #202124, #495057, #001a1e...)
    if max(r, g, b) < 85:
        return False
    if max(r, g, b) - min(r, g, b) < 40:
        return False
    return True


def parse_styled_pdf(pdf_path: Path) -> list[dict[str, Any]]:
    doc = pymupdf.open(pdf_path)
    lines_stream: list[dict[str, Any]] = []

    for pi, page in enumerate(doc):
        # Lưu các vùng highlight màu vàng/xanh từ drawings nếu có
        hl_rects: list[tuple[float, float]] = []
        for d in page.get_drawings():
            fill = d.get("fill")
            if fill and len(fill) == 3:
                r, g, b = fill
                # Highlight sáng (vàng, xanh nhạt, hồng nhạt...) nhưng không phải trắng/xám
                if max(r, g, b) > 0.7 and (max(r, g, b) - min(r, g, b)) > 0.2:
                    rect = d["rect"]
                    if 6 <= (rect.y1 - rect.y0) <= 28 and (rect.x1 - rect.x0) > 25:
                        hl_rects.append((rect.y0, rect.y1))

        page_lines: list[dict[str, Any]] = []
        for b in page.get_text("dict")["blocks"]:
            if b.get("type") != 0:
                continue
            for l in b["lines"]:
                spans = [s for s in l["spans"] if s["text"].strip()]
                if not spans:
                    continue
                raw_txt = "".join(s["text"] for s in l["spans"]).strip()
                cleaned_prefix = LEADING_BULLET_RE.sub("", raw_txt).strip()
                if not cleaned_prefix or is_noise_line(cleaned_prefix):
                    continue

                y0, y1 = l["bbox"][1], l["bbox"][3]
                x0 = l["bbox"][0]
                is_bold = any(
                    bool(s["flags"] & 16) or ("bold" in s["font"].lower())
                    for s in spans
                )
                is_colored = any(is_accent_color(s["color"]) for s in spans)
                is_highlighted = any((hy0 <= y1 - 2 and hy1 >= y0 + 2) for hy0, hy1 in hl_rects)

                page_lines.append(
                    {
                        "page": pi,
                        "y": y0,
                        "x": x0,
                        "text": cleaned_prefix,
                        "bold": is_bold,
                        "colored": is_colored,
                        "highlighted": is_highlighted,
                    }
                )
        page_lines.sort(key=lambda z: (round(z["y"] / 3.0), z["x"]))
        lines_stream.extend(page_lines)

    doc.close()

    # Tách thành từng câu hỏi
    items: list[dict[str, Any]] = []
    q_lines: list[str] = []
    opts: dict[str, dict[str, Any]] = {}
    current_opt: str | None = None
    explicit_keys: list[str] = []

    def flush_question() -> None:
        nonlocal q_lines, opts, current_opt, explicit_keys
        if len(opts) == 4 and q_lines:
            q_text = "\n".join(q_lines).strip()
            options_map = {k: opts[k]["text"] for k in ("A", "B", "C", "D")}

            # Xác định đáp án đúng theo độ ưu tiên:
            # 1) Dòng key / Đáp án tường minh
            # 2) Phương án được tô màu nhấn (chỉ khi 1..3 phương án được tô, tránh tất cả đều cùng màu)
            # 3) Phương án được highlight nền (1..3 phương án)
            # 4) Phương án được in đậm (1..3 phương án)
            chosen: list[str] = []
            allow_all_four = False
            if explicit_keys:
                chosen = explicit_keys
                allow_all_four = len(set(explicit_keys)) == 4
            else:
                colored_opts = [k for k in ("A", "B", "C", "D") if opts[k]["colored"]]
                hl_opts = [k for k in ("A", "B", "C", "D") if opts[k]["highlighted"]]
                bold_opts = [k for k in ("A", "B", "C", "D") if opts[k]["bold"]]
                if 1 <= len(colored_opts) <= 3:
                    chosen = colored_opts
                elif 1 <= len(hl_opts) <= 3:
                    chosen = hl_opts
                elif 1 <= len(bold_opts) <= 3:
                    chosen = bold_opts

            built = validate_and_build(
                q_text,
                options_map,
                chosen,
                pdf_path.name,
                allow_all_four=allow_all_four,
            )
            if built:
                items.append(built)

        q_lines = []
        opts = {}
        current_opt = None
        explicit_keys = []

    i = 0
    while i < len(lines_stream):
        ln = lines_stream[i]
        txt = ln["text"]

        # Dòng key tường minh ("key a,b", "Đáp án: C")
        km = KEY_LINE_RE.match(txt)
        if km and opts:
            found = re.findall(r"[A-Da-d]", km.group(1))
            explicit_keys = [c.upper() for c in found]
            flush_question()
            i += 1
            continue

        # Bỏ qua dòng chú thích kiểu "//Câu này...", "(CK-Q2-Q8)", "Mỗi sector = ..."
        if txt.startswith("//") or re.match(r"^\(CK-[A-Z0-9\-]+\)$", txt, re.I):
            if len(opts) == 4:
                flush_question()
            i += 1
            continue

        # Dòng bắt đầu phương án A./B./C./D.
        om = OPT_LINE_RE.match(txt)
        om_only = OPT_ONLY_RE.match(txt)
        if om or om_only:
            letter = (om or om_only).group(1).upper()
            body = om.group(2).strip() if om else ""
            # Nếu gặp lại A khi đã có đủ 4 phương án -> flush câu trước
            if letter == "A" and len(opts) >= 4:
                flush_question()
            if letter not in opts:
                opts[letter] = {
                    "text": body,
                    "bold": ln["bold"],
                    "colored": ln["colored"],
                    "highlighted": ln["highlighted"],
                }
                current_opt = letter
            else:
                # Trùng chữ cái -> coi như dòng văn bản tiếp nối hoặc bắt đầu câu mới
                if len(opts) == 4:
                    flush_question()
                    q_lines.append(txt)
            i += 1
            continue

        # Nếu đã có đủ 4 phương án A..D
        if len(opts) == 4:
            # Nếu là câu mới rõ ràng -> flush và bắt đầu câu mới
            if Q_START_RE.match(txt):
                flush_question()
                q_lines.append(txt)
                i += 1
                continue
            # Nếu là dòng bọc tiếp của phương án D (cùng style, ngắn gọn, không phải phương án e./f. hay bắt đầu câu mới)
            if (
                current_opt == "D"
                and len(opts["D"]["text"]) < 120
                and not txt.endswith("?")
                and len(txt) < 95
                and not re.match(r"^(?:[e-hE-H][\.\)]\s+|Giả sử|Một |Phát biểu|Trong |Cho |Nếu |Khi |phân tích|đĩa mềm|\d+\s+\d+\s+\d+)", txt)
                and (ln["bold"] == opts["D"]["bold"] and ln["colored"] == opts["D"]["colored"])
                and i + 1 < len(lines_stream)
                and not OPT_LINE_RE.match(lines_stream[i + 1]["text"])
                and not OPT_ONLY_RE.match(lines_stream[i + 1]["text"])
            ):
                opts["D"]["text"] = (opts["D"]["text"] + " " + txt).strip()
                i += 1
                continue
            # Ngược lại -> kết thúc câu cũ, bắt đầu câu mới
            flush_question()
            q_lines.append(txt)
            i += 1
            continue

        # Đang trong phương án A, B, hoặc C -> nối dòng tiếp theo vào phương án hiện tại
        if current_opt is not None and current_opt in opts:
            # Nếu gặp đánh số câu mới rõ ràng dù chưa đủ 4 đáp án -> bỏ câu dở, mở câu mới
            if Q_START_RE.match(txt):
                flush_question()
                q_lines.append(txt)
            else:
                opts[current_opt]["text"] = (opts[current_opt]["text"] + " " + txt).strip()
                opts[current_opt]["bold"] = opts[current_opt]["bold"] or ln["bold"]
                opts[current_opt]["colored"] = opts[current_opt]["colored"] or ln["colored"]
                opts[current_opt]["highlighted"] = opts[current_opt]["highlighted"] or ln["highlighted"]
            i += 1
            continue

        # Đang đọc nội dung câu hỏi
        if Q_START_RE.match(txt) and q_lines and not opts:
            # Câu trước không có phương án (vd câu tự luận / câu bị thiếu) -> thay bằng câu mới
            q_lines = [txt]
        else:
            q_lines.append(txt)
        i += 1

    flush_question()
    return items


def parse_args() -> argparse.Namespace:
    project_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Trích xuất ngân hàng câu hỏi sạch từ Cki - PDF.")
    parser.add_argument("--src", type=Path, default=Path(DEFAULT_PDF_DIR), help="Thư mục chứa các file PDF.")
    parser.add_argument(
        "--out",
        type=Path,
        default=project_root / "assets" / "pdf_bank.json",
        help="File JSON đầu ra.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    if not args.src.exists() or not args.src.is_dir():
        raise FileNotFoundError(f"Không tìm thấy thư mục PDF: {args.src}")

    # Thứ tự ưu tiên: Google Form sạch nhất -> HĐH-cuối-kỳ-1 -> các file có đáp án khác
    priority_names = [
        "NLHĐH - Cuối kì (Google form).pdf",
        "HĐH-cuối-kỳ-1.pdf",
        "DaCoDA.pdf",
        "tong-hop-sfsa.pdf",
        "tai-lieu-os-adf.pdf",
    ]
    all_pdfs = sorted(args.src.glob("*.pdf"), key=lambda p: p.name.lower())
    ordered_pdfs: list[Path] = []
    for pname in priority_names:
        for p in all_pdfs:
            if p.name.lower() == pname.lower() and p not in ordered_pdfs:
                ordered_pdfs.append(p)
    for p in all_pdfs:
        if p not in ordered_pdfs:
            ordered_pdfs.append(p)

    seen_questions: set[str] = set()
    final_bank: list[dict[str, Any]] = []
    per_file_stats: list[tuple[str, int, int]] = []

    for pdf_path in ordered_pdfs:
        try:
            if "google form" in pdf_path.name.lower():
                extracted = parse_google_form_pdf(pdf_path)
            else:
                extracted = parse_styled_pdf(pdf_path)

            added = 0
            for item in extracted:
                norm_q = normalize_for_dedup(item["question"])
                if norm_q in seen_questions:
                    continue
                seen_questions.add(norm_q)
                final_bank.append(item)
                added += 1

            per_file_stats.append((pdf_path.name, len(extracted), added))
            print(f"[OK] {pdf_path.name}: trich xuat {len(extracted)} cau sach -> giu {added} cau moi (sau khu trung)")
        except Exception as exc:
            per_file_stats.append((pdf_path.name, 0, 0))
            print(f"[WARN] Bo qua file loi {pdf_path.name}: {exc}")

    # Đánh lại ID tuần tự từ 1
    for idx, item in enumerate(final_bank, start=1):
        item["id"] = idx

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(final_bank, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    chapter_counts = Counter(item["chapter"] for item in final_bank)
    in_scope_count = sum(1 for item in final_bank if item["inScope"])
    multi_count = sum(1 for item in final_bank if item["multi"])

    print("=" * 64)
    print(f"TONG SO CAU SACH TRONG pdf_bank.json: {len(final_bank)} cau")
    print(f"  - Trong pham vi (inScope=true):  {in_scope_count} cau")
    print(f"  - Ngoai pham vi (inScope=false): {len(final_bank) - in_scope_count} cau")
    print(f"  - Cau chon nhieu dap an (multi): {multi_count} cau")
    print("THONG KE THEO 6 NHOM CHUONG:")
    for ch in ALL_SIX_CHAPTERS:
        print(f"  - {ch:28s}: {chapter_counts.get(ch, 0)} cau")
    print(f"File xuat: {args.out} ({args.out.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
