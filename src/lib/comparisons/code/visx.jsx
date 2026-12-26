import { AxisBottom, AxisLeft } from "@visx/axis";
import { Group } from "@visx/group";
import { scaleBand, scaleLinear } from "@visx/scale";
import { Bar } from "@visx/shape";

const data = [
  { country: "Japan", twh: 96.8, color: "#a44afe" },
  { country: "Germany", twh: 74.1, color: "#03c0dc" },
  { country: "Brazil", twh: 70.7, color: "#ffb74a" },
  { country: "Spain", twh: 58.3, color: "#ff6b8a" },
  { country: "Italy", twh: 36, color: "#3dbb6d" },
];

const width = 480;
const height = 300;
const margin = { top: 16, right: 12, bottom: 28, left: 52 };
const right = width - margin.right;
const bottom = height - margin.bottom;

const x = scaleBand({ domain: data.map((d) => d.country), range: [margin.left, right], padding: 0.25 });
const y = scaleLinear({ domain: [0, 100], range: [bottom, margin.top] });

export function SolarChart({ dark }) {
  const ink = dark ? "#c7cad9" : "#3a3f55";
  const axis = { stroke: ink, tickStroke: ink, tickLabelProps: { fill: ink, fontSize: 12 } };
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
      <Group>
        {data.map((d) => (
          <Bar
            key={d.country}
            x={x(d.country)}
            y={y(d.twh)}
            width={x.bandwidth()}
            height={bottom - y(d.twh)}
            fill={d.color}
          >
            <title>{`${d.country}: ${d.twh} TWh`}</title>
          </Bar>
        ))}
      </Group>
      <AxisBottom top={bottom} scale={x} {...axis} />
      <AxisLeft
        left={margin.left}
        scale={y}
        numTicks={6}
        label="TWh"
        labelProps={{ fill: ink, fontSize: 12 }}
        {...axis}
      />
    </svg>
  );
}
