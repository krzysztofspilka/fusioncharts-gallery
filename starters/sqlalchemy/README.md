# FusionCharts with SQLAlchemy and FastAPI

Python keeps the data and answers the questions. FastAPI checks every request, and the page only draws what comes back.

You need [uv](https://docs.astral.sh/uv/), which brings Python along.

```sh
pnpm install
pnpm seed
pnpm dev
```

Then open http://localhost:5173. `pnpm build` makes the page and `pnpm start` serves everything at http://localhost:3001. FastAPI writes its own API page at http://localhost:3001/docs.
