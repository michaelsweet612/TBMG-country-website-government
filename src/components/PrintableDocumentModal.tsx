import React, { useEffect } from 'react';
import { Download, Printer, ShieldCheck, X } from 'lucide-react';
import { CITY_SECTORS, TBMG_NATIONAL_FLAG_IMAGE } from '../data/civicData';
import { PrintableDocumentPayload } from '../types/civic';
import { generateVerificationSeal } from '../utils/civicLogic';

interface PrintableDocumentModalProps {
  payload: PrintableDocumentPayload | null;
  onClose: () => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDocumentMeta(payload: PrintableDocumentPayload): {
  fileSlug: string;
  docType: string;
  refId: string;
  sealCode: string;
  issuedLabel: string;
} {
  if (payload.kind === 'citizen-id') {
    return {
      fileSlug: `TBMG_Citizen_ID_${payload.user.citizenTrackingId}`,
      docType: 'OFFICIAL NATIONAL CITIZEN IDENTIFICATION CARD',
      refId: payload.user.citizenTrackingId,
      sealCode: generateVerificationSeal(`${payload.user.citizenTrackingId}:${payload.user.email}`),
      issuedLabel: `Active MFA Session · ${payload.user.signedInAt}`,
    };
  }
  if (payload.kind === 'record-certificate') {
    return {
      fileSlug: `TBMG_Certificate_${payload.request.id}`,
      docType: 'CERTIFIED PUBLIC RECORD CERTIFICATE',
      refId: payload.request.id,
      sealCode: generateVerificationSeal(`${payload.request.id}:${payload.request.recordCode}`),
      issuedLabel: payload.request.submittedAt,
    };
  }
  if (payload.kind === 'appointment-slip') {
    return {
      fileSlug: `TBMG_Appointment_${payload.appointment.id}`,
      docType: 'OFFICIAL MCPD & TBMG CONSULTATION CONFIRMATION',
      refId: payload.appointment.id,
      sealCode: generateVerificationSeal(`${payload.appointment.id}:${payload.appointment.date}`),
      issuedLabel: payload.appointment.createdAt,
    };
  }
  if (payload.kind === 'citation-receipt') {
    return {
      fileSlug: `TBMG_Citation_Receipt_${payload.citation.id}`,
      docType: 'MCPD FORM 187-7CSI ASSESSMENT & ADJUDICATION RECEIPT',
      refId: payload.citation.id,
      sealCode: generateVerificationSeal(`${payload.citation.id}:${payload.citation.status}:${payload.citation.amountPaidTmd}`),
      issuedLabel: payload.citation.issuedAt,
    };
  }
  return {
    fileSlug: `TBMG_Archive_${payload.archive.docId}`,
    docType: 'OFFICIAL TBMG CANONICAL ARCHIVE EXCERPT',
    refId: payload.archive.docId,
    sealCode: generateVerificationSeal(`${payload.archive.docId}:${payload.archive.revision}`),
    issuedLabel: payload.archive.revision,
  };
}

export const PrintableDocumentModal: React.FC<PrintableDocumentModalProps> = ({
  payload,
  onClose,
}) => {
  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  if (!payload) return null;

  const meta = getDocumentMeta(payload);

  const handleDownloadHtml = () => {
    const sheetEl = document.getElementById('tbmg-printable-sheet');
    const bodyMarkup = sheetEl ? sheetEl.innerHTML : '';
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(meta.docType)} — ${escapeHtml(meta.refId)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; padding: 32px; margin: 0; }
  .sheet { max-width: 780px; margin: 0 auto; background: #ffffff; border: 2px solid #0f294a; border-radius: 10px; padding: 28px; }
  img { max-width: 112px; height: auto; border-radius: 4px; border: 1px solid #cbd5e1; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: left; }
  th { background: #f1f5f9; font-weight: 600; }
</style>
</head>
<body>
  <div class="sheet">${bodyMarkup}</div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meta.fileSlug}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const renderDocumentBody = () => {
    if (payload.kind === 'citizen-id') {
      const sector = CITY_SECTORS.find((s) => s.id === payload.user.sectorId) || CITY_SECTORS[0];
      return (
        <div className="space-y-5">
          {/* Card Layout */}
          <div className="overflow-hidden rounded-xl border-2 border-slate-900 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white shadow-lg">
            <div className="flex items-center justify-between border-b border-white/15 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <img
                  src={TBMG_NATIONAL_FLAG_IMAGE}
                  alt="National Flag of TBMG Country"
                  className="h-9 w-14 rounded-xs border border-white/25 object-cover"
                />
                <div>
                  <p className="text-[10px] font-semibold tracking-widest text-blue-300 uppercase">
                    Government of TBMG Country
                  </p>
                  <p className="text-sm font-bold tracking-tight">
                    National Citizen Identification Card
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-200">
                  {payload.user.role}
                </span>
                <p className="mt-1 font-mono text-[10px] text-slate-300">MFA VERIFIED</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-12">
              <div className="flex flex-col items-center justify-center rounded-lg border border-white/15 bg-white/5 p-4 text-center sm:col-span-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-blue-400 bg-slate-800 text-2xl font-bold text-white">
                  {payload.user.fullName
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <p className="mt-2.5 font-mono text-xs font-semibold text-blue-200">
                  {payload.user.citizenTrackingId}
                </p>
                {payload.user.badgeNumber && (
                  <p className="mt-0.5 font-mono text-[10px] text-amber-300">
                    Badge: {payload.user.badgeNumber}
                  </p>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:col-span-8">
                <div className="col-span-2">
                  <dt className="text-[10px] tracking-wider text-slate-400 uppercase">Legal Name</dt>
                  <dd className="mt-0.5 text-base font-bold text-white">{payload.user.fullName}</dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wider text-slate-400 uppercase">Registry Tier</dt>
                  <dd className="mt-0.5 font-semibold text-emerald-300">{payload.user.tier}</dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wider text-slate-400 uppercase">Home Sector</dt>
                  <dd className="mt-0.5 font-semibold text-white">
                    Sector {sector.code} · {sector.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wider text-slate-400 uppercase">Email</dt>
                  <dd className="mt-0.5 truncate text-slate-200">{payload.user.email}</dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-wider text-slate-400 uppercase">Phone</dt>
                  <dd className="mt-0.5 font-mono text-slate-200">{payload.user.phone}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 bg-black/30 px-5 py-2.5 font-mono text-[10px] text-slate-300">
              <span>SEAL: {meta.sealCode}</span>
              <span>PRECINCT 01 DIGITAL REGISTRY · PROTOCOL 88-W COMPLIANT</span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            Present this printed or digital TBMG National Citizen ID card slowly during Precinct 01
            records pickup, MCPD appointments, or Sector 01–14 verification checks.
          </p>
        </div>
      );
    }

    if (payload.kind === 'record-certificate') {
      const { request } = payload;
      return (
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-blue-800 uppercase">Certified Archive Record</p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">{request.recordTitle}</h3>
            <p className="mt-0.5 font-mono text-xs text-slate-600">
              Document Code: {request.recordCode} · Department: {request.department}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Request Tracking ID</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900">{request.id}</dd>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Certification Status</dt>
              <dd className="mt-0.5 font-semibold text-emerald-700">{request.status}</dd>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Issued To</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {request.requesterName} ({request.citizenTrackingId})
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Statutory Fee &amp; Channel</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                ${request.feeTmd.toFixed(2)} TMD · {request.deliveryMethod}
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 p-3 sm:col-span-2">
              <dt className="text-slate-500">Stated Official Purpose</dt>
              <dd className="mt-0.5 text-slate-800">{request.purpose}</dd>
            </div>
          </dl>
        </div>
      );
    }

    if (payload.kind === 'appointment-slip') {
      const { appointment } = payload;
      return (
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-blue-800 uppercase">
                  {appointment.organization}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                  Official Consultation Confirmation · {appointment.id}
                </h3>
              </div>
              <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                {appointment.status}
              </span>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Applicant</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {appointment.applicantName} ({appointment.citizenTrackingId})
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Contact Details</dt>
              <dd className="mt-0.5 font-mono text-slate-800">
                {appointment.email} · {appointment.phone}
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Scheduled Date &amp; Time</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                {appointment.date} at {appointment.timeSlot}
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <dt className="text-slate-500">Location &amp; Assigned Officer</dt>
              <dd className="mt-0.5 text-slate-900">
                {appointment.location} ({appointment.assignedOfficer})
              </dd>
            </div>
          </dl>

          <div>
            <h4 className="text-xs font-semibold text-slate-900 uppercase">
              Scope of Services &amp; Meeting Agenda
            </h4>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-slate-700">
              {appointment.serviceCategories.map((svc) => (
                <li key={svc} className="font-semibold text-slate-900">
                  {svc}
                </li>
              ))}
            </ul>
            {appointment.agenda.length > 0 && (
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-slate-600">
                {appointment.agenda.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ol>
            )}
          </div>
        </div>
      );
    }

    if (payload.kind === 'citation-receipt') {
      const { citation } = payload;
      const sector = CITY_SECTORS.find((s) => s.id === citation.sectorId) || CITY_SECTORS[0];
      const balanceDue = Math.max(0, citation.totalBilledTmd - citation.amountPaidTmd);
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="font-mono text-xs font-semibold text-red-700">
                {citation.formCode} · Case #{citation.id}
              </p>
              <h3 className="mt-0.5 text-base font-bold text-slate-900">
                {citation.infractionCode} — {citation.infractionTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {citation.citizenName} ({citation.citizenTrackingId}) · Sector {sector.code} (
                {citation.sectorMultiplier.toFixed(2)}x) · {citation.issuingUnit}
              </p>
            </div>
            <span className="rounded-md bg-slate-900 px-3 py-1 font-mono text-xs font-semibold text-white">
              Status: {citation.status}
            </span>
          </div>

          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
                <th className="px-3 py-2 font-semibold">Codex Rev. 2026-D Line Item</th>
                <th className="px-3 py-2 text-right font-semibold">Amount (TMD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              <tr>
                <td className="px-3 py-2 font-sans text-slate-800">
                  Sector-Adjusted Base Assessment (${citation.baseFineTmd.toLocaleString()} ×{' '}
                  {citation.sectorMultiplier.toFixed(2)}x)
                </td>
                <td className="px-3 py-2 text-right text-slate-900">
                  ${(citation.baseFineTmd * citation.sectorMultiplier).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>
              {citation.ghostTaxTmd > 0 && (
                <tr>
                  <td className="px-3 py-2 font-sans text-slate-800">Ghost Tax Statutory Surcharge</td>
                  <td className="px-3 py-2 text-right text-slate-900">
                    ${citation.ghostTaxTmd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              )}
              {citation.spectatorTaxTmd > 0 && (
                <tr>
                  <td className="px-3 py-2 font-sans text-slate-800">Spectator Tax Assessment</td>
                  <td className="px-3 py-2 text-right text-slate-900">
                    ${citation.spectatorTaxTmd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              )}
              {citation.medicBillingTmd > 0 && (
                <tr>
                  <td className="px-3 py-2 font-sans text-slate-800">MCES Containment Billing</td>
                  <td className="px-3 py-2 text-right text-slate-900">
                    ${citation.medicBillingTmd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              )}
              <tr className="bg-slate-50 font-semibold">
                <td className="px-3 py-2 font-sans text-slate-900">Total Assessed</td>
                <td className="px-3 py-2 text-right text-slate-900">
                  ${citation.totalBilledTmd.toLocaleString(undefined, { minimumFractionDigits: 2 })} TMD
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-sans text-emerald-800">Amount Paid / Credited</td>
                <td className="px-3 py-2 text-right text-emerald-800">
                  ${citation.amountPaidTmd.toLocaleString(undefined, { minimumFractionDigits: 2 })} TMD
                </td>
              </tr>
              <tr className="font-bold">
                <td className="px-3 py-2 font-sans text-slate-950">Remaining Balance Due</td>
                <td className="px-3 py-2 text-right text-slate-950">
                  ${balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })} TMD
                </td>
              </tr>
            </tbody>
          </table>

          {citation.appeal && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-800">
              <p className="font-semibold text-blue-950">
                Formal Appeal Record · Filed {citation.appeal.filedAt}
              </p>
              <p className="mt-1">
                <strong>Grounds:</strong> {citation.appeal.grounds} ·{' '}
                <strong>Bond Posted:</strong> ${citation.appeal.appealBondTmd.toLocaleString()} TMD
              </p>
              <p className="mt-1">{citation.appeal.statement}</p>
              {citation.appeal.ruling && (
                <p className="mt-2 font-semibold text-emerald-900">
                  Official Ruling: {citation.appeal.ruling} — {citation.appeal.adjudicatedBy} (
                  {citation.appeal.adjudicatedAt})
                </p>
              )}
            </div>
          )}
        </div>
      );
    }

    const { archive } = payload;
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="font-mono text-xs font-semibold text-blue-800">
            {archive.docId} · {archive.classification}
          </p>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{archive.title}</h3>
          <p className="mt-1 text-xs text-slate-600">
            {archive.issuingAuthority} · {archive.revision}
          </p>
        </div>

        <div className="space-y-3">
          {archive.sections.map((sec, idx) => (
            <div key={idx}>
              <h4 className="text-xs font-bold text-slate-900 uppercase">{sec.heading}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">{sec.body}</p>
            </div>
          ))}
        </div>

        {archive.referenceTable && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100">
                {archive.referenceTable.headers.map((h) => (
                  <th key={h} className="px-2.5 py-2 font-semibold text-slate-900">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {archive.referenceTable.rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-2.5 py-2 text-slate-700">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="printable-doc-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <h2
              id="printable-doc-title"
              className="text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Official TBMG Country Printable Document
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download Certificate (.html)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Official Copy
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close printable document preview"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Preview (Always Crisp White Paper Stock) */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6 dark:bg-slate-950">
          <div
            id="tbmg-printable-sheet"
            className="mx-auto max-w-2xl rounded-lg border-2 border-slate-900 bg-white p-6 text-slate-900 shadow-md sm:p-8"
          >
            {/* Official National Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={TBMG_NATIONAL_FLAG_IMAGE}
                  alt="Official National Flag of TBMG Country"
                  className="h-12 w-18 shrink-0 rounded-xs border border-slate-400 object-cover"
                />
                <div>
                  <p className="text-[11px] font-bold tracking-widest text-blue-900 uppercase">
                    Government of TBMG Country
                  </p>
                  <p className="text-sm font-bold text-slate-950">
                    TBMG Official Website · Precinct 01 Civic Core
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600">{meta.docType}</p>
                </div>
              </div>
              <div className="text-right font-mono text-[11px]">
                <p className="font-bold text-slate-900">REF: {meta.refId}</p>
                <p className="text-slate-600">{meta.issuedLabel}</p>
              </div>
            </div>

            {/* Body */}
            <div className="py-5">{renderDocumentBody()}</div>

            {/* Official Seal & Verification Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 pt-4 text-[11px] text-slate-600">
              <div>
                <p className="font-mono font-bold text-slate-900">
                  OFFICIAL SEAL: {meta.sealCode}
                </p>
                <p>Authenticated via TBMG Country Digital Registry · Law Book D97.4</p>
              </div>
              <div className="rounded-md border border-slate-900 px-3 py-1.5 text-center font-mono text-[10px] font-bold tracking-wider text-slate-900 uppercase">
                TBMG CERTIFIED COPY
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
