from sqlalchemy import ForeignKey
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Country(Base):
    __tablename__ = "country"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(unique=True)
    output: Mapped[list["Output"]] = relationship(back_populates="country", cascade="all, delete-orphan")


class Output(Base):
    """Solar electricity one country made in one year, in terawatt-hours."""

    __tablename__ = "output"

    country_id: Mapped[int] = mapped_column(ForeignKey("country.id"), primary_key=True)
    year: Mapped[int] = mapped_column(primary_key=True)
    twh: Mapped[float]
    country: Mapped[Country] = relationship(back_populates="output")
