from enum import StrEnum

from pydantic import BaseModel, ConfigDict


class GLAccountCode(StrEnum):
    CLEANING_SERVICES = "6100"
    CLEANING_SUPPLIES = "6110"
    BUILDING_MAINTENANCE = "6200"
    ELECTRICAL = "6210"
    PLUMBING = "6220"
    SAFETY = "6230"
    GROUNDS = "6240"
    EQUIPMENT = "6300"
    VEHICLE_FUEL = "6400"
    OFFICE_GENERAL = "6500"


class GLAccount(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    code: GLAccountCode
    name: str
    description: str


# Northstar's fictional chart of expense accounts.
GL_CATALOG = {
    account.code: account
    for account in (
        GLAccount(
            code=GLAccountCode.CLEANING_SERVICES,
            name="Cleaning services",
            description="Contract cleaning, window cleaning and janitorial work by a supplier",
        ),
        GLAccount(
            code=GLAccountCode.CLEANING_SUPPLIES,
            name="Cleaning supplies",
            description="Detergents, paper products and other cleaning consumables",
        ),
        GLAccount(
            code=GLAccountCode.BUILDING_MAINTENANCE,
            name="Building maintenance and repairs",
            description="General upkeep, servicing and repairs not covered by a specific trade",
        ),
        GLAccount(
            code=GLAccountCode.ELECTRICAL,
            name="Electrical services",
            description="Electrical installation, lighting and electrical repairs",
        ),
        GLAccount(
            code=GLAccountCode.PLUMBING,
            name="Plumbing and water services",
            description="Plumbing, drainage, water systems and leak repairs",
        ),
        GLAccount(
            code=GLAccountCode.SAFETY,
            name="Safety inspections and compliance",
            description="Lift, fire and equipment safety inspections and certification",
        ),
        GLAccount(
            code=GLAccountCode.GROUNDS,
            name="Grounds maintenance",
            description="Gardening, landscaping and upkeep of outdoor areas",
        ),
        GLAccount(
            code=GLAccountCode.EQUIPMENT,
            name="Equipment and tools",
            description="Purchase or rental of tools, machines and facility equipment",
        ),
        GLAccount(
            code=GLAccountCode.VEHICLE_FUEL,
            name="Vehicle fuel",
            description="Petrol, diesel and charging costs for company travel",
        ),
        GLAccount(
            code=GLAccountCode.OFFICE_GENERAL,
            name="Office and general expenses",
            description="Office supplies, postage and small general business purchases",
        ),
    )
}
