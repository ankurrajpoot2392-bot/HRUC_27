#!/usr/bin/env python3
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
manifest_path = ROOT / "governance" / "repository-structure.json"
manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

errors = []

allowed_top = set(manifest["allowed_top_level_directories"])
ignored_top = {".git", ".github", ".vscode"}
for p in ROOT.iterdir():
    if p.is_dir() and not p.name.startswith(".") and p.name not in allowed_top:
        errors.append(f"Unapproved top-level directory: {p.relative_to(ROOT)}")

required_uc_dirs = set(manifest["required_use_case_backend_directories"])
use_cases_root = ROOT / "services" / "use-cases"
if use_cases_root.exists():
    for uc in [p for p in use_cases_root.iterdir() if p.is_dir()]:
        present = {p.name for p in uc.iterdir() if p.is_dir()}
        missing = sorted(required_uc_dirs - present)
        for name in missing:
            errors.append(f"{uc.relative_to(ROOT)} missing required folder: {name}/")

# Every tracked architecture folder should explain its purpose.
skip_names = {".git", "node_modules", "bin", "obj", "dist", "build", "__pycache__", ".terraform"}
for d in ROOT.rglob("*"):
    if not d.is_dir():
        continue
    if any(part in skip_names or part.startswith(".") for part in d.relative_to(ROOT).parts):
        continue
    if not (d / "README.md").exists():
        errors.append(f"Directory missing README.md: {d.relative_to(ROOT)}/")

if errors:
    print("Repository structure validation FAILED:")
    for e in errors:
        print(f" - {e}")
    sys.exit(1)

print("Repository structure validation PASSED.")
