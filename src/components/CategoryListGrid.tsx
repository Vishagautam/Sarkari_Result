import React from 'react';
import { SarkariNotification, UpdateCategory, UpdateItem } from '../types';
import { FileCheck, Bookmark, ArrowRight, ExternalLink } from 'lucide-react';

interface CategoryListGridProps {
  jobs: SarkariNotification[];
  updates?: UpdateItem[];
  updatesLastSyncedAt?: string | null;
  bookmarkedIds: string[];
  onToggleBookmark: (id: string, e: React.MouseEvent) => void;
  onSelectJob: (job: SarkariNotification) => void;
  searchQuery: string;
}

function getSourceSite(urlStr: string, explicitSource?: string): string {
  if (explicitSource) return explicitSource;
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '');
  } catch {
    return 'sarkariresult.com.cm';
  }
}

function mapCategoryToType(category: UpdateCategory): SarkariNotification['type'] {
  switch (category) {
    case 'Result':
      return 'result';
    case 'Admit Card':
      return 'admit-card';
    case 'Latest Job':
      return 'job';
    case 'Answer Key':
      return 'answer-key';
    case 'Syllabus':
      return 'syllabus';
    case 'Admission':
      return 'admission';
  }
}

function createSlugId(url: string, title: string): string {
  try {
    const pathname = new URL(url).pathname.replace(/^\/+|\/+$/g, '');
    if (pathname) return `update-${pathname.replace(/[^a-zA-Z0-9_-]+/g, '-')}`;
  } catch {
    // ignore URL parse error
  }
  return `update-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}`;
}

function updateToNotification(item: UpdateItem): SarkariNotification {
  const type = mapCategoryToType(item.category);
  const site = getSourceSite(item.url, item.source);
  return {
    id: createSlugId(item.url, item.title),
    title: item.title,
    authority: site,
    type,
    qualification: 'Check official notification for complete eligibility criteria',
    status: type === 'result' || type === 'answer-key' ? 'declared' : type === 'admit-card' ? 'released' : 'active',
    officialLink: item.url,
    details: `Live update synced from ${site} (${item.category}). Visit the source link to view complete notification details, important dates, and official application or download links.`,
    source: site,
    isNew: item.isNew,
  };
}

export default function CategoryListGrid({
  jobs,
  updates = [],
  updatesLastSyncedAt,
  bookmarkedIds,
  onToggleBookmark,
  onSelectJob,
  searchQuery
}: CategoryListGridProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = (textFields: Array<string | undefined>) => {
    if (!normalizedQuery) return true;
    return textFields.some((val) => val && val.toLowerCase().includes(normalizedQuery));
  };

  // Convert /api/updates items or fall back to jobs while initial cache loads
  const hasLiveUpdates = updates.length > 0;

  const toDisplayItems = (
    targetCategory: UpdateCategory,
    fallbackType: SarkariNotification['type']
  ): Array<{
    id: string;
    title: string;
    url: string;
    site: string;
    isNew: boolean;
    badgeLabel: string;
    notification: SarkariNotification;
  }> => {
    if (hasLiveUpdates) {
      return updates
        .filter((u) => u.category === targetCategory && matchesSearch([u.title, u.source, u.category]))
        .map((u) => {
          const notif = updateToNotification(u);
          return {
            id: notif.id,
            title: u.title,
            url: u.url,
            site: getSourceSite(u.url, u.source),
            isNew: u.isNew,
            badgeLabel: u.category,
            notification: notif,
          };
        });
    }

    return jobs
      .filter(
        (j) =>
          j.type === fallbackType &&
          matchesSearch([j.title, j.authority, j.postName, j.qualification])
      )
      .map((j) => ({
        id: j.id,
        title: j.title,
        url: j.officialLink,
        site: getSourceSite(j.officialLink, j.source),
        isNew: Boolean(j.isNew),
        badgeLabel: j.authority,
        notification: j,
      }));
  };

  const results = toDisplayItems('Result', 'result');
  const admitCards = toDisplayItems('Admit Card', 'admit-card');
  const latestJobs = toDisplayItems('Latest Job', 'job');

  const ancillaryList = hasLiveUpdates
    ? updates
        .filter(
          (u) =>
            (u.category === 'Answer Key' || u.category === 'Syllabus' || u.category === 'Admission') &&
            matchesSearch([u.title, u.source, u.category])
        )
        .map((u) => {
          const notif = updateToNotification(u);
          return {
            id: notif.id,
            title: u.title,
            url: u.url,
            site: getSourceSite(u.url, u.source),
            isNew: u.isNew,
            category: u.category,
            type: notif.type,
            notification: notif,
          };
        })
    : jobs
        .filter(
          (j) =>
            ['answer-key', 'syllabus', 'admission', 'important'].includes(j.type) &&
            matchesSearch([j.title, j.authority, j.postName, j.qualification])
        )
        .map((j) => ({
          id: j.id,
          title: j.title,
          url: j.officialLink,
          site: getSourceSite(j.officialLink, j.source),
          isNew: Boolean(j.isNew),
          category: j.type.replace('-', ' '),
          type: j.type,
          notification: j,
        }));

  const renderSourceLink = (url: string, site: string) => (
    <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
      <span>Source:</span>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="text-indigo-600 hover:text-indigo-800 hover:underline inline-flex items-center gap-0.5 truncate max-w-[175px]"
      >
        <span className="truncate">{site}</span>
        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
      </a>
    </div>
  );

  return (
    <div className="space-y-12">

      {/* Dynamic Grid for Result | Admit Card | Latest Jobs */}
      <div className="space-y-3">
        {updatesLastSyncedAt && (
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold px-1">
            <span>Live Board Updates (Result, Admit Card &amp; Latest Jobs)</span>
            <span>Synced: {new Date(updatesLastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">

          {/* Result Column */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="bg-[#1565c0] text-white py-2.5 px-4 font-black text-center uppercase tracking-wider text-xs border-b border-blue-900/10">
              Result
            </div>
            <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto flex-1">
              {results.length === 0 ? (
                <p className="p-6 text-xs text-center text-gray-400">No outcomes match search criteria.</p>
              ) : (
                results.map(item => (
                  <div
                    key={item.id}
                    onClick={() => onSelectJob(item.notification)}
                    className="p-3.5 border-b border-gray-100 hover:bg-blue-50/50 active:bg-blue-50/80 transition-all cursor-pointer group flex items-start justify-between gap-3 text-blue-700"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[9px] uppercase tracking-wider text-[#1565c0] font-black truncate">{item.badgeLabel}</p>
                        {item.isNew && (
                          <span className="bg-red-600 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded tracking-wider shrink-0">
                            New
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-blue-700 line-clamp-2 mt-0.5 group-hover:text-blue-900 transition-colors">
                        {item.title}
                      </h4>
                      {renderSourceLink(item.url, item.site)}
                    </div>
                    <div className="flex items-center space-x-1 shrink-0">
                      <button
                        onClick={(e) => onToggleBookmark(item.id, e)}
                        className={`p-1.5 rounded-lg border border-transparent transition-all hover:bg-gray-100 ${
                          bookmarkedIds.includes(item.id) ? 'text-amber-500' : 'text-gray-300'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5 fill-current" />
                      </button>
                      <ArrowRight className="h-3.5 w-3.5 text-blue-400 group-hover:text-blue-700 transform group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Admit Card Column */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="bg-[#c62828] text-white py-2.5 px-4 font-black text-center uppercase tracking-wider text-xs border-b border-red-905">
              Admit Card
            </div>
            <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto flex-1">
              {admitCards.length === 0 ? (
                <p className="p-6 text-xs text-center text-gray-400">No active admit cards match search criteria.</p>
              ) : (
                admitCards.map(item => (
                  <div
                    key={item.id}
                    onClick={() => onSelectJob(item.notification)}
                    className="p-3.5 border-b border-gray-100 hover:bg-red-50/50 active:bg-red-50/80 transition-all cursor-pointer group flex items-start justify-between gap-3 text-red-700"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[9px] uppercase tracking-wider text-[#c62828] font-black truncate">{item.badgeLabel}</p>
                        {item.isNew && (
                          <span className="bg-red-600 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded tracking-wider shrink-0">
                            New
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-red-700 line-clamp-2 mt-0.5 group-hover:text-red-900 transition-colors">
                        {item.title}
                      </h4>
                      {renderSourceLink(item.url, item.site)}
                    </div>
                    <div className="flex items-center space-x-1 shrink-0">
                      <button
                        onClick={(e) => onToggleBookmark(item.id, e)}
                        className={`p-1.5 rounded-lg border border-transparent transition-all hover:bg-gray-100 ${
                          bookmarkedIds.includes(item.id) ? 'text-amber-500' : 'text-gray-300'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5 fill-current" />
                      </button>
                      <ArrowRight className="h-3.5 w-3.5 text-red-400 group-hover:text-red-700 transform group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Latest Jobs Column */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="bg-[#2e7d32] text-white py-2.5 px-4 font-black text-center uppercase tracking-wider text-xs border-b border-green-905">
              Latest Jobs
            </div>
            <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto flex-1">
              {latestJobs.length === 0 ? (
                <p className="p-6 text-xs text-center text-gray-400">No active application forms found.</p>
              ) : (
                latestJobs.map(item => (
                  <div
                    key={item.id}
                    onClick={() => onSelectJob(item.notification)}
                    className="p-3.5 border-b border-gray-100 hover:bg-green-50/55 active:bg-green-50/80 transition-all cursor-pointer group flex items-start justify-between gap-3 text-green-755"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-[9px] uppercase tracking-wider text-green-700 font-extrabold truncate">{item.badgeLabel}</span>
                        {item.isNew ? (
                          <span className="bg-red-600 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded tracking-wider shrink-0">
                            New
                          </span>
                        ) : (
                          item.notification.status === 'active' && (
                            <span className="bg-green-100 text-green-800 text-[8px] font-black uppercase px-1 rounded shrink-0">Open</span>
                          )
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-green-700 line-clamp-2 mt-0.5 group-hover:text-green-900 transition-colors">
                        {item.title}
                      </h4>
                      {renderSourceLink(item.url, item.site)}
                    </div>
                    <div className="flex items-center space-x-1 shrink-0">
                      <button
                        onClick={(e) => onToggleBookmark(item.id, e)}
                        className={`p-1.5 rounded-lg border border-transparent transition-all hover:bg-gray-100 ${
                          bookmarkedIds.includes(item.id) ? 'text-amber-500' : 'text-gray-300'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5 fill-current" />
                      </button>
                      <ArrowRight className="h-3.5 w-3.5 text-green-400 group-hover:text-green-700 transform group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Auxiliary Grid Panel: Syllabus, Admission, Answer Key */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">
        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest border-b border-gray-100 pb-3.5 mb-5 flex items-center space-x-2">
          <FileCheck className="h-5 w-5 text-indigo-600" />
          <span>Syllabus, Admission, Answer Keys &amp; Updates</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ancillaryList.length === 0 ? (
            <p className="col-span-4 p-6 text-xs text-center text-gray-400">No administrative listings match current query.</p>
          ) : (
            ancillaryList.map(item => (
              <div
                key={item.id}
                onClick={() => onSelectJob(item.notification)}
                className="p-3.5 bg-slate-50 hover:bg-white border border-gray-200 hover:border-blue-400/50 rounded-xl transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wider ${
                      item.type === 'syllabus' ? 'bg-amber-100 text-amber-800' :
                      item.type === 'admission' ? 'bg-indigo-100 text-indigo-800' :
                      item.type === 'answer-key' ? 'bg-cyan-100 text-cyan-800' :
                      'bg-slate-200 text-slate-800'
                    }`}>
                      {item.category}
                    </span>
                    {item.isNew && (
                      <span className="bg-red-600 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded tracking-wider">
                        New
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-gray-800 line-clamp-2 mt-2.5 group-hover:text-blue-600 transition-all">
                    {item.title}
                  </h4>
                  {renderSourceLink(item.url, item.site)}
                </div>

                <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-4 text-[10px] text-gray-400 font-semibold group-hover:text-blue-600 transition-all">
                  <span>View Details</span>
                  <ArrowRight className="h-3 w-3 text-gray-300 group-hover:text-blue-500 transform group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
