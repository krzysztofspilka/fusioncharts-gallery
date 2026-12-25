from pathlib import Path

from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session, aliased, sessionmaker

from app.models import Country, Output

engine = create_engine(f"sqlite:///{Path(__file__).parent.parent / 'solar.db'}")
SessionLocal = sessionmaker(engine)


def growth(session: Session, since: int, until: int):
    """Each country's output in the later year, and how many times the earlier one that is."""
    before, after = aliased(Output), aliased(Output)
    return session.execute(
        select(Country.name, after.twh, func.round(after.twh / before.twh, 1).label("times"))
        .join(before, before.country_id == Country.id)
        .join(after, after.country_id == Country.id)
        .where(before.year == since, after.year == until)
        .order_by(after.twh.desc())
    ).all()
