---
title: FusionCharts with i18next
line: Charts in the language of each reader
search: i18next charts in every reader language
description: Translate the title and the units of a chart with i18next, and format its numbers the way each language does.
---

```integration i18next
```

i18next translates the text of an app while it runs. The chart takes its title and its number format from the same place, so both change with the language. In Arabic, the chart also reads from right to left.

## How the two work together

- i18next translates the title and the unit.
- The browser supplies the country names, and the digit grouping of each language.
- FusionCharts takes the separators as settings, so the axis follows as well.

The Code tab of the example holds every file, and the Install tab has the commands.

## Where it works best

- **International organizations:** one statistics page in several official languages
- **Online retail:** sales figures in the number format of each market
- **Travel:** booking trends for readers of Arabic or Hebrew
- **Manufacturing:** plant reports for teams in Germany and India

## Related

```tiles
- [Localization](/docs/customization/localization) Number formats and built-in texts.
- [Right-to-left text](/docs/customization/right-to-left) Charts in Arabic or Hebrew.
```
