"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

interface AuditRow {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  ipAddress?: string | null;
  metadata?: unknown;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/audit-logs")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setLogs(data.logs);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
            Session + JWT + Rate Limit Telemetry
          </p>
          <h1 className="text-2xl font-extrabold font-heading text-[#101418]">
            Security & Audit Logs
          </h1>
        </div>
        <div className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#101418] px-4 py-2 text-xs font-bold text-white">
          <ShieldCheck size={15} className="text-[#b52e32]" /> Immutable Trail Active
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        {loading ? (
          <p className="text-center text-xs text-zinc-500 py-10">Loading security logs...</p>
        ) : logs.length === 0 ? (
          <p className="text-center text-xs text-zinc-500 py-10">No audit events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-4">Timestamp</th>
                  <th className="pb-3 pr-4">Actor</th>
                  <th className="pb-3 pr-4">Action</th>
                  <th className="pb-3 pr-4">Entity</th>
                  <th className="pb-3 pr-4">IP</th>
                  <th className="pb-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f8f9fa] transition">
                    <td className="py-3 pr-4 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-bold text-[#101418]">{log.actorEmail}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          log.action.includes("FAILED") || log.action.includes("UNAUTHORIZED")
                            ? "bg-red-50 text-[#b52e32]"
                            : "bg-[#101418] text-white"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-zinc-600">{log.entityType}</td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-zinc-400">
                      {log.ipAddress || "—"}
                    </td>
                    <td className="py-3 font-mono text-[11px] text-zinc-500 max-w-xs truncate">
                      {log.metadata ? JSON.stringify(log.metadata) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
