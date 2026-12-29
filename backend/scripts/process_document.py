import argparse
import mimetypes
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import get_settings
from app.invoices.service import process_document
from app.schemas import MediaType


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Classify, extract and validate one document, then suggest a GL account. "
        "Makes two OpenAI calls and one Azure call."
    )
    parser.add_argument("file", type=Path, help="PDF, PNG or JPEG")
    args = parser.parse_args()

    if not args.file.is_file():
        parser.error(f"{args.file} is not a file")
    try:
        media_type = MediaType(mimetypes.guess_type(args.file.name)[0])
    except ValueError:
        parser.error("the file must be a PDF, PNG or JPEG")

    result = process_document(args.file.read_bytes(), media_type, get_settings())
    print(result.model_dump_json(indent=2, include={"normalized", "issues", "gl_suggestion"}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
