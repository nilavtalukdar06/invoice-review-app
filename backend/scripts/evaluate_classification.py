import argparse
import json
import mimetypes
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import get_settings
from app.pipelines.classification import classify_document
from app.schemas import MediaType

SAMPLES = Path(__file__).resolve().parents[2] / "samples"


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Classify the sample corpus and compare it with the manifest."
    )
    parser.add_argument("prefixes", nargs="*", help="filename prefixes; default is every sample")
    args = parser.parse_args()

    manifest = json.loads((SAMPLES / "manifest.json").read_text(encoding="utf-8"))
    if args.prefixes:
        manifest = [d for d in manifest if d["filename"].startswith(tuple(args.prefixes))]
    if not manifest:
        parser.error("no sample matches those prefixes")

    settings = get_settings()
    passed = 0
    for entry in manifest:
        name, expected = entry["filename"], entry["document_type"]
        try:
            media_type = MediaType(mimetypes.guess_type(name)[0])
            actual = classify_document(
                (SAMPLES / "generated" / name).read_bytes(), media_type, settings
            )
        except Exception as error:
            print(f"ERROR {name}: {type(error).__name__}: {error}")
            continue
        passed += actual == expected
        print(f"{'PASS' if actual == expected else 'FAIL'}  {name}  {actual}")

    print(f"\n{passed}/{len(manifest)} documents classified correctly")
    return 0 if passed == len(manifest) else 1


if __name__ == "__main__":
    raise SystemExit(main())
