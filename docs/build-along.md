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

## Slice: document processing and policy checks

### Outcome

`process_document` in `backend/app/invoices/service.py` takes the bytes of one file and runs the whole chain: classify, extract with Azure, map, normalize, validate. It returns the full extracted model, the normalized fields (supplier and customer details, VAT IDs, dates, purchase order, currency, totals, line items), and a list of issues.

### Why

Azure reads what is printed; it does not decide whether an invoice is acceptable. Those decisions live in `backend/app/invoices/validation.py` as plain functions with no network or database access, so the same document always gives the same issues. The Northstar values (customer VAT ID, EUR 0.01 tolerance, 0.80 confidence) are in `NORTHSTAR_POLICY` in `backend/app/config.py`.

An `error` blocks approval; a `warning` asks for attention. VAT IDs are checked with `python-stdnum`, which knows each country's format and check digits. This works offline and does not show that a number is registered.

### Commands

The corpus run makes 13 Azure analyze transactions (14 pages). Each `process_document.py` run saves nothing. It makes one Azure call and two OpenAI calls, the second for the GL suggestion described in the next slice.

```bash
cd backend
uv run --locked --no-sync ruff check app scripts

# Fields and issue codes for the whole corpus
uv run --locked --no-sync python scripts/evaluate_corpus.py --save-raw data/raw

# Repeat on the saved responses, no Azure calls
uv run --locked --no-sync python scripts/evaluate_corpus.py --replay data/raw

# The full chain on one file
uv run --locked --no-sync python scripts/process_document.py ../samples/generated/08-en-total-mismatch.pdf

# Delete the saved responses
rm -r data/raw
```

### What you should observe

12 of 13 documents match the manifest, now including issue codes. `08-en-total-mismatch.pdf` reports `invoice_total_mismatch`: 100.00 plus 21.00 is 121.00, but the total is 125.00.

`05-nl-missing-vendor-vat.pdf` still fails. Azure misses its purchase order, so it also gets a `purchase_order_missing` warning. The planned LLM extraction should fix both.

Keep in mind:

- `duplicate_invoice` for `10-de-duplicate.pdf` is printed as not checked. It needs stored invoices.
- The confidence rule uses Azure's document-level score, because single fields often score below 0.80 on correct invoices.
- If an invoice has no subtotal or VAT total, the `totals_not_checked` warning says the total was not checked. A receipt without a VAT total gets an error instead.
- The rule is subtotal + VAT = total. An invoice with a separate discount or a receipt with a tip can be reported as a mismatch.
- The manifest has no line items or addresses, so the evaluator does not compare them. Azure returns no line item for `11-fr-scan-quality.png`, although one is printed. No rule reports this yet.

### Checkpoint

- [ ] Backend lint passes.
- [ ] The evaluator reports the result above.
- [ ] `process_document.py` prints the fields and the mismatch for `08-en-total-mismatch.pdf`.

## Slice: GL account suggestion

### Outcome

`process_document` now ends by suggesting one of ten fictional Northstar expense accounts, for invoices and receipts. The result has a `gl_suggestion` with the account and a short reason.

### Why

Choosing an account means understanding what was bought, in any language, which suits a model. The accounts themselves are company policy, so they live in code: `backend/app/accounting/catalog.py`. Strict structured output limits the model to those ten codes or null, and the account name always comes from our catalog.

The call is in `backend/app/providers/openai_gl_suggestion.py`. It runs after validation and sends only normalized fields: document type, supplier name, currency, subtotal, total, and line items. The file, VAT IDs, and addresses are not sent.

The suggestion is not a decision. It does not change the issues, and a reviewer still has to select the account.

### Commands

The evaluator makes 13 OpenAI calls, four at a time. It needs saved Azure responses; creating them makes 13 Azure transactions (14 pages).

```bash
cd backend
uv run --locked --no-sync ruff check app scripts

uv run --locked --no-sync python scripts/evaluate_corpus.py --save-raw data/raw
uv run --locked --no-sync python scripts/evaluate_gl_suggestion.py data/raw

# The full chain on the receipt: two OpenAI calls, one Azure call
uv run --locked --no-sync python scripts/process_document.py ../samples/generated/13-nl-fuel-receipt.png

# Delete the saved responses
rm -r data/raw
```

### What you should observe

The evaluator ends with `13/13 suggestions match the expected account`. The fuel receipt gets `6400 Vehicle fuel`.

Keep in mind:

- Most sample invoices only say `Facility service item 1`, so those suggestions rest on the supplier name. The reason says so. Real invoices with clear line items give better evidence.
- The expected accounts are our own reading of the samples and are listed in the evaluator, not the manifest.
- `account` is null when the document does not show what was bought.
- If the OpenAI call fails, `process_document` fails as a whole, like the earlier steps.

### Checkpoint

- [ ] Backend lint passes.
- [ ] The GL evaluator reports the result above.
- [ ] `process_document.py` prints a `gl_suggestion` for the receipt.

## Slice: local PostgreSQL service

### Outcome

`backend/compose.yaml` runs PostgreSQL 18 with a named volume, a health check, and the `unless-stopped` restart policy. It listens on `127.0.0.1` only. It replaces SQLite as the planned store. `backend/app/database.py` creates the SQLAlchemy engine from the `POSTGRES_*` values in `backend/.env`, using the `psycopg[binary]` driver. No tables exist yet.

### Why

A database server that can be started with one command, keeps its data when the container is recreated, and reports when it is ready to accept connections.

### Commands

```bash
cd backend
uv sync --locked

# Copy the POSTGRES_* lines from .env.example into .env and set the password
docker compose up -d --wait
docker compose ps
docker compose exec postgres psql -U invoice -d invoice_review

# Connect through the application settings
uv run --locked --no-sync python -c "from app.database import get_engine; get_engine().connect().close(); print('connected')"

# Stop and keep the data
docker compose down

# Stop and delete the data
docker compose down -v
```

### What you should observe

`docker compose ps` shows the `postgres` service as `healthy`.

The user, password, and database name are applied only when the volume is first created. Changing them in `backend/.env` later has no effect on existing data.

### Checkpoint

- [ ] The service reports `healthy`.
- [ ] A table you create is still there after `docker compose down` and `up`.

## Slice: API health route

### Outcome

`backend/app/main.py` creates the FastAPI app with one route, `GET /health`.

### Why

It is the smallest way to confirm that the API process starts and answers. The route itself does not check PostgreSQL or any provider. From the next slice on, the app creates its tables at startup, so it needs `backend/.env` and a running database to start.

### Commands

```bash
cd backend
uv run --locked --no-sync ruff check app scripts
uv run --locked --no-sync uvicorn app.main:app --reload --port 8000

# In another terminal
curl http://localhost:8000/health
```

### What you should observe

The request returns `{"status":"ok"}`. The interactive API docs are at `http://localhost:8000/docs`.

### Checkpoint

- [ ] Backend lint passes.
- [ ] The health route returns `{"status":"ok"}`.

## Slice: document review API

### Outcome

| Route | Result |
| --- | --- |
| `GET /api/accounting/gl-accounts` | The GL catalog |
| `GET /api/invoices` | Stored document reviews, newest first |
| `POST /api/invoices` | Processes one uploaded PDF, PNG or JPEG (multipart field `file`, at most 4 MB) and stores the review |
| `DELETE /api/invoices/{id}` | Deletes the review and its uploaded file |

Receipts use the same routes as invoices.

### Why

`routes.py` handles HTTP, `service.py` runs the workflow, `repository.py` talks to PostgreSQL, and `storage.py` handles the files. Each review is one row in `document_reviews`, with the full pipeline result in a `JSONB` column. Files are stored in `backend/data/uploads/` under the review ID, so a client's file name is never used as a path.

The upload is stored only after processing succeeds, so a failed upload leaves nothing behind. On delete, the file goes before the row is committed: if the file cannot be deleted, the row stays and the delete can be retried.

### Commands

Each upload makes two OpenAI calls and one Azure call.

```bash
cd backend
docker compose up -d --wait
uv run --locked --no-sync ruff check app scripts
uv run --locked --no-sync uvicorn app.main:app --reload --port 8000

# In another terminal, from the repository root
curl http://localhost:8000/api/accounting/gl-accounts
curl -F "file=@samples/generated/08-en-total-mismatch.pdf;type=application/pdf" http://localhost:8000/api/invoices
curl http://localhost:8000/api/invoices

# Use the id from the response
curl -i -X DELETE http://localhost:8000/api/invoices/<id>
```

### What you should observe

The upload returns `201` with the review, including the `invoice_total_mismatch` issue. The delete returns `204`, and the file is gone from `backend/data/uploads/`.

| Status | Meaning |
| --- | --- |
| 404 | No review has this ID |
| 413 | The file is larger than 4 MB |
| 415 | The file is not a PDF, PNG or JPEG, or its content does not match its type |
| 422 | The request is invalid, the file is damaged, or it does not contain exactly one invoice or receipt |
| 502 | OpenAI or Azure failed; the server log has the details |

Keep in mind:

- The request waits until processing is finished, which takes several seconds.
- Duplicate invoices are not detected yet.
- Startup creates missing tables but does not change existing ones. After changing `models.py`, recreate the table.

### Checkpoint

- [ ] Backend lint passes.
- [ ] An uploaded sample appears first in the list.
- [ ] Deleting it removes the row and the file.

Continue with the [online tutorial](https://learn.datalumina.com/docs/invoice-review).
