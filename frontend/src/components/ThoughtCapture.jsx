import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import {
  DEFAULT_THOUGHT_CATEGORY,
  MAX_THOUGHT_CATEGORY_LENGTH,
  MAX_THOUGHT_CONTENT_LENGTH,
  normalizeCategoryDisplay,
  normalizeThoughtContent,
} from '../utils/thoughtFormatters.js';

const ThoughtCapture = forwardRef(function ThoughtCapture(
  { activeCategory, suggestions, onCreateThought },
  ref
) {
  const textareaRef = useRef(null);
  const categoryTouchedRef = useRef(false);
  const prevActiveCategoryRef = useRef(activeCategory);

  const [content, setContent] = useState('');
  const [category, setCategory] = useState(activeCategory || DEFAULT_THOUGHT_CATEGORY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useImperativeHandle(
    ref,
    () => ({
      focusTextarea() {
        textareaRef.current?.focus();
      },
    }),
    []
  );

  // Sync category to active filter only when the filter itself changes and user has not customized category.
  useEffect(() => {
    if (prevActiveCategoryRef.current !== activeCategory) {
      prevActiveCategoryRef.current = activeCategory;
      if (!categoryTouchedRef.current) {
        setCategory(activeCategory || DEFAULT_THOUGHT_CATEGORY);
      }
    }
  }, [activeCategory]);

  const normalizedContent = normalizeThoughtContent(content);
  const contentLength = normalizedContent.length;
  const isContentOverLimit = contentLength > MAX_THOUGHT_CONTENT_LENGTH;
  const isContentEmpty = contentLength === 0;

  const normalizedCategory = normalizeCategoryDisplay(category);
  const isCategoryOverLimit = normalizedCategory.length > MAX_THOUGHT_CATEGORY_LENGTH;

  const canSave = !saving && !isContentEmpty && !isContentOverLimit && !isCategoryOverLimit;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!canSave) return;

    setSaving(true);
    setError('');
    try {
      const saved = await onCreateThought({
        content: normalizedContent,
        category: normalizedCategory,
      });
      setContent('');
      setCategory(activeCategory || saved?.category || normalizedCategory);
      categoryTouchedRef.current = false;
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    } catch (err) {
      setError(err?.message || 'Unable to save thought. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () => {
    setContent('');
    setError('');
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <section
      aria-label="Capture thought"
      className="rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="thought-capture-content"
            className="block text-xs font-medium uppercase tracking-wider text-[#5F6258]"
          >
            Capture a thought
          </label>
          <textarea
            ref={textareaRef}
            id="thought-capture-content"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={handleKeyDown}
            autoFocus
            rows={3}
            placeholder="Jot down an observation, spark, or question…"
            className="mt-2 w-full resize-y rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3.5 py-2.5 text-sm leading-relaxed text-[#252720] placeholder:text-[#9A988E] focus:border-[#71816B] focus:outline-none"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#5F6258]">Press Ctrl+Enter (or Cmd+Enter) to save</span>
            <span
              className={
                isContentOverLimit
                  ? 'font-medium text-[#9B4D3F]'
                  : contentLength >= 9000
                  ? 'font-medium text-[#7B5E34]'
                  : 'text-[#5F6258]'
              }
            >
              {contentLength.toLocaleString()} / 10,000
            </span>
          </div>
          {isContentOverLimit && (
            <p role="alert" className="mt-1 text-xs font-medium text-[#9B4D3F]">
              Thought exceeds the 10,000 character limit. Trim it before saving.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <label
              htmlFor="thought-capture-category"
              className="block text-xs font-medium text-[#5F6258]"
            >
              Category
            </label>
            <input
              id="thought-capture-category"
              type="text"
              list="thought-category-suggestions"
              value={category}
              onChange={(e) => {
                categoryTouchedRef.current = true;
                setCategory(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="General"
              className="mt-1 w-full rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3 py-2 text-sm text-[#252720] placeholder:text-[#9A988E] focus:border-[#71816B] focus:outline-none"
            />
            <datalist id="thought-category-suggestions">
              {suggestions.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            {isCategoryOverLimit && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#9B4D3F]">
                Category must be 60 characters or fewer.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClear}
              disabled={saving || content.length === 0}
              className="rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3.5 py-2 text-sm font-medium text-[#5F6258] transition-colors hover:bg-[#EFECE4] hover:text-[#252720] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Clear
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="inline-flex items-center gap-2 rounded-lg bg-[#71816B] px-4 py-2 text-sm font-medium text-[#FCFBF8] transition-colors hover:bg-[#5E6D58] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving…</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Save thought</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#9B4D3F]">
            {error}
          </p>
        )}
      </form>
    </section>
  );
});

export default ThoughtCapture;
