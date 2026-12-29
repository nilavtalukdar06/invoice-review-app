# Build-along guide

The complete guided build lives at <https://learn.datalumina.com/docs/invoice-review>. This local guide records the first checkpoint represented by the `main` branch.

## Starter outcome

The repository installs reproducibly, starts a minimal FastAPI service and React interface, and includes the business brief plus fictional source documents.

## Why this boundary exists

The starter removes the completed workflow while preserving every prerequisite needed to build it. You begin with the user, the source documents, and explicit service boundaries instead of reverse-engineering a finished application.

## Commands

```bash
cd backend
uv sync --locked

cd ../frontend
pnpm install --frozen-lockfile

cd ..
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
./scripts/dev.sh --check
./scripts/dev.sh
```

## Important locations

- `docs/client-brief.md`: the recurring finance problem and definition of done
- `docs/architecture.md`: the intended boundaries and data flow
- `samples/`: the fictional evaluation corpus and manifest
- `backend/app/main.py`: the initial API boundary
- `frontend/src/App.tsx`: the initial interface boundary

## What you should observe

- `GET http://localhost:8000/health` returns `{"status":"ok"}`.
- `http://localhost:5173` shows the Invoice Review Platform starter screen.
- No Azure request occurs at this checkpoint.

## Checkpoint

- [ ] Locked backend and frontend installs succeed.
- [ ] Backend lint passes.
- [ ] Frontend type-check, lint, and production build pass.
- [ ] `./scripts/dev.sh --check` reports that Invoice Review Platform is ready to start.
- [ ] The health endpoint and starter screen load locally.

## Slice: invoice and receipt data models

### Outcome

`backend/app/schemas/` holds Pydantic models for invoices and receipts. The Azure adapter fills them from `prebuilt-invoice` and `prebuilt-receipt`, and both reduce to the flat shape used in `samples/manifest.json`.

### Why

Rules, storage and the review screen need one typed shape that does not depend on Azure. Every extracted value is optional, so an incomplete document still loads and the business rules can say what is missing.

### Commands

Set the two `AZURE_DOCUMENT_INTELLIGENCE_*` values in `backend/.env`, then:

```bash
cd backend
uv run --locked --no-sync ruff check app scripts

# 13 analyze transactions, 14 pages
uv run --locked --no-sync python scripts/evaluate_corpus.py --save-raw data/raw

# Re-run the mapping on the saved responses, no Azure calls
uv run --locked --no-sync python scripts/evaluate_corpus.py --replay data/raw

# Delete the saved responses
rm -r data/raw
```

Add filename prefixes such as `01 13` to limit the run, and `--show` to print the filled models.

### What you should observe

12 of 13 documents match the manifest. `05-nl-missing-vendor-vat.pdf` fails because Azure returns no `PurchaseOrder`, although the text `Inkooporder PO-4005` is on the page. The planned independent LLM extraction is what should fill it.

Keep in mind:

- Correct values can have low field confidence, supplier names especially. A rule that warns whenever any field is below 0.80 would flag most happy-path invoices.
- Names are compared ignoring case, because the fuel receipt prints the merchant in capitals.
- Azure mis-splits the Dutch customer address, so `Address.full_text` keeps the printed text.
- A file in which Azure finds more than one invoice or receipt is rejected, so nothing is dropped silently. Upload one document per file.
- A tax rate printed as text is read from the number before `%`. Without `%`, only a bare number counts (`21` and `0.21` both mean 21%); anything else, such as `VAT 2`, stays empty.
- A blank Azure endpoint or key stops the run with a settings error that names the variable.

### Checkpoint

- [ ] Backend lint passes.
- [ ] The evaluator reports the result above.

## Slice: document classification

### Outcome

`classify_document` in `backend/app/pipelines/classification.py` sends the original PDF or image to OpenAI and returns `invoice` or `receipt`. Its prompt lives in `backend/app/constants/prompts.py`. `MediaType` lists the accepted formats: PDF, PNG, and JPEG.

### Why

Azure's prebuilt models extract fields but do not decide the document type, so the type must be known before choosing `prebuilt-invoice` or `prebuilt-receipt`. Strict structured output limits the answer to the two `DocumentType` values. Pydantic AI (`pydantic-ai-slim[openai]==1.107.12`) handles the file input, schema, and response validation. The 1.x line is used because 2.x needs `openai` 3.70 or newer.

### Commands

Set `OPENAI_API_KEY` and `model` in `backend/.env`. This step calls OpenAI directly, not Azure OpenAI. A full run makes 13 paid model calls and saves nothing, so there is nothing to clean up.

```bash
cd backend
uv sync --locked
uv run --locked --no-sync ruff check app scripts

# All 13 samples, one at a time (about a minute)
uv run --locked --no-sync python scripts/evaluate_classification.py

# The same 13 samples, split into three parallel runs
uv run --locked --no-sync python scripts/evaluate_classification.py 01 02 03 04 05 &
uv run --locked --no-sync python scripts/evaluate_classification.py 06 07 08 09 &
uv run --locked --no-sync python scripts/evaluate_classification.py 10 11 12 13 &
wait
```

### What you should observe

The full run ends with `13/13 documents classified correctly`; the parallel runs report 5/5, 4/4, and 4/4. The corpus has only one receipt, so this says little about receipts in general. A file that is neither type is still labelled as one of the two.

### Checkpoint

- [ ] Backend lint passes.
- [ ] Every sample is classified correctly.

Continue with the [online tutorial](https://learn.datalumina.com/docs/invoice-review).
