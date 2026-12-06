import { useRef, useState } from 'react';
import { Check, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { formatRelativeDate } from '../utils/blogFormatters.js';
import {
  isThoughtEdited,
  MAX_THOUGHT_CATEGORY_LENGTH,
  MAX_THOUGHT_CONTENT_LENGTH,
  normalizeCategoryDisplay,
  normalizeThoughtContent,
  summarizeThoughtForDialog,
} from '../utils/thoughtFormatters.js';

export default function ThoughtCard({
  thought,
  suggestions,
  deleting = false,
  onSaveEdit,
  onRequestDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(thought.content || '');
  const [editCategory, setEditCategory] = useState(thought.category || 'General');
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const editButtonRef = useRef(null);

  const { relative, full, iso } = formatRelativeDate(thought.createdAt);
  const edited = isThoughtEdited(thought.createdAt, thought.updatedAt);
  const shortLabel = summarizeThoughtForDialog(thought.content, 32);

  const beginEdit = () => {
    setEditContent(thought.content || '');
    setEditCategory(thought.category || 'General');
    setEditError('');
    setEditing(true);
  };

  const cancelEdit = () => {
    if (saving) return;
    setEditing(false);
    setEditError('');
    requestAnimationFrame(() => {
      editButtonRef.current?.focus();
    });
  };

  const normalizedContent = normalizeThoughtContent(editContent);
  const contentLength = normalizedContent.length;
  const isContentOverLimit = contentLength > MAX_THOUGHT_CONTENT_LENGTH;
  const isContentEmpty = contentLength === 0;

  const normalizedCategory = normalizeCategoryDisplay(editCategory);
  const isCategoryOverLimit = normalizedCategory.length > MAX_THOUGHT_CATEGORY_LENGTH;

  const canSave = !saving && !isContentEmpty && !isContentOverLimit && !isCategoryOverLimit;

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!canSave) return;

    setSaving(true);
    setEditError('');
    try {
      await onSaveEdit(thought.id, {
        content: normalizedContent,
        category: normalizedCategory,
      });
      setEditing(false);
    } catch (err) {
      setEditError(err?.message || 'Unable to update thought. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleSave();
    }
  };

  if (editing) {
    return (
      <article className="rounded-xl border border-[#71816B] bg-[#FCFBF8] p-5">
        <form onSubmit={handleSave} onKeyDown={handleEditKeyDown} className="space-y-3.5">
          <div>
            <label
              htmlFor={`edit-thought-content-${thought.id}`}
              className="block text-xs font-medium text-[#5F6258]"
            >
              Edit thought
            </label>
            <textarea
              id={`edit-thought-content-${thought.id}`}
              value={editContent}
              onChange={(e) => {
                setEditContent(e.target.value);
                if (editError) setEditError('');
              }}
              rows={3}
              autoFocus
              className="mt-1.5 w-full resize-y rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3 py-2 text-sm leading-relaxed text-[#252720] focus:border-[#71816B] focus:outline-none"
            />
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="text-[#5F6258]">Esc to cancel · Ctrl+Enter to save</span>
              <span className={isContentOverLimit ? 'font-medium text-[#9B4D3F]' : 'text-[#5F6258]'}>
                {contentLength.toLocaleString()} / 10,000
              </span>
            </div>
            {isContentOverLimit && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#9B4D3F]">
                Thought exceeds the 10,000 character limit.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1 sm:max-w-xs">
              <label
                htmlFor={`edit-thought-category-${thought.id}`}
                className="block text-xs font-medium text-[#5F6258]"
              >
                Category
              </label>
              <input
                id={`edit-thought-category-${thought.id}`}
                type="text"
                list="thought-category-suggestions"
                value={editCategory}
                onChange={(e) => {
                  setEditCategory(e.target.value);
                  if (editError) setEditError('');
                }}
                placeholder="General"
                className="mt-1 w-full rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3 py-1.5 text-sm text-[#252720] focus:border-[#71816B] focus:outline-none"
              />
              {isCategoryOverLimit && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#9B4D3F]">
                  Category must be 60 characters or fewer.
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={cancelEdit}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3 py-1.5 text-xs font-medium text-[#5F6258] hover:bg-[#EFECE4] hover:text-[#252720] disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                disabled={!canSave}
                className="inline-flex items-center gap-1 rounded-lg bg-[#71816B] px-3 py-1.5 text-xs font-medium text-[#FCFBF8] hover:bg-[#5E6D58] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {editError && (
            <p role="alert" className="text-xs font-medium text-[#9B4D3F]">
              {editError}
            </p>
          )}
        </form>
      </article>
    );
  }

  return (
    <article className="rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5 transition-colors hover:border-[#71816B]/50">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-[#E6E1D8] bg-[#EFECE4] px-2.5 py-0.5 text-xs font-medium text-[#4E5148]">
            {thought.category}
          </span>
          <time
            dateTime={iso}
            title={full || undefined}
            className="text-xs text-[#5F6258]"
          >
            {relative}
          </time>
          {edited && <span className="text-xs italic text-[#5F6258]">Edited</span>}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            ref={editButtonRef}
            type="button"
            disabled={deleting}
            onClick={beginEdit}
            aria-label={`Edit thought ${shortLabel}`}
            title="Edit thought"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5F6258] transition-colors hover:bg-[#EFECE4] hover:text-[#252720] disabled:opacity-40"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={deleting}
            onClick={() => onRequestDelete(thought)}
            aria-label={`Delete thought ${shortLabel}`}
            title="Delete thought"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5F6258] transition-colors hover:bg-[#FDF7F5] hover:text-[#9B4D3F] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#252720]">
        {thought.content}
      </p>
    </article>
  );
}
