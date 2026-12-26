from django.db.models import F, FloatField, OuterRef, Subquery
from django.http import Http404
from django.shortcuts import render

from solar.models import Output

YEARS = range(2019, 2025)


def show_year(request, year=YEARS[-1]):
    """One page for each year. The database works out how much every country grew on the year before."""
    if year not in YEARS:
        raise Http404
    before = Output.objects.filter(country=OuterRef("country"), year=year - 1).values("twh")
    rows = Output.objects.filter(year=year).annotate(growth=(F("twh") / Subquery(before, output_field=FloatField()) - 1) * 100)
    return render(request, "solar/year.html", {"year": year, "years": YEARS, "rows": list(rows.order_by("-twh").values("country", "twh", "growth"))})
