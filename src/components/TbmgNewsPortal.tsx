import React, { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, BookmarkCheck, Radio, Search, X } from 'lucide-react';
import { NewsArticle } from '../types/civic';

interface TbmgNewsPortalProps {
  articles: NewsArticle[];
  activeArticle: NewsArticle | null;
  onSelectArticle: (article: NewsArticle | null) => void;
  onOpenChat: () => void;
}

const NEWS_CATEGORIES = [
  'All Updates',
  'Infrastructure',
  'Weather',
  'Public Safety',
  'Community',
  'City Notices',
] as const;

export const TbmgNewsPortal: React.FC<TbmgNewsPortalProps> = ({
  articles,
  activeArticle,
  onSelectArticle,
  onOpenChat,
}) => {
  const [category, setCategory] = useState<(typeof NEWS_CATEGORIES)[number]>('All Updates');
  const [query, setQuery] = useState('');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== 'All Updates' && a.category !== category) return false;
      if (
        q &&
        !a.headline.toLowerCase().includes(q) &&
        !a.deck.toLowerCase().includes(q) &&
        !a.sectorRefs.join(' ').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [articles, category, query]);

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const leadArticle = filtered[0] || null;
  const secondaryVisuals = filtered.slice(1, 3);
  const bulletinArchive = filtered.slice(3);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
            <Radio className="h-3.5 w-3.5" />
            TBMG 6 News · Ravenholm Broadcast Tower · Daily 1:36 PM Civic Desk
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Local Community Announcements &amp; Civic Updates
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Verified national infrastructure notices, severe weather dispatches, RMCPD 811 service
            metrics, and TBMG Country community announcements across Sectors 01–14.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search TBMG 6 dispatches..."
            aria-label="Search TBMG 6 News articles"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter TBMG 6 news by category"
        className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
      >
        {NEWS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No TBMG 6 News updates match your filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All Updates');
              setQuery('');
            }}
            className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
          >
            Show All Updates
          </button>
        </div>
      ) : (
        <>
          {/* Tier 1: Lead Broadcast Feature */}
          {leadArticle && (
            <article className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
              {leadArticle.imageUrl && (
                <div className="min-h-[240px] bg-slate-900 lg:col-span-6">
                  <img
                    src={leadArticle.imageUrl}
                    alt={leadArticle.imageAlt || leadArticle.headline}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div
                className={`flex flex-col justify-between p-6 sm:p-8 ${
                  leadArticle.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-blue-700 dark:text-blue-400">
                      Lead Report · {leadArticle.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{leadArticle.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.readTime}</span>
                  </div>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
                    {leadArticle.headline}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                    {leadArticle.deck}
                  </p>
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    By {leadArticle.author} · {leadArticle.desk} · {leadArticle.sectorRefs.join(', ')}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSelectArticle(leadArticle)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    Read Full Broadcast Report
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(leadArticle.id)}
                    aria-label={
                      bookmarkedIds.includes(leadArticle.id)
                        ? `Remove bookmark for ${leadArticle.headline}`
                        : `Bookmark ${leadArticle.headline}`
                    }
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    {bookmarkedIds.includes(leadArticle.id) ? (
                      <BookmarkCheck className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </article>
          )}

          {/* Tier 2: Secondary Visual Features */}
          {secondaryVisuals.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {secondaryVisuals.map((article) => (
                <article
                  key={article.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                >
                  {article.imageUrl && (
                    <div className="aspect-4/3 w-full overflow-hidden bg-slate-900">
                      <img
                        src={article.imageUrl}
                        alt={article.imageAlt || article.headline}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-slate-200">
                          {article.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{article.publishedAt}</span>
                      </div>
                      <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {article.headline}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {article.deck}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3.5 text-xs dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">
                        {article.sectorRefs.join(', ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectArticle(article)}
                        className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
                      >
                        Read Update &rarr;
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Tier 3: Civic Bulletin Archive List */}
          {bulletinArchive.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="border-b border-slate-200 pb-3 text-base font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                Municipal Bulletins &amp; Community Notices
              </h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {bulletinArchive.map((article) => (
                  <article
                    key={article.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {article.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{article.publishedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.readTime}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectArticle(article)}
                        className="mt-1 text-left text-base font-semibold text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400"
                      >
                        {article.headline}
                      </button>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {article.deck}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectArticle(article)}
                      className="shrink-0 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      Read Notice
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Full Article Reader Dialog */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-reader-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                {activeArticle.desk} · {activeArticle.category}
              </p>
              <button
                type="button"
                onClick={() => onSelectArticle(null)}
                aria-label="Close news article"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeArticle.imageUrl && (
              <div className="aspect-16/9 w-full overflow-hidden bg-slate-900">
                <img
                  src={activeArticle.imageUrl}
                  alt={activeArticle.imageAlt || activeArticle.headline}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>By {activeArticle.author}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeArticle.publishedAt}</span>
                <span aria-hidden="true">·</span>
                <span>{activeArticle.sectorRefs.join(', ')}</span>
              </div>

              <h2
                id="news-reader-title"
                className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
              >
                {activeArticle.headline}
              </h2>
              <p className="mt-2 text-base font-medium text-slate-600 dark:text-slate-300">
                {activeArticle.deck}
              </p>

              <div className="mt-6 max-w-prose space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-200">
                {activeArticle.body.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onSelectArticle(null);
                    onOpenChat();
                  }}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  Report a Related Non-Emergency Issue
                </button>
                <button
                  type="button"
                  onClick={() => onSelectArticle(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Close Article
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
