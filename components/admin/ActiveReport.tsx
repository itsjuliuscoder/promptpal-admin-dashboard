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
import type { Audience, EventDelivery, OnboardingFunnel, PromptCohorts } from "@/lib/services/dashboard";
export default function ActiveReport() {
  const [dates, setDates] = useState<Record<string, string>>({});
  const [version, refresh] = useState(0);
  const { data, error } = useDashboard<Audience>("activity", dates, version);
  const cohorts = useDashboard<PromptCohorts>("cohorts", dates, version);
  const funnel = useDashboard<OnboardingFunnel>("onboarding-funnel", dates, version);
  const delivery = useDashboard<EventDelivery>("event-delivery", {}, version);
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
          <div className="mb-5">
            <h4 className="font-semibold">Signup cohort: prompt activity</h4>
            {cohorts.error ? <p role="alert" className="text-sm">{cohorts.error}</p> : !cohorts.data ? <p className="text-sm">Calculating cohorts…</p> : (
              <>
                <p className="admin-field-hint mt-1">{cohorts.data.signupCount} accounts signed up in the selected dates. Only accounts with a complete observation window are included.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {([["First 24 hours", cohorts.data.activation], ["Day 1", cohorts.data.day1], ["Day 7", cohorts.data.day7], ["Day 30", cohorts.data.day30]] as const).map(([label, metric]) => (
                    <span className="admin-stat-pill" key={label}>{label}: {metric.numerator}/{metric.denominator}{metric.denominator ? ` (${Math.round(metric.numerator * 100 / metric.denominator)}%)` : ""}</span>
                  ))}
                </div>
                <p className="admin-field-hint mt-2">Day metrics cover the named 24-hour interval after signup.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {([["Any day 1–7", cohorts.data.week1], ["Any day 7–13", cohorts.data.week2], ["Any day 1–30", cohorts.data.month1]] as const).map(([label, metric]) => (
                    <span className="admin-stat-pill" key={label}>{label}: {metric.numerator}/{metric.denominator}{metric.denominator ? ` (${Math.round(metric.numerator * 100 / metric.denominator)}%)` : ""}</span>
                  ))}
                </div>
                <p className="admin-field-hint mt-2">First-day actions by eligible signups (people can appear in more than one):</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {([["Generated or refined", cohorts.data.generated], ["Autosaved", cohorts.data.autosaved], ["Copied", cohorts.data.copied], ["Reused", cohorts.data.reused], ["Opened tool link", cohorts.data.handoff]] as const).map(([label, metric]) => (
                    <span className="admin-stat-pill" key={label}>{label}: {metric.numerator}/{metric.denominator}</span>
                  ))}
                </div>
                <p className="admin-field-hint mt-2">Tool links record a handoff attempt; they do not confirm a paste. Historical event coverage varies. Copy, reuse and tool-link tracking begins with the 21 December 2026 release. Older figures are incomplete and cannot be directly compared.</p>
              </>
            )}
          </div>
          <div className="mb-5">
            <h4 className="font-semibold">Onboarding funnel</h4>
            {funnel.error ? <p role="alert" className="text-sm">{funnel.error}</p> : !funnel.data ? <p className="text-sm">Calculating milestones…</p> : (
              <><div className="mt-2 flex flex-wrap gap-2">
                {([["Opened", funnel.data.counts.opened], ["Saved answers", funnel.data.counts.answers], ["Completed", funnel.data.counts.completed], ["Skipped", funnel.data.counts.skipped]] as const).map(([label, count]) => <span className="admin-stat-pill" key={label}>{label}: {count}</span>)}
              </div><p className="admin-field-hint mt-2">Accounts that first opened onboarding during the selected dates, and their milestones through the end of that period. Answering is optional and a person can skip then complete. Historical tracking begins when this version is deployed.</p></>
            )}
          </div>
          <div className="mb-5">
            <h4 className="font-semibold">Event delivery</h4>
            {delivery.error ? <p role="alert" className="text-sm">{delivery.error}</p> : !delivery.data ? <p className="text-sm">Checking event delivery…</p> : <>
              <div className="mt-2 flex flex-wrap gap-2">{delivery.data.sources.map((source) => <span className="admin-stat-pill" key={source.name}>{label(source.name)}: {source.records24h} records in 24h · {source.lastRecordedAt ? `last ${new Date(source.lastRecordedAt).toLocaleString()}` : "no records"}</span>)}</div>
              <p className="admin-field-hint mt-2">Write attempts on the current server process since {new Date(delivery.data.process.startedAt).toLocaleString()}; other instances are not included. Failures are also written to server logs.</p>
              <div className="mt-2 flex flex-wrap gap-2">{Object.entries(delivery.data.process.streams).map(([stream, stat]) => <span className="admin-stat-pill" key={stream}>{label(stream)}: {stat.succeeded} succeeded, {stat.failed} failed</span>)}{Object.keys(delivery.data.process.streams).length === 0 && <span className="text-sm">No monitored writes on this process yet.</span>}</div>
            </>}
          </div>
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
