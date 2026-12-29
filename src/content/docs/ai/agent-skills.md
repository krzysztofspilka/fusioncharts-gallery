---
title: Agent skills
line: Teach your coding assistant to build charts
search: Agent skills for building charts with AI
description: Add the six FusionCharts skills to your coding assistant. Each skill teaches it one task, such as how to build a dashboard.
---

A skill is a text file with instructions that a coding assistant reads before it starts a task. FusionCharts has six skills. Each skill describes one task from start to end, and says what the assistant must check when it is done.

Use the skills when an assistant builds charts in your project. Everyone in your team then gets the same steps and the same checks. For a single chart, [one docs page](/docs/ai/overview#create-your-first-chart-with-an-assistant) is enough.

The skills use an [open format](https://agentskills.io) that many assistants read. The table in [Add the skills to your project](#add-the-skills-to-your-project) shows where three of them keep the files.

## The six FusionCharts skills

| Skill | What it does |
| --- | --- |
| `fusioncharts-chart` | Picks a chart type, writes it for your framework and checks that it draws |
| `fusioncharts-dashboard` | Puts the number people need first, then arranges the charts around it |
| `fusioncharts-map` | Finds the right map and matches your place names to its regions |
| `fusioncharts-theme` | Turns your colors and fonts into a theme every chart can use |
| `fusioncharts-accessibility` | Adds keyboard control, then writes the text a screen reader speaks |
| `fusioncharts-upgrade` | Reads the change log and updates your charts to match |

You can add all six. At the start, the assistant reads only the name and the description of each skill. It reads the rest when your request fits.

## Add the skills to your project

This way works for every assistant. You need [Node.js](https://nodejs.org).

1. Open a terminal in the folder of your project.
2. Run this command:

   ```bash
   npx skills add fusioncharts/skills
   ```

3. Choose the assistants you use.
4. Check that the folder of your assistant contains the skills:

   | Assistant | Folder |
   | --- | --- |
   | Claude Code | `.claude/skills/` |
   | Cursor | `.agents/skills/` |
   | GitHub Copilot in VS Code | `.agents/skills/` |

5. Commit the new files, so that your whole team gets the skills.

These options change what the command does:

| Option | What it does |
| --- | --- |
| `--list` | Shows the skills and installs nothing |
| `--skill fusioncharts-chart` | Installs one skill |
| `-g` | Installs the skills for you in all your projects |

### Add the skills in Claude Code

In Claude Code you can also install the skills from a marketplace. Use this way or the command above. With both, each skill appears twice.

1. Type this in Claude Code:

   ```text
   /plugin marketplace add fusioncharts/skills
   ```

2. Type `/plugin` and open the **Discover** tab.
3. Choose the skills you want.

For details about this screen, see the [Claude Code docs](https://code.claude.com/docs/en/discover-plugins).

## Use a skill

Ask for the task. The assistant reads the skill that fits:

| Skill | Example of a request |
| --- | --- |
| Chart | Show the orders in `data/orders.json` by month, one line for each country |
| Dashboard | Build a page for the support team that shows whether we answer fast enough |
| Map | Color the states of the US by the numbers in this file |
| Theme | Make a chart theme from the colors in our `tokens.css` |
| Accessibility | Make every chart in `src/reports` work with a keyboard and a screen reader |
| Upgrade | Move our charts to the latest FusionCharts |

If the assistant starts without the skill, call the skill by its name. Type `/` and choose the skill from the list. Then add your request:

```text
/fusioncharts-dashboard Build a page for the support team that shows whether we
answer fast enough. The data is in data/tickets.json.
```

A skill contains the steps of a task. It doesn't know your data or the question that your chart answers. Put both into your request, as described in [What a prompt must contain](/docs/ai/prompts#what-a-prompt-must-contain).

## Add your team's rules to a skill

Each skill is a folder with the file `SKILL.md`. You can read and change this file. Read it before you use the skill, as you do with other code from outside your team.

To add your own rules, write two or three lines at the end of `SKILL.md`:

```md title="SKILL.md"
## How we do it here

- Use the theme "nova-light,house" from src/charts/theme.ts.
- Put the unit in the title, not on every value.
- Every chart needs a table with the same numbers under it.
```

Choose the right place for each rule:

- **In `SKILL.md`**, if the rule belongs to one task, such as a dashboard.
- **In `AGENTS.md`**, if the rule applies to all charts in the project. The assistant reads this file for every task.

## Update or remove the skills

Use these commands for skills that you added with `npx skills add`:

| Command | What it does |
| --- | --- |
| `npx skills list` | Shows the installed skills |
| `npx skills update` | Installs the latest version of the skills |
| `npx skills remove` | Removes skills |

An update can overwrite your changes in `SKILL.md`. Before you commit an update, compare the files in your version control and add your rules again.

In Claude Code, update skills from a marketplace in the **Marketplaces** tab of `/plugin`.

## Skills or the MCP server?

Skills teach the steps of a task. The [MCP server](/docs/ai/mcp-server) looks up facts while the assistant works.

| | Skills | MCP server |
| --- | --- | --- |
| What it is | Text files in your project | An address that your assistant calls |
| What it gives | The steps of a task, and the checks at the end | Facts from the docs, and a picture of the chart |
| Use it for | Whole tasks, such as a dashboard | Single questions, such as the name of a setting |
| Can you change it? | Yes, you have a copy | No |
| Does it need a connection to FusionCharts? | No | Yes |
| What FusionCharts receives | Nothing | What your assistant sends with a request |

You can use both. If you want only one, use the skills to build new charts, and the MCP server to repair existing charts.

> [!NOTE]
> Your assistant itself may send your files to the company that runs it. This doesn't depend on skills or the MCP server. Read the terms of your assistant.

## Common problems

| Problem | Cause and solution |
| --- | --- |
| The assistant doesn't use the skill | Call it by its name with `/`. If the skill isn't in the list, restart the assistant |
| The terminal doesn't find `npx` | Install [Node.js](https://nodejs.org). It contains `npx` |
| The skills are in one project only | This is the default. Add them again with `-g` |
| Every skill appears twice | You installed the skills in both ways. Remove one with `npx skills remove`, or in `/plugin` |

## Related

```tiles
- [Build with AI](/docs/ai/overview) All the ways to work with an assistant.
- [MCP server](/docs/ai/mcp-server) Let your assistant look up facts.
- [Build a dashboard](/docs/dashboards/overview) The task of the dashboard skill.
- [Create your own theme](/docs/themes/create-your-own) The task of the theme skill.
```
