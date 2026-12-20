"use client";

import React, { useEffect, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import KpiCard from "@/components/admin/overview/KpiCard";
import PlatformStatusPanel from "@/components/admin/overview/PlatformStatusPanel";
import ActivityFeed from "@/components/admin/overview/ActivityFeed";
import PageHeader from "@/components/shared/PageHeader";
import ErrorState from "@/components/shared/ErrorState";
import SectionCard from "@/components/shared/SectionCard";
import {
  adminService,
  type AdminOverviewData,
} from "@/lib/services/adminService";

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await adminService.getOverview();
        setData(response);
        setLastUpdated(new Date().toISOString());
      } catch (error) {
        console.error("Failed to load admin overview", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="admin-page space-y-6">
        <PageHeader
          eyebrow="Operations"
          title="Overview"
          description="Active users took at least one product action. Each account counts once per period."
        />
        <section className="space-y-4">
          <div className="h-4 w-24 max-w-xs rounded-full bg-[color:var(--admin-panel-muted)]" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="admin-kpi-card animate-pulse">
                <div className="mb-3 h-4 w-24 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
                <div className="h-10 w-20 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
              </div>
            ))}
          </div>
        </section>
        <section className="space-y-4">
          <div className="h-4 w-28 max-w-xs rounded-full bg-[color:var(--admin-panel-muted)]" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={`p-${i}`} className="admin-kpi-card animate-pulse">
                <div className="mb-3 h-4 w-24 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
                <div className="h-8 w-16 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
              </div>
            ))}
          </div>
        </section>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
          <div className="admin-panel animate-pulse p-6">
            <div className="mb-4 h-6 w-32 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
            <div className="space-y-2">
              <div className="h-4 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
              <div className="h-4 w-5/6 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
            </div>
          </div>
          <div className="admin-panel animate-pulse p-6">
            <div className="mb-4 h-6 w-32 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
            <div className="space-y-2">
              <div className="h-4 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
              <div className="h-4 w-5/6 rounded-full bg-[color:var(--admin-panel-muted)]"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="admin-page space-y-6">
        <PageHeader
          eyebrow="Operations"
          title="Overview"
          description="Active users took at least one product action. Each account counts once per period."
        />
        <ErrorState
          title="Failed to load overview"
          message="Unable to load overview data. Please try again."
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  const keyMetrics = data.kpis.filter((k) =>
    [
      "total_users",
      "active_users_24h",
      "active_users_7d",
      "active_users_30d",
    ].includes(k.key),
  );
  const captions: Record<string, string> = {
    total_users: "Registered accounts",
    active_users_24h: "Last 24 hours",
    active_users_7d: "Last 7 days",
    active_users_30d: "Last 30 days",
  };
  const labels: Record<string, string> = {
    active_users_24h: "Daily active users",
    active_users_7d: "Weekly active users",
    active_users_30d: "Monthly active users",
  };
  const productUsage = data.kpis.filter((k) =>
    [
      "prompts_created",
      "total_templates",
      "total_collections",
      "total_projects",
      "total_workflows",
      "total_skills",
    ].includes(k.key),
  );
  const lastUpdatedLabel = new Date(
    data.asOf || lastUpdated || Date.now(),
  ).toLocaleTimeString();

  return (
    <div className="admin-page space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="Overview"
        description="Active users took at least one product action. Each account counts once per period."
        metadata={
          <>
            <span className="admin-stat-pill">
              Last updated {lastUpdatedLabel}
            </span>
          </>
        }
        actions={
          <button
            className="admin-button admin-button-secondary"
            onClick={() => window.location.reload()}
          >
            <FiRefreshCw size={16} />
            Refresh data
          </button>
        }
      />

      <section className="space-y-4" aria-labelledby="key-metrics-heading">
        <h2 id="key-metrics-heading" className="admin-eyebrow">
          Key metrics
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {keyMetrics.map((kpi) => (
            <KpiCard
              key={kpi.key}
              label={labels[kpi.key] || kpi.label}
              value={kpi.value ?? "Unavailable"}
              caption={captions[kpi.key]}
              tone={kpi.key === "total_users" ? "accent" : "neutral"}
            />
          ))}
        </div>
      </section>
      <SectionCard
        title="Product inventory"
        actions={
          <a className="admin-stat-pill" href="/product">
            Manage product →
          </a>
        }
      >
        <dl className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-6">
          {productUsage.map((k) => (
            <div key={k.key}>
              <dt className="text-sm text-[var(--admin-text-soft)]">
                {k.key === "prompts_created" ? "Prompts" : k.label}
              </dt>
              <dd className="mt-1 text-2xl font-semibold">
                {k.value?.toLocaleString() ?? "Unavailable"}
              </dd>
            </div>
          ))}
        </dl>
      </SectionCard>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
        <div>
          <PlatformStatusPanel status={data.platformStatus} />
        </div>
        <ActivityFeed events={data.activityFeed.slice(0, 6)} />
      </div>
    </div>
  );
}
