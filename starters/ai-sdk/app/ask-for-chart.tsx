"use client";

import { useActionState } from "react";
import { Chart } from "@/lib/Chart";
import { chartFromSpec } from "@/lib/chart-from-spec";
import type { ChartSpec } from "@/lib/chart-spec";
import { LAST_YEAR, SOLAR } from "@/lib/solar";
import styles from "./ask-for-chart.module.css";

interface State {
  question: string;
  spec: ChartSpec;
  message?: string;
}

const start: State = {
  question: "How did solar grow in Spain and Italy since 2018?",
  spec: { type: "mscolumn2d", title: `Solar electricity in ${LAST_YEAR}`, countries: SOLAR.map(({ name }) => name), years: [LAST_YEAR] },
};

const SAMPLES = ["Which country made the most in 2020?", "How much do Germany, Spain and France make together?", "How did solar grow in Spain and Italy since 2018?"];

async function ask(before: State, form: FormData): Promise<State> {
  const question = String(form.get("sample") ?? form.get("question"));
  try {
    const response = await fetch("/api/chart", { method: "POST", body: JSON.stringify({ question }) });
    const answer = await response.json();
    return response.ok ? { question, spec: answer } : { question, spec: before.spec, message: answer.message };
  } catch {
    return { question, spec: before.spec, message: "The server did not answer. Please try again." };
  }
}

export function AskForChart({ maxLength }: { maxLength: number }) {
  const [{ question, spec, message }, submit, pending] = useActionState(ask, start);
  const { type, source } = chartFromSpec(spec);

  return (
    <>
      <form action={submit} className={styles.form}>
        <input key={question} name="question" aria-label="Your question" defaultValue={question} maxLength={maxLength} required />
        <button disabled={pending}>{pending ? "Asking" : "Draw it"}</button>
        {SAMPLES.map((sample) => (
          <button key={sample} name="sample" value={sample} className={styles.sample} disabled={pending} formNoValidate>
            {sample}
          </button>
        ))}
      </form>
      <p role="status">{message}</p>
      <div className="card" aria-busy={pending}>
        <Chart type={type} source={source} height={400} label={spec.title} />
      </div>
    </>
  );
}
