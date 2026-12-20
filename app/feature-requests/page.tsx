"use client";

import React, { useEffect, useState } from "react";
import { FiEdit3, FiEye, FiEyeOff, FiGitMerge, FiRefreshCw, FiRotateCcw, FiSearch, FiSend } from "react-icons/fi";
import DataTable from "@/components/shared/DataTable";
import ErrorState from "@/components/shared/ErrorState";
import FilterBar from "@/components/shared/FilterBar";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import PageHeader from "@/components/shared/PageHeader";
import Pagination from "@/components/shared/Pagination";
import StatusBadge from "@/components/shared/StatusBadge";
import {
  adminService,
  type AdminFeatureRequest,
  type AdminFeatureRequestDetail,
  type AdminFeatureRequestUpdatePayload,
  type FeatureRequestCategory,
  type FeatureRequestStatus,
} from "@/lib/services/adminService";

const statuses: FeatureRequestStatus[] = ["open", "under_review", "planned", "in_progress", "shipped", "declined"];
const categories: FeatureRequestCategory[] = ["prompts", "refine", "extension", "integrations", "teams", "agents", "other"];
const NOTIFY_STATUSES = new Set<FeatureRequestStatus>(["planned", "in_progress", "shipped"]);
const PAGE_SIZE = 20;

function formatLabel(value?: string) {
  if (!value) return "";
  return value
    .split(/[_-]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value?: string | null) {
  if (!value) return "Unknown";
  return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function statusVariant(status: FeatureRequestStatus): "success" | "warning" | "error" | "info" {
  if (status === "shipped") return "success";
  if (status === "declined") return "error";
  if (status === "open" || status === "under_review") return "warning";
  return "info";
}

function errorMessage(err: unknown, fallback: string) {
  return (err as { response?: { data?: { error?: string; message?: string } } })?.response?.data?.error
    || (err as { response?: { data?: { message?: string } } })?.response?.data?.message
    || fallback;
}

export default function AdminFeatureRequestsPage() {
  const [items, setItems] = useState<AdminFeatureRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [hiddenFilter, setHiddenFilter] = useState("false");
  const [sort, setSort] = useState("top");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = async (nextPage = page, overrides: Partial<Record<string, string>> = {}) => {
    setLoading(true);
    setError(null);
    try {
      const filters = { q: search, status: statusFilter, category: categoryFilter, hidden: hiddenFilter, sort, ...overrides };
      const data = await adminService.getFeatureRequests({
        page: nextPage,
        limit: PAGE_SIZE,
        q: filters.q || undefined,
        status: filters.status || undefined,
        category: filters.category || undefined,
        hidden: filters.hidden || undefined,
        sort: filters.sort || undefined,
      });
      setItems(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (err) {
      console.error("Failed to load feature requests", err);
      setError(errorMessage(err, "Failed to load feature requests. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, categoryFilter, hiddenFilter, sort]);

  const reset = () => {
    setSearch("");
    setStatusFilter("");
    setCategoryFilter("");
    setHiddenFilter("false");
    setSort("top");
    load(1, { q: "", status: "", category: "", hidden: "false", sort: "top" });
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const reviewButton = (item: AdminFeatureRequest) => (
    <button className="admin-button admin-button-secondary" onClick={() => setSelectedId(item._id)}>
      <FiEdit3 size={16} />
      Moderate
    </button>
  );

  return (
    <div className="admin-page space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="Feature Requests"
        description="Moderate the public feature request board: set statuses, reply as the team, merge duplicates and hide spam."
        metadata={<span className="admin-stat-pill">{total} requests</span>}
        actions={
          <button className="admin-button admin-button-secondary" onClick={() => load(page)}>
            <FiRefreshCw size={16} />
            Refresh
          </button>
        }
      />

      <FilterBar>
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_auto]">
          <input
            className="admin-input"
            placeholder="Search title or description"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") load(1);
            }}
          />
          <button className="admin-button admin-button-primary" onClick={() => load(1)}>
            <FiSearch size={16} />
            Search
          </button>
          <button className="admin-button admin-button-secondary" onClick={reset}>
            <FiRotateCcw size={16} />
            Reset
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <select className="admin-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{formatLabel(status)}</option>)}
          </select>
          <select className="admin-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{formatLabel(category)}</option>)}
          </select>
          <select className="admin-select" value={hiddenFilter} onChange={(event) => setHiddenFilter(event.target.value)}>
            <option value="false">Visible only</option>
            <option value="true">Hidden / merged only</option>
            <option value="">Visible and hidden</option>
          </select>
          <select className="admin-select" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="top">Top score</option>
            <option value="trending">Trending</option>
            <option value="new">Newest</option>
          </select>
        </div>
      </FilterBar>

      {loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState title="Unable to load feature requests" message={error} onRetry={() => load(page)} />
      ) : (
        <>
          <DataTable
            columns={[
              {
                key: "score",
                label: "Score",
                render: (_value, item: AdminFeatureRequest) => (
                  <span className="whitespace-nowrap">
                    <strong>{item.score}</strong>{" "}
                    <span className="text-xs text-[color:var(--admin-text-soft)]">(+{item.upvotes} / −{item.downvotes})</span>
                  </span>
                ),
              },
              {
                key: "title",
                label: "Title",
                emphasize: true,
                render: (_value, item: AdminFeatureRequest) => (
                  <button className="text-left font-semibold text-[color:var(--admin-text)] hover:underline" onClick={() => setSelectedId(item._id)}>
                    {item.title}
                    {item.hidden && <span className="ml-2 text-xs font-normal text-[color:var(--admin-text-soft)]">{item.mergedInto ? "(merged)" : "(hidden)"}</span>}
                  </button>
                ),
              },
              {
                key: "status",
                label: "Status",
                render: (_value, item: AdminFeatureRequest) => <StatusBadge label={formatLabel(item.status)} variant={statusVariant(item.status)} />,
              },
              {
                key: "category",
                label: "Category",
                render: (_value, item: AdminFeatureRequest) => formatLabel(item.category),
              },
              { key: "commentCount", label: "Comments" },
              {
                key: "createdAt",
                label: "Created",
                render: (_value, item: AdminFeatureRequest) => formatDate(item.createdAt),
              },
              {
                key: "actions",
                label: "Actions",
                render: (_value, item: AdminFeatureRequest) => reviewButton(item),
              },
            ]}
            rows={items}
            emptyMessage="No feature requests found"
            rowKey={(item) => item._id}
            mobileCardTitle={(item) => item.title}
            mobileCardMeta={(item) => `${item.score} score • ${formatLabel(item.status)} • ${formatDate(item.createdAt)}`}
            mobileCardFooter={(item) => reviewButton(item)}
          />
          {totalPages > 1 && (
            <Pagination currentPage={page} totalPages={totalPages} totalItems={total} itemsPerPage={PAGE_SIZE} onPageChange={(next) => load(next)} />
          )}
        </>
      )}

      {selectedId && (
        <ModerationModal
          requestId={selectedId}
          onClose={() => setSelectedId(null)}
          onChanged={() => load(page)}
        />
      )}
    </div>
  );
}

function ModerationModal({ requestId, onClose, onChanged }: { requestId: string; onClose: () => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<AdminFeatureRequestDetail | null>(null);
  const [form, setForm] = useState<AdminFeatureRequestUpdatePayload>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [mergeQuery, setMergeQuery] = useState("");
  const [mergeResults, setMergeResults] = useState<AdminFeatureRequest[]>([]);

  const loadDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getFeatureRequestById(requestId);
      setDetail(data);
      setForm({ status: data.status, adminNote: data.adminNote, hidden: data.hidden, category: data.category, title: data.title });
    } catch (err) {
      setError(errorMessage(err, "Failed to load this request."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  const run = async (action: () => Promise<unknown>, success: string, fallback: string) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
      await loadDetail();
      onChanged();
    } catch (err) {
      setError(errorMessage(err, fallback));
    } finally {
      setSaving(false);
    }
  };

  const save = () => {
    if (!detail) return;
    const payload: AdminFeatureRequestUpdatePayload = {};
    (Object.keys(form) as Array<keyof AdminFeatureRequestUpdatePayload>).forEach((key) => {
      if (form[key] !== undefined && form[key] !== detail[key]) {
        (payload as Record<string, unknown>)[key] = form[key];
      }
    });
    if (!Object.keys(payload).length) {
      setNotice("Nothing changed.");
      return;
    }
    const notifies = payload.status && NOTIFY_STATUSES.has(payload.status);
    run(
      () => adminService.updateFeatureRequest(detail._id, payload),
      notifies ? "Saved. Voters are being notified." : "Saved.",
      "Failed to save changes.",
    );
  };

  const searchMergeTargets = async () => {
    try {
      const data = await adminService.getFeatureRequests({ q: mergeQuery || undefined, hidden: "false", limit: 8, sort: "top" });
      setMergeResults(data.items.filter((item) => item._id !== requestId));
    } catch (err) {
      setError(errorMessage(err, "Search failed."));
    }
  };

  const merge = (target: AdminFeatureRequest) => {
    if (!detail) return;
    if (!window.confirm(`Merge "${detail.title}" into "${target.title}"? Votes move to the target and this request is hidden.`)) return;
    run(() => adminService.mergeFeatureRequest(detail._id, target._id), `Merged into "${target.title}".`, "Merge failed.");
    setMergeResults([]);
  };

  const statusChanged = detail && form.status && form.status !== detail.status;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div className="w-full max-w-3xl rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-panel)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[color:var(--admin-border)] px-6 py-4">
          <h2 className="text-xl font-bold text-[color:var(--admin-text)]">Moderate feature request</h2>
          <button className="admin-button admin-button-secondary" onClick={onClose}>Close</button>
        </div>

        <div className="max-h-[70vh] space-y-6 overflow-y-auto px-6 py-5">
          {error && <div className="rounded-lg bg-[color:var(--admin-danger-soft)] p-3 text-sm text-[color:var(--admin-danger)]">{error}</div>}
          {notice && <div className="rounded-lg bg-[color:var(--admin-success-soft)] p-3 text-sm text-[color:var(--admin-success)]">{notice}</div>}

          {loading || !detail ? (
            <div className="py-8 text-sm text-[color:var(--admin-text-soft)]">Loading…</div>
          ) : (
            <>
              <div className="rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-panel-muted)] p-4 text-sm text-[color:var(--admin-text)]">
                <div className="grid gap-2 md:grid-cols-2">
                  <p><strong>Author:</strong> {detail.author?.email || detail.author?.name || "Deleted user"}</p>
                  <p><strong>Created:</strong> {formatDate(detail.createdAt)}</p>
                  <p><strong>Votes:</strong> {detail.score} (+{detail.upvotes} / −{detail.downvotes})</p>
                  <p><strong>Merged into:</strong> {detail.mergedInto || "—"}</p>
                </div>
                {detail.description && <p className="mt-3 whitespace-pre-wrap text-[color:var(--admin-text-soft)]">{detail.description}</p>}
              </div>

              <section className="space-y-4">
                <p className="admin-eyebrow">Triage</p>
                <label className="grid gap-2 text-sm">
                  <span className="admin-eyebrow">Title</span>
                  <input className="admin-input" maxLength={120} value={form.title ?? ""} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                </label>
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="grid gap-2 text-sm">
                    <span className="admin-eyebrow">Status</span>
                    <select className="admin-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as FeatureRequestStatus }))}>
                      {statuses.map((s) => <option key={s} value={s}>{formatLabel(s)}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-2 text-sm">
                    <span className="admin-eyebrow">Category</span>
                    <select className="admin-select" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as FeatureRequestCategory }))}>
                      {categories.map((c) => <option key={c} value={c}>{formatLabel(c)}</option>)}
                    </select>
                  </label>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm">
                    <input type="checkbox" checked={!!form.hidden} onChange={(e) => setForm((f) => ({ ...f, hidden: e.target.checked }))} />
                    Hidden from board
                  </label>
                </div>
                {statusChanged && NOTIFY_STATUSES.has(form.status as FeatureRequestStatus) && (
                  <p className="rounded-lg bg-[color:var(--admin-accent-soft)] p-3 text-sm text-[color:var(--admin-accent-strong)]">
                    Saving will notify everyone who upvoted this request{form.status === "shipped" ? " in-app and by email" : " in-app"}.
                  </p>
                )}
                <label className="grid gap-2 text-sm">
                  <span className="admin-eyebrow">Public status note</span>
                  <textarea className="admin-input min-h-20 resize-y" maxLength={2000} rows={3} value={form.adminNote ?? ""} placeholder="Shown to users with the status, e.g. 'Rolling out next week'" onChange={(e) => setForm((f) => ({ ...f, adminNote: e.target.value }))} />
                </label>
                <div className="flex justify-end">
                  <button className="admin-button admin-button-primary" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save triage"}</button>
                </div>
              </section>

              <section className="space-y-3">
                <p className="admin-eyebrow">Official reply</p>
                <textarea className="admin-input min-h-20 resize-y" maxLength={2000} rows={3} value={reply} placeholder="Reply as the PromptPal team" onChange={(e) => setReply(e.target.value)} />
                <div className="flex justify-end">
                  <button
                    className="admin-button admin-button-primary"
                    disabled={saving || !reply.trim()}
                    onClick={() => run(async () => { await adminService.replyToFeatureRequest(detail._id, reply.trim()); setReply(""); }, "Reply posted.", "Failed to post reply.")}
                  >
                    <FiSend size={16} />
                    Post reply
                  </button>
                </div>
              </section>

              {!detail.mergedInto && (
                <section className="space-y-3">
                  <p className="admin-eyebrow">Merge duplicate into another request</p>
                  <div className="flex gap-2">
                    <input className="admin-input flex-1" value={mergeQuery} placeholder="Search the request to keep" onChange={(e) => setMergeQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") searchMergeTargets(); }} />
                    <button className="admin-button admin-button-secondary" onClick={searchMergeTargets}><FiSearch size={16} />Find</button>
                  </div>
                  {mergeResults.length > 0 && (
                    <ul className="divide-y divide-[color:var(--admin-border)] rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-panel-muted)] text-sm">
                      {mergeResults.map((target) => (
                        <li key={target._id} className="flex items-center justify-between gap-3 px-3 py-2">
                          <span className="min-w-0 truncate"><strong>{target.score}</strong> · {target.title}</span>
                          <button className="admin-button admin-button-secondary" disabled={saving} onClick={() => merge(target)}><FiGitMerge size={16} />Merge here</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              <section className="space-y-3">
                <p className="admin-eyebrow">Comments ({detail.comments.length})</p>
                {detail.comments.length === 0 && <p className="text-sm text-[color:var(--admin-text-soft)]">No comments.</p>}
                <ul className="space-y-2">
                  {detail.comments.map((comment) => (
                    <li key={comment._id} className={`rounded-lg border p-3 text-sm ${comment.hidden ? "border-dashed opacity-60" : ""} ${comment.isAdminReply ? "border-[color:var(--admin-accent)] bg-[color:var(--admin-accent-soft)]" : "border-[color:var(--admin-border)] bg-[color:var(--admin-panel-muted)]"}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[color:var(--admin-text-soft)]">
                          <strong className="text-[color:var(--admin-text)]">{comment.isAdminReply ? "PromptPal team" : comment.author?.email || comment.author?.name || "Deleted user"}</strong> · {formatDate(comment.createdAt)}{comment.hidden ? " · hidden" : ""}
                        </span>
                        <button
                          className="admin-button admin-button-secondary"
                          disabled={saving}
                          onClick={() => run(() => adminService.setFeatureRequestCommentHidden(comment._id, !comment.hidden), comment.hidden ? "Comment restored." : "Comment hidden.", "Failed to update comment.")}
                        >
                          {comment.hidden ? <><FiEye size={14} />Unhide</> : <><FiEyeOff size={14} />Hide</>}
                        </button>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-[color:var(--admin-text-soft)]">{comment.body}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
