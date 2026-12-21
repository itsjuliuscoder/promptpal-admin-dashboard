import axios from "@/lib/config/axios-config";
export type Value = boolean | number | string | null;
export type Controls = {
  revision: number;
  zone: string;
  canWrite: boolean;
  settings: boolean;
  features: string[];
  quotas: string[];
  defaults: Record<string, Record<string, Value>>;
  values: Record<string, Value>;
  global: Record<string, Value>;
};
export type Period = { from: string; to: string; zone: string };
export type Audience = Period & {
  previous: number;
  retained: number;
  adoption: Record<string, number>;
  total: number;
  daily: { date: string; users: number }[];
  asOf: string;
};
export type PromptCohorts = Period & {
  asOf: string;
  signupCount: number;
  activation: { numerator: number; denominator: number };
  day1: { numerator: number; denominator: number };
  day7: { numerator: number; denominator: number };
  day30: { numerator: number; denominator: number };
  week1: { numerator: number; denominator: number };
  week2: { numerator: number; denominator: number };
  month1: { numerator: number; denominator: number };
  generated: { numerator: number; denominator: number };
  autosaved: { numerator: number; denominator: number };
  copied: { numerator: number; denominator: number };
  reused: { numerator: number; denominator: number };
  handoff: { numerator: number; denominator: number };
};
export type OnboardingFunnel = Period & { asOf: string; counts: Record<"opened" | "answers" | "completed" | "skipped", number> };
export type EventDelivery = {
  asOf: string;
  process: { scope: string; startedAt: string; streams: Record<string, { succeeded: number; failed: number; lastSuccess: string | null; lastFailure: string | null }> };
  sources: { name: string; lastRecordedAt: string | null; records24h: number }[];
};
export type Product = Period & {
  page: number;
  total: number;
  items: {
    id: string;
    email: string;
    plan: string;
    enabled: boolean;
    usage: Record<string, number>;
    limits: Record<string, number | null>;
    stats: Record<
      string,
      { count: number; period: number; latest?: string; links?: number }
    >;
  }[];
};
export async function getDashboard<T>(
  path: string,
  params: Record<string, string | number>,
  signal: AbortSignal,
) {
  return (
    await axios.get<{ data: T }>("/admin/dashboard/" + path, { params, signal })
  ).data.data;
}
export async function saveSetting(
  scope: string,
  key: string,
  value: Value,
  revision: number,
  reason: string,
) {
  return axios.put("/admin/dashboard/controls", {
    scope,
    key,
    value,
    revision,
    reason,
  });
}
