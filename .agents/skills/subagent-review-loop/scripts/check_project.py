#!/usr/bin/env python3
"""Deterministic pre-review gate for ChillFarmer.

Checks:
1. JavaScript syntax on all js/*.js files using `node --check`.
2. Local <script src="..."> and <link href="..."> targets in index.html exist.
3. Literal `assets/...` references in js/*.js and style.css exist on disk.
4. Summary of current git status / diff stat for the reviewer subagent.
"""

from __future__ import annotations

import pathlib
import re
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]


def strip_query(path_str: str) -> str:
    return path_str.split("?", 1)[0].split("#", 1)[0].strip()


def check_js_syntax() -> tuple[int, list[str]]:
    errors: list[str] = []
    js_files = sorted((ROOT / "js").glob("*.js"))
    if not js_files:
        return 0, ["No JavaScript files found under js/."]
    node = shutil.which("node")
    if not node:
        return 0, ["`node` not found on PATH; unable to run JS syntax check."]

    for js_file in js_files:
        proc = subprocess.run(
            [node, "--check", str(js_file)],
            cwd=ROOT,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        if proc.returncode != 0:
            detail = (proc.stderr or proc.stdout).strip()
            errors.append(f"JS syntax error in {js_file.relative_to(ROOT)}:\n{detail}")
    return len(js_files), errors


def check_html_refs() -> tuple[int, list[str]]:
    errors: list[str] = []
    index_path = ROOT / "index.html"
    if not index_path.exists():
        return 0, ["Missing index.html"]

    text = index_path.read_text(encoding="utf-8")
    text_no_comments = re.sub(r"<!--.*?-->", "", text, flags=re.DOTALL)
    refs = re.findall(
        r'''(?<![A-Za-z0-9_-])(?:src|href)\s*=\s*["']([^"']+)["']''',
        text_no_comments,
    )
    checked = 0
    for raw in refs:
        if raw.startswith(
            ("http://", "https://", "//", "data:", "#", "mailto:", "javascript:", "tel:")
        ):
            continue
        rel = strip_query(raw)
        if not rel:
            continue
        checked += 1
        if not (ROOT / rel.lstrip("/")).is_file():
            errors.append(f"Missing file referenced in index.html: {rel}")
    return checked, errors


def check_asset_refs() -> tuple[int, list[str]]:
    errors: list[str] = []
    candidates = list((ROOT / "js").glob("*.js"))
    style_css = ROOT / "style.css"
    if style_css.exists():
        candidates.append(style_css)

    pattern = re.compile(r'''['"`(](assets/[^'"`\s)]+)['"`)]''')
    seen: set[tuple[str, str]] = set()
    for file_path in sorted(candidates):
        text = file_path.read_text(encoding="utf-8", errors="replace")
        for match in pattern.findall(text):
            rel = strip_query(match)
            # Skip template placeholders or directory prefixes
            if "${" in rel or rel.endswith("/"):
                continue
            key = (str(file_path.relative_to(ROOT)), rel)
            if key in seen:
                continue
            seen.add(key)
            if not (ROOT / rel).is_file():
                errors.append(
                    f"Missing asset `{rel}` referenced in {file_path.relative_to(ROOT)}"
                )
    return len(seen), errors


def print_git_summary() -> None:
    git = shutil.which("git")
    if not git:
        return
    status = subprocess.run(
        [git, "status", "-s"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    diff_stat = subprocess.run(
        [git, "diff", "--stat"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    print("\n--- Git Status ---")
    print(status.stdout.strip() or "(clean)")
    if diff_stat.stdout.strip():
        print("\n--- Git Diff Stat ---")
        print(diff_stat.stdout.strip())


def main() -> int:
    print(f"Checking project root: {ROOT}")
    all_errors: list[str] = []

    js_count, js_errors = check_js_syntax()
    print(f"[{'PASS' if not js_errors else 'FAIL'}] JS syntax check ({js_count} files in js/*.js)")
    all_errors.extend(js_errors)

    html_count, html_errors = check_html_refs()
    print(f"[{'PASS' if not html_errors else 'FAIL'}] index.html script/link check ({html_count} refs)")
    all_errors.extend(html_errors)

    asset_count, asset_errors = check_asset_refs()
    print(f"[{'PASS' if not asset_errors else 'FAIL'}] Asset path check ({asset_count} refs in js/*.js, style.css)")
    all_errors.extend(asset_errors)

    print_git_summary()

    if all_errors:
        print("\n=== GATE FAILED ===")
        for err in all_errors:
            print(f"- {err}")
        return 1

    print("\n=== GATE PASSED ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
