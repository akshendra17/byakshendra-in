#!/usr/bin/env python3
"""Download the street models and the KTX2 transcoder into /public."""

from __future__ import annotations

import os
import ssl
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
UA = "byakshendra-in-asset-fetch/1.0"
CTX = ssl.create_default_context()


def fetch(url: str, dest: Path) -> bool:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        print(f"skip {dest.relative_to(ROOT)}")
        return True
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, context=CTX, timeout=90) as res:
            dest.write_bytes(res.read())
        print(f"ok   {dest.relative_to(ROOT)} ({dest.stat().st_size} bytes)")
        return True
    except Exception as exc:  # noqa: BLE001
        print(f"FAIL {url} -> {exc}")
        if dest.exists():
            dest.unlink()
        return False


def main() -> None:
    models = {
        "sedan.glb": "family-sedan/v1/lod2",
        "suv.glb": "suv",
        "coupe.glb": "classic-coupe",
        "hatchback.glb": "hatchback",
        "park-bench.glb": "park-bench",
        "city-bicycle.glb": "city-bicycle",
        "traffic-cone.glb": "traffic-cone",
        "through-wall-atm.glb": "through-wall-atm",
        "ac-unit.glb": "ac-unit-on-wall-bracket",
    }
    for name, slug in models.items():
        path = slug if "/" in slug else f"{slug}/v1/lod1"
        fetch(f"https://tevy.dev/models/{path}.glb", PUBLIC / "models" / name)

    basis_src = ROOT / "node_modules" / "three" / "examples" / "jsm" / "libs" / "basis"
    for name in ["basis_transcoder.js", "basis_transcoder.wasm"]:
        src = basis_src / name
        dest = PUBLIC / "basis" / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(src.read_bytes())
        print(f"copy {dest.relative_to(ROOT)}")


if __name__ == "__main__":
    os.chdir(ROOT)
    main()
