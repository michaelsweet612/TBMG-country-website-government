import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CITY_SECTORS, MUNICIPAL_SERVICES } from '../data/civicData';
import {
  ActiveCivicAlert,
  CitySector,
  IssuePriority,
  IssueStatus,
  MunicipalServiceFacility,
  ReportedIssue,
} from '../types/civic';
import { filterMapIssues } from '../utils/civicLogic';

interface InteractiveCityMapProps {
  issues: ReportedIssue[];
  alerts: ActiveCivicAlert[];
  compact?: boolean;
  onExpandFullMap?: () => void;
  onQuickReportIssue?: (payload: {
    title: string;
    category: string;
    sectorId: string;
    location: string;
    description: string;
    priority: IssuePriority;
  }) => void;
  onOpenChatWithSector?: (sectorId: string) => void;
}

type SelectedMapEntity =
  | { type: 'sector'; item: CitySector }
  | { type: 'service'; item: MunicipalServiceFacility }
  | { type: 'alert'; item: ActiveCivicAlert }
  | { type: 'issue'; item: ReportedIssue };

export const InteractiveCityMap: React.FC<InteractiveCityMapProps> = ({
  issues,
  alerts,
  compact = false,
  onExpandFullMap,
  onQuickReportIssue,
  onOpenChatWithSector,
}) => {
  const [showServices, setShowServices] = useState(true);
  const [showAlerts, setShowAlerts] = useState(true);
  const [showIssues, setShowIssues] = useState(true);
  const [zoom, setZoom] = useState(1);

  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'All' | IssueStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | IssuePriority>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [selected, setSelected] = useState<SelectedMapEntity>({
    type: 'sector',
    item: CITY_SECTORS[0],
  });

  // Quick map pin issue drawer state
  const [pinFormOpen, setPinFormOpen] = useState(false);
  const [pinTitle, setPinTitle] = useState('');
  const [pinCategory, setPinCategory] = useState('Transit & Lighting');
  const [pinSectorId, setPinSectorId] = useState('sector-01');
  const [pinLocation, setPinLocation] = useState('');
  const [pinDescription, setPinDescription] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');

  const filteredIssues = useMemo(
    () =>
      filterMapIssues(issues, {
        sectorId: sectorFilter,
        status: statusFilter,
        priority: priorityFilter,
        query: searchQuery,
      }),
    [issues, sectorFilter, statusFilter, priorityFilter, searchQuery]
  );

  const issueCountBySector = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const issue of filteredIssues) {
      counts[issue.sectorId] = (counts[issue.sectorId] || 0) + 1;
    }
    return counts;
  }, [filteredIssues]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onQuickReportIssue) return;
    if (pinTitle.trim().length < 5) {
      setPinError('Provide a concise title (at least 5 characters) for the map issue.');
      return;
    }
    if (pinLocation.trim().length < 4) {
      setPinError('Enter the street address or landmark.');
      return;
    }
    if (pinDescription.trim().length < 10) {
      setPinError('Describe the reported issue in at least 10 characters.');
      return;
    }
    setPinError('');
    onQuickReportIssue({
      title: pinTitle.trim(),
      category: pinCategory,
      sectorId: pinSectorId,
      location: pinLocation.trim(),
      description: pinDescription.trim(),
      priority: 'Standard (811)',
    });
    setPinTitle('');
    setPinLocation('');
    setPinDescription('');
    setPinFormOpen(false);
    setPinSuccess('Issue pinned to the live municipal map and routed for resolution.');
  };

  const getSectorFill = (sector: CitySector, isSelected: boolean) => {
    const hasSevereAlert = alerts.some(
      (a) => a.severity === 'Severe' && a.affectedSectorIds.includes(sector.id)
    );
    if (isSelected) {
      return 'fill-blue-100 stroke-blue-700 dark:fill-blue-950/80 dark:stroke-blue-400';
    }
    if (hasSevereAlert && showAlerts) {
      return 'fill-red-50/90 stroke-red-400 dark:fill-red-950/35 dark:stroke-red-700';
    }
    if (sector.riskTier === 'Tier V') {
      return 'fill-slate-200/80 stroke-slate-400 dark:fill-slate-800/80 dark:stroke-slate-600';
    }
    return 'fill-white stroke-slate-300 hover:fill-slate-50 dark:fill-slate-900 dark:stroke-slate-700 dark:hover:fill-slate-800/80';
  };

  const getIssueColor = (priority: IssuePriority, status: IssueStatus) => {
    if (status === 'Resolved') return '#15803D';
    if (priority === 'Emergency (911)') return '#B91C1C';
    if (priority === 'Urgent') return '#D97706';
    return '#1D4ED8';
  };

  return (
    <section
      aria-label="Interactive Municipal Services, Active Alerts, and Live Reported Issues Map"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header & Layer Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Main City Sectors 01–14 · Real-Time Geographic Dispatch
          </p>
          <h2 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {compact
              ? 'Municipal Services, Active Alerts & Live Issues Map'
              : 'Interactive Real-Time City Map & Issue Tracker'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Map layer visibility"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => setShowServices((v) => !v)}
              aria-pressed={showServices}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showServices
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Services ({MUNICIPAL_SERVICES.length})
            </button>
            <button
              type="button"
              onClick={() => setShowAlerts((v) => !v)}
              aria-pressed={showAlerts}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showAlerts
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Alerts ({alerts.length})
            </button>
            <button
              type="button"
              onClick={() => setShowIssues((v) => !v)}
              aria-pressed={showIssues}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showIssues
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Live Issues ({filteredIssues.length})
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in map"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out map"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset map zoom"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {compact && onExpandFullMap ? (
            <button
              type="button"
              onClick={onExpandFullMap}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Layers className="h-3.5 w-3.5" />
              Open Full Live Map
            </button>
          ) : (
            onQuickReportIssue && (
              <button
                type="button"
                onClick={() => {
                  setPinFormOpen((v) => !v);
                  setPinSuccess('');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" />
                {pinFormOpen ? 'Close Pin Form' : 'Pin New Issue'}
              </button>
            )
          )}
        </div>
      </div>

      {/* Full-View Filter Toolbar */}
      {!compact && (
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket ID, location, department..."
              aria-label="Search reported issues on map"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            aria-label="Filter map by sector"
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="all">All 14 City Sectors</option>
            {CITY_SECTORS.map((s) => (
              <option key={s.id} value={s.id}>
                Sector {s.code} — {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter map by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | IssueStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">All Statuses</option>
            <option value="Received">Received</option>
            <option value="Auto-Routed">Auto-Routed</option>
            <option value="Dispatched">Dispatched</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            aria-label="Filter map by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | IssuePriority)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="All">All Priorities</option>
            <option value="Emergency (911)">Emergency (911)</option>
            <option value="Urgent">Urgent</option>
            <option value="Standard (811)">Standard (811)</option>
            <option value="Routine">Routine</option>
          </select>
        </div>
      )}

      {/* Optional Quick Pin Issue Form */}
      {!compact && pinFormOpen && (
        <form
          onSubmit={handlePinSubmit}
          noValidate
          className="border-b border-slate-200 bg-blue-50/50 px-5 py-4 dark:border-slate-800 dark:bg-blue-950/20"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pin a New Real-Time Municipal Issue
            </h3>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Appears immediately on the live city map and status queue
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-4">
            <input
              type="text"
              value={pinTitle}
              onChange={(e) => setPinTitle(e.target.value)}
              placeholder="Issue headline (e.g., Broken traffic sign)"
              aria-label="Map issue title"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <select
              value={pinCategory}
              onChange={(e) => setPinCategory(e.target.value)}
              aria-label="Map issue category"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="Transit & Lighting">Transit &amp; Lighting</option>
              <option value="Water & Drainage">Water &amp; Drainage</option>
              <option value="Municipal Policing (811)">Municipal Policing (811)</option>
              <option value="Civic Services & Sanitation">Civic Services &amp; Sanitation</option>
            </select>
            <select
              value={pinSectorId}
              onChange={(e) => setPinSectorId(e.target.value)}
              aria-label="Map issue sector"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {CITY_SECTORS.map((s) => (
                <option key={s.id} value={s.id}>
                  Sector {s.code} — {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={pinLocation}
              onChange={(e) => setPinLocation(e.target.value)}
              placeholder="Street / cross street / lot"
              aria-label="Map issue location"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={pinDescription}
              onChange={(e) => setPinDescription(e.target.value)}
              placeholder="Brief description of the hazard or maintenance issue..."
              aria-label="Map issue description"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              Publish Map Pin
            </button>
          </div>
          {pinError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-700 dark:text-red-400">
              {pinError}
            </p>
          )}
        </form>
      )}

      {pinSuccess && (
        <div
          role="status"
          className="border-b border-emerald-200 bg-emerald-50 px-5 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          {pinSuccess}
        </div>
      )}

      {/* Map Canvas + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="overflow-x-auto border-b border-slate-200 bg-slate-50/70 p-4 lg:col-span-8 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="min-w-[640px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-950">
            <svg
              viewBox="0 0 960 510"
              className="h-auto w-full select-none"
              role="img"
              aria-label="Main City 14-Sector Interactive Municipal Map"
              data-testid="city-map-svg"
            >
              <g
                transform={`translate(${480 - 480 * zoom}, ${255 - 255 * zoom}) scale(${zoom})`}
                style={{ transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                {/* Background Grid */}
                <defs>
                  <pattern id="civicGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="0.6"
                      className="text-slate-300/60 dark:text-slate-800"
                    />
                  </pattern>
                </defs>
                <rect width="960" height="510" fill="url(#civicGrid)" />

                {/* District Header Labels */}
                <text
                  x="155"
                  y="28"
                  className="fill-slate-500 text-[11px] font-semibold tracking-wider uppercase dark:fill-slate-400"
                >
                  Main City 1 (Civic &amp; Commercial)
                </text>
                <text
                  x="525"
                  y="28"
                  className="fill-slate-500 text-[11px] font-semibold tracking-wider uppercase dark:fill-slate-400"
                >
                  Main City 2 &amp; Industrial Corridors
                </text>

                {/* Straight Highway Spine */}
                <line
                  x1="90"
                  y1="35"
                  x2="90"
                  y2="485"
                  stroke="#64748B"
                  strokeWidth="6"
                  strokeDasharray="10 6"
                  opacity="0.35"
                />

                {/* 14 Canonical Main City Sectors */}
                {CITY_SECTORS.map((sector) => {
                  const isSel = selected.type === 'sector' && selected.item.id === sector.id;
                  const sectorIssueCount = issueCountBySector[sector.id] || 0;
                  return (
                    <g
                      key={sector.id}
                      onClick={() => {
                        setSelected({ type: 'sector', item: sector });
                        setPinSectorId(sector.id);
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x={sector.x}
                        y={sector.y}
                        width={sector.width}
                        height={sector.height}
                        rx="6"
                        strokeWidth={isSel ? 2.2 : 1.1}
                        className={`transition-colors ${getSectorFill(sector, isSel)}`}
                      />
                      <text
                        x={sector.x + 10}
                        y={sector.y + 18}
                        className="fill-slate-500 font-mono text-[10px] font-semibold dark:fill-slate-400"
                      >
                        SEC {sector.code} · {sector.multiplier.toFixed(2)}x
                      </text>
                      <text
                        x={sector.x + 10}
                        y={sector.y + 34}
                        className="fill-slate-900 text-[11px] font-semibold dark:fill-slate-100"
                      >
                        {(() => {
                          const maxChars = sector.width < 130 ? 14 : 22;
                          return sector.name.length > maxChars
                            ? `${sector.name.slice(0, maxChars - 1)}…`
                            : sector.name;
                        })()}
                      </text>
                      {sectorIssueCount > 0 && showIssues && (
                        <text
                          x={sector.x + 10}
                          y={sector.y + sector.height - 10}
                          className="fill-blue-700 font-mono text-[10px] font-medium dark:fill-blue-400"
                        >
                          {sectorIssueCount} live {sectorIssueCount === 1 ? 'issue' : 'issues'}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* MCSD Sovereign Rural Buffer Boundary */}
                <line
                  x1="35"
                  y1="494"
                  x2="925"
                  y2="494"
                  stroke="#B91C1C"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <text
                  x="480"
                  y="507"
                  textAnchor="middle"
                  className="fill-red-700 text-[10px] font-semibold tracking-wider uppercase dark:fill-red-400"
                >
                  Southern Boundary — Main Country Sheriff&apos;s Department (MCSD) Rural Buffer
                </text>

                {/* Layer 1: Municipal Service Facilities (Squares) */}
                {showServices &&
                  MUNICIPAL_SERVICES.map((srv) => {
                    const isSel = selected.type === 'service' && selected.item.id === srv.id;
                    const fill =
                      srv.kind === 'police'
                        ? '#0F294A'
                        : srv.kind === 'medical'
                        ? '#0F766E'
                        : srv.kind === 'water'
                        ? '#0284C7'
                        : '#334155';
                    return (
                      <g
                        key={srv.id}
                        transform={`translate(${srv.x}, ${srv.y})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected({ type: 'service', item: srv });
                        }}
                        className="cursor-pointer"
                      >
                        <rect
                          x="-9"
                          y="-9"
                          width="18"
                          height="18"
                          rx="4"
                          fill={fill}
                          stroke={isSel ? '#2563EB' : '#FFFFFF'}
                          strokeWidth={isSel ? 3 : 1.5}
                        />
                        <text
                          x="0"
                          y="3.5"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          className="font-mono text-[9px] font-bold"
                        >
                          {srv.kind === 'police'
                            ? 'P'
                            : srv.kind === 'rmcpd'
                            ? '8'
                            : srv.kind === 'medical'
                            ? '+'
                            : srv.kind === 'water'
                            ? 'W'
                            : srv.kind === 'records'
                            ? 'R'
                            : 'S'}
                        </text>
                      </g>
                    );
                  })}

                {/* Layer 2: Active Alerts (Triangles) */}
                {showAlerts &&
                  alerts.map((al) => {
                    const isSel = selected.type === 'alert' && selected.item.id === al.id;
                    const fill =
                      al.severity === 'Severe'
                        ? '#DC2626'
                        : al.severity === 'Advisory'
                        ? '#D97706'
                        : '#2563EB';
                    return (
                      <g
                        key={al.id}
                        transform={`translate(${al.x}, ${al.y})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected({ type: 'alert', item: al });
                        }}
                        className="cursor-pointer"
                      >
                        <polygon
                          points="0,-12 11,9 -11,9"
                          fill={fill}
                          stroke={isSel ? '#0F172A' : '#FFFFFF'}
                          strokeWidth={isSel ? 2.5 : 1.5}
                        />
                        <text
                          x="0"
                          y="6"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          className="font-mono text-[10px] font-bold"
                        >
                          !
                        </text>
                      </g>
                    );
                  })}

                {/* Layer 3: Real-Time Reported Issues (Circles) */}
                {showIssues &&
                  filteredIssues.map((issue) => {
                    const isSel = selected.type === 'issue' && selected.item.id === issue.id;
                    const fill = getIssueColor(issue.priority, issue.status);
                    return (
                      <g
                        key={issue.id}
                        transform={`translate(${issue.x}, ${issue.y})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected({ type: 'issue', item: issue });
                        }}
                        className="cursor-pointer"
                      >
                        <circle
                          r={isSel ? 11 : 8.5}
                          fill={fill}
                          stroke="#FFFFFF"
                          strokeWidth={isSel ? 2.5 : 1.8}
                        />
                        <circle r="3" fill="#FFFFFF" />
                      </g>
                    );
                  })}
              </g>
            </svg>
          </div>

          {/* Map Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-xs bg-[#0F294A]" />
              Municipal Service Facility
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0 w-0 border-r-[6px] border-b-[10px] border-l-[6px] border-r-transparent border-b-red-600 border-l-transparent" />
              Active Alert Zone
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-red-700" />
              911 Emergency Issue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-blue-700" />
              811 / Non-Emergency Issue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-emerald-700" />
              Resolved Issue
            </span>
          </div>
        </div>

        {/* Right Inspector Column */}
        <div className="flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Map Inspector · Click any sector or marker
            </p>

            {selected.type === 'sector' && (
              <div className="mt-3 space-y-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                    Sector {selected.item.code} · {selected.item.district}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selected.item.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {selected.item.summary}
                  </p>
                </div>

                <dl className="divide-y divide-slate-200 border-y border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Managing Authority</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {selected.item.authority}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Risk &amp; Fee Multiplier</dt>
                    <dd className="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-100">
                      {selected.item.riskTier} · {selected.item.multiplier.toFixed(2)}x
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Live Reported Issues</dt>
                    <dd className="font-mono font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                      {issueCountBySector[selected.item.id] || 0}
                    </dd>
                  </div>
                </dl>

                {onOpenChatWithSector && (
                  <button
                    type="button"
                    onClick={() => onOpenChatWithSector(selected.item.id)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    Report Non-Emergency Issue in Sector {selected.item.code}
                  </button>
                )}
              </div>
            )}

            {selected.type === 'service' && (
              <div className="mt-3 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
                  <div>
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Municipal Facility · {selected.item.status}
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {selected.item.name}
                    </h3>
                  </div>
                </div>
                <dl className="divide-y divide-slate-200 border-y border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Address</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                      {selected.item.address}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Hours</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                      {selected.item.hours}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Contact</dt>
                    <dd className="font-mono font-medium text-slate-900 tabular-nums dark:text-slate-100">
                      {selected.item.phone}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {selected.type === 'alert' && (
              <div className="mt-3 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
                  <div>
                    <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                      {selected.item.severity} Alert · {selected.item.category}
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {selected.item.title}
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{selected.item.summary}</p>
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <span className="font-semibold">Citizen Guidance:</span>{' '}
                  {selected.item.instructions}
                </div>
                <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  Issued: {selected.item.issuedAt} · Expires: {selected.item.expiresAt}
                </p>
              </div>
            )}

            {selected.type === 'issue' && (
              <div className="mt-3 space-y-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                    {selected.item.id} · {selected.item.status}
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selected.item.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {selected.item.location} · {selected.item.priority}
                  </p>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {selected.item.description}
                </p>
                <dl className="divide-y divide-slate-200 border-y border-slate-200 text-xs dark:divide-slate-800 dark:border-slate-800">
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Routed To</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                      {selected.item.assignedDepartment}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Official / Unit</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                      {selected.item.assignedOfficial}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Est. Resolution</dt>
                    <dd className="font-medium text-emerald-700 dark:text-emerald-400">
                      {selected.item.estimatedResolution}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          {/* Live Feed List Inside Full Map Inspector */}
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Real-Time Reported Issues ({filteredIssues.length})
              </h4>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                Live Sync
              </span>
            </div>

            {filteredIssues.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                No reported issues match the active filters. Reset filters to view all municipal
                reports.
              </p>
            ) : (
              <ul className="mt-2.5 max-h-56 divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800">
                {filteredIssues.slice(0, compact ? 4 : 12).map((issue) => (
                  <li key={issue.id}>
                    <button
                      type="button"
                      onClick={() => setSelected({ type: 'issue', item: issue })}
                      className="flex w-full items-start justify-between gap-3 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {issue.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {issue.id} · {issue.assignedDepartment}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium ${
                          issue.status === 'Resolved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : issue.priority === 'Emergency (911)'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {issue.status === 'Resolved' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : issue.priority === 'Emergency (911)' ? (
                          <Shield className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {issue.status}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
