import { describe, expect, it } from "vitest";
import { FunctionSource, LiteralError, parseLiteral, withSetting } from "@/lib/docs/literal";

const SOURCE = `{
  type: "column2d", // the chart
  dataSource: {
    chart: { caption: 'It\\'s \\u00b0' + " long", numDivLines: 3 },
    data: [{ label: "Mon", value: -1.5e2 }, { "label": "Tue", value: .5, },],
  },
  events: {
    dataPlotClick(event, data) {
      console.log("a, b }", \`\${data.value}\`); // } not the end
    },
    rendered: (event) => event.sender,
  },
}`;

describe("reading an example's options", () => {
  const { value, functions, spans } = parseLiteral(SOURCE);

  it("gives the same values JavaScript would", () => {
    expect(value.type).toBe("column2d");
    expect(value.dataSource).toEqual({ chart: { caption: "It's \u00b0 long", numDivLines: 3 }, data: [{ label: "Mon", value: -150 }, { label: "Tue", value: 0.5 }] });
  });

  it("keeps functions as text", () => {
    expect([...functions.keys()]).toEqual(["events.dataPlotClick", "events.rendered"]);
    expect((value.events as Record<string, FunctionSource>).rendered.source).toBe("(event) => event.sender");
    expect(functions.get("events.dataPlotClick")).toMatch(/^dataPlotClick\(event, data\) \{[\s\S]*\}$/);
  });

  it("knows where each value stands", () => {
    const { start, end } = spans.get("dataSource.chart.numDivLines")!;
    expect(SOURCE.slice(start, end)).toBe("3");
  });

  it.each([
    ['{ a: "x" b: 1 }', "A comma is missing before this", 1],
    ["{\n  a: hello,\n}", "“hello” needs quotes around it", 2],
    ['{\n  a: "x\n}', 'This text never ends. Close it with "', 2],
    ["{ a: [1, 2 ", "A comma is missing before this", 1],
    ["{ a: 1", "A closing } is missing", 1],
  ])("says what is wrong in %s", (source, message, line) => {
    try {
      parseLiteral(source);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(LiteralError);
      expect(error).toMatchObject({ message, line });
    }
  });
});

describe("changing one setting", () => {
  it("replaces a value that is there", () => expect(withSetting(SOURCE, "dataSource.chart.numDivLines", 5)).toBe(SOURCE.replace("numDivLines: 3", "numDivLines: 5")));
  it("adds one that isn't, on a line of its own where the others are", () => {
    expect(withSetting("{\n  chart: {\n    caption: 'x',\n  },\n}", "chart.showValues", "1")).toBe("{\n  chart: {\n    showValues: \"1\",\n    caption: 'x',\n  },\n}");
    expect(withSetting("{ chart: {} }", "chart.showValues", "1")).toBe('{ chart: { showValues: "1" } }');
  });
  it("adds the object that holds it", () => expect(parseLiteral(withSetting("{ type: 'x' }", "dataSource.chart.a", 1)).value).toEqual({ type: "x", dataSource: { chart: { a: 1 } } }));
});
