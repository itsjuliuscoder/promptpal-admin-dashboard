"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import {
  DashboardControls,
  useDashboard,
  label,
  display,
} from "@/components/admin/DashboardControls";
import type { Product, Controls } from "@/lib/services/dashboard";

export default function ProductPage() {
  const [feature, select] = useState("projects");
  const [version, refresh] = useState(0);
  const [account, edit] = useState("");
  const [filters, apply] = useState<Record<string, string>>({});
  const [page, go] = useState(1);
  useEffect(() => {
    const account = new URLSearchParams(location.search).get("account");
    if (account) apply({ account });
  }, []);
  const { data, error } = useDashboard<Product>(
    "product",
    { ...filters, feature, page },
    version,
  );
  const { data: catalog } = useDashboard<Controls>("controls", {}, version);
  const change = () => refresh((v) => v + 1);
  return (
    <div className="admin-page space-y-6">
      <PageHeader
        title="Product"
        description="Review usage by account and manage feature access."
      />
      <div className="flex flex-wrap gap-2">
        {["library", "projects", "workflows", "skills", "context"].map(
          (key) => (
            <button
              key={key}
              aria-pressed={feature === key}
              className={
                "admin-button " +
                (feature === key
                  ? "admin-button-primary"
                  : "admin-button-secondary")
              }
              onClick={() => {
                select(key);
                go(1);
              }}
            >
              {label(key)}
            </button>
          ),
        )}
      </div>
      <SectionCard
        title={label(feature)}
        description="Inventory shows records held now. Period counts show records created or actions recorded within your dates."
      >
        <form
          key={JSON.stringify(filters) + data?.zone}
          className="flex flex-wrap items-end gap-3 mb-5"
          onSubmit={(e) => {
            e.preventDefault();
            const values = new FormData(e.currentTarget);
            apply(
              Object.fromEntries(
                [...values.entries()].filter(([, v]) => v),
              ) as Record<string, string>,
            );
            go(1);
            edit("");
            change();
          }}
        >
          <label>
            Account
            <input
              className="admin-input mt-1"
              name="account"
              placeholder="Email or account ID"
              defaultValue={filters.account}
            />
          </label>
          <label>
            Plan
            <select
              name="plan"
              className="admin-select mt-1"
              defaultValue={filters.plan}
            >
              <option value="">All plans</option>
              {Object.keys(catalog?.defaults || {}).map((p) => (
                <option key={p} value={p}>
                  {label(p)}
                </option>
              ))}
            </select>
          </label>
          <label>
            From
            <input
              type="date"
              className="admin-input mt-1"
              name="from"
              defaultValue={filters.from || data?.from}
            />
          </label>
          <label>
            Through
            <input
              type="date"
              className="admin-input mt-1"
              name="to"
              defaultValue={filters.to || data?.to}
            />
          </label>
          <button className="admin-button admin-button-secondary">Apply</button>
          <button
            type="button"
            className="admin-button admin-button-ghost"
            onClick={() => {
              apply({});
              go(1);
              edit("");
              change();
            }}
          >
            Reset
          </button>
        </form>
        {error ? (
          <p role="alert">{error}</p>
        ) : !data ? (
          <p>Loading usage…</p>
        ) : (
          <>
            <p className="admin-field-hint">
              {data.total} accounts · {data.from} – {data.to} · {data.zone}
            </p>
            {data.items.length === 0 ? (
              <p className="py-6">No matching accounts.</p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      {[
                        "Account",
                        "Plan & access",
                        "Inventory / limit",
                        "In period",
                        "Last recorded",
                        "",
                      ].map((h) => (
                        <th key={h} className="py-4 pr-5">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => {
                      const stats = Object.entries(item.stats);
                      const latest = stats
                        .map(([, s]) => s.latest || "")
                        .sort()
                        .pop();
                      return (
                        <tr
                          key={item.id}
                          className="border-t border-[var(--admin-border)]"
                        >
                          <td className="py-4 pr-5">
                            <Link
                              href={"/users/" + item.id}
                              className="text-[var(--admin-accent-strong)]"
                            >
                              {item.email || item.id}
                            </Link>
                          </td>
                          <td className="pr-5">
                            {label(item.plan)}
                            <div className="admin-field-hint">
                              {item.enabled ? "Enabled" : "Disabled"}
                            </div>
                          </td>
                          <td className="py-3 pr-5">
                            {stats
                              .filter(
                                ([k]) => !["deliveries", "runs"].includes(k),
                              )
                              .map(([k, s]) => (
                                <div key={k}>
                                  {label(k)} · {s.count}
                                  {k in item.limits
                                    ? " / " + display(item.limits[k])
                                    : ""}
                                  {s.links !== undefined
                                    ? " · " + s.links + " links"
                                    : ""}
                                </div>
                              ))}
                            {feature === "context" &&
                              Object.entries(item.usage)
                                .filter(
                                  ([k]) =>
                                    ![
                                      "projects",
                                      "skills",
                                      "workflows",
                                    ].includes(k),
                                )
                                .map(([k, n]) => (
                                  <div key={k}>
                                    {label(k)} · {n} / {display(item.limits[k])}
                                  </div>
                                ))}
                          </td>
                          <td className="pr-5">
                            {stats.map(([k, s]) => (
                              <div key={k}>
                                {label(k)} · {s.period}
                              </div>
                            ))}
                          </td>
                          <td className="pr-5">
                            {latest
                              ? new Date(latest).toLocaleDateString(undefined, {
                                  timeZone: data.zone,
                                })
                              : "—"}
                          </td>
                          <td>
                            <button
                              className="admin-button admin-button-secondary"
                              onClick={() => {
                                edit(item.id);
                                setTimeout(
                                  () =>
                                    document
                                      .getElementById("override")
                                      ?.scrollIntoView(),
                                  0,
                                );
                              }}
                            >
                              Overrides
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex gap-3 mt-4 items-center">
              <button
                className="admin-button admin-button-secondary"
                disabled={page === 1}
                onClick={() => go(page - 1)}
              >
                Previous
              </button>
              Page {page}
              <button
                className="admin-button admin-button-secondary"
                disabled={page * 10 >= data.total}
                onClick={() => go(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </SectionCard>
      {account && (
        <div id="override">
          <div className="flex items-center gap-3 mb-3">
            Account {account}
            <button
              className="admin-button admin-button-ghost"
              onClick={() => edit("")}
            >
              Close
            </button>
          </div>
          <DashboardControls account={account} key={account} onSaved={change} />
        </div>
      )}
      <div id="controls" className="scroll-mt-24">
        <DashboardControls onSaved={change} />
      </div>
    </div>
  );
}
