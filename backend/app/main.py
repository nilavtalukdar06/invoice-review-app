from fastapi import FastAPI

app = FastAPI(title="Invoice Review Platform")

@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
