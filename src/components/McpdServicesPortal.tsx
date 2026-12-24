import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CalendarCheck2,
  CheckCircle2,
  CreditCard,
  Gavel,
  Printer,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  APPOINTMENT_SERVICE_CATALOG,
  CITY_SECTORS,
  MCPD_CANONICAL_ARCHIVES,
} from '../data/civicData';
import {
  AppointmentStatus,
  CitizenUser,
  McpdAppointment,
  McpdArchiveDocument,
  McpdCitation,
  PrintableDocumentPayload,
} from '../types/civic';
import {
  computeStatutoryAppealBond,
  validateAppointmentDraft,
  validateCitationAppeal,
} from '../utils/civicLogic';

interface McpdServicesPortalProps {
  user: CitizenUser | null;
  appointments: McpdAppointment[];
  citations: McpdCitation[];
  onCreateAppointment: (payload: {
    applicantName: string;
    email: string;
    phone: string;
    citizenTrackingId: string;
    date: string;
    timeSlot: string;
    serviceCategories: string[];
    notes: string;
  }) => McpdAppointment;
  onUpdateAppointmentStatus: (appointmentId: string, status: AppointmentStatus) => void;
  onPayCitation: (citationId: string) => void;
  onSubmitCitationAppeal: (
    citationId: string,
    payload: { grounds: string; statement: string; evidenceRef: string; appealBondTmd: number }
  ) => void;
  onAdjudicateCitation: (
    citationId: string,
    decision: 'Dismissed' | 'Reduced' | 'Uphold'
  ) => void;
  onOpenPrintable: (payload: PrintableDocumentPayload) => void;
  onOpenLogin: () => void;
}

const TIME_SLOTS = [
  '09:00 AM TST',
  '10:30 AM TST',
  '01:36 PM TST',
  '02:30 PM TST',
  '04:00 PM TST',
];

const APPEAL_GROUNDS = [
  'Sector Multiplier & Telemetry Calibration Dispute',
  'Active Paid Normality Registry Verification',
  'Protocol 88-W Credential Presentation Compliance',
  'RMCPD 811 Jurisdictional Misclassification',
  'Duplicate Citation / Administrative Error',
];

export const McpdServicesPortal: React.FC<McpdServicesPortalProps> = ({
  user,
  appointments,
  citations,
  onCreateAppointment,
  onUpdateAppointmentStatus,
  onPayCitation,
  onSubmitCitationAppeal,
  onAdjudicateCitation,
  onOpenPrintable,
  onOpenLogin,
}) => {
  const [activeTab, setActiveTab] = useState<'appointments' | 'citations' | 'archives'>(
    'appointments'
  );

  // Appointment Form State
  const [applicantName, setApplicantName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [date, setDate] = useState('2026-12-30');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[4]);
  const [selectedServices, setSelectedServices] = useState<string[]>([
    'Trustable Water Initiative',
  ]);
  const [notes, setNotes] = useState('');
  const [apptErrors, setApptErrors] = useState<Record<string, string>>({});
  const [lastBookedAppt, setLastBookedAppt] = useState<McpdAppointment | null>(null);

  // Citation Ledger & Appeal State
  const [citationQuery, setCitationQuery] = useState('');
  const [citationFilter, setCitationFilter] = useState<'All' | McpdCitation['status']>('All');
  const [selectedCitationId, setSelectedCitationId] = useState<string>(citations[0]?.id || '');
  const [showAppealForm, setShowAppealForm] = useState(false);
  const [appealGrounds, setAppealGrounds] = useState(APPEAL_GROUNDS[0]);
  const [appealStatement, setAppealStatement] = useState('');
  const [appealEvidence, setAppealEvidence] = useState('');
  const [appealErrors, setAppealErrors] = useState<Record<string, string>>({});

  // Canonical Archives State
  const [archiveQuery, setArchiveQuery] = useState('');
  const [selectedArchiveId, setSelectedArchiveId] = useState<string>(
    MCPD_CANONICAL_ARCHIVES[0].id
  );

  const isOfficial = user?.role === 'MCPD Official' || user?.role === 'Records Clerk';

  const toggleService = (name: string) => {
    setSelectedServices((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = applicantName.trim() || user?.fullName || '';
    const resolvedEmail = email.trim() || user?.email || '';
    const resolvedPhone = phone.trim() || user?.phone || '';

    const errors = validateAppointmentDraft({
      applicantName: resolvedName,
      email: resolvedEmail,
      phone: resolvedPhone,
      date,
      timeSlot,
      serviceCategories: selectedServices,
      notes,
    });
    if (Object.keys(errors).length > 0) {
      setApptErrors(errors);
      return;
    }

    setApptErrors({});
    const created = onCreateAppointment({
      applicantName: resolvedName,
      email: resolvedEmail,
      phone: resolvedPhone,
      citizenTrackingId: user?.citizenTrackingId || 'CIT-902-GUEST',
      date,
      timeSlot,
      serviceCategories: selectedServices,
      notes: notes.trim() || 'Official consultation requested via TBMG Official Website.',
    });
    setLastBookedAppt(created);
    setNotes('');
  };

  const filteredCitations = useMemo(() => {
    const q = citationQuery.trim().toLowerCase();
    return citations.filter((cit) => {
      if (citationFilter !== 'All' && cit.status !== citationFilter) return false;
      if (
        q &&
        !cit.id.toLowerCase().includes(q) &&
        !cit.infractionCode.toLowerCase().includes(q) &&
        !cit.infractionTitle.toLowerCase().includes(q) &&
        !cit.citizenName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [citations, citationQuery, citationFilter]);

  const activeCitation =
    citations.find((c) => c.id === selectedCitationId) || filteredCitations[0] || citations[0];

  const handleAppealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCitation) return;
    const errors = validateCitationAppeal({
      grounds: appealGrounds,
      statement: appealStatement,
      evidenceRef: appealEvidence,
    });
    if (Object.keys(errors).length > 0) {
      setAppealErrors(errors);
      return;
    }
    setAppealErrors({});
    const bond = computeStatutoryAppealBond(
      activeCitation.totalBilledTmd,
      Boolean(activeCitation.isMunicipalMinor)
    );
    onSubmitCitationAppeal(activeCitation.id, {
      grounds: appealGrounds,
      statement: appealStatement.trim(),
      evidenceRef: appealEvidence.trim() || 'Citizen Submission Packet',
      appealBondTmd: bond,
    });
    setAppealStatement('');
    setAppealEvidence('');
    setShowAppealForm(false);
  };

  const filteredArchives = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    if (!q) return MCPD_CANONICAL_ARCHIVES;
    return MCPD_CANONICAL_ARCHIVES.filter(
      (doc) =>
        doc.title.toLowerCase().includes(q) ||
        doc.docId.toLowerCase().includes(q) ||
        doc.summary.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q)
    );
  }, [archiveQuery]);

  const activeArchive: McpdArchiveDocument =
    filteredArchives.find((a) => a.id === selectedArchiveId) ||
    filteredArchives[0] ||
    MCPD_CANONICAL_ARCHIVES[0];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Government of TBMG Country · Main City Police Department (MCPD) Precinct 01
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            MCPD Appointments, Citations, Appeals &amp; Canonical Archives
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Schedule Precinct 01 government consultations, settle or appeal Form 187-7CSI
            assessments with official receipts, and inspect the canonical MCPD Enforcement Codex and
            operational archives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user ? (
            <button
              type="button"
              onClick={() => onOpenPrintable({ kind: 'citizen-id', user })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Print TBMG Citizen ID
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Sign In (Citizen / Official)
            </button>
          )}
        </div>
      </div>

      {/* Role Context Notice when Official */}
      {isOfficial && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-100"
        >
          <span className="font-semibold">
            Official Governance Mode Active ({user?.role} · {user?.fullName}):
          </span>
          <span>
            You can confirm or complete appointments and adjudicate appealed Form 187-7CSI citations
            below.
          </span>
        </div>
      )}

      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="MCPD Services sections"
        className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1.5 dark:border-slate-800 dark:bg-slate-900"
      >
        {[
          {
            id: 'appointments' as const,
            label: `Appointments (${appointments.length})`,
            icon: CalendarCheck2,
          },
          {
            id: 'citations' as const,
            label: `Citations & Appeals (${citations.length})`,
            icon: Scale,
          },
          {
            id: 'archives' as const,
            label: `Canonical MCPD Archives (${MCPD_CANONICAL_ARCHIVES.length})`,
            icon: BookOpenCheck,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                active
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-800 dark:text-blue-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MCPD APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Scheduled Appointments Ledger */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Scheduled TBMG &amp; MCPD Consultations
              </h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Precinct 01 Civic Core
              </span>
            </div>

            {appointments.map((appt) => (
              <article
                key={appt.id}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                      {appt.id} · {appt.organization}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {appt.applicantName}{' '}
                      <span className="font-mono text-xs font-normal text-slate-500">
                        ({appt.citizenTrackingId})
                      </span>
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {appt.date} at {appt.timeSlot} · {appt.location}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      appt.status === 'Confirmed'
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : appt.status === 'Completed'
                        ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                    }`}
                  >
                    {appt.status}
                  </span>
                </div>

                <div className="mt-3 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      Scope of Services Requested:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {appt.serviceCategories.map((svc) => (
                        <span
                          key={svc}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {svc}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p>{appt.notes}</p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Assigned Liaison: {appt.assignedOfficer} · Contact: {appt.email} ({appt.phone})
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenPrintable({ kind: 'appointment-slip', appointment: appt })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Printable Confirmation Slip
                  </button>

                  {isOfficial && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {appt.status !== 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => onUpdateAppointmentStatus(appt.id, 'Confirmed')}
                          className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          Confirm
                        </button>
                      )}
                      {appt.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => onUpdateAppointmentStatus(appt.id, 'Completed')}
                          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Right: Book New MCPD / TBMG Appointment */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                TBMG National Government Intake
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                Schedule an Official MCPD Appointment
              </h2>

              {lastBookedAppt && (
                <div
                  role="status"
                  className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                >
                  <p className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Appointment {lastBookedAppt.id} Confirmed
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPrintable({ kind: 'appointment-slip', appointment: lastBookedAppt })
                    }
                    className="mt-2 font-semibold underline"
                  >
                    Print Official Confirmation Slip &rarr;
                  </button>
                </div>
              )}

              <form onSubmit={handleBookAppointment} noValidate className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="appt-name"
                    className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Applicant Full Name
                  </label>
                  <input
                    id="appt-name"
                    type="text"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder={user?.fullName || 'Michael Sweet'}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  {apptErrors.applicantName && (
                    <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                      {apptErrors.applicantName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="appt-email"
                      className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      Contact Email
                    </label>
                    <input
                      id="appt-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={user?.email || 'citizen@tbmg.gov'}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                    {apptErrors.email && (
                      <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                        {apptErrors.email}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="appt-phone"
                      className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      Phone Number
                    </label>
                    <input
                      id="appt-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={user?.phone || '647-244-0319'}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                    {apptErrors.phone && (
                      <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                        {apptErrors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="appt-date"
                      className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      Preferred Date
                    </label>
                    <input
                      id="appt-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="appt-slot"
                      className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      Time Slot (TST)
                    </label>
                    <select
                      id="appt-slot"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                    Scope of Services Requested
                  </span>
                  <div className="mt-2 space-y-2">
                    {APPOINTMENT_SERVICE_CATALOG.map((svc) => {
                      const checked = selectedServices.includes(svc.name);
                      return (
                        <label
                          key={svc.id}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                            checked
                              ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleService(svc.name)}
                            className="mt-0.5 rounded border-slate-300 text-blue-700"
                          />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {svc.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                              {svc.description}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {apptErrors.serviceCategories && (
                    <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                      {apptErrors.serviceCategories}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="appt-notes"
                    className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    Agenda / Administrative Notes
                  </label>
                  <textarea
                    id="appt-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Briefly describe questions or documentation you will bring..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <CalendarCheck2 className="h-4 w-4" />
                  Book Official Appointment
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CITATIONS & APPEALS */}
      {activeTab === 'citations' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Citation Ledger */}
          <div className="space-y-4 lg:col-span-5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={citationQuery}
                  onChange={(e) => setCitationQuery(e.target.value)}
                  placeholder="Search Case # or code..."
                  aria-label="Search MCPD citations"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <select
                value={citationFilter}
                onChange={(e) =>
                  setCitationFilter(e.target.value as 'All' | McpdCitation['status'])
                }
                aria-label="Filter citations by status"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="All">All Statuses</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Under Appeal">Under Appeal</option>
                <option value="Paid">Paid</option>
                <option value="Reduced">Reduced</option>
                <option value="Dismissed">Dismissed</option>
              </select>
            </div>

            <div className="space-y-3">
              {filteredCitations.map((cit) => {
                const selected = activeCitation?.id === cit.id;
                return (
                  <button
                    key={cit.id}
                    type="button"
                    onClick={() => {
                      setSelectedCitationId(cit.id);
                      setShowAppealForm(false);
                      setAppealErrors({});
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                        Case #{cit.id}
                      </p>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          cit.status === 'Paid' || cit.status === 'Dismissed'
                            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : cit.status === 'Under Appeal'
                            ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300'
                        }`}
                      >
                        {cit.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {cit.infractionCode} — {cit.infractionTitle}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>{cit.citizenName}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        ${cit.totalBilledTmd.toLocaleString(undefined, { minimumFractionDigits: 2 })} TMD
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Citation Detail, Payment, Formal Appeal & Official Adjudication */}
          {activeCitation && (
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-xs font-semibold text-red-700 dark:text-red-400">
                      {activeCitation.formCode} · Case #{activeCitation.id} · {activeCitation.tier}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                      {activeCitation.infractionCode} — {activeCitation.infractionTitle}
                    </h2>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {activeCitation.citizenName} ({activeCitation.citizenTrackingId}) · Issued{' '}
                      {activeCitation.issuedAt} by {activeCitation.issuingUnit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPrintable({ kind: 'citation-receipt', citation: activeCitation })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Printable Official Receipt
                  </button>
                </div>

                {/* Itemized Codex Billing */}
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                  <div className="space-y-1.5 font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-600 dark:text-slate-400">
                        Base Fine × Sector{' '}
                        {CITY_SECTORS.find((s) => s.id === activeCitation.sectorId)?.code || '01'} (
                        {activeCitation.sectorMultiplier.toFixed(2)}x)
                      </span>
                      <span className="text-slate-900 dark:text-slate-100">
                        $
                        {(
                          activeCitation.baseFineTmd * activeCitation.sectorMultiplier
                        ).toLocaleString(undefined, { minimumFractionDigits: 2 })}{' '}
                        TMD
                      </span>
                    </div>
                    {activeCitation.ghostTaxTmd > 0 && (
                      <div className="flex justify-between">
                        <span className="font-sans text-slate-600 dark:text-slate-400">
                          Ghost Tax Statutory Surcharge
                        </span>
                        <span>${activeCitation.ghostTaxTmd.toLocaleString()} TMD</span>
                      </div>
                    )}
                    {activeCitation.spectatorTaxTmd > 0 && (
                      <div className="flex justify-between">
                        <span className="font-sans text-slate-600 dark:text-slate-400">
                          Spectator Tax Assessment
                        </span>
                        <span>${activeCitation.spectatorTaxTmd.toLocaleString()} TMD</span>
                      </div>
                    )}
                    {activeCitation.medicBillingTmd > 0 && (
                      <div className="flex justify-between">
                        <span className="font-sans text-slate-600 dark:text-slate-400">
                          MCES Containment Billing
                        </span>
                        <span>${activeCitation.medicBillingTmd.toFixed(2)} TMD</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-300 pt-2 text-sm font-bold dark:border-slate-700">
                      <span className="font-sans text-slate-900 dark:text-slate-100">
                        Total Assessment ({activeCitation.status})
                      </span>
                      <span className="text-slate-900 dark:text-slate-100">
                        $
                        {activeCitation.totalBilledTmd.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}{' '}
                        TMD
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span className="font-sans">Balance Remaining</span>
                      <span className="font-semibold">
                        $
                        {Math.max(
                          0,
                          activeCitation.totalBilledTmd - activeCitation.amountPaidTmd
                        ).toLocaleString(undefined, { minimumFractionDigits: 2 })}{' '}
                        TMD
                      </span>
                    </div>
                  </div>
                </div>

                {/* Citizen Actions */}
                {(activeCitation.status === 'Unpaid' || activeCitation.status === 'Reduced') && (
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onPayCitation(activeCitation.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      Pay Full Balance &amp; Issue Receipt
                    </button>
                    {activeCitation.status === 'Unpaid' && (
                      <button
                        type="button"
                        onClick={() => setShowAppealForm((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-white px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-blue-950/40"
                      >
                        <Gavel className="h-3.5 w-3.5" />
                        {showAppealForm ? 'Cancel Appeal Form' : 'File Formal Appeal'}
                      </button>
                    )}
                  </div>
                )}

                {/* Formal Appeal Filing Form */}
                {showAppealForm && activeCitation.status === 'Unpaid' && (
                  <form
                    onSubmit={handleAppealSubmit}
                    noValidate
                    className="mt-5 space-y-3.5 rounded-lg border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/60 dark:bg-blue-950/20"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        File Codex Rev. 2026-D Administrative Appeal
                      </h3>
                      <span className="font-mono text-xs font-semibold text-blue-800 dark:text-blue-300">
                        Statutory Bond: $
                        {computeStatutoryAppealBond(
                          activeCitation.totalBilledTmd,
                          Boolean(activeCitation.isMunicipalMinor)
                        ).toLocaleString()}{' '}
                        TMD
                      </span>
                    </div>

                    <div>
                      <label
                        htmlFor="appeal-grounds"
                        className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        Statutory Grounds
                      </label>
                      <select
                        id="appeal-grounds"
                        value={appealGrounds}
                        onChange={(e) => setAppealGrounds(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {APPEAL_GROUNDS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="appeal-statement"
                        className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        Written Appeal Statement
                      </label>
                      <textarea
                        id="appeal-statement"
                        rows={3}
                        value={appealStatement}
                        onChange={(e) => setAppealStatement(e.target.value)}
                        placeholder="Explain the factual or statutory basis for reviewing this citation..."
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      {appealErrors.statement && (
                        <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                          {appealErrors.statement}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="appeal-evidence"
                        className="block text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        Evidence / Telemetry Reference (Optional)
                      </label>
                      <input
                        id="appeal-evidence"
                        type="text"
                        value={appealEvidence}
                        onChange={(e) => setAppealEvidence(e.target.value)}
                        placeholder="e.g., Dashcam timestamp or Receipt #REC-2026-7741"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <Gavel className="h-3.5 w-3.5" />
                      Submit Formal Appeal
                    </button>
                  </form>
                )}

                {/* Existing Appeal Dossier & Official Adjudication Controls */}
                {activeCitation.appeal && (
                  <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Appeal Dossier · Filed {activeCitation.appeal.filedAt}
                    </p>
                    <p className="mt-1 text-slate-700 dark:text-slate-300">
                      <strong>Grounds:</strong> {activeCitation.appeal.grounds}
                    </p>
                    <p className="mt-1 text-slate-700 dark:text-slate-300">
                      {activeCitation.appeal.statement}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Evidence Ref: {activeCitation.appeal.evidenceRef} · Bond: $
                      {activeCitation.appeal.appealBondTmd.toLocaleString()} TMD
                    </p>

                    {activeCitation.appeal.ruling && (
                      <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <p className="font-semibold">
                          Adjudication Ruling: {activeCitation.appeal.ruling}
                        </p>
                        <p className="mt-0.5 text-[11px]">
                          Entered by {activeCitation.appeal.adjudicatedBy} ·{' '}
                          {activeCitation.appeal.adjudicatedAt}
                        </p>
                      </div>
                    )}

                    {isOfficial && activeCitation.status === 'Under Appeal' && (
                      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
                        <p className="font-semibold text-blue-700 dark:text-blue-400">
                          MCPD Official Adjudication Actions:
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onAdjudicateCitation(activeCitation.id, 'Dismissed')}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Approve &amp; Dismiss ($0)
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjudicateCitation(activeCitation.id, 'Reduced')}
                            className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                          >
                            Reduce Assessment 50%
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjudicateCitation(activeCitation.id, 'Uphold')}
                            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400"
                          >
                            Uphold Original Fine
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CANONICAL MCPD ARCHIVES */}
      {activeTab === 'archives' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={archiveQuery}
                onChange={(e) => setArchiveQuery(e.target.value)}
                placeholder="Search canonical MCPD archives..."
                aria-label="Search canonical MCPD archives"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            {filteredArchives.map((doc) => {
              const selected = activeArchive.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedArchiveId(doc.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <p className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                    {doc.docId} · {doc.category}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {doc.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{doc.revision}</p>
                </button>
              );
            })}
          </div>

          <article className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {activeArchive.docId} · {activeArchive.classification}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                  {activeArchive.title}
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {activeArchive.issuingAuthority} · {activeArchive.revision}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenPrintable({ kind: 'archive-excerpt', archive: activeArchive })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Official Excerpt
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {activeArchive.summary}
            </p>

            <div className="mt-5 space-y-4">
              {activeArchive.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {sec.heading}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>

            {activeArchive.referenceTable && (
              <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                      {activeArchive.referenceTable.headers.map((h) => (
                        <th key={h} className="px-4 py-2.5 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {activeArchive.referenceTable.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-2.5 ${
                              cIdx === 0
                                ? 'font-semibold text-slate-900 dark:text-slate-100'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
};
