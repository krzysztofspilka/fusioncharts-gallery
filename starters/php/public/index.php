<?php

declare(strict_types=1);

require __DIR__ . '/../ranks.php';

const STARTS = [2014, 2017, 2020];
const LAST_YEAR = 2024;

// The address holds the first year to show, such as /2017. Without one, the page shows them all.
$path = trim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
$start = $path === '' ? STARTS[0] : (int) $path;
if (!in_array($start, STARTS, true)) {
    http_response_code(404);
    exit('This page does not exist.');
}

$years = range($start, LAST_YEAR);
$table = ['years' => $years, 'countries' => ranks(solar(), $years)];
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="data:,">
    <title>Solar ranking since <?= $start ?></title>
    <link rel="stylesheet" href="/tokens.css">
    <link rel="stylesheet" href="/page.css">
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js" defer></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.powercharts.js" defer></script>
    <script src="https://cdn.fusioncharts.com/fusioncharts/latest/themes/fusioncharts.theme.fusion.js" defer></script>
    <script src="/chart.js" defer></script>
  </head>
  <body>
    <main>
      <h1>Who makes the most solar electricity</h1>
      <div class="card">
        <nav aria-label="First year">
          <?php foreach (STARTS as $year): ?>
            <a href="/<?= $year ?>/"<?= $year === $start ? ' aria-current="page"' : '' ?>>Since <?= $year ?></a>
          <?php endforeach ?>
        </nav>
        <div id="chart" role="img" aria-label="The place each country takes, year by year since <?= $start ?>"></div>
      </div>
    </main>
    <?php // JSON_HEX_TAG keeps the data from closing the script tag. chart.js reads it from here. ?>
    <script type="application/json" id="table"><?= json_encode($table, JSON_HEX_TAG | JSON_THROW_ON_ERROR) ?></script>
  </body>
</html>
