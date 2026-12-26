# FusionCharts with Django

A page for each year, from a view and a template. The view asks the database how much each country grew, and `json_script` hands the rows to the chart.

You need [uv](https://docs.astral.sh/uv/), which brings Python along.

```sh
uv run python manage.py migrate
uv run python manage.py loaddata solar
uv run python manage.py runserver
```

Then open http://localhost:8000. Before the site goes live, set `DJANGO_SECRET_KEY` and `DJANGO_ALLOWED_HOSTS`, and set `DJANGO_DEBUG` to `0`.
