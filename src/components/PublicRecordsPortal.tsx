import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  Lock,
  Printer,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { RECORD_CATALOG } from '../data/civicData';
import {
  CitizenUser,
  DocumentRequest,
  PrintableDocumentPayload,
  RecordCatalogItem,
  RecordDeliveryMethod,
} from '../types/civic';
import { validateRecordRequest } from '../utils/civicLogic';

interface PublicRecordsPortalProps {
  user: CitizenUser | null;
  requests: DocumentRequest[];
  onOpenLogin: () => void;
  onCreateRequest: (payload: {
    record: RecordCatalogItem;
    requesterName: string;
    citizenTrackingId: string;
    deliveryMethod: RecordDeliveryMethod;
    purpose: string;
  }) => DocumentRequest;
  onApproveRequest: (requestId: string) => void;
  onOpenPrintable: (payload: PrintableDocumentPayload) => void;
}

const CATEGORIES = [
  'All',
  'Identity & Residency',
  'MCPD & Public Safety',
  'Property & Housing',
  'Water & Infrastructure',
  'Permits & Compliance',
] as const;

export const PublicRecordsPortal: React.FC<PublicRecordsPortalProps> = ({
  user,
  requests,
  onOpenLogin,
  onCreateRequest,
  onApproveRequest,
  onOpenPrintable,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<RecordCatalogItem>(RECORD_CATALOG[0]);

  const [requesterName, setRequesterName] = useState(user?.fullName || '');
  const [citizenTrackingId, setCitizenTrackingId] = useState(user?.citizenTrackingId || '');
  const [deliveryMethod, setDeliveryMethod] = useState<RecordDeliveryMethod>(
    'Encrypted Portal Download'
  );
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState<DocumentRequest | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RECORD_CATALOG.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.code.toLowerCase().includes(q) &&
        !item.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [selectedCategory, searchQuery]);

  const effectiveName = requesterName || user?.fullName || '';
  const effectiveTrackingId = citizenTrackingId || user?.citizenTrackingId || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRecord.requiresMfa && !user?.mfaVerified) {
      setErrors({
        mfa: 'This certified record requires an MFA-verified Citizen Session. Please sign in first.',
      });
      return;
    }

    const validation = validateRecordRequest({
      recordId: selectedRecord.id,
      requesterName: effectiveName,
      citizenTrackingId: effectiveTrackingId,
      deliveryMethod,
      purpose,
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    const created = onCreateRequest({
      record: selectedRecord,
      requesterName: effectiveName.trim(),
      citizenTrackingId: effectiveTrackingId.trim().toUpperCase(),
      deliveryMethod,
      purpose: purpose.trim(),
    });
    setConfirmation(created);
    setPurpose('');
  };

  const handleDownloadPacket = (req: DocumentRequest) => {
    const content = [
      'GOVERNMENT OF TBMG COUNTRY — CERTIFIED PUBLIC RECORD RECEIPT',
      '==================================================================',
      `Request Tracking ID : ${req.id}`,
      `Document Code       : ${req.recordCode}`,
      `Document Title      : ${req.recordTitle}`,
      `Issuing Department  : ${req.department}`,
      `Requester Name      : ${req.requesterName}`,
      `Citizen Tracking ID : ${req.citizenTrackingId}`,
      `Delivery Channel    : ${req.deliveryMethod}`,
      `Verification Status : ${req.status}`,
      `Statutory Fee       : $${req.feeTmd.toFixed(2)} TMD`,
      `Submitted Timestamp : ${req.submittedAt}`,
      `Stated Purpose      : ${req.purpose}`,
      '==================================================================',
      'Verified via TBMG Official Website — Public Citizen Records Portal.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${req.id}_${req.recordCode}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Government of TBMG Country · National Public Records Registry · 145 Civic Core Concourse
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            TBMG Public Citizen Records Portal
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Browse official TBMG Country archives and submit encrypted requests for certified
            residency, MCPD incident copies, Trustable Water lab reports, and property clearance
            records.
          </p>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-400">
          {user?.mfaVerified ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              MFA Session Active ({user.citizenTrackingId})
            </span>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Lock className="h-3.5 w-3.5" />
              Sign In (MFA) for Certified Records
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Catalog + Request Form */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Searchable Records Catalog */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search document title, form code, or department..."
                aria-label="Search public records catalog"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter public records by category"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No public records match your filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="mt-3 rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {filteredCatalog.map((item) => {
                const isSelected = selectedRecord.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`p-5 transition-colors ${
                      isSelected ? 'bg-blue-50/60 dark:bg-blue-950/25' : ''
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                            {item.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.department}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {item.feeTmd === 0 ? 'Free Public Access' : `$${item.feeTmd.toFixed(2)} TMD`}
                          </span>
                          {item.requiresMfa && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-amber-700 dark:text-amber-400">
                                MFA Required
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          {item.description}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                          Processing Time: {item.processingTime}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRecord(item);
                          setErrors({});
                          setConfirmation(null);
                        }}
                        className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isSelected
                            ? 'bg-blue-700 text-white'
                            : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select Record'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Secure Request Submission Form */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Encrypted Request Intake · Selected: {selectedRecord.code}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {selectedRecord.title}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {selectedRecord.department} · Fee:{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {selectedRecord.feeTmd === 0 ? '$0.00 TMD' : `$${selectedRecord.feeTmd.toFixed(2)} TMD`}
              </span>
            </p>

            {selectedRecord.requiresMfa && !user?.mfaVerified && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <p className="font-semibold">Multi-Factor Authentication Required</p>
                <p className="mt-1">
                  To protect citizen privacy, certified identity, MCPD, and property documents
                  require an active MFA session.
                </p>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verify Identity (MFA)
                </button>
              </div>
            )}

            {confirmation && (
              <div
                role="status"
                className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <p className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  Request Confirmed: <span className="font-mono">{confirmation.id}</span>
                </p>
                <p className="mt-1">
                  Status: <strong>{confirmation.status}</strong> · Tracked in your ledger below.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="rec-name"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Requester Full Legal Name
                </label>
                <input
                  id="rec-name"
                  type="text"
                  value={effectiveName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="e.g., Michael Sweet"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.requesterName && (
                  <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {errors.requesterName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="rec-tracking-id"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Citizen Tracking ID
                </label>
                <input
                  id="rec-tracking-id"
                  type="text"
                  value={effectiveTrackingId}
                  onChange={(e) => setCitizenTrackingId(e.target.value)}
                  placeholder="CIT-902-4418"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.citizenTrackingId && (
                  <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {errors.citizenTrackingId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="rec-delivery"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Delivery Method
                </label>
                <select
                  id="rec-delivery"
                  value={deliveryMethod}
                  onChange={(e) => setDeliveryMethod(e.target.value as RecordDeliveryMethod)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="Encrypted Portal Download">Encrypted Portal Download</option>
                  <option value="Precinct 01 Certified Pickup">
                    Precinct 01 Certified Counter Pickup
                  </option>
                  <option value="Registered Municipal Mail">Registered Municipal Mail</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="rec-purpose"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Purpose of Request / Case Reference
                </label>
                <textarea
                  id="rec-purpose"
                  rows={3}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="State case number, sector address, or official reason for this record..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.purpose && (
                  <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-400">
                    {errors.purpose}
                  </p>
                )}
              </div>

              {errors.mfa && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  {errors.mfa}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <FileCheck2 className="h-4 w-4" />
                Submit Secure Document Request
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Document Request Tracking Ledger */}
      <section aria-labelledby="my-requests-heading" className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="my-requests-heading"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Submitted Public Record Requests ({requests.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All digital receipts are signed and archived in your local citizen session.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-6 py-3 font-semibold">Request ID</th>
                <th className="px-4 py-3 font-semibold">Document</th>
                <th className="px-4 py-3 font-semibold">Requester</th>
                <th className="px-4 py-3 font-semibold">Delivery</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 text-right font-semibold">Receipt / File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-3.5 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap dark:text-slate-100">
                    {req.id}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {req.recordTitle}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {req.recordCode} · {req.submittedAt}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                    <p>{req.requesterName}</p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {req.citizenTrackingId}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {req.deliveryMethod}
                  </td>
                  <td className="px-4 py-3.5 font-semibold whitespace-nowrap">
                    <span
                      className={
                        req.status === 'Ready for Download'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-blue-700 dark:text-blue-400'
                      }
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {(user?.role === 'Records Clerk' || user?.role === 'MCPD Official') &&
                        req.status !== 'Ready for Download' && (
                          <button
                            type="button"
                            onClick={() => onApproveRequest(req.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Certify &amp; Release
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPrintable({ kind: 'record-certificate', request: req })
                        }
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Certificate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadPacket(req)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                      >
                        <Download className="h-3.5 w-3.5" />
                        TXT
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
