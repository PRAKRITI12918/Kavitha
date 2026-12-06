import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { ArrowRight, BookOpen, Feather, FileText, Lightbulb, PenLine, Sparkles } from 'lucide-react';
import { apiClient } from '../api/client.js';
import {
  collapseExcerpt,
  formatRelativeDate,
  formatWordCount,
} from '../utils/blogFormatters.js';
import Header from './Header.jsx';
import LoadingState from './LoadingState.jsx';
import ErrorState from './ErrorState.jsx';
import EmptyState from './EmptyState.jsx';

const STATUS_BADGE_MAP = {
  DRAFT: {
    label: 'Draft',
    className: 'border-[#E6E1D8] bg-[#EFECE4] text-[#4E5148]',
  },
  PUBLISHED: {
    label: 'Published',
    className: 'border-[#C9D7C4] bg-[#E8EFE6] text-[#3D5236]',
  },
  ARCHIVED: {
    label: 'Archived',
    className: 'border-[#DFD9CE] bg-[#F2EFE9] text-[#6D6A61]',
  },
};

function formatStatCount(count, singular, plural) {
  const safe = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : 0;
  const formatted = new Intl.NumberFormat().format(safe);
  return `${formatted} ${safe === 1 ? singular : plural}`;
}

export default function Dashboard() {
  const { openMobileNav } = useOutletContext();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const requestCounterRef = useRef(0);
  const abortControllerRef = useRef(null);
  const inFlightRef = useRef(false);

  const fetchSummary = useCallback(async ({ silent = false } = {}) => {
    if (silent && inFlightRef.current) {
      return;
    }

    const requestId = ++requestCounterRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    inFlightRef.current = true;

    if (!silent) {
      setLoading(true);
      setLoadError(null);
    }

    try {
      const data = await apiClient.getDashboardSummary(controller.signal);
      if (controller.signal.aborted || requestId !== requestCounterRef.current) {
        return;
      }
      setSummary(data);
      setLoadError(null);
      setLoading(false);
    } catch (err) {
      if (
        err?.name === 'AbortError' ||
        controller.signal.aborted ||
        requestId !== requestCounterRef.current
      ) {
        return;
      }
      if (!silent) {
        setLoading(false);
        setLoadError(err?.message || 'Unable to load your writing desk.');
      }
    } finally {
      if (requestId === requestCounterRef.current) {
        inFlightRef.current = false;
      }
    }
  }, []);

  useEffect(() => {
    void fetchSummary({ silent: false });
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchSummary]);

  useEffect(() => {
    const handleFocus = () => {
      void fetchSummary({ silent: true });
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchSummary]);

  const totalBlogs = summary?.totalBlogs ?? 0;
  const draftBlogs = summary?.draftBlogs ?? 0;
  const totalThoughts = summary?.totalThoughts ?? 0;
  const recentBlogs = Array.isArray(summary?.recentBlogs) ? summary.recentBlogs : [];
  const recentThoughts = Array.isArray(summary?.recentThoughts) ? summary.recentThoughts : [];

  const isCompletelyEmpty =
    summary !== null &&
    totalBlogs === 0 &&
    totalThoughts === 0 &&
    recentBlogs.length === 0 &&
    recentThoughts.length === 0;

  return (
    <div className="flex-1">
      <Header
        title="Writing Desk"
        subtitle="Think deeply. Research wisely. Write naturally."
        onMenuClick={openMobileNav}
      />

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-8 sm:px-8">
        <section
          aria-label="Workspace greeting and quick actions"
          className="flex flex-col gap-5 rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <p className="font-serif text-lg font-medium text-[#252720]">
              Think deeply. Research wisely. Write naturally.
            </p>
            <p className="text-sm text-[#5F6258]">
              Continue an unfinished essay or capture a passing idea.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/blogs/new"
              className="inline-flex items-center gap-2 rounded-lg bg-[#71816B] px-4 py-2 text-sm font-medium text-[#FCFBF8] transition-colors hover:bg-[#5E6D58]"
            >
              <PenLine className="h-4 w-4" />
              <span>New blog</span>
            </Link>
            <Link
              to="/thoughts"
              state={{ focusCaptureToken: 'dashboard' }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-4 py-2 text-sm font-medium text-[#252720] transition-colors hover:border-[#71816B] hover:bg-[#EFECE4]"
            >
              <Sparkles className="h-4 w-4 text-[#71816B]" />
              <span>Capture thought</span>
            </Link>
          </div>
        </section>

        {loading ? (
          <LoadingState variant="cards" count={3} label="Preparing your writing desk…" />
        ) : loadError ? (
          <ErrorState
            title="Could not load writing desk"
            message={loadError}
            onRetry={() => fetchSummary({ silent: false })}
          />
        ) : isCompletelyEmpty ? (
          <EmptyState
            icon={Feather}
            title="Welcome to your writing desk"
            description="Your drafts and captured thoughts will appear here as you write."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/blogs/new"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#71816B] px-4 py-2 text-sm font-medium text-[#FCFBF8] transition-colors hover:bg-[#5E6D58]"
                >
                  <PenLine className="h-4 w-4" />
                  <span>New blog</span>
                </Link>
                <Link
                  to="/thoughts"
                  state={{ focusCaptureToken: 'dashboard-welcome' }}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E6E1D8] bg-[#FCFBF8] px-4 py-2 text-sm font-medium text-[#252720] transition-colors hover:border-[#71816B] hover:bg-[#EFECE4]"
                >
                  <Sparkles className="h-4 w-4 text-[#71816B]" />
                  <span>Capture thought</span>
                </Link>
              </div>
            }
          />
        ) : (
          <>
            <section aria-label="Workspace overview">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Link
                  to="/blogs"
                  className="group flex items-center justify-between rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] px-5 py-4 transition-colors hover:border-[#71816B]/70"
                >
                  <div>
                    <span className="block text-xs font-medium uppercase tracking-wider text-[#5F6258]">
                      Blogs{' '}
                    </span>
                    <span className="mt-1 block font-serif text-xl font-semibold text-[#252720]">
                      {formatStatCount(totalBlogs, 'blog', 'blogs')}
                    </span>
                  </div>
                  <BookOpen
                    className="h-5 w-5 text-[#71816B] transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.7}
                  />
                </Link>

                <Link
                  to="/blogs?status=DRAFT"
                  className="group flex items-center justify-between rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] px-5 py-4 transition-colors hover:border-[#71816B]/70"
                >
                  <div>
                    <span className="block text-xs font-medium uppercase tracking-wider text-[#5F6258]">
                      Drafts{' '}
                    </span>
                    <span className="mt-1 block font-serif text-xl font-semibold text-[#252720]">
                      {formatStatCount(draftBlogs, 'draft', 'drafts')}
                    </span>
                  </div>
                  <FileText
                    className="h-5 w-5 text-[#71816B] transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.7}
                  />
                </Link>

                <Link
                  to="/thoughts"
                  className="group flex items-center justify-between rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] px-5 py-4 transition-colors hover:border-[#71816B]/70"
                >
                  <div>
                    <span className="block text-xs font-medium uppercase tracking-wider text-[#5F6258]">
                      Thoughts{' '}
                    </span>
                    <span className="mt-1 block font-serif text-xl font-semibold text-[#252720]">
                      {formatStatCount(totalThoughts, 'thought', 'thoughts')}
                    </span>
                  </div>
                  <Lightbulb
                    className="h-5 w-5 text-[#71816B] transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.7}
                  />
                </Link>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section
                aria-labelledby="recent-blogs-heading"
                className="flex flex-col rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5"
              >
                <div className="flex items-center justify-between gap-3 border-b border-[#E6E1D8]/80 pb-3.5">
                  <h2
                    id="recent-blogs-heading"
                    className="font-serif text-lg font-semibold text-[#252720]"
                  >
                    Recent blogs
                  </h2>
                  <Link
                    to="/blogs"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#55664F] hover:text-[#3E4D39]"
                  >
                    <span>View library</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {recentBlogs.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5F6258]">
                    No blogs yet. Start a fresh draft when you are ready.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E6E1D8]/70">
                    {recentBlogs.map((blog) => {
                      const displayTitle = blog.title?.trim() || 'Untitled';
                      const excerpt = collapseExcerpt(blog.excerpt);
                      const badge = STATUS_BADGE_MAP[blog.status] || STATUS_BADGE_MAP.DRAFT;
                      const { relative, full, iso } = formatRelativeDate(blog.updatedAt);

                      return (
                        <li key={blog.id}>
                          <Link
                            to={`/blogs/${blog.id}`}
                            className="block rounded-lg px-2 py-3.5 transition-colors hover:bg-[#F7F5F0]"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <span className="line-clamp-1 font-serif text-base font-medium text-[#252720]">
                                {displayTitle}
                              </span>
                              <span
                                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            </div>

                            {excerpt && (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5F6258]">
                                {excerpt}
                              </p>
                            )}

                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#5F6258]">
                              <span>{formatWordCount(blog.wordCount)}</span>
                              <time dateTime={iso} title={full || undefined}>
                                {relative}
                              </time>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section
                aria-labelledby="recent-thoughts-heading"
                className="flex flex-col rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5"
              >
                <div className="flex items-center justify-between gap-3 border-b border-[#E6E1D8]/80 pb-3.5">
                  <h2
                    id="recent-thoughts-heading"
                    className="font-serif text-lg font-semibold text-[#252720]"
                  >
                    Recent thoughts
                  </h2>
                  <Link
                    to="/thoughts"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#55664F] hover:text-[#3E4D39]"
                  >
                    <span>View all thoughts</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {recentThoughts.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5F6258]">
                    No thoughts yet. Capture an idea before it slips away.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E6E1D8]/70">
                    {recentThoughts.map((thought) => {
                      const { relative, full, iso } = formatRelativeDate(thought.createdAt);

                      return (
                        <li key={thought.id}>
                          <Link
                            to="/thoughts"
                            className="block rounded-lg px-2 py-3.5 transition-colors hover:bg-[#F7F5F0]"
                          >
                            <p className="line-clamp-2 text-sm leading-relaxed text-[#252720]">
                              {thought.content}
                            </p>

                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#5F6258]">
                              <span className="inline-flex items-center rounded-full border border-[#E6E1D8] bg-[#EFECE4] px-2 py-0.5 font-medium text-[#4E5148]">
                                {thought.category}
                              </span>
                              <time dateTime={iso} title={full || undefined}>
                                {relative}
                              </time>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
