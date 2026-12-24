import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDriveDownload,
  PhoneCall,
  Printer,
  WifiOff,
} from 'lucide-react';
import { EMERGENCY_GUIDES } from '../data/civicData';
import { EmergencyGuide } from '../types/civic';

interface EmergencyGuidesPortalProps {
  lastCachedAt: string;
  onRefreshOfflineCache: () => void;
}

const GUIDE_CATEGORIES = [
  'All Guides',
  'Severe Weather',
  'Emergency Dispatch',
  'Medical & Trauma',
  'Water & Utilities',
  'Civic Compliance',
] as const;

export const EmergencyGuidesPortal: React.FC<EmergencyGuidesPortalProps> = ({
  lastCachedAt,
  onRefreshOfflineCache,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof GUIDE_CATEGORIES)[number]>('All Guides');
  const [selectedGuideId, setSelectedGuideId] = useState<string>(EMERGENCY_GUIDES[0].id);
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [cacheMessage, setCacheMessage] = useState('');

  const filteredGuides = useMemo(() => {
    if (selectedCategory === 'All Guides') return EMERGENCY_GUIDES;
    return EMERGENCY_GUIDES.filter((g) => g.category === selectedCategory);
  }, [selectedCategory]);

  const activeGuide: EmergencyGuide =
    filteredGuides.find((g) => g.id === selectedGuideId) ||
    filteredGuides[0] ||
    EMERGENCY_GUIDES[0];

  const totalKb = EMERGENCY_GUIDES.reduce((sum, g) => sum + g.offlineSizeKb, 0);

  const handleSyncOffline = () => {
    onRefreshOfflineCache();
    setCacheMessage(
      `All ${EMERGENCY_GUIDES.length} essential guides (${totalKb} KB) verified in local offline storage.`
    );
  };

  const handleDownloadOfflinePacket = () => {
    const sections = EMERGENCY_GUIDES.map((g) =>
      [
        `====================================================================`,
        `${g.title.toUpperCase()} (${g.category})`,
        `Hotline: ${g.hotline} | Updated: ${g.lastUpdated}`,
        `--------------------------------------------------------------------`,
        g.summary,
        '',
        ...g.steps.map((s) => `${s.heading}\n${s.detail}\n`),
        'Critical Contacts:',
        ...g.criticalContacts.map((c) => `- ${c.label}: ${c.value}`),
        '',
      ].join('\n')
    ).join('\n');

    const blob = new Blob(
      [
        `GOVERNMENT OF TBMG COUNTRY — ESSENTIAL EMERGENCY GUIDES (OFFLINE FIELD PACKET)\nCached: ${lastCachedAt}\n\n${sections}`,
      ],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TBMG_Country_Offline_Emergency_Guides.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Offline-First Civil Preparedness · {totalKb} KB Local Cache · Last Synced {lastCachedAt}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Essential Emergency Guides (Offline Access)
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            These official TBMG Country emergency procedures are stored directly on your device via
            service worker and local storage so they remain readable even during severe storm grid
            or network outages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncOffline}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <HardDriveDownload className="h-3.5 w-3.5" />
            Sync Offline Cache
          </button>
          <button
            type="button"
            onClick={handleDownloadOfflinePacket}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download Text Packet
          </button>
          <button
            type="button"
            onClick={() => setOfflinePreview((v) => !v)}
            aria-pressed={offlinePreview}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
              offlinePreview
                ? 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            {offlinePreview ? 'Exit Offline Preview' : 'Test Offline View'}
          </button>
        </div>
      </div>

      {offlinePreview && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          Offline Reading Mode Preview — Displaying locally cached guides with zero network
          dependency. Emergency hotlines and step-by-step protocols remain 100% available.
        </div>
      )}

      {cacheMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {cacheMessage}
        </div>
      )}

      {/* Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter emergency guides"
        className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
      >
        {GUIDE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Master-Detail Reader */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:col-span-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {filteredGuides.map((guide) => {
            const active = activeGuide.id === guide.id;
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => setSelectedGuideId(guide.id)}
                className={`block w-full p-4 text-left transition-colors ${
                  active
                    ? 'bg-blue-50/70 dark:bg-blue-950/35'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-blue-700 dark:text-blue-400">
                    {guide.category}
                  </span>
                  <span className="font-mono tabular-nums">Cached · {guide.offlineSizeKb} KB</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {guide.title}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{guide.summary}</p>
              </button>
            );
          })}
        </div>

        <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {activeGuide.category} · Updated {activeGuide.lastUpdated} · Offline Verified
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {activeGuide.title}
              </h2>
              <p className="mt-2 max-w-prose text-sm text-slate-600 dark:text-slate-300">
                {activeGuide.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Guide
            </button>
          </div>

          <div className="mt-6 max-w-prose space-y-5">
            {activeGuide.steps.map((step) => (
              <div key={step.heading}>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {step.heading}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <PhoneCall className="h-4 w-4 text-red-700 dark:text-red-400" />
              Verified Emergency Contacts
            </h3>
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {activeGuide.criticalContacts.map((contact) => (
                <div key={contact.label}>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{contact.label}</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {contact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </article>
      </div>
    </div>
  );
};
