"use client";
import { useState } from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import SectionCard from "@/components/shared/SectionCard";
import { useDashboard, label } from "./DashboardControls";
import type { Audience } from "@/lib/services/dashboard";
export default function ActiveReport() {
  const [dates, setDates] = useState<Record<string, string>>({});
  const [version, refresh] = useState(0);
  const { data, error } = useDashboard<Audience>("activity", dates, version);
  return (
    <SectionCard
      title="Active users"
      description="Each account counts once across the selected dates. The chart counts each day separately."
    >
      <form
        className="flex flex-wrap gap-3 items-end"
        key={data?.from + ":" + data?.to}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setDates({
            from: String(form.get("from")),
            to: String(form.get("to")),
          });
          refresh((x) => x + 1);
        }}
      >
        {["from", "to"].map((k, i) => (
          <label key={k}>
            {i ? "Through" : "From"}
            <input
              type="date"
              className="admin-input mt-1"
              required
              name={k}
              defaultValue={i ? data?.to : data?.from}
            />
          </label>
        ))}
        <button className="admin-button admin-button-secondary">
          Apply dates
        </button>
        <button
          type="button"
          className="admin-button admin-button-ghost"
          onClick={() => {
            setDates({});
            refresh((x) => x + 1);
          }}
        >
          Last 30 days
        </button>
      </form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p>Calculating…</p>
      ) : (
        <>
          <div className="my-5 flex flex-wrap items-baseline gap-3">
            <strong className="text-4xl">{data.total.toLocaleString()}</strong>
            <span>distinct users · {data.zone}</span>
            <small>
              Updated{" "}
              {new Date(data.asOf).toLocaleString(undefined, {
                timeZone: data.zone,
              })}
            </small>
          </div>
          {data.previous > 0 && (
            <p className="mb-5 text-sm">
              {data.retained} of {data.previous} users from the preceding period
              returned ({Math.round((100 * data.retained) / data.previous)}%).
            </p>
          )}
          <ResponsiveContainer width="100%" height={235}>
            <LineChart data={data.daily}>
              <CartesianGrid vertical={false} stroke="var(--admin-border)" />
              <XAxis dataKey="date" minTickGap={30} />
              <YAxis allowDecimals={false} width={42} />
              <Tooltip contentStyle={{ background: "var(--admin-panel)" }} />
              <Line
                dataKey="users"
                name="Active users"
                stroke="var(--admin-accent-strong)"
                strokeWidth={2}
                dot={data.daily.length < 15}
              />
            </LineChart>
          </ResponsiveContainer>
          {data.adoption && (
            <div className="mt-5">
              <h4 className="mb-3 font-semibold">Distinct users by feature</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(data.adoption)
                  .sort((a, b) => b[1] - a[1])
                  .map(([key, count]) => (
                    <span className="admin-stat-pill" key={key}>
                      {label(key)} · {count}
                    </span>
                  ))}
              </div>
              <p className="admin-field-hint mt-3">
                Users can appear in several features. Earlier periods include
                only retained activity records.
              </p>
            </div>
          )}
        </>
      )}
    </SectionCard>
  );
}
