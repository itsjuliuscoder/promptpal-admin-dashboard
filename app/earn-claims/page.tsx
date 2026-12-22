"use client";

import React, { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import ErrorState from "@/components/shared/ErrorState";
import StatusBadge from "@/components/shared/StatusBadge";
import { useAdminAuth } from "@/lib/auth/AdminAuthProvider";
import { hasPermission } from "@/lib/auth/rbac";
import {
  adminService,
  type EarnClaim,
  type EarnClaimAction,
  type EarnClaimStatus,
  type EarnClaimsResponse,
} from "@/lib/services/adminService";

const TABS: Array<{ id: EarnClaimStatus | "all"; label: string }> = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "removed", label: "Removed" },
  { id: "all", label: "All" },
];
const STATUS_VARIANT: Record<EarnClaimStatus, "success" | "warning" | "error" | "info"> = {
  pending: "warning",
  approved: "success",
  rejected: "error",
  removed: "info",
};
const ACTION_COPY: Record<EarnClaimAction, { title: string; button: string; needsReason: boolean; help: string }> = {
  approve: { title: "Approve claim", button: "Approve and add credits", needsReason: false, help: "The credits are added to this month now and to every month after, until you mark the claim removed." },
  reject: { title: "Reject claim", button: "Reject", needsReason: true, help: "The user sees the reason and can send a new link." },
  remove: { title: "Mark removed", button: "Stop the reward", needsReason: true, help: "Use this when the follow, post or review is gone. This month keeps its credits; next month won't get them." },
};
const LIMIT = 50;
const errorMessage = (err: any, fallback: string) => err?.response?.data?.error || err?.response?.data?.message || fallback;
const when = (value: string | null | undefined) => (value ? new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : "—");

function ReviewDialog({ claim, action, onClose, onDone }: { claim: EarnClaim; action: EarnClaimAction; onClose: () => void; onDone: (message: string) => void }) {
  const copy = ACTION_COPY[action];
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (copy.needsReason && reason.trim().length < 3) {
      setError("Give a reason the user will see.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await adminService.reviewEarnClaim(claim.id, action, reason.trim() || undefined);
      const who = claim.user?.email || "the user";
      onDone(
        action === "approve"
          ? result.granted ? `Approved. ${claim.credits} credits a month added for ${who}.` : `Approved for ${who}. No credits added this month (unlimited plan or already counted).`
          : action === "reject" ? `Rejected the claim from ${who}.` : `Stopped the reward for ${who} from next month.`,
      );
    } catch (err) {
      setError(errorMessage(err, "Couldn't save. Try again."));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => !saving && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-claim-title"
        className="admin-panel w-full max-w-lg space-y-4 p-6"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2 id="review-claim-title" className="text-xl font-semibold text-[color:var(--admin-text)]">{copy.title}</h2>
        <div className="space-y-1 text-sm text-[color:var(--admin-text-soft)]">
          <p><span className="font-medium text-[color:var(--admin-text)]">{claim.rewardTitle || claim.rewardId}</span> · +{claim.credits}/mo</p>
          <p>{claim.user?.name || "—"} · {claim.user?.email || claim.user?.id}</p>
          <a href={claim.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-[color:var(--admin-accent-strong)] underline">{claim.url}</a>
        </div>
        <p className="text-sm text-[color:var(--admin-text-soft)]">{copy.help}</p>
        <div className="space-y-1">
          <label htmlFor="review-reason" className="admin-field-label">{copy.needsReason ? "Reason (the user sees this)" : "Note (optional)"}</label>
          <textarea id="review-reason" className="admin-input min-h-[80px] w-full" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        {error ? <p role="alert" className="text-sm text-[color:var(--admin-danger)]">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" className="admin-button admin-button-secondary" disabled={saving} onClick={onClose}>Cancel</button>
          <button type="submit" className="admin-button admin-button-primary" disabled={saving}>{saving ? "Saving…" : copy.button}</button>
        </div>
      </form>
    </div>
  );
}

export default function EarnClaimsPage() {
  const { admin } = useAdminAuth();
  const canEdit = Boolean(admin && hasPermission(admin.role, "billing:write", admin.permissions));
  const [status, setStatus] = useState<EarnClaimStatus | "all">("pending");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<EarnClaimsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<{ claim: EarnClaim; action: EarnClaimAction } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await adminService.getEarnClaims({ status, page, limit: LIMIT }));
    } catch (err) {
      setError(errorMessage(err, "Couldn't load the claims."));
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => { void load(); }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        eyebrow="Operations"
        title="Earn credits claims"
        description="Users who followed, posted about, reviewed or wrote about PromptPal. Open the link, check it's real and about PromptPal, then approve or reject. Approved claims add their credits every month until marked removed."
      />

      <div role="tablist" aria-label="Claim status" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={status === tab.id}
            className={`admin-button ${status === tab.id ? "admin-button-primary" : "admin-button-secondary"}`}
            onClick={() => { setStatus(tab.id); setPage(1); setNotice(null); }}
          >
            {tab.label}
            {tab.id !== "all" && data ? <span className="ml-1 tabular-nums opacity-80">({data.counts[tab.id] ?? 0})</span> : null}
          </button>
        ))}
      </div>

      {notice ? <p role="status" className="rounded-lg bg-[color:var(--admin-success-soft)] px-3 py-2 text-sm text-[color:var(--admin-success)]">{notice}</p> : null}

      <SectionCard title={TABS.find((t) => t.id === status)?.label ?? "Claims"} description={data ? `${data.total.toLocaleString("en-US")} claim${data.total === 1 ? "" : "s"}` : undefined}>
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading && !data ? (
          <p className="text-sm text-[color:var(--admin-text-soft)]">Loading claims…</p>
        ) : !data || data.claims.length === 0 ? (
          <p className="text-sm text-[color:var(--admin-text-soft)]">{status === "pending" ? "Nothing waiting for review." : "No claims here."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-[color:var(--admin-border)] text-[color:var(--admin-text-soft)]">
                  <th className="py-2 pr-3 font-medium">User</th>
                  <th className="py-2 pr-3 font-medium">Reward</th>
                  <th className="py-2 pr-3 font-medium">Link</th>
                  <th className="py-2 pr-3 font-medium">Sent</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data.claims.map((claim) => (
                  <tr key={claim.id} className="border-b border-[color:var(--admin-border)] align-top last:border-0">
                    <td className="py-3 pr-3">
                      <div className="font-medium text-[color:var(--admin-text)]">{claim.user?.name || "—"}</div>
                      <div className="text-[color:var(--admin-text-soft)]">{claim.user?.email || claim.user?.id}</div>
                      <div className="text-xs capitalize text-[color:var(--admin-text-soft)]">{(claim.user?.plan || "free").replace(/_/g, " ")}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="text-[color:var(--admin-text)]">{claim.rewardTitle || claim.rewardId}</div>
                      <div className="tabular-nums text-[color:var(--admin-text-soft)]">+{claim.credits}/mo</div>
                    </td>
                    <td className="max-w-[280px] py-3 pr-3">
                      <a href={claim.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-[color:var(--admin-accent-strong)] underline">{claim.url}</a>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-3 text-[color:var(--admin-text-soft)]">
                      {when(claim.createdAt)}
                      {claim.reviewedAt ? <div className="text-xs">Reviewed {when(claim.reviewedAt)}{claim.reviewedByEmail ? ` by ${claim.reviewedByEmail}` : ""}</div> : null}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge label={claim.status} variant={STATUS_VARIANT[claim.status]} size="sm" />
                      {claim.reason ? <div className="mt-1 max-w-[200px] text-xs text-[color:var(--admin-text-soft)]">{claim.reason}</div> : null}
                    </td>
                    <td className="py-3">
                      {canEdit ? (
                        <div className="flex flex-wrap justify-end gap-2">
                          {claim.status === "pending" ? (
                            <>
                              <button type="button" className="admin-button admin-button-primary" onClick={() => setReviewing({ claim, action: "approve" })}>Approve</button>
                              <button type="button" className="admin-button admin-button-secondary" onClick={() => setReviewing({ claim, action: "reject" })}>Reject</button>
                            </>
                          ) : claim.status === "approved" ? (
                            <button type="button" className="admin-button admin-button-secondary" onClick={() => setReviewing({ claim, action: "remove" })}>Mark removed</button>
                          ) : null}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && pages > 1 ? (
          <div className="mt-4 flex items-center justify-end gap-2 text-sm">
            <button type="button" className="admin-button admin-button-secondary" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span className="tabular-nums text-[color:var(--admin-text-soft)]">Page {page} of {pages}</span>
            <button type="button" className="admin-button admin-button-secondary" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        ) : null}
      </SectionCard>

      {reviewing ? (
        <ReviewDialog
          claim={reviewing.claim}
          action={reviewing.action}
          onClose={() => setReviewing(null)}
          onDone={(message) => { setReviewing(null); setNotice(message); void load(); }}
        />
      ) : null}
    </div>
  );
}
