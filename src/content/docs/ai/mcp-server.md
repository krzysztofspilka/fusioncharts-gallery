---
title: MCP server
line: Give your assistant the docs and a chart checker
search: MCP server for charts in coding assistants
description: Connect your coding assistant to the FusionCharts MCP server. The assistant can then search the docs and check its own charts.
---

The FusionCharts MCP server gives your AI assistant tools for charts. With these tools, the assistant searches the FusionCharts docs. It can also check a chart for wrong settings, and look at a picture of it. You ask in your own words, and the assistant chooses the tool.

MCP is the [Model Context Protocol](https://modelcontextprotocol.io/docs/getting-started/intro), an open standard that connects AI assistants to other systems. Every assistant that supports remote MCP servers can use this one.

Use the server when you work on charts often. For a single chart, it is faster to [give your assistant one docs page](/docs/ai/overview#create-your-first-chart-with-an-assistant).

You need an assistant that supports MCP, and a network that lets it reach `mcp.fusioncharts.com`.

## Connect your assistant

Every assistant uses the same address:

```text
https://mcp.fusioncharts.com/mcp
```

### Connect Claude Code

1. Open a terminal in the folder of your project.
2. Run this command:

   ```bash
   claude mcp add --transport http fusioncharts https://mcp.fusioncharts.com/mcp
   ```

3. Run `claude mcp list`. The list contains `fusioncharts`.

By default, only you get the server, and only in this project. To change this, write `--scope` before the name `fusioncharts`:

| Option | Who gets the server |
| --- | --- |
| No option | You, in this project |
| `--scope user` | You, in all your projects |
| `--scope project` | Everyone who works on this project |

`--scope project` writes the file `.mcp.json` into your project. Commit this file. Claude Code then asks each colleague once whether to use the server. For all options, see the [Claude Code docs](https://code.claude.com/docs/en/mcp).

### Connect Cursor

1. Create the file `.cursor/mcp.json` in your project. To use the server in all your projects, create `~/.cursor/mcp.json` instead.

   ```json title=".cursor/mcp.json"
   {
     "mcpServers": {
       "fusioncharts": {
         "url": "https://mcp.fusioncharts.com/mcp"
       }
     }
   }
   ```

2. Restart Cursor.
3. Open **Customize** in the sidebar, then **MCPs**. The list contains `fusioncharts`, and you can switch it on and off there.

Cursor asks you before it uses a tool of a server. For all options, see the [Cursor docs](https://cursor.com/docs/mcp).

### Connect VS Code

1. Create the file `.mcp.json` in the top folder of your project:

   ```json title=".mcp.json"
   {
     "mcpServers": {
       "fusioncharts": {
         "type": "http",
         "url": "https://mcp.fusioncharts.com/mcp"
       }
     }
   }
   ```

2. Open the Command Palette and run **MCP: List Servers**. The list contains `fusioncharts`.

Claude Code reads the same file, so one file serves both. To add the server with menus, run **MCP: Add Server** in the Command Palette. For all options, see the [VS Code docs](https://code.visualstudio.com/docs/agent-customization/mcp-servers).

### Connect another assistant

Open the MCP settings of your assistant and add a remote server:

| Field | Value |
| --- | --- |
| Name | `fusioncharts` |
| Address | `https://mcp.fusioncharts.com/mcp` |
| Type of connection, if the assistant asks | HTTP |

## Check that the assistant uses the server

Send this request:

```text
Use the fusioncharts tools. Which settings of a column chart move the legend?
Tell me which page of the docs you read.
```

If the server works, the assistant shows the name of the tool it calls, such as `search_docs`. If it answers without a tool, check the status of the server:

| Assistant | Where to look |
| --- | --- |
| Claude Code | `claude mcp list` in the terminal, or `/mcp` inside Claude Code |
| Cursor | **MCPs** in **Customize**, and "MCP Logs" in the Output panel |
| VS Code | **MCP: List Servers** in the Command Palette |

## Tools of the MCP server

The FusionCharts MCP server has six tools. The assistant decides which tool it uses.

| Tool | What it does | Example of a question |
| --- | --- | --- |
| `search_docs` | Finds the right page in the FusionCharts docs | How do I add a target line to this chart? |
| `find_chart` | Suggests chart types for your data and your question | Which chart shows where our budget goes? |
| `get_example` | Returns a working demo, with its data and its code | Start from a sankey demo |
| `check_chart` | Reads the JSON of a chart and says which option to fix | Why does this setting have no effect? |
| `draw_chart` | Draws the chart as a picture for the assistant | Do the labels fit? |
| `find_map` | Finds a map by the name of a place, with the ID of each region | Color the provinces of Canada |

## Requests to copy

You don't have to name the tools. Say what you want, and how the assistant can tell that the result is right.

```text title="Pick a chart"
Look at the rows in data/sales.json. Which three FusionCharts would show
who grew and who fell? Say what each one is good and bad at. Write no code yet.
```

```text title="Build and look"
Build the first one as a React component. Check it, draw it, and look at the
picture. Fix whatever is cut off or overlaps before you show it to me.
```

```text title="Repair"
The chart in src/Revenue.tsx ignores some of its settings.
Check it, and list each setting that doesn't exist, with the right one next to it.
```

```text title="Make a map"
Color each province of Canada by the value in data/provinces.json.
Find the right map first, and match my names to its regions.
```

To make the assistant check every chart, add this rule to your project instructions, such as `AGENTS.md`:

```md title="AGENTS.md"
For every chart, use the fusioncharts MCP server:
check the chart, draw it and look at the picture before you say it is done.
```

## What data the MCP server receives

| Question | Answer |
| --- | --- |
| Can the server change anything? | No. All tools only read |
| Can the server open files in your project? | No. It receives only what your assistant sends |
| What does the server read? | The public docs and demos of FusionCharts, and the request of your assistant |
| Must the assistant send your data to check a chart? | No. `check_chart` needs only the options of the chart |

> [!TIP]
> If your numbers are private, add this rule to your project instructions: "Never send values from our data to the fusioncharts server. Send the options only."

## MCP server or agent skills

The MCP server answers questions about facts, such as the name of a setting. The [agent skills](/docs/ai/agent-skills) teach the steps of a task, such as laying out a dashboard. You can use both together. For a full comparison, see [Skills or the MCP server](/docs/ai/agent-skills#skills-or-the-mcp-server).

## Common problems

| Problem | Cause and solution |
| --- | --- |
| The assistant never uses the server | Write "use the fusioncharts tools" in your request, and add the rule for `AGENTS.md` above |
| Claude Code shows "Pending approval" | The server comes from `.mcp.json`. Start `claude` in this folder and approve the server |
| Claude Code shows "Failed to connect" | Read the details of the error. If your network blocks unknown addresses, ask your administrator to allow `mcp.fusioncharts.com` |
| Cursor doesn't list the server | The file isn't valid JSON, or Cursor didn't restart |
| The server works in one project only | You added it to one project. Add it to the other project, or to all projects |

## Related

```tiles
- [Build with AI](/docs/ai/overview) All the ways to work with an assistant.
- [Agent skills](/docs/ai/agent-skills) Teach your assistant a whole task.
- [Write a prompt](/docs/ai/prompts) Prompts to copy for common tasks.
- [Check the code](/docs/ai/check-the-code) Typical mistakes, and how to find them.
```
