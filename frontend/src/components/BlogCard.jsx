import { Link } from 'react-router';
import { Trash2 } from 'lucide-react';
import { collapseExcerpt, formatRelativeDate, formatWordCount } from '../utils/blogFormatters.js';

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

export default function BlogCard({ blog, onRequestDelete, deleting = false }) {
  const displayTitle = blog.title?.trim() || 'Untitled';
  const excerpt = collapseExcerpt(blog.excerpt);
  const badge = STATUS_BADGE_MAP[blog.status] || STATUS_BADGE_MAP.DRAFT;
  const { relative, full, iso } = formatRelativeDate(blog.updatedAt);

  return (
    <article className="group relative flex flex-col justify-between rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5 transition-colors hover:border-[#71816B]/70 focus-within:ring-2 focus-within:ring-[#71816B] focus-within:ring-offset-2 focus-within:ring-offset-[#F7F5F0]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
          >
            {badge.label}
          </span>

          <button
            type="button"
            disabled={deleting}
            onClick={() => onRequestDelete(blog)}
            aria-label={`Delete ${displayTitle}`}
            title={`Delete ${displayTitle}`}
            className="relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5F6258] transition-colors hover:bg-[#FDF7F5] hover:text-[#9B4D3F] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <h2 className="mt-3 font-serif text-lg font-semibold leading-snug text-[#252720]">
          <Link
            to={`/blogs/${blog.id}`}
            className="line-clamp-2 break-words after:absolute after:inset-0 after:z-0 focus:outline-none"
          >
            {displayTitle}
          </Link>
        </h2>

        <p className="mt-2.5 line-clamp-3 break-words text-sm leading-relaxed text-[#5F6258]">
          {excerpt || 'No body text yet.'}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E6E1D8]/80 pt-3 text-xs text-[#5F6258]">
        <span>{formatWordCount(blog.wordCount)}</span>
        <time dateTime={iso} title={full || undefined}>
          {relative}
        </time>
      </div>
    </article>
  );
}
