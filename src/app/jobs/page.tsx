"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Job {
  id: string;
  name: string;
  status: string;
  notes: string;
  completionDate: string;
  parentName: string;
  parentAddress: string;
  parentPhone: string;
  parentCompanyCamLink: string;
  parentCompanyCamText: string;
}

const STATUS_OPTIONS = [
  "Pre-approval",
  "Contacted",
  "SOW Reviewed",
  "Scheduled",
  "Complete",
];

const STATUS_CONFIG: Record<string, { bg: string; dot: string; text: string }> = {
  "Pre-approval": { bg: "bg-gray-500/10 border-gray-500/30", dot: "bg-gray-400", text: "text-gray-300" },
  Contacted: { bg: "bg-orange-500/10 border-orange-500/30", dot: "bg-orange-400", text: "text-orange-300" },
  "SOW Reviewed": { bg: "bg-blue-500/10 border-blue-500/30", dot: "bg-blue-400", text: "text-blue-300" },
  Scheduled: { bg: "bg-amber-500/10 border-amber-500/30", dot: "bg-amber-400", text: "text-amber-300" },
  Complete: { bg: "bg-emerald-500/10 border-emerald-500/30", dot: "bg-emerald-400", text: "text-emerald-300" },
};

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG["Pre-approval"];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${config.bg} ${config.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {status}
    </span>
  );
}

function PhoneIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
    </svg>
  );
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<
    Record<string, { status: string; notes: string; completionDate: string }>
  >({});
  const [savedId, setSavedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchJobs();
  }, []);

  async function fetchJobs() {
    try {
      const res = await fetch("/api/jobs");
      if (res.status === 401) {
        router.push("/");
        return;
      }
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setJobs(data);
      const state: typeof editState = {};
      for (const job of data) {
        state[job.id] = {
          status: job.status,
          notes: job.notes,
          completionDate: job.completionDate,
        };
      }
      setEditState(state);
    } catch {
      setError("Failed to load jobs. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function updateField(
    jobId: string,
    field: "status" | "notes" | "completionDate",
    value: string
  ) {
    setEditState((prev) => ({
      ...prev,
      [jobId]: { ...prev[jobId], [field]: value },
    }));
  }

  async function saveJob(jobId: string) {
    setSavingId(jobId);
    setSavedId(null);
    try {
      const edits = editState[jobId];
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: edits.status,
          notes: edits.notes,
          completionDate: edits.completionDate || undefined,
        }),
      });
      if (res.status === 401) {
        router.push("/");
        return;
      }
      if (!res.ok) throw new Error("Failed to save");
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, status: edits.status, notes: edits.notes, completionDate: edits.completionDate }
            : j
        )
      );
      setSavedId(jobId);
      setTimeout(() => setSavedId(null), 2500);
    } catch {
      alert("Failed to save changes. Please try again.");
    } finally {
      setSavingId(null);
    }
  }

  function hasChanges(jobId: string) {
    const job = jobs.find((j) => j.id === jobId);
    const edits = editState[jobId];
    if (!job || !edits) return false;
    return (
      job.status !== edits.status ||
      job.notes !== edits.notes ||
      job.completionDate !== edits.completionDate
    );
  }

  // Count by status
  const statusCounts = jobs.reduce((acc, j) => {
    const s = editState[j.id]?.status || j.status;
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-amber-500" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-gray-500 text-sm">Loading jobs...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center px-6">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={fetchJobs} className="text-amber-500 hover:text-amber-400 text-sm font-medium">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-full">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#0a0f1a]/90 backdrop-blur-lg border-b border-white/5">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-md">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                </svg>
              </div>
              <div>
                <h1 className="text-sm font-bold text-white leading-tight">Horizon Energy</h1>
                <p className="text-[10px] text-gray-500 leading-tight">Electrical Sub Portal</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {Object.entries(statusCounts).map(([status, count]) => {
                const config = STATUS_CONFIG[status];
                if (!config) return null;
                return (
                  <span key={status} className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${config.dot} text-white`}>
                    {count}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Search + Filter */}
      <div className="sticky top-[57px] z-10 bg-[#0a0f1a]/90 backdrop-blur-lg border-b border-white/5 px-4 py-3">
        <div className="max-w-2xl mx-auto space-y-2.5">
          {/* Search */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or address..."
              className="w-full rounded-xl border border-white/5 bg-gray-800/50 pl-9 pr-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-amber-500/30 focus:outline-none focus:ring-1 focus:ring-amber-500/20 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Status filter pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1 no-scrollbar">
            <button
              onClick={() => setFilterStatus("all")}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                filterStatus === "all"
                  ? "bg-white/10 text-white"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              All ({jobs.length})
            </button>
            {STATUS_OPTIONS.map((s) => {
              const count = statusCounts[s] || 0;
              if (count === 0) return null;
              const config = STATUS_CONFIG[s];
              return (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    filterStatus === s
                      ? `${config.bg} ${config.text} border`
                      : "text-gray-500 hover:text-gray-300"
                  }`}
                >
                  {s} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Jobs list */}
      <main className="flex-1 px-4 py-4 pb-8">
        <div className="max-w-2xl mx-auto space-y-3">
          {jobs.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-600 text-sm">No jobs assigned yet.</p>
            </div>
          ) : (
            jobs
            .filter((job) => {
              const edits = editState[job.id];
              if (!edits) return false;
              // Status filter
              if (filterStatus !== "all" && edits.status !== filterStatus) return false;
              // Search filter
              if (searchQuery) {
                const q = searchQuery.toLowerCase();
                const matchName = job.parentName?.toLowerCase().includes(q);
                const matchAddr = job.parentAddress?.toLowerCase().includes(q);
                const matchScope = job.name?.toLowerCase().includes(q);
                if (!matchName && !matchAddr && !matchScope) return false;
              }
              return true;
            })
            .map((job) => {
              const edits = editState[job.id];
              if (!edits) return null;
              const isExpanded = expandedId === job.id;
              const changed = hasChanges(job.id);

              // Clean up the scope name for display
              const scopeDisplay = job.name.replace(/^Electrical Sub:\s*/i, "");

              return (
                <div
                  key={job.id}
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isExpanded 
                      ? "border-amber-500/30 bg-gray-900/90 shadow-lg shadow-amber-500/5" 
                      : "border-white/5 bg-gray-900/50 hover:border-white/10"
                  }`}
                >
                  {/* Card header - always visible, tappable */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : job.id)}
                    className="w-full text-left px-4 py-3.5 flex items-start gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge status={edits.status} />
                        {changed && (
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                        )}
                      </div>
                      <h2 className="text-[15px] font-semibold text-white leading-snug">
                        {job.parentName}
                      </h2>
                      {job.parentAddress && (
                        <p className="text-xs text-gray-400 mt-0.5 truncate">
                          {job.parentAddress}
                        </p>
                      )}
                      <p className="text-[13px] text-amber-400/80 font-medium mt-1 truncate">
                        {scopeDisplay}
                      </p>
                    </div>
                    <svg
                      className={`w-5 h-5 text-gray-600 shrink-0 mt-1 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                      fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                    </svg>
                  </button>

                  {/* Expanded content */}
                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-4">
                      {/* Customer info */}
                      <div className="flex flex-col gap-2 text-sm">
                        {job.parentAddress && (
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(job.parentAddress)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
                          >
                            <MapIcon />
                            <span className="text-xs">{job.parentAddress}</span>
                          </a>
                        )}
                        {job.parentPhone && (
                          <a
                            href={`tel:${job.parentPhone.replace(/[^\d+]/g, "")}`}
                            className="flex items-center gap-2 text-amber-400 hover:text-amber-300 transition-colors"
                          >
                            <PhoneIcon />
                            <span className="text-xs font-medium">{job.parentPhone}</span>
                          </a>
                        )}
                        {job.parentCompanyCamLink && (
                          <a
                            href={job.parentCompanyCamLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors"
                          >
                            <CameraIcon />
                            <span className="text-xs font-medium">CompanyCam Photos</span>
                          </a>
                        )}
                      </div>

                      {/* Divider */}
                      <div className="border-t border-white/5" />

                      {/* Editable fields */}
                      <div className="space-y-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                            Status
                          </label>
                          <select
                            value={edits.status}
                            onChange={(e) => updateField(job.id, "status", e.target.value)}
                            className="w-full rounded-xl border border-white/5 bg-gray-800/50 px-3 py-2.5 text-sm text-white focus:border-amber-500/30 focus:outline-none focus:ring-1 focus:ring-amber-500/20 transition-colors"
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                            Notes
                          </label>
                          <textarea
                            value={edits.notes}
                            onChange={(e) => updateField(job.id, "notes", e.target.value)}
                            rows={3}
                            className="w-full rounded-xl border border-white/5 bg-gray-800/50 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-amber-500/30 focus:outline-none focus:ring-1 focus:ring-amber-500/20 resize-none transition-colors"
                            placeholder="Add notes about this job..."
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                            Completion Date
                          </label>
                          <input
                            type="date"
                            value={edits.completionDate}
                            onChange={(e) => updateField(job.id, "completionDate", e.target.value)}
                            className="w-full rounded-xl border border-white/5 bg-gray-800/50 px-3 py-2.5 text-sm text-white focus:border-amber-500/30 focus:outline-none focus:ring-1 focus:ring-amber-500/20 transition-colors"
                          />
                        </div>
                      </div>

                      {/* Save */}
                      <button
                        onClick={() => saveJob(job.id)}
                        disabled={savingId === job.id || !changed}
                        className={`w-full rounded-xl py-3 text-sm font-semibold transition-all active:scale-[0.98] ${
                          changed
                            ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30"
                            : savedId === job.id
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-gray-800/50 text-gray-600 cursor-not-allowed"
                        } disabled:opacity-60`}
                      >
                        {savingId === job.id ? (
                          <span className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Saving...
                          </span>
                        ) : savedId === job.id ? (
                          <span className="flex items-center justify-center gap-1.5">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                            Saved
                          </span>
                        ) : changed ? "Save Changes" : "No Changes"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
