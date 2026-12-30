<div align="center">

<img src="docs/logo.svg" alt="Invoice Review Platform logo" width="112" />

# Invoice Review Platform

**Upload a supplier invoice or receipt. Get structured data, validation checks and a suggested ledger account, then approve, reject or request a correction.**

![Python](https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.139-009688?logo=fastapi&logoColor=white)
![Pydantic AI](https://img.shields.io/badge/Pydantic_AI-1.107-E92063?logo=pydantic&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

[Features](#features) · [Architecture](#architecture) · [Getting started](#getting-started) · [Configuration](#configuration) · [API](#api-reference) · [Evaluation](#sample-documents-and-evaluation)

</div>

## Overview

Invoice Review Platform helps a finance team process incoming documents. It classifies each file, extracts its fields, checks them against a fixed set of rules and suggests a general ledger (GL) account. A person makes every final decision, and each review action is recorded in the document's history.

The project is configured for a sample company, **Northstar Facilities B.V.**, a European facilities management business. Its VAT ID, review policy and GL accounts are defined in code; see [Adapting it to your company](#adapting-it-to-your-company).

## Features

- **Invoices and receipts:** accepts PDF, PNG and JPEG files up to 4 MB, one document per file.
- **Automatic classification:** an OpenAI model decides whether a file is an invoice or a receipt.
- **Field extraction:** Azure Document Intelligence reads parties, dates, totals, VAT and line items.
- **Rule-based validation:** checks required fields, EU VAT ID formats, dates, totals and duplicates.
- **GL account suggestion:** picks one of ten expense accounts and explains why, or makes no suggestion when the evidence is too weak.
- **Review workflow:** approve, reject, reopen, change the GL account or request a correction.
- **Correction emails:** drafts an email listing what the supplier must fix. You send it from your own mail app.
- **Private workspaces:** each user signs in and sees only their own documents.

## Tech stack

|                                                                                                                                            | Area                             | Technology                                                      |
| :----------------------------------------------------------------------------------------------------------------------------------------: | -------------------------------- | --------------------------------------------------------------- |
|          <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" width="28" alt="React" />           | User interface                   | React 19, React Router 8, TanStack Query 5                      |
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg" width="28" alt="Tailwind CSS" /> | Styling                          | Tailwind CSS 4, shadcn, Base UI                                 |
|          <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitejs/vitejs-original.svg" width="28" alt="Vite" />          | Frontend tooling                 | Vite 8, TypeScript 6, ESLint, pnpm                              |
|       <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" width="28" alt="FastAPI" />        | API                              | FastAPI, Pydantic 2, Uvicorn                                    |
|         <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg" width="28" alt="Python" />         | Backend tooling                  | Python 3.12+, uv, Ruff                                          |
|   <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg" width="28" alt="PostgreSQL" />   | Database                         | PostgreSQL through SQLAlchemy 2 and psycopg 3                   |
|          <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/azure/azure-original.svg" width="28" alt="Azure" />           | Extraction                       | Azure Document Intelligence prebuilt invoice and receipt models |
|                                                                     🧠                                                                     | Classification and GL suggestion | OpenAI through Pydantic AI                                      |
|                                                                     🪣                                                                     | File storage                     | Amazon S3 with presigned URLs                                   |

## Architecture

```mermaid
flowchart LR
    user([Finance reviewer]) --> web["React app"]
    web -->|"JSON + bearer token"| api["FastAPI backend"]
    web <-->|"Presigned PUT and GET"| s3[("Amazon S3")]
    api -->|"Read, store and delete files"| s3
    api -->|"Users, reviews and events"| db[("PostgreSQL")]
    api -->|"Classify and suggest account"| openai["OpenAI"]
    api -->|"Extract fields"| azure["Azure Document Intelligence"]
```

The browser sends files straight to S3 using a presigned URL that is valid for five minutes. The backend then reads the file, runs the pipeline and stores the result.

### Processing a document

```mermaid
sequenceDiagram
    actor User
    participant Web as React app
    participant API as FastAPI
    participant S3 as Amazon S3
    participant AI as OpenAI
    participant Azure as Azure Document<br/>Intelligence
    participant DB as PostgreSQL

    User->>Web: Choose files
    Web->>API: POST /api/invoices/uploads
    API-->>Web: Upload ID and presigned URL
    Web->>S3: PUT file to incoming/
    Web->>API: POST /api/invoices
    API->>S3: Read the upload
    API->>API: Check the file signature
    API->>AI: Invoice or receipt?
    AI-->>API: Document type
    API->>Azure: Analyze with the matching model
    Azure-->>API: Extracted fields
    API->>API: Normalize and validate
    API->>AI: Suggest a GL account
    AI-->>API: Account and reason
    API->>DB: Check for duplicates and add the review
    API->>S3: Save to documents/
    API->>DB: Commit
    API->>S3: Delete the incoming file
    API-->>Web: Document review
```

Processing happens within the `POST /api/invoices` request. The app processes up to two files at a time and queues the rest.

### Review workflow

```mermaid
stateDiagram-v2
    state "Correction requested" as Correction
    [*] --> Pending
    Pending --> Approved: Approve
    Pending --> Rejected: Reject
    Pending --> Correction: Request correction
    Correction --> Approved: Approve
    Correction --> Rejected: Reject
    Approved --> Pending: Reopen
    Rejected --> Pending: Reopen
```

- Approval requires a GL account. It also requires a reason if the document has errors or duplicates one that is already approved.
- Rejection always requires a reason.
- The GL account can change only while a document is pending or awaiting a correction.
- Corrections can be requested for invoices, not receipts.

### Data model

```mermaid
erDiagram
    users ||--o{ document_reviews : owns
    document_reviews ||--o{ review_events : has
    users {
        uuid id PK
        string email UK
        string password_hash
        timestamptz created_at
    }
    document_reviews {
        uuid id PK
        uuid owner_id FK
        string file_name
        string media_type
        timestamptz created_at
        jsonb result
    }
    review_events {
        bigint id PK
        uuid review_id FK
        timestamptz created_at
        string type
        jsonb data
    }
```

`result` holds the extracted fields, normalized fields, issues and GL suggestion. The current status and GL account are not stored in columns; they are worked out from `review_events`. Deleting a document also deletes its events and stored file.

## Validation rules

| Check                                                | Applies to            | Severity |
| ---------------------------------------------------- | --------------------- | -------- |
| Required fields are present                          | Invoices and receipts | Error    |
| Supplier and customer VAT IDs have a valid EU format | Invoices              | Error    |
| Customer VAT ID matches the company                  | Invoices              | Error    |
| Due date is not before the invoice date              | Invoices              | Error    |
| Total is greater than zero                           | Invoices and receipts | Error    |
| Subtotal plus VAT equals the total, within 0.01      | Invoices and receipts | Error    |
| Invoice is not a duplicate                           | Invoices              | Error    |
| Purchase order is present                            | Invoices              | Warning  |
| Amounts needed to check the total are present        | Invoices and receipts | Warning  |
| Extraction confidence is at least 0.80               | Invoices and receipts | Warning  |

Two invoices are duplicates when they share an invoice number and a supplier. Suppliers are compared by VAT ID when both are valid, and otherwise by name. The check covers the signed-in user's documents and, on upload, skips those that were rejected or are awaiting a correction.

VAT IDs are checked for format only. The app does not confirm that they are registered.

## Getting started

### Prerequisites

- [Python](https://www.python.org/) 3.12 or later and [uv](https://docs.astral.sh/uv/)
- [Node.js](https://nodejs.org/) 22.22 or later and [pnpm](https://pnpm.io/) 11
- [Docker](https://www.docker.com/) for a local database, or a hosted PostgreSQL database such as [Neon](https://neon.tech/)
- An OpenAI API key, an Azure Document Intelligence resource and an Amazon S3 bucket

### 1. Clone the repository

```bash
git clone <repository-url> invoice-review-platform
cd invoice-review-platform
```

### 2. Prepare the S3 bucket

Keep the bucket private. The browser uploads directly to it, so add this CORS rule and change the origin when you deploy:

```json
[
  {
    "AllowedOrigins": ["http://localhost:5173"],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": ["Content-Type"]
  }
]
```

The AWS credentials need `s3:GetObject`, `s3:PutObject` and `s3:DeleteObject` on the bucket's objects, plus `s3:ListBucket` on the bucket. Without `s3:ListBucket`, S3 reports a missing upload as "access denied" instead of "not found".

Uploads that are never processed stay under `incoming/`. A lifecycle rule that expires that prefix keeps the bucket tidy.

### 3. Configure the backend

```bash
cd backend
cp .env.example .env
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

Use the printed value for `JWT_SECRET`, then fill in the rest of `.env` as described in [Configuration](#configuration).

### 4. Set up the database

**Local, with Docker.** Set `POSTGRES_PASSWORD` in `backend/.env`. The backend reads only `DATABASE_URL`, so replace the example value with one that matches the container:

```dotenv
POSTGRES_PASSWORD=<password>
DATABASE_URL=postgresql://invoice:<password>@127.0.0.1:5432/invoice_review
```

Percent-encode any special characters in the password inside the URL. Then start the container from `backend/`:

```bash
docker compose up -d --wait
```

**Hosted.** Set `DATABASE_URL` to your provider's connection string and skip Docker. For Neon, use the direct connection string. Prefer `sslmode=verify-full&sslrootcert=system`, which verifies the server's certificate; `sslmode=require` alone only encrypts the connection.

The backend creates missing tables when it starts.

### 5. Start the backend

```bash
uv sync
uv run uvicorn app.main:app --reload
```

The API runs at <http://localhost:8000>, with interactive documentation at <http://localhost:8000/docs>.

### 6. Start the frontend

In a second terminal, from the repository root:

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev
```

Open <http://localhost:5173>, create an account and upload a file from [`samples/generated`](samples/generated).

## Configuration

### Backend: `backend/.env`

| Variable                                                             |  Required   | Description                                             |
| -------------------------------------------------------------------- | :---------: | ------------------------------------------------------- |
| `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT`                               |     Yes     | Endpoint of the Azure resource                          |
| `AZURE_DOCUMENT_INTELLIGENCE_KEY`                                    |     Yes     | Key for the Azure resource                              |
| `OPENAI_API_KEY`                                                     |     Yes     | OpenAI API key                                          |
| `model`                                                              |     Yes     | OpenAI model used for classification and GL suggestions |
| `DATABASE_URL`                                                       |     Yes     | PostgreSQL connection string                            |
| `AWS_REGION`                                                         |     Yes     | Region of the S3 bucket                                 |
| `AWS_ACCESS_KEY_ID`                                                  |     Yes     | AWS access key ID                                       |
| `AWS_SECRET_ACCESS_KEY`                                              |     Yes     | AWS secret access key                                   |
| `AWS_SESSION_TOKEN`                                                  |     No      | Needed only for temporary AWS credentials               |
| `S3_BUCKET`                                                          |     Yes     | Bucket name, without dots                               |
| `JWT_SECRET`                                                         |     Yes     | Signs access tokens; at least 32 characters             |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Docker only | Configure the local container; the backend ignores them |

The `AZURE_OPENAI_*` entries in `.env.example` are not used by the current code.

### Frontend: `frontend/.env`

| Variable            | Default                 | Description                               |
| ------------------- | ----------------------- | ----------------------------------------- |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Address of the backend, set at build time |

### Adapting it to your company

| What to change                                                   | Where                                                                      |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Company name, VAT ID, total tolerance, minimum confidence        | [`backend/app/config.py`](backend/app/config.py)                           |
| GL accounts                                                      | [`backend/app/accounting/catalog.py`](backend/app/accounting/catalog.py)   |
| Instructions for the AI model, including the company description | [`backend/app/constants/prompts.py`](backend/app/constants/prompts.py)     |
| Validation rules                                                 | [`backend/app/invoices/validation.py`](backend/app/invoices/validation.py) |

## API reference

Except for registration, login and the health check, every endpoint requires an `Authorization: Bearer <token>` header. Tokens last seven days.

| Method   | Path                                         | Purpose                                   |
| -------- | -------------------------------------------- | ----------------------------------------- |
| `GET`    | `/health`                                    | Check that the server is running          |
| `POST`   | `/api/auth/register`                         | Create an account and get a token         |
| `POST`   | `/api/auth/login`                            | Sign in and get a token                   |
| `GET`    | `/api/auth/me`                               | Get the current user                      |
| `GET`    | `/api/accounting/gl-accounts`                | List the GL accounts                      |
| `GET`    | `/api/invoices`                              | List your documents, newest first         |
| `POST`   | `/api/invoices/uploads`                      | Get a presigned upload URL                |
| `POST`   | `/api/invoices`                              | Process an uploaded file                  |
| `GET`    | `/api/invoices/{review_id}/file`             | Get a temporary link to the original file |
| `POST`   | `/api/invoices/{review_id}/decision`         | Approve or reject                         |
| `POST`   | `/api/invoices/{review_id}/reopen`           | Reopen an approved or rejected document   |
| `PUT`    | `/api/invoices/{review_id}/gl-account`       | Change the GL account                     |
| `GET`    | `/api/invoices/{review_id}/correction-email` | Draft a correction email                  |
| `POST`   | `/api/invoices/{review_id}/correction-email` | Record that a correction email was sent   |
| `DELETE` | `/api/invoices/{review_id}`                  | Delete a document and its file            |

## Sample documents and evaluation

[`samples/generated`](samples/generated) contains 13 documents in English, Dutch, German and French: 12 invoices and one fuel receipt. They cover clean invoices, missing and invalid VAT IDs, a wrong total, a duplicate, a scan and a two-page file. [`samples/manifest.json`](samples/manifest.json) lists the expected fields and issues for each.

Run these scripts from `backend/`. They call the paid services noted below and need a complete `.env`.

| Command                                                 | What it does                                                                        | Calls         |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------- |
| `uv run scripts/process_document.py <file>`             | Runs the pipeline on one file and prints the result                                 | OpenAI, Azure |
| `uv run scripts/evaluate_classification.py`             | Compares document types with the manifest                                           | OpenAI        |
| `uv run scripts/evaluate_corpus.py --save-raw data/raw` | Compares extraction and validation with the manifest, and saves the Azure responses | Azure         |
| `uv run scripts/evaluate_corpus.py --replay data/raw`   | Repeats that comparison using the saved responses                                   | None          |
| `uv run scripts/evaluate_gl_suggestion.py data/raw`     | Compares GL suggestions with the expected accounts, using the saved responses       | OpenAI        |

To test only some samples, add filename prefixes such as `01 08` to an evaluation command.

## Project structure

```text
invoice-review-platform/
├── backend/
│   ├── app/
│   │   ├── accounting/    # GL account catalog
│   │   ├── auth/          # Registration, login and access tokens
│   │   ├── constants/     # AI instructions
│   │   ├── invoices/      # Review workflow, validation and storage
│   │   ├── pipelines/     # Document classification
│   │   ├── providers/     # S3, Azure and OpenAI integrations
│   │   ├── schemas/       # Request, response and document models
│   │   ├── config.py      # Settings and review policy
│   │   └── main.py        # FastAPI application
│   ├── scripts/           # Processing and evaluation scripts
│   └── compose.yaml       # Local PostgreSQL
├── docs/                  # README assets
├── frontend/
│   └── src/
│       ├── components/    # Layout and shared UI components
│       ├── features/      # Accounts, auth, documents, review and upload
│       ├── lib/           # API client, session and formatting
│       └── types/         # API types
└── samples/               # Test documents and expected results
```

## Development

| Task                              | Directory   | Command                |
| --------------------------------- | ----------- | ---------------------- |
| Lint the backend                  | `backend/`  | `uv run ruff check .`  |
| Format the backend                | `backend/`  | `uv run ruff format .` |
| Lint the frontend                 | `frontend/` | `pnpm lint`            |
| Type-check and build the frontend | `frontend/` | `pnpm build`           |
| Preview the production build      | `frontend/` | `pnpm preview`         |

## Before you deploy

- **Restrict CORS.** The API currently accepts requests from any origin.
- **Decide who can register.** Anyone who can reach the API can create an account.
- **Plan schema changes.** Tables are created automatically, but existing tables are not migrated.
- **Add automated tests.** The evaluation scripts measure results on the samples; there is no unit test suite.
- **Review your data obligations.** Uploaded documents are sent to OpenAI and Azure and stored in Amazon S3.
