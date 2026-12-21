"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import { adminService } from "@/lib/services/adminService";

export default function AdminPromptDetailPage() {
  const params = useParams();
  const promptId = params.promptId as string;
  const [failed,setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [returnPath, setReturnPath] = useState("/users");
  const [prompt, setPrompt] = useState<any>(null);
  const [usage, setUsage] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const user = query.get("fromUser");
    const page = Number(query.get("promptsPage"));
    if (user && /^[a-f0-9]{24}$/i.test(user)) {
      setReturnPath(`/users/${user}?promptsPage=${Number.isSafeInteger(page) && page > 0 ? page : 1}`);
    }
    const load = async () => {
      setFailed(false);
      try {
        const [promptRes, usageRes, versionsRes] = await Promise.all([
          adminService.getPromptDetails(promptId),
          adminService.getPromptUsage(promptId),
          adminService.getPromptVersions(promptId),
        ]);
        setPrompt(promptRes.data || promptRes);
        setUsage(usageRes.data || []);
        setVersions(versionsRes.data || []);
      } catch (error) {
        setFailed(true);
      }
    };
    load();
  }, [promptId, retry]);

  if (failed) return <div className="admin-page space-y-4" role="alert"><p>Unable to load this prompt. It may be unavailable or you may not have access.</p><button className="admin-button admin-button-secondary" onClick={() => setRetry((n) => n + 1)}>Retry</button> <Link className="admin-button admin-button-ghost" href={returnPath}>Back to user</Link></div>;
  if (!prompt) {
    return <div className="p-6 text-gray-500">Loading prompt detail...</div>;
  }



  return (
    <div className="p-6 space-y-6">
      <Link className="admin-button admin-button-ghost" href={returnPath}>← Back to user</Link>
      <SectionCard title="Prompt Content">
        <p className="text-sm text-gray-700 dark:text-gray-200">{prompt.title}</p>
        <pre className="text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap">
          {prompt.text}
        </pre>
      </SectionCard>

      <SectionCard title="Refined output">
        {prompt.optimizedText?.trim() ? (
          <pre className="text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap">
            {prompt.optimizedText}
          </pre>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No refined output for this prompt.
          </p>
        )}
      </SectionCard>

      <SectionCard title="Variables">
        <pre className="text-xs text-gray-500 dark:text-gray-400">
          {JSON.stringify(prompt.variables || [], null, 2)}
        </pre>
      </SectionCard>

      <SectionCard title="Usage Stats">
        <DataTable
          rows={usage}
          columns={[
            { key: "_id", label: "Action" },
            { key: "count", label: "Count" },
            { key: "lastUsed", label: "Last Used" },
          ]}
        />
      </SectionCard>

      <SectionCard title="Version History">
        <DataTable
          rows={versions}
          columns={[
            { key: "version", label: "Version" },
            { key: "status", label: "Status" },
            { key: "createdAt", label: "Created" },
          ]}
        />
      </SectionCard>
    </div>
  );
}
