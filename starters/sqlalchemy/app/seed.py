import json
from pathlib import Path

from app.db import SessionLocal, engine
from app.models import Base, Country, Output

# Safe to run again: it starts from empty tables. Saving a country saves its years with it.
solar = json.loads((Path(__file__).parent / "solar.json").read_text())
Base.metadata.drop_all(engine)
Base.metadata.create_all(engine)
with SessionLocal.begin() as session:
    for country in solar["countries"]:
        output = [Output(year=year, twh=twh) for year, twh in zip(solar["years"], country["twh"], strict=True)]
        session.add(Country(name=country["name"], output=output))
print(f"Saved {len(solar['countries'])} countries")
