"""Create the course ZIP with source and exports, never credentials or installs."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent
EXCLUDED_DIRECTORIES = {
    ".git",
    ".venv",
    "venv",
    "env",
    "node_modules",
    "dist",
    "__pycache__",
    ".pytest_cache",
    ".ruff_cache",
    ".idea",
    ".vscode",
}


def include(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    if any(part in EXCLUDED_DIRECTORIES for part in relative.parts):
        return False
    if path.name != ".env.example" and (
        path.name == ".env" or path.name.startswith(".env.")
    ):
        return False
    return path.suffix not in {".pyc", ".pyo", ".zip"} and path.name != ".DS_Store"


if __name__ == "__main__":
    archive = ROOT.parent / "GalSapir_Submission.zip"
    with ZipFile(archive, "w", compression=ZIP_DEFLATED) as output:
        for path in sorted(ROOT.rglob("*")):
            if path.is_file() and include(path):
                output.write(path, Path("GalSapir") / path.relative_to(ROOT))
    print(f"Created {archive} ({archive.stat().st_size:,} bytes)")
