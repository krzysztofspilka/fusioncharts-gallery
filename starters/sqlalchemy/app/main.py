from collections.abc import Iterator
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, Query
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db import SessionLocal, growth

app = FastAPI(title="Solar electricity")


def session() -> Iterator[Session]:
    with SessionLocal() as open_session:
        yield open_session


class Growth(BaseModel):
    name: str
    twh: float
    times: float


@app.get("/api/growth", response_model=list[Growth])
def read_growth(db: Annotated[Session, Depends(session)], since: Annotated[int, Query(ge=2018, le=2023)] = 2018):
    """The rows go out as they come from the database. FastAPI checks the year and describes the answer at /docs."""
    return [row._asdict() for row in growth(db, since, 2024)]


# After `pnpm build`, the same server hands out the page as well.
page = Path(__file__).parent.parent / "web" / "dist"
if page.is_dir():
    app.mount("/", StaticFiles(directory=page, html=True))
