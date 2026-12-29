"""Build the release ZIP using only the Python standard library."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]


def load(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def build():
    manifest = load("manifest.json")
    version = manifest["version"]
    feed = load("data/version.json")
    tag = "v" + version
    if not re.fullmatch(r"\d+\.\d+\.\d+", version) or feed["version"] != version:
        sys.exit("Check manifest.json and data/version.json versions")
    if not feed["changelog"].endswith("/releases/tag/" + tag):
        sys.exit("Release URL does not match " + tag)
    if len(sys.argv) > 1 and sys.argv[1] != tag:
        sys.exit("Tag must match " + tag)
    notes = ROOT / "docs" / (tag + ".md")
    if not notes.is_file() or tag not in notes.read_text(encoding="utf-8"):
        sys.exit("Missing release notes for " + tag)
    positions = load("data/positions.json")
    values = [e["value"] for c in load("data/emojis.json")["categories"] for e in c["emojis"]]
    if set(values) != positions.keys() or len(values) != len(positions):
        sys.exit("Emoji index mismatch")
    files = {
        "manifest.json", "LICENSE", "THIRD_PARTY_NOTICES.md", "popup/popup.css",
        "popup/popup.js", manifest["action"]["default_popup"], manifest["background"]["service_worker"],
        *manifest["icons"].values()
    }
    for entry in manifest["content_scripts"]:
        files.update(entry["js"] + entry["css"])
    for entry in manifest["web_accessible_resources"]:
        files.update(entry["resources"])
    output = ROOT / "dist"
    output.mkdir(exist_ok=True)
    target = output / ("AllReacts-" + tag + ".zip")
    with ZipFile(target, "w") as archive:
        for name in sorted(files):
            data = (ROOT / name).read_bytes()
            if not name.endswith(".png"):
                data = data.replace(b"\r\n", b"\n")
            info = ZipInfo(name)
            info.create_system = 3
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(target) as archive:
        if archive.testzip() or set(archive.namelist()) != files:
            sys.exit("Invalid ZIP")
    checksum = sha256(target.read_bytes()).hexdigest() + "  " + target.name + "\n"
    target.with_suffix(".zip.sha256").write_text(checksum, encoding="ascii", newline="\n")
    print(checksum, end="")


if __name__ == "__main__":
    build()
