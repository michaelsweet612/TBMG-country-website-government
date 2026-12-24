import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  MapPin,
  MessageSquare,
  Newspaper,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  CITY_SECTORS,
  PROTOCOL_88W_MATRIX,
  SAMPLE_INFRACTION_CODES,
  TBMG_NATIONAL_FLAG_IMAGE,
} from '../data/civicData';
import {
  ActiveCivicAlert,
  AppSection,
  CitizenUser,
  DocumentRequest,
  IssuePriority,
  NewsArticle,
  ReportedIssue,
} from '../types/civic';
import { calculateCitationAssessment, validateEmergencyReport } from '../utils/civicLogic';
import { InteractiveCityMap } from './InteractiveCityMap';

interface MainDashboardProps {
  user: CitizenUser | null;
  issues: ReportedIssue[];
  alerts: ActiveCivicAlert[];
  recordRequests: DocumentRequest[];
  newsArticles: NewsArticle[];
  onNavigate: (section: AppSection) => void;
  onSubmitEmergencyReport: (payload: {
    category: string;
    priority: IssuePriority;
    sectorId: string;
    location: string;
    description: string;
    reporterName: string;
  }) => ReportedIssue;
  onOpenChatWithSector: (sectorId: string) => void;
  onSelectNewsArticle: (article: NewsArticle) => void;
}

export const MainDashboard: React.FC<MainDashboardProps> = ({
  user,
  issues,
  alerts,
  recordRequests,
  newsArticles,
  onNavigate,
  onSubmitEmergencyReport,
  onOpenChatWithSector,
  onSelectNewsArticle,
}) => {
  // MCPD Emergency Reporting Portal State
  const [category, setCategory] = useState('Armed Threat / Robbery (10-31)');
  const [priority, setPriority] = useState<IssuePriority>('Emergency (911)');
  const [sectorId, setSectorId] = useState('sector-01');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState(user?.fullName || '');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [lastSubmitted, setLastSubmitted] = useState<ReportedIssue | null>(null);

  // MCPD Reference Tab State
  const [mcpdTab, setMcpdTab] = useState<'dispatch' | 'protocol88w' | 'calculator'>('dispatch');
  const [calcCode, setCalcCode] = useState(SAMPLE_INFRACTION_CODES[4].code);
  const [calcSectorId, setCalcSectorId] = useState('sector-04');
  const [calcGhostTax, setCalcGhostTax] = useState(false);
  const [calcSpectators, setCalcSpectators] = useState(0);
  const [calcOverdue, setCalcOverdue] = useState(false);

  const citationBreakdown = useMemo(() => {
    const codeItem =
      SAMPLE_INFRACTION_CODES.find((c) => c.code === calcCode) || SAMPLE_INFRACTION_CODES[0];
    const sector = CITY_SECTORS.find((s) => s.id === calcSectorId) || CITY_SECTORS[0];
    return calculateCitationAssessment({
      baseFineTmd: codeItem.baseFine,
      sectorMultiplier: sector.multiplier,
      includeGhostTax: calcGhostTax,
      spectatorCount: calcSpectators,
      medicBulletRounds: 0,
      isOverdue: calcOverdue,
      includeAppealBond: false,
    });
  }, [calcCode, calcSectorId, calcGhostTax, calcSpectators, calcOverdue]);

  const handleEmergencySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedReporter = reporterName.trim() || user?.fullName || 'Anonymous Citizen Reporter';
    const errors = validateEmergencyReport({
      category,
      priority,
      sectorId,
      location,
      description,
      reporterName: resolvedReporter,
    });
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    const created = onSubmitEmergencyReport({
      category,
      priority,
      sectorId,
      location: location.trim(),
      description: description.trim(),
      reporterName: resolvedReporter,
    });
    setLastSubmitted(created);
    setLocation('');
    setDescription('');
  };

  const openIssueCount = issues.filter((i) => i.status !== 'Resolved').length;

  return (
    <div className="space-y-10">
      {/* Hero Split Section (2-Column items-stretch) */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Government of TBMG Country · Official National Website · Sectors 01–14
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-100">
              TBMG Official Website — Citizen Services, MCPD Dispatch &amp; Public Records
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Welcome to the official government website of TBMG Country. Report emergencies
              directly to the Main City Police Department (MCPD) Precinct 01, request certified
              public records, chat live with government officials with automated routing, and
              monitor real-time sector alerts nationwide.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <a
              href="#mcpd-emergency-portal"
              className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap"
            >
              <ShieldAlert className="h-4 w-4" />
              Report MCPD Emergency
            </a>
            <button
              type="button"
              onClick={() => onNavigate('records')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <FileText className="h-4 w-4" />
              Official Records
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50 whitespace-nowrap dark:text-blue-400 dark:hover:bg-blue-950/40"
            >
              <MessageSquare className="h-4 w-4" />
              Live Support Chat
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-950 lg:col-span-5 dark:border-slate-800">
          <div className="flex flex-1 items-center justify-center bg-slate-950 p-4 sm:p-5">
            <img
              src={TBMG_NATIONAL_FLAG_IMAGE}
              alt="Official National Flag of TBMG Country"
              className="w-full max-h-[260px] rounded-md border border-white/15 object-contain shadow-lg"
            />
          </div>
          <div className="border-t border-white/10 bg-slate-900/95 px-5 py-4 text-white">
            <p className="text-xs font-medium text-blue-300">
              National Flag of TBMG Country · Precinct 01 Civic Core
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              Official TBMG Government Portal &amp; 24/7 Citizen Registry
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Operational KPI Strip */}
      <section aria-label="TBMG Country operational summary">
        <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="p-5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Reported Issues
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {openIssueCount}
            </p>
            <p className="mt-1 text-xs text-blue-700 dark:text-blue-400">
              View real-time map &rarr;
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="p-5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Sector Alerts
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-red-700 tabular-nums dark:text-red-400">
              {alerts.length}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Severe weather &amp; transit
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="p-5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Document Requests
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {recordRequests.length}
            </p>
            <p className="mt-1 text-xs text-blue-700 dark:text-blue-400">
              Open records portal &rarr;
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('guides')}
            className="p-5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Offline Emergency Guides
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
              5 Ready
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Cached for offline use
            </p>
          </button>
        </div>
      </section>

      {/* Integrated MCPD & Emergency Reporting Portal */}
      <section
        id="mcpd-emergency-portal"
        aria-labelledby="mcpd-portal-heading"
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        {/* Left: Emergency Reporting Form */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                Main City Police Department (MCPD) · Precinct 01 · Form 187-7CSI Intake
              </p>
              <h2
                id="mcpd-portal-heading"
                className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100"
              >
                Emergency &amp; Law Enforcement Reporting Portal
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
              911 Emergency · 811 Municipal
            </span>
          </div>

          {lastSubmitted && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4" />
                  Incident Logged: <span className="font-mono">{lastSubmitted.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="text-xs font-semibold text-emerald-800 underline hover:text-emerald-950 dark:text-emerald-300"
                >
                  Track Live on City Map &rarr;
                </button>
              </div>
              <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                Routed to <strong>{lastSubmitted.assignedDepartment}</strong> (
                {lastSubmitted.assignedOfficial}) · Est. Response:{' '}
                {lastSubmitted.estimatedResolution}
              </p>
            </div>
          )}

          <form onSubmit={handleEmergencySubmit} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="mcpd-category"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Incident Category
                </label>
                <select
                  id="mcpd-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="Armed Threat / Robbery (10-31)">
                    Armed Threat / Robbery (10-31)
                  </option>
                  <option value="Traffic Emergency (10-50)">Traffic Emergency (10-50)</option>
                  <option value="Medical Trauma (MCES)">Medical Trauma (MCES)</option>
                  <option value="Structural / Flood Hazard">Structural / Flood Hazard</option>
                  <option value="Suspicious Activity (10-43)">Suspicious Activity (10-43)</option>
                  <option value="Network / Utility Tampering">Network / Utility Tampering</option>
                  <option value="Municipal Dispute (RMCPD 811)">
                    Municipal Dispute (RMCPD 811)
                  </option>
                </select>
                {formErrors.category && (
                  <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {formErrors.category}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mcpd-priority"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Dispatch Priority Line
                </label>
                <select
                  id="mcpd-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as IssuePriority)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="Emergency (911)">Emergency (911) — MCPD Precinct 01</option>
                  <option value="Urgent">Urgent — Rapid Field Unit</option>
                  <option value="Standard (811)">Standard (811) — RMCPD Municipal</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="mcpd-sector"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  City Sector (01–14)
                </label>
                <select
                  id="mcpd-sector"
                  value={sectorId}
                  onChange={(e) => setSectorId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {CITY_SECTORS.map((s) => (
                    <option key={s.id} value={s.id}>
                      Sector {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                {formErrors.sectorId && (
                  <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {formErrors.sectorId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mcpd-location"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Exact Location / Cross Street / Lot
                </label>
                <input
                  id="mcpd-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Lot 44-B North Entrance, Main City 2"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {formErrors.location && (
                  <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {formErrors.location}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="mcpd-description"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                Incident Details &amp; Safety Information
              </label>
              <textarea
                id="mcpd-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, any injuries, vehicles involved, or active hazards..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {formErrors.description && (
                <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                  {formErrors.description}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="sm:w-1/2">
                <label
                  htmlFor="mcpd-reporter"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Reporter Name (Optional)
                </label>
                <input
                  id="mcpd-reporter"
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder={user ? user.fullName : 'Leave blank for anonymous report'}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap"
              >
                <ShieldAlert className="h-4 w-4" />
                Submit to MCPD Dispatch
              </button>
            </div>
          </form>
        </div>

        {/* Right: MCPD Departmental Protocol & Citation Lookup */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              MCPD Precinct 01 · Public Statutory Reference
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
              Dispatch Guide &amp; Codex Rev. 2026-D
            </h3>

            <div className="mt-4 flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  { id: 'dispatch', label: '911 vs 811' },
                  { id: 'protocol88w', label: 'Protocol 88-W' },
                  { id: 'calculator', label: 'Fee Lookup' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMcpdTab(tab.id)}
                  className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mcpdTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {mcpdTab === 'dispatch' && (
              <div className="mt-4 space-y-3 text-xs leading-relaxed">
                <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
                  <p className="font-semibold text-red-700 dark:text-red-400">
                    911 — Main City Police Department (MCPD Precinct 01)
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    Primary metropolitan emergency response across Sectors 01–14 for violent
                    threats, armed robberies (10-31), major highway collisions (10-50), and active
                    life-safety hazards.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
                  <p className="font-semibold text-blue-700 dark:text-blue-400">
                    811 — Reform Main City Police Department (RMCPD)
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    Dedicated municipal policing and investigative division handling neighborhood
                    disputes, noise ordinances, non-emergency reports, and community patrols with
                    100% response logging.
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    MCES Trauma &amp; MCSD Southern Buffer Notice
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    Medical emergencies dispatch MCES Trauma units via 911. Incidents south of
                    Border Checkpoint Beta (Sector 14) are handled by the Main Country Sheriff&apos;s
                    Department (MCSD).
                  </p>
                </div>
              </div>
            )}

            {mcpdTab === 'protocol88w' && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-2 font-semibold">Trigger</th>
                      <th className="py-2 pr-2 font-semibold">Telemetry</th>
                      <th className="py-2 font-semibold">Citizen Guidance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {PROTOCOL_88W_MATRIX.map((row) => (
                      <tr key={row.trigger}>
                        <td className="py-2.5 pr-2 font-medium text-slate-900 dark:text-slate-100">
                          {row.trigger}
                        </td>
                        <td className="py-2.5 pr-2 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {row.telemetry}
                        </td>
                        <td className="py-2.5 text-slate-600 dark:text-slate-300">
                          {row.guidance}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {mcpdTab === 'calculator' && (
              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label
                    htmlFor="calc-code"
                    className="block font-medium text-slate-700 dark:text-slate-300"
                  >
                    Statutory Citation Code
                  </label>
                  <select
                    id="calc-code"
                    value={calcCode}
                    onChange={(e) => setCalcCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {SAMPLE_INFRACTION_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.title} (${c.baseFine.toLocaleString()} TMD)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="calc-sector"
                    className="block font-medium text-slate-700 dark:text-slate-300"
                  >
                    Urban Sector Multiplier
                  </label>
                  <select
                    id="calc-sector"
                    value={calcSectorId}
                    onChange={(e) => setCalcSectorId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {CITY_SECTORS.map((s) => (
                      <option key={s.id} value={s.id}>
                        Sector {s.code} — {s.name} ({s.multiplier.toFixed(2)}x)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={calcGhostTax}
                      onChange={(e) => setCalcGhostTax(e.target.checked)}
                    />
                    Protocol 87 Lien (+$14,250)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={calcOverdue}
                      onChange={(e) => setCalcOverdue(e.target.checked)}
                    />
                    30-Day Late (+15%)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    Spectators:
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={calcSpectators}
                      onChange={(e) => setCalcSpectators(Number(e.target.value) || 0)}
                      className="w-14 rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
                    />
                  </label>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Sector Adjusted Base</span>
                    <span className="font-mono font-medium tabular-nums">
                      ${citationBreakdown.sectorAdjustedBase.toLocaleString('en-US', { minimumFractionDigits: 2 })} TMD
                    </span>
                  </div>
                  <div className="mt-1.5 flex justify-between border-t border-slate-200 pt-1.5 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                    <span>Estimated Assessment</span>
                    <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                      ${citationBreakdown.totalBilledTmd.toLocaleString('en-US', { minimumFractionDigits: 2 })} TMD
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Need an official Form 187-7CSI copy?
            </span>
            <button
              type="button"
              onClick={() => onNavigate('records')}
              className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              Public Records &rarr;
            </button>
          </div>
        </div>
      </section>

      {/* Embedded Interactive Municipal Services & Live Alerts Map Preview */}
      <InteractiveCityMap
        issues={issues}
        alerts={alerts}
        compact
        onExpandFullMap={() => onNavigate('map')}
        onOpenChatWithSector={onOpenChatWithSector}
      />

      {/* TBMG 6 News Preview + Essential Citizen Portals */}
      <section aria-labelledby="dashboard-news-heading" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                TBMG 6 Local Broadcast Desk
              </p>
              <h2
                id="dashboard-news-heading"
                className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Community Announcements &amp; Civic Updates
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('news')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap dark:text-blue-400"
            >
              All TBMG 6 News
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {newsArticles.slice(0, 4).map((article) => (
              <article key={article.id} className="py-4 first:pt-1 last:pb-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {article.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{article.publishedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.sectorRefs.join(', ')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectNewsArticle(article)}
                  className="mt-1.5 block text-left text-base font-semibold text-slate-900 transition-colors hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                >
                  {article.headline}
                </button>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{article.deck}</p>
              </article>
            ))}
          </div>
        </div>

        {/* Direct Service Channels */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Direct Citizen Services
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
              Fast Access Portals
            </h2>

            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {[
                {
                  title: 'MCPD Appointments, Citations & Archives',
                  desc: 'Book consultations, pay or appeal Form 187-7CSI citations, and view official archives.',
                  icon: Scale,
                  section: 'mcpd' as AppSection,
                },
                {
                  title: 'Live Non-Emergency Issue Chat',
                  desc: 'Automated department routing & live resolution status tracker.',
                  icon: MessageSquare,
                  section: 'chat' as AppSection,
                },
                {
                  title: 'Public Citizen Records Portal',
                  desc: 'Request certified birth, water, property, and MCPD documents.',
                  icon: FileText,
                  section: 'records' as AppSection,
                },
                {
                  title: 'Real-Time Reported Issues Map',
                  desc: 'Explore all 14 TBMG sectors, service facilities, and live reports.',
                  icon: MapPin,
                  section: 'map' as AppSection,
                },
                {
                  title: 'Offline Emergency Guides',
                  desc: 'Cached weather shelter, trauma, water boil, and 911/811 guides.',
                  icon: BookOpen,
                  section: 'guides' as AppSection,
                },
                {
                  title: 'TBMG 6 Newsroom',
                  desc: 'Daily 1:36 PM civic broadcasts and infrastructure bulletins.',
                  icon: Newspaper,
                  section: 'news' as AppSection,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => onNavigate(item.section)}
                    className="flex w-full items-start gap-3 py-3.5 text-left transition-colors hover:text-blue-700 dark:hover:text-blue-400"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <p className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5" />
              Life-Threatening Emergency?
            </p>
            <p className="mt-1">
              Call <strong className="font-mono">911</strong> immediately for MCPD Precinct 01 or
              MCES Trauma response. Use <strong className="font-mono">811</strong> for RMCPD
              municipal matters.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
