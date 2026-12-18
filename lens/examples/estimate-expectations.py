#!/usr/bin/env python3
"""
Expected figures for the statistic and estimate cases in examples/, worked out without Lens.

This script shares no code with src/estimates. It reads the example files, picks each case's
observations by hand-written rules (below), and computes the figures with Python's own
arithmetic: exact fractions for statistics; ordinary least squares, the median absolute
deviation, the moving range, Pearson's r with Fisher's z, and the sample standard deviation
for estimates. Quantiles of Student's t and of chi-square come from published tables, not
from code. Each figure is then rounded the way the README says Lens states it:

  statistics   exact; a mean that does not terminate is checked in the sentence ("about …")
  estimates    to the step of about three significant figures of the largest of the figure
               and its range (10^(floor(log10(largest)) - 2)), never finer than 1 for a count
               of whole things; ratios (r, R²) at two decimals; z at one decimal

Run:  python3 examples/estimate-expectations.py
It prints, per case, the figures to put in the example's "estimates" entry.
"""
import json
import math
import os
from fractions import Fraction

HERE = os.path.dirname(os.path.abspath(__file__))

# Student's t, two-sided 95% (the 0.975 quantile), from standard tables.
T975 = {2: 4.302653, 4: 2.776445, 6: 2.446912}
# Chi-square quantiles, from standard tables: (0.975, 0.025) by degrees of freedom.
CHI2 = {7: (16.012764, 1.689869)}
Z975 = 1.959964


def load(path):
    with open(os.path.join(HERE, path + '.json')) as handle:
        return json.load(handle)


def frac(value):
    return Fraction(str(value))


def rnd(value, step):
    """Round half up to a multiple of step; return a canonical decimal string."""
    multiple = math.floor(value / step + 0.5) * step
    places = 0 if step >= 1 else round(-math.log10(step))
    text = f'{multiple:.{places}f}'
    if '.' in text:
        text = text.rstrip('0').rstrip('.')
    return '0' if text in ('-0', '') else text


def step_for(values, floor=0.0):
    largest = max(abs(v) for v in values)
    if largest == 0:
        return floor or 0.01
    return max(10 ** (math.floor(math.log10(largest)) - 2), floor)


def exact(value):
    """A Fraction as a terminating decimal string, or None when it does not terminate."""
    den = value.denominator
    for p in (2, 5):
        while den % p == 0:
            den //= p
    if den != 1:
        return None
    sign = '-' if value < 0 else ''
    value = abs(value)
    whole = value.numerator // value.denominator
    rest = value - whole
    digits = ''
    while rest:
        rest *= 10
        digit = rest.numerator // rest.denominator
        digits += str(digit)
        rest -= digit
    return sign + str(whole) + ('.' + digits if digits else '')


def median(values):
    s = sorted(values)
    n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2


def statistics(pairs):
    values = [v for _, v in pairs]
    n = len(values)
    mean = sum(values, Fraction(0)) / n
    low = min(pairs, key=lambda p: p[1])
    high = max(pairs, key=lambda p: p[1])
    return {
        'count': str(n),
        'mean (exact or not)': exact(mean) or f'does not terminate: {float(mean):.6f}',
        'median': exact(median(values)),
        'min': f'{exact(low[1])} ({low[0]})',
        'max': f'{exact(high[1])} ({high[0]})',
    }


def ols(ys):
    n = len(ys)
    ts = list(range(n))
    tbar = sum(ts) / n
    ybar = sum(ys) / n
    sxx = sum((t - tbar) ** 2 for t in ts)
    sxy = sum((t - tbar) * (y - ybar) for t, y in zip(ts, ys))
    syy = sum((y - ybar) ** 2 for y in ys)
    b = sxy / sxx
    a = ybar - b * tbar
    sse = sum((y - (a + b * t)) ** 2 for t, y in zip(ts, ys))
    r2 = 1 - sse / syy if syy else 1.0
    s = math.sqrt(sse / (n - 2))
    return a, b, r2, s, sxx, tbar


def trend(ys):
    n = len(ys)
    a, b, r2, s, sxx, _ = ols(ys)
    half = T975[n - 2] * s / math.sqrt(sxx)
    step = step_for([b, b - half, b + half])
    return {'slope': rnd(b, step), 'slope-lower': rnd(b - half, step), 'slope-upper': rnd(b + half, step), 'r2': rnd(r2, 0.01)}


def forecast(ys, keys_ahead, whole=False):
    n = len(ys)
    a, b, r2, s, sxx, tbar = ols(ys)
    out = {'r2': rnd(r2, 0.01)}
    if r2 >= 0.3:
        out['model'] = 'linear'
        t = T975[n - 2]
        for h, key in enumerate(keys_ahead, start=1):
            t0 = n - 1 + h
            y = a + b * t0
            half = t * s * math.sqrt(1 + 1 / n + (t0 - tbar) ** 2 / sxx)
            step = step_for([y, y - half, y + half], 1 if whole else 0)
            out[f'forecast:{key}'] = rnd(y, step)
            out[f'lower:{key}'] = rnd(y - half, step)
            out[f'upper:{key}'] = rnd(y + half, step)
    else:
        out['model'] = 'moving-average'
        level = sum(ys[-3:]) / 3
        errors = [ys[i] - sum(ys[i - 3:i]) / 3 for i in range(3, n)]
        m = len(errors)
        s1 = math.sqrt(sum(e * e for e in errors) / m)
        t = T975[max(1, m - 1)]
        for h, key in enumerate(keys_ahead, start=1):
            half = t * s1 * math.sqrt(h)
            step = step_for([level, level - half, level + half], 1 if whole else 0)
            out[f'forecast:{key}'] = rnd(level, step)
            out[f'lower:{key}'] = rnd(level - half, step)
            out[f'upper:{key}'] = rnd(level + half, step)
    return out


def anomalies(pairs, over_time):
    values = [v for _, v in pairs]
    med = median(values)
    mad = median([abs(v - med) for v in values])
    flagged = []
    for key, v in pairs:
        z = 0.6745 * (v - med) / mad
        if abs(z) >= 3.5:
            flagged.append((key, 'level', round(z, 1)))
    if over_time:
        changes = [(pairs[i][0], values[i] - values[i - 1]) for i in range(1, len(values))]
        cvals = [c for _, c in changes]
        cmed = median(cvals)
        cmad = median([abs(c - cmed) for c in cvals])
        for key, c in changes:
            z = 0.6745 * (c - cmed) / cmad
            if abs(z) >= 3.5:
                flagged.append((key, 'change', round(z, 1)))
    reach = 3.5 * mad / 0.6745
    step = step_for([med, med + reach])
    lower = max(0, med - reach) if all(v >= 0 for v in values) else med - reach
    order = {key: i for i, (key, _) in enumerate(pairs)}
    flagged.sort(key=lambda f: (order[f[0]], 0 if f[1] == 'level' else 1))
    return {'median': rnd(med, step), 'usual-lower': rnd(lower, step), 'usual-upper': rnd(med + reach, step), 'flagged': [f[0] for f in flagged], 'detail': flagged}


def control(pairs, whole=False):
    values = [float(v) for _, v in pairs]
    mean = sum(values) / len(values)
    mr = sum(abs(values[i] - values[i - 1]) for i in range(1, len(values))) / (len(values) - 1)
    sigma = mr / 1.128
    step = step_for([mean + 3 * sigma, mean - 3 * sigma, mean], 1 if whole else 0)
    outside = [key for key, v in pairs if abs(float(v) - mean) > 2 * sigma]
    return {
        'center': rnd(mean, step), 'warning-lower': rnd(mean - 2 * sigma, step), 'warning-upper': rnd(mean + 2 * sigma, step),
        'action-lower': rnd(mean - 3 * sigma, step), 'action-upper': rnd(mean + 3 * sigma, step), 'outside': outside,
    }


def correlation(xs, ys):
    n = len(xs)
    mx = sum(xs) / n
    my = sum(ys) / n
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    r = sxy / math.sqrt(sxx * syy)
    z = math.atanh(r)
    half = Z975 / math.sqrt(n - 3)
    return {'r': rnd(r, 0.01), 'r-lower': rnd(math.tanh(z - half), 0.01), 'r-upper': rnd(math.tanh(z + half), 0.01), 'pairs': str(n)}


def spread(values):
    n = len(values)
    mean = sum(values) / n
    sd = math.sqrt(sum((v - mean) ** 2 for v in values) / (n - 1))
    hi_q, lo_q = CHI2[n - 1]
    lower = math.sqrt((n - 1) * sd * sd / hi_q)
    upper = math.sqrt((n - 1) * sd * sd / lo_q)
    step = step_for([sd, lower, upper])
    return {'sd': rnd(sd, step), 'sd-lower': rnd(lower, step), 'sd-upper': rnd(upper, step)}


# ───────── The cases ─────────

def chart_pairs(path):
    data = load(path)['source']['dataSource']['data']
    return [(item['label'], frac(item['value'])) for item in data]


def daily_totals(path, month=None):
    rows = load(path)['source']['rows']
    totals = {}
    for row in rows:
        if month and not row['date'].startswith(month):
            continue
        totals[row['date']] = totals.get(row['date'], 0) + row['sign_ups']
    return [(key, Fraction(totals[key])) for key in sorted(totals)]


def series_of(path, name):
    source = load(path)['source']['dataSource']
    labels = [item['label'] for item in source['categories'][0]['category']]
    for dataset in source['dataset']:
        if dataset['seriesname'] == name:
            return [(labels[i], frac(item['value'])) for i, item in enumerate(dataset['data'])]
    raise KeyError(name)


def rate_pairs(path, month):
    rows = load(path)['source']['rows']
    # Rates are read in percent units: a fraction 0.0235 is 2.35%.
    return [(row['supplier'], frac(row['defect_rate']) * 100) for row in rows if row['month'] == month]


def main():
    cases = {
        'first-response: median across channels (statistics)': statistics(chart_pairs('customer-operations/first-response-time-by-channel')),
        'daily sign-ups: average daily total in March (statistics)': statistics(daily_totals('product-growth/daily-sign-ups-by-channel', '2026-03')),
        'feature adoption: average across tiers (statistics)': statistics(chart_pairs('product-growth/feature-adoption-by-tier')),
        'quota: average across reps (statistics)': statistics(chart_pairs('sales/q3-quota-attainment-by-rep')),
        'supplier defect rate: average across suppliers in November (statistics)': statistics(rate_pairs('supply-chain/supplier-defect-rate', '2026-11')),
        'weekly active users: Small business trend': trend([float(v) for _, v in series_of('product-growth/weekly-active-users-by-segment', 'Small business')]),
        'weekly active users: Student forecast': forecast([float(v) for _, v in series_of('product-growth/weekly-active-users-by-segment', 'Student')], ['2026-11-01', '2026-11-08'], whole=True),
        'daily sign-ups: unusual values (anomalies)': anomalies(daily_totals('product-growth/daily-sign-ups-by-channel'), over_time=True),
        'daily sign-ups: control limits': control(daily_totals('product-growth/daily-sign-ups-by-channel'), whole=True),
        'landing page: conversion trend (percent units)': trend([float(v) * 100 for _, v in chart_pairs('marketing/landing-page-conversion-redesign')]),
        'landing page: conversion forecast (percent units)': forecast([float(v) * 100 for _, v in chart_pairs('marketing/landing-page-conversion-redesign')], ['2026-11-02', '2026-11-09']),
        'SLA resolution rate: forecast for next month': forecast([float(v) for _, v in chart_pairs('customer-operations/sla-resolution-rate-by-month')], ['2026-12', '2027-01']),
        'cost per lead: spend and leads correlation': correlation(
            [row['spend'] for row in load('marketing/cost-per-lead-by-campaign')['source']['rows']],
            [row['leads'] for row in load('marketing/cost-per-lead-by-campaign')['source']['rows']],
        ),
        'quota: unusual reps (anomalies)': anomalies(chart_pairs('sales/q3-quota-attainment-by-rep'), over_time=False),
        'quota: spread': spread([float(v) for _, v in chart_pairs('sales/q3-quota-attainment-by-rep')]),
    }
    for name, figures in cases.items():
        print(f'== {name}')
        for key, value in figures.items():
            print(f'   {key}: {value}')


if __name__ == '__main__':
    main()
