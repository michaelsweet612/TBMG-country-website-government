import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { CITY_SECTORS } from '../data/civicData';
import { ChatMessage, CitizenUser, ReportedIssue } from '../types/civic';

interface LiveChatPortalProps {
  user: CitizenUser | null;
  messages: ChatMessage[];
  issues: ReportedIssue[];
  initialSectorId?: string;
  onSendCitizenMessage: (payload: {
    text: string;
    sectorId: string;
    location: string;
  }) => void;
  onAdvanceTicketStatus: (issueId: string) => void;
  onViewMap: () => void;
  onOpenEmergencyPortal: () => void;
}

const QUICK_PROMPTS = [
  'Water pipe leak flooding the curb outside my apartment',
  'Two streetlights are out along the pedestrian walkway',
  'Loud late-night construction noise dispute (811 inquiry)',
  'Large pothole developing on Straight Highway ramp',
  'Question about my sidewalk commerce permit renewal',
];

export const LiveChatPortal: React.FC<LiveChatPortalProps> = ({
  user,
  messages,
  issues,
  initialSectorId,
  onSendCitizenMessage,
  onAdvanceTicketStatus,
  onViewMap,
  onOpenEmergencyPortal,
}) => {
  const [sectorId, setSectorId] = useState(initialSectorId || user?.sectorId || 'sector-02');
  const [location, setLocation] = useState('');
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string>(issues[0]?.id || '');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSectorId) {
      setSectorId(initialSectorId);
    }
  }, [initialSectorId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const prevTopIssueId = useRef<string>(issues[0]?.id || '');

  useEffect(() => {
    const newestId = issues[0]?.id || '';
    if (newestId && newestId !== prevTopIssueId.current) {
      setSelectedTicketId(newestId);
      prevTopIssueId.current = newestId;
    } else if (issues.length > 0 && !issues.some((i) => i.id === selectedTicketId)) {
      setSelectedTicketId(issues[0].id);
    }
  }, [issues, selectedTicketId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.trim().length < 6) {
      setInputError('Describe your non-emergency issue in at least 6 characters.');
      return;
    }
    setInputError('');
    const sector = CITY_SECTORS.find((s) => s.id === sectorId) || CITY_SECTORS[0];
    onSendCitizenMessage({
      text: draft.trim(),
      sectorId,
      location: location.trim() || `${sector.name}, Sector ${sector.code}`,
    });
    setDraft('');
    setLocation('');
  };

  const selectedTicket = issues.find((i) => i.id === selectedTicketId) || issues[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Government of TBMG Country · 311 / RMCPD 811 Citizen Desk · Automated Department Routing
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Live Non-Emergency Issue Chat &amp; Status Tracker
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Report non-emergency issues directly to TBMG government officials. Reports are
            automatically classified, routed to the responsible department, tracked live, and pinned
            to the real-time TBMG map.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewMap}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <MapPin className="h-3.5 w-3.5" />
          View All Reports on Map
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Live Chat Window */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                TBMG Government Officials Live Intake Thread
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auto-routes to Trustable Water, RMCPD 811, Transit &amp; Highways, Records, or
                Sanitation
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Desk Active · Avg Route &lt; 10s
            </span>
          </div>

          {/* Messages Scroll Area */}
          <div
            aria-live="polite"
            className="flex-1 space-y-4 overflow-y-auto p-5"
            style={{ maxHeight: '440px', minHeight: '320px' }}
          >
            {messages.map((msg) => {
              const isCitizen = msg.sender === 'citizen';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isCitizen ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {msg.senderName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      isCitizen
                        ? 'bg-blue-700 text-white'
                        : msg.emergencyEscalation
                        ? 'border border-red-300 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/50 dark:text-red-100'
                        : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {msg.ticketId && msg.routedDepartment && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2 text-xs dark:border-slate-700">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          Ticket {msg.ticketId} · {msg.routedDepartment}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedTicketId(msg.ticketId!)}
                          className="font-semibold underline hover:no-underline"
                        >
                          Inspect Status &rarr;
                        </button>
                      </div>
                    )}

                    {msg.emergencyEscalation && (
                      <div className="mt-2.5 pt-2">
                        <button
                          type="button"
                          onClick={onOpenEmergencyPortal}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Open MCPD 911 Emergency Portal
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Quick-Start Prompts */}
          <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Quick non-emergency examples:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setDraft(prompt);
                    setInputError('');
                  }}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Composer Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-3 border-t border-slate-200 p-4 dark:border-slate-800"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="chat-sector"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                >
                  Affected Sector
                </label>
                <select
                  id="chat-sector"
                  value={sectorId}
                  onChange={(e) => setSectorId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {CITY_SECTORS.map((s) => (
                    <option key={s.id} value={s.id}>
                      Sector {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="chat-location"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                >
                  Exact Address / Landmark (Optional)
                </label>
                <input
                  id="chat-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., 210 North Spire Ave"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <label htmlFor="chat-message-input" className="sr-only">
                Describe your non-emergency issue
              </label>
              <input
                id="chat-message-input"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Describe the non-emergency issue (water leak, streetlight, noise, pothole, permit)..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Send className="h-4 w-4" />
                Send Report
              </button>
            </div>
            {inputError && (
              <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
                {inputError}
              </p>
            )}
          </form>
        </div>

        {/* Right: Automated Routing & Resolution Status Tracker */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3.5 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Submitted Reports &amp; Resolution Tracker
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select a ticket to inspect department routing &amp; milestones
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                {issues.length} Total
              </span>
            </div>

            <ul className="mt-3 max-h-56 divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800">
              {issues.map((issue) => {
                const active = selectedTicket?.id === issue.id;
                return (
                  <li key={issue.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedTicketId(issue.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {issue.title}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {issue.id} · {issue.assignedDepartment}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[11px] font-semibold ${
                          issue.status === 'Resolved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : issue.priority === 'Emergency (911)'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {issue.status}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {selectedTicket && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                    {selectedTicket.id} · {selectedTicket.priority}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selectedTicket.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {selectedTicket.location}
                  </p>
                </div>
                {selectedTicket.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => onAdvanceTicketStatus(selectedTicket.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Check Progress
                  </button>
                )}
              </div>

              <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-slate-500 dark:text-slate-400">Assigned Department</dt>
                  <dd className="text-right font-semibold text-slate-900 dark:text-slate-100">
                    {selectedTicket.assignedDepartment}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-slate-500 dark:text-slate-400">Assigned Official</dt>
                  <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                    {selectedTicket.assignedOfficial}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-slate-500 dark:text-slate-400">Target Resolution SLA</dt>
                  <dd className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {selectedTicket.estimatedResolution}
                  </dd>
                </div>
              </dl>

              <ol className="mt-4 space-y-3">
                {selectedTicket.timeline.map((step, idx) => (
                  <li key={`${selectedTicket.id}-step-${idx}`} className="flex items-start gap-2.5">
                    {step.completed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                    )}
                    <div className="text-xs">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {step.step}{' '}
                        <span className="font-mono font-normal text-slate-500 tabular-nums dark:text-slate-400">
                          · {step.timestamp}
                        </span>
                      </p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-400">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Synced with Real-Time Map
                </span>
                <button
                  type="button"
                  onClick={onViewMap}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline dark:text-blue-400"
                >
                  Open Map
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
