from fastapi import APIRouter

from app.accounting.catalog import GL_CATALOG, GLAccount

router = APIRouter(prefix="/api/accounting", tags=["accounting"])


@router.get("/gl-accounts")
def list_gl_accounts() -> list[GLAccount]:
    return list(GL_CATALOG.values())
