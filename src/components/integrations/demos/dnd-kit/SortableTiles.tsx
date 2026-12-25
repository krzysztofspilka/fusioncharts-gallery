import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, useState, type ReactNode } from "react";
import { Chart } from "../chart/Chart";
import { compareCountries, countryHistory, countryShares, yearlyGains } from "../data/sources";
import { LAST_YEAR } from "../data/solar";

const TILES: Record<string, { title: string; chart: ReactNode }> = {
  countries: { title: `Every country, ${LAST_YEAR}`, chart: <Chart type="bar2d" source={compareCountries(LAST_YEAR)} height={240} label={`Solar electricity by country in ${LAST_YEAR}`} /> },
  history: { title: "Germany since 2014", chart: <Chart type="area2d" source={countryHistory("Germany")} height={240} label="Solar electricity in Germany by year" /> },
  shares: { title: "Share of the eight", chart: <Chart type="doughnut2d" source={countryShares(LAST_YEAR)} height={240} label={`Each country's share in ${LAST_YEAR}`} /> },
  gains: { title: "What each year added in Spain", chart: <Chart type="column2d" source={yearlyGains("Spain")} height={240} label="Solar electricity added each year in Spain" /> },
};

export function SortableTiles() {
  const [order, setOrder] = useState(() => Object.keys(TILES));
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const drop = ({ active, over }: DragEndEvent) => {
    if (over) setOrder((now) => arrayMove(now, now.indexOf(String(active.id)), now.indexOf(String(over.id))));
  };

  return (
    <DndContext id={useId()} sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
      <SortableContext items={order} strategy={rectSortingStrategy}>
        <ul className="grid gap-4 text-foreground md:grid-cols-2">
          {order.map((id) => (
            <SortableTile key={id} id={id} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableTile({ id }: { id: string }) {
  const { title, chart } = TILES[id];
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={`min-w-0 rounded-xl border border-border bg-card p-5 ${isDragging ? "relative z-10 shadow-xl" : ""}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <button ref={setActivatorNodeRef} type="button" aria-label={`Move ${title}`} className="grid size-10 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground hover:bg-secondary" {...attributes} {...listeners}>
          <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
            {[3, 8, 13].flatMap((y) => [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
          </svg>
        </button>
      </div>
      {chart}
    </li>
  );
}
