"use client";
import { useEffect, useState } from "react";
import {
  getDashboard,
  saveSetting,
  type Controls,
  type Value,
} from "@/lib/services/dashboard";
import SectionCard from "@/components/shared/SectionCard";

export const names: Record<string, string> = {
  library: "Prompt Library",
  context: "My Context",
  projects: "Projects",
  skills: "Skills",
  workflows: "Workflows",
  knowledge: "Knowledge sources",
  linkedWorkflows: "Linked workflows",
};
export const label = (s: string) =>
  names[s] || (s.charAt(0).toUpperCase() + s.slice(1)).replaceAll("_", " ");
export const display = (v: Value | undefined) =>
  v === undefined
    ? "Inherited"
    : v === null
      ? "Unlimited"
      : v === true
        ? "Enabled"
        : v === false
          ? "Disabled"
          : String(v);

export function useDashboard<T>(
  path: string,
  params: Record<string, string | number>,
  revision = 0,
): { data?: T; error?: string } {
  const key = JSON.stringify(params);
  const [result, set] = useState<{
    key: string;
    revision: number;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    getDashboard<T>(path, JSON.parse(key), controller.signal)
      .then((data) => set({ key, revision, data }))
      .catch((e) => {
        if (!controller.signal.aborted)
          set({
            key,
            revision,
            error:
              e.response?.data?.error ||
              (e.response?.status === 403
                ? "Access restricted."
                : "Data unavailable. Try again."),
          });
      });
    return () => controller.abort();
  }, [path, key, revision]);
  return result?.key === key && result.revision === revision ? result : {};
}

export function DashboardControls({
  account,
  timezone = false,
  onSaved,
}: {
  account?: string;
  timezone?: boolean;
  onSaved?: () => void;
}) {
  const [scope, setScope] = useState(account ? "user:" + account : "global");
  const [revision, refresh] = useState(0);
  const { data, error } = useDashboard<Controls>(
    "controls",
    { scope },
    revision,
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [setting, select] = useState(
    timezone ? "zone" : account ? "enable_library" : "library",
  );
  const global = scope === "global";
  const plan = scope.split(":")[1];
  const quota = data?.quotas.includes(setting);
  const feature = setting.replace(/^enable_/, "");
  const current = data?.values[setting];
  const inherited = global ? true : data?.defaults[plan]?.[setting];
  const allowed = timezone ? data?.settings : data?.canWrite;
  const title = timezone
    ? "Reporting time zone"
    : account
      ? "Account overrides"
      : "Feature controls";
  return (
    <SectionCard
      title={title}
      description={
        timezone
          ? "Calendar reports share this time zone. Rolling windows stay unchanged."
          : account
            ? "Overrides apply to this account only. A global shutdown takes priority."
            : "Choose a global switch or set access and limits for a plan."
      }
    >
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Loading settings…</p>}
      {data && (
        <form
          className="space-y-4"
          key={scope + setting + revision}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const raw = String(form.get("value")).trim();
            const value: Value = timezone
              ? raw
              : raw === "inherit"
                ? raw
                : quota
                  ? raw === "unlimited"
                    ? null
                    : Number(raw)
                  : raw === "true";
            if (
              quota &&
              raw !== "inherit" &&
              raw !== "unlimited" &&
              !/^\d+$/.test(raw)
            ) {
              setMessage("Enter a non-negative integer, unlimited or inherit.");
              return;
            }
            if (
              !window.confirm(
                "Set " +
                  label(feature) +
                  " to " +
                  display(value) +
                  " for " +
                  (global ? "everyone" : scope) +
                  "?",
              )
            )
              return;
            setBusy(true);
            setMessage("");
            try {
              await saveSetting(
                scope,
                setting,
                value,
                data.revision,
                String(form.get("reason")),
              );
              setMessage("Saved and recorded in the audit log.");
              refresh((x) => x + 1);
              onSaved?.();
            } catch (err) {
              setMessage(
                (err as { response?: { data?: { error?: string } } }).response
                  ?.data?.error ||
                  "Save failed. Check your permissions and try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="grid gap-4 md:grid-cols-2">
            {!account && !timezone && (
              <label>
                Scope
                <select
                  className="admin-select mt-2"
                  value={scope}
                  onChange={(e) => {
                    setScope(e.target.value);
                    select(
                      e.target.value === "global"
                        ? "library"
                        : "enable_library",
                    );
                    setMessage("");
                  }}
                >
                  <option value="global">All accounts</option>
                  {Object.keys(data.defaults).map((p) => (
                    <option key={p} value={"plan:" + p}>
                      {label(p)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!timezone && (
              <label>
                Setting
                <select
                  className="admin-select mt-2"
                  value={setting}
                  onChange={(e) => {
                    select(e.target.value);
                    setMessage("");
                  }}
                >
                  {data.features.map((k) => (
                    <option key={k} value={global ? k : "enable_" + k}>
                      {label(k)} access
                    </option>
                  ))}
                  {!global &&
                    data.quotas.map((k) => (
                      <option key={k} value={k}>
                        {label(k)} limit
                      </option>
                    ))}
                </select>
              </label>
            )}
            <label>
              {timezone ? "Time zone" : "New value"}
              {quota || timezone ? (
                <input
                  className="admin-input mt-2"
                  name="value"
                  disabled={!allowed}
                  required
                  list={timezone ? "zones" : undefined}
                  defaultValue={
                    timezone
                      ? data.zone
                      : current === null
                        ? "unlimited"
                        : String(current ?? inherited ?? "inherit")
                  }
                />
              ) : (
                <select
                  className="admin-select mt-2"
                  name="value"
                  disabled={!allowed}
                  defaultValue={String(
                    current ?? (global ? "true" : "inherit"),
                  )}
                >
                  {!global && <option value="inherit">Inherit</option>}
                  <option value="true">Enabled</option>
                  <option value="false">Disabled</option>
                </select>
              )}
            </label>
            {timezone && (
              <datalist id="zones">
                {[
                  "Africa/Lagos",
                  "UTC",
                  "Europe/London",
                  "America/New_York",
                  "Asia/Tokyo",
                ].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </datalist>
            )}
            {allowed && (
              <label>
                Reason for change
                <input
                  required
                  maxLength={300}
                  name="reason"
                  className="admin-input mt-2"
                  placeholder="Enter a reason for the audit log"
                />
              </label>
            )}
          </fieldset>
          {!timezone && (
            <p className="text-sm text-[var(--admin-text-soft)]">
              Current setting ·{" "}
              {display(current === undefined ? inherited : current)}
              {data.global[feature] === false ? " · Globally disabled" : ""}
              {quota &&
                " · Enter a number, unlimited or inherit. Safety limits still apply."}
            </p>
          )}
          {allowed ? (
            <button
              className="admin-button admin-button-primary"
              disabled={busy}
            >
              {busy ? "Saving…" : "Review change"}
            </button>
          ) : (
            <p>Read-only access</p>
          )}
        </form>
      )}
      {message && (
        <p className="mt-3" role="status">
          {message}
        </p>
      )}
    </SectionCard>
  );
}
