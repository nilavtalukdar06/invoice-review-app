import argparse
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.accounting.catalog import GLAccountCode
from app.config import get_settings
from app.providers.azure_document_intelligence import map_result
from app.providers.openai_gl_suggestion import suggest_gl_account
from app.schemas import DocumentType, GLSuggestion

SAMPLES = Path(__file__).resolve().parents[2] / "samples"

# Based on each supplier's name, because most sample lines only say "Facility service item".
EXPECTED = {
    "01": GLAccountCode.ELECTRICAL,
    "02": GLAccountCode.CLEANING_SERVICES,
    "03": GLAccountCode.BUILDING_MAINTENANCE,
    "04": GLAccountCode.ELECTRICAL,
    "05": GLAccountCode.GROUNDS,
    "06": GLAccountCode.ELECTRICAL,
    "07": GLAccountCode.CLEANING_SERVICES,
    "08": GLAccountCode.SAFETY,
    "09": GLAccountCode.PLUMBING,
    "10": GLAccountCode.BUILDING_MAINTENANCE,
    "11": GLAccountCode.CLEANING_SERVICES,
    "12": GLAccountCode.EQUIPMENT,
    "13": GLAccountCode.VEHICLE_FUEL,
}


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Suggest a GL account for each sample from saved Azure responses. "
        "Makes one OpenAI call per sample."
    )
    parser.add_argument("raw", type=Path, help="folder written by evaluate_corpus.py --save-raw")
    parser.add_argument("prefixes", nargs="*", help="filename prefixes; default is every sample")
    args = parser.parse_args()

    manifest = json.loads((SAMPLES / "manifest.json").read_text(encoding="utf-8"))
    if args.prefixes:
        manifest = [d for d in manifest if d["filename"].startswith(tuple(args.prefixes))]
    if not manifest:
        parser.error("no sample matches those prefixes")
    settings = get_settings()

    def suggest(entry: dict) -> GLSuggestion | Exception:
        try:
            raw = json.loads((args.raw / f"{entry['filename']}.json").read_text(encoding="utf-8"))
            document = map_result(raw, DocumentType(entry["document_type"])).to_normalized()
            return suggest_gl_account(document, settings)
        except Exception as error:
            return error

    passed = 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        for entry, result in zip(manifest, pool.map(suggest, manifest), strict=True):
            name = entry["filename"]
            if isinstance(result, Exception):
                print(f"ERROR {name}: {type(result).__name__}: {result}")
                continue
            expected = EXPECTED[name[:2]]
            actual = result.account.code if result.account else None
            passed += actual == expected
            label = f"{actual} {result.account.name}" if result.account else "no suggestion"
            print(f"{'PASS' if actual == expected else 'FAIL'}  {name}  {label}")
            if actual != expected:
                print(f"        expected {expected}")
            print(f"        {result.reason}")

    print(f"\n{passed}/{len(manifest)} suggestions match the expected account")
    return 0 if passed == len(manifest) else 1


if __name__ == "__main__":
    raise SystemExit(main())
