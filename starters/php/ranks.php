<?php

declare(strict_types=1);

/** Reads solar.csv into one row for each country, with its name and its output in every year. */
function solar(): array
{
    $lines = array_map(fn(string $line) => str_getcsv($line, escape: ''), file(__DIR__ . '/solar.csv', FILE_IGNORE_NEW_LINES));
    $head = array_shift($lines);

    return array_map(fn(array $line) => array_combine($head, $line), $lines);
}

/** The place each country takes in every year. Two countries with the same output share a place. */
function ranks(array $solar, array $years): array
{
    return array_map(fn(array $row) => [
        'country' => $row['country'],
        'places' => array_map(fn(int $year) => 1 + count(array_filter($solar, fn(array $other) => $other[$year] > $row[$year])), $years),
    ], $solar);
}
