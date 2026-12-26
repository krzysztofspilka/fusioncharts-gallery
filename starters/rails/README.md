# FusionCharts with Ruby on Rails

A tile for each country, from one partial. Active Record loads the figures, and the partial leaves them in the tile for its chart.

You need Ruby 3.4 or newer.

```sh
bundle install
bin/rails db:prepare
bin/rails server
```

Then open http://localhost:3000. Before the site goes live, set `SECRET_KEY_BASE`.
