import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, type InputHTMLAttributes } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Chart } from "../chart/Chart";

// Zod builds faster checks with eval, which a strict content security policy blocks. This keeps it off.
z.config({ jitless: true });

const schema = z.object({
  start: z.number("Enter an amount").min(0, "Enter zero or more").max(1_000_000, "Enter a million or less"),
  monthly: z.number("Enter an amount").min(0, "Enter zero or more").max(50_000, "Enter 50,000 or less"),
  rate: z.number("Enter a rate").min(0, "Enter zero or more").max(15, "Enter 15 or less"),
  years: z.number("Enter the years").int("Enter whole years").min(1, "Enter at least one year").max(40, "Enter 40 or less"),
});
type Plan = z.infer<typeof schema>;

const FIRST: Plan = { start: 5000, monthly: 250, rate: 5, years: 15 };

/** The balance at the end of each year, split into what was paid in and what it earned. */
function project({ start, monthly, rate, years }: Plan) {
  let balance = start;
  return Array.from({ length: years }, (_, year) => {
    for (let month = 0; month < 12; month++) balance = balance * (1 + rate / 1200) + monthly;
    const paid = start + monthly * 12 * (year + 1);
    return { year: year + 1, paid, earned: Math.round(balance - paid) };
  });
}

export function SavingsForm() {
  const [plan, setPlan] = useState(FIRST);
  const { register, subscribe, formState } = useForm<Plan>({ resolver: zodResolver(schema), defaultValues: FIRST, mode: "onChange" });

  // The chart follows every valid change. While a field is wrong it keeps the last good plan.
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ values }) => {
          const next = schema.safeParse(values);
          if (next.success) setPlan(next.data);
        },
      }),
    [subscribe],
  );

  const rows = project(plan);
  const last = rows[rows.length - 1];
  const field = (name: keyof Plan) => ({ ...register(name, { valueAsNumber: true }), error: formState.errors[name]?.message });

  return (
    <div className="grid gap-4 text-foreground lg:grid-cols-3">
      <form noValidate className="grid content-start gap-4 rounded-xl border border-border bg-card p-5" onSubmit={(event) => event.preventDefault()}>
        <Field label="Start with, in dollars" step={500} {...field("start")} />
        <Field label="Add each month, in dollars" step={50} {...field("monthly")} />
        <Field label="Yearly return, in percent" step={0.5} {...field("rate")} />
        <Field label="Years" step={1} {...field("years")} />
      </form>
      <div className="min-w-0 rounded-xl border border-border bg-card p-5 lg:col-span-2">
        <h3 className="font-semibold" aria-live="polite">
          ${(last.paid + last.earned).toLocaleString("en-US")} after {last.year} {last.year === 1 ? "year" : "years"}
        </h3>
        <Chart
          type="stackedcolumn2d"
          height={360}
          label={`Savings over ${last.year} years, paid in and earned`}
          source={{
            chart: { numberPrefix: "$", showValues: "0", showSum: "0" },
            categories: [{ category: rows.map(({ year }) => ({ label: String(year) })) }],
            dataset: [
              { seriesname: "Paid in", data: rows.map(({ paid }) => ({ value: paid })) },
              { seriesname: "Earned", data: rows.map(({ earned }) => ({ value: earned })) },
            ],
          }}
        />
      </div>
    </div>
  );
}

function Field({ label, error, name, ...input }: { label: string; error?: string; name: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input id={name} name={name} type="number" inputMode="decimal" aria-invalid={Boolean(error)} aria-describedby={error && `${name}-error`} className="h-10 w-full rounded-lg border border-input bg-background px-3 tabular-nums aria-invalid:border-destructive" {...input} />
      {error && (
        <p id={`${name}-error`} role="alert" className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
