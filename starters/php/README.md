# FusionCharts with PHP

One page of plain PHP. It reads a file, ranks the countries for every year, and `json_encode()` hands the places to the chart.

You need PHP 8.4 or newer, and no packages.

```sh
php -S localhost:8000 -t public
```

Then open http://localhost:8000. A web server needs `public` as its root, and has to send addresses that aren't files to `index.php`.
