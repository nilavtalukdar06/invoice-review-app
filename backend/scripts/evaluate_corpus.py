import argparse
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import NORTHSTAR_POLICY, get_settings
from app.invoices.validation import check_duplicate, validate_document
from app.providers.azure_document_intelligence import AzureDocumentExtractor, map_result
from app.schemas import DocumentType, NormalizedDocument

SAMPLES = Path(__file__).resolve().parents[2] / "samples"
CASE_INSENSITIVE = {"vendor_name", "customer_name"}


def mismatches(expected: NormalizedDocument, actual: NormalizedDocument) -> list[str]:
    problems = []
    # The manifest has no addresses, line items or confidence, so only its own fields count.
    for name in sorted(expected.model_fields_set):
        want, got = getattr(expected, name), getattr(actual, name)
        if name in CASE_INSENSITIVE and want and got:
            same = want.casefold() == got.casefold()
        else:
            same = want == got
        if not same:
            problems.append(f"{name}: expected {want!r}, got {got!r}")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract and validate the sample corpus and compare it with the manifest."
    )
    parser.add_argument("prefixes", nargs="*", help="filename prefixes; default is every sample")
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--save-raw", type=Path, help="keep each Azure response in this folder")
    source.add_argument("--replay", type=Path, help="map saved responses instead of calling Azure")
    parser.add_argument("--show", action="store_true", help="print each filled model as JSON")
    args = parser.parse_args()

    manifest = json.loads((SAMPLES / "manifest.json").read_text(encoding="utf-8"))
    # Each sample counts as uploaded after the ones before it, even if those are not in this run.
    history = [
        (d["filename"], NormalizedDocument.model_validate(d["expected"])) for d in manifest
    ]
    positions = {d["filename"]: index for index, d in enumerate(manifest)}
    if args.prefixes:
        manifest = [d for d in manifest if d["filename"].startswith(tuple(args.prefixes))]
    if not manifest:
        parser.error("no sample matches those prefixes")

    extractor = None if args.replay else AzureDocumentExtractor(get_settings())
    if args.save_raw:
        args.save_raw.mkdir(parents=True, exist_ok=True)

    passed = 0
    for entry in manifest:
        name, document_type = entry["filename"], DocumentType(entry["document_type"])
        try:
            if extractor is None:
                raw = json.loads((args.replay / f"{name}.json").read_text(encoding="utf-8"))
            else:
                raw = extractor.analyze((SAMPLES / "generated" / name).read_bytes(), document_type)
                if args.save_raw:
                    (args.save_raw / f"{name}.json").write_text(json.dumps(raw), encoding="utf-8")
                time.sleep(1)
            document = map_result(raw, document_type)
            normalized = document.to_normalized()
            problems = mismatches(NormalizedDocument.model_validate(entry["expected"]), normalized)
            issues = [
                *validate_document(normalized, NORTHSTAR_POLICY),
                *check_duplicate(normalized, history[: positions[name]]),
            ]
            want = set(entry["expected_issue_codes"])
            got = {issue.code.value for issue in issues}
            if want != got:
                problems.append(f"issues: expected {sorted(want)}, got {sorted(got)}")
        except Exception as error:
            print(f"ERROR {name}: {type(error).__name__}: {error}")
            continue

        passed += not problems
        print(f"{'FAIL' if problems else 'PASS'}  {name}  ({len(document.items)} line items)")
        for problem in problems:
            print(f"        {problem}")
        for issue in issues:
            print(f"        {issue.severity}: {issue.code}: {issue.message}")
        if args.show:
            print(document.model_dump_json(indent=2, exclude_defaults=True))

    print(f"\n{passed}/{len(manifest)} documents match the manifest")
    return 0 if passed == len(manifest) else 1


if __name__ == "__main__":
    raise SystemExit(main())
