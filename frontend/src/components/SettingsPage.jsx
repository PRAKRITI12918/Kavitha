import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useOutletContext } from 'react-router';
import { RefreshCw, X } from 'lucide-react';
import { apiClient } from '../api/client.js';
import { formatRelativeDate } from '../utils/blogFormatters.js';
import Header from './Header.jsx';
import ErrorState from './ErrorState.jsx';
import ConfirmationDialog from './ConfirmationDialog.jsx';

const MAX_INSTRUCTIONS_LENGTH = 1000;

function mapServerData(data) {
  return {
    values: {
      defaultTone: data?.defaultTone ?? '',
      writingStyle: data?.writingStyle ?? '',
      customInstructions: data?.customInstructions ?? '',
    },
    updatedAt: data?.updatedAt ?? null,
    toneOptions: Array.isArray(data?.toneOptions) ? data.toneOptions : [],
    styleOptions: Array.isArray(data?.styleOptions) ? data.styleOptions : [],
  };
}

function SettingsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading writing preferences"
      className="space-y-6 rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5 sm:p-7"
    >
      <span className="sr-only">Loading writing preferences…</span>
      {Array.from({ length: 3 }).map((_, idx) => (
        <div key={idx} className="animate-pulse space-y-2">
          <div className="h-4 w-32 rounded bg-[#EFECE4]" />
          <div className={`${idx === 2 ? 'h-28' : 'h-10'} w-full rounded-lg bg-[#EFECE4]/80`} />
        </div>
      ))}
      <div className="flex animate-pulse gap-3 border-t border-[#E6E1D8]/70 pt-5">
        <div className="h-9 w-28 rounded-lg bg-[#EFECE4]" />
        <div className="h-9 w-32 rounded-lg bg-[#EFECE4]/80" />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { openMobileNav } = useOutletContext() || {};

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [toneOptions, setToneOptions] = useState([]);
  const [styleOptions, setStyleOptions] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);

  const [baseline, setBaseline] = useState(null);
  const [draft, setDraft] = useState({
    defaultTone: '',
    writingStyle: '',
    customInstructions: '',
  });

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const requestCounterRef = useRef(0);
  const abortControllerRef = useRef(null);

  const fetchPreferences = useCallback(async () => {
    const requestId = ++requestCounterRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setLoadError(null);

    try {
      const data = await apiClient.getPreferences(controller.signal);
      if (controller.signal.aborted || requestId !== requestCounterRef.current) {
        return;
      }
      const mapped = mapServerData(data);
      setToneOptions(mapped.toneOptions);
      setStyleOptions(mapped.styleOptions);
      setUpdatedAt(mapped.updatedAt);
      setBaseline(mapped.values);
      setDraft(mapped.values);
      setSaveError(null);
      setLoading(false);
    } catch (err) {
      if (
        err?.name === 'AbortError' ||
        controller.signal.aborted ||
        requestId !== requestCounterRef.current
      ) {
        return;
      }
      setLoading(false);
      setLoadError(err?.message || 'Unable to load writing preferences.');
    }
  }, []);

  useEffect(() => {
    void fetchPreferences();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchPreferences]);

  const strippedInstructions = draft.customInstructions.trim();
  const instructionsCount = strippedInstructions.length;

  const instructionsError = useMemo(() => {
    if (!baseline) return '';
    if (instructionsCount > MAX_INSTRUCTIONS_LENGTH) {
      return `Custom instructions must be at most ${MAX_INSTRUCTIONS_LENGTH} characters.`;
    }
    return '';
  }, [baseline, instructionsCount]);

  const isDirty = useMemo(() => {
    if (!baseline) return false;
    return (
      draft.defaultTone !== baseline.defaultTone ||
      draft.writingStyle !== baseline.writingStyle ||
      strippedInstructions !== baseline.customInstructions.trim()
    );
  }, [baseline, draft.defaultTone, draft.writingStyle, strippedInstructions]);

  const hasRawEdits = useMemo(() => {
    if (!baseline) return false;
    return (
      draft.defaultTone !== baseline.defaultTone ||
      draft.writingStyle !== baseline.writingStyle ||
      draft.customInstructions !== baseline.customInstructions
    );
  }, [baseline, draft]);

  const isValid = Boolean(
    baseline &&
      draft.defaultTone &&
      draft.writingStyle &&
      !instructionsError
  );

  const shouldProtectLeave = isDirty || saving;
  const dirtyRef = useRef(false);
  dirtyRef.current = shouldProtectLeave;

  const blocker = useBlocker(
    useCallback(({ currentLocation, nextLocation }) => {
      if (currentLocation.pathname === nextLocation.pathname) {
        return false;
      }
      return dirtyRef.current;
    }, [])
  );

  useEffect(() => {
    if (blocker.state === 'blocked' && !shouldProtectLeave) {
      blocker.reset();
    }
  }, [blocker, shouldProtectLeave]);

  useEffect(() => {
    if (!shouldProtectLeave) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [shouldProtectLeave]);

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (statusMessage) setStatusMessage('');
    if (saveError) setSaveError(null);
    if (liveAnnouncement) setLiveAnnouncement('');
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!isDirty || !isValid || saving) {
      return;
    }

    setSaving(true);
    setSaveError(null);
    setStatusMessage('');
    if (liveAnnouncement) setLiveAnnouncement('');

    try {
      const saved = await apiClient.updatePreferences({
        defaultTone: draft.defaultTone,
        writingStyle: draft.writingStyle,
        customInstructions: draft.customInstructions,
      });

      const mapped = mapServerData(saved);
      setToneOptions(mapped.toneOptions);
      setStyleOptions(mapped.styleOptions);
      setUpdatedAt(mapped.updatedAt);
      setBaseline(mapped.values);
      setDraft(mapped.values);
      setStatusMessage('Writing preferences saved.');
      setLiveAnnouncement('Writing preferences saved.');
    } catch (err) {
      const message = err?.message || 'Unable to save writing preferences.';
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!baseline || saving || !hasRawEdits) return;
    setDraft(baseline);
    setSaveError(null);
    setStatusMessage('');
    setLiveAnnouncement('Unsaved changes discarded.');
  };

  const formattedUpdatedAt = useMemo(() => {
    if (!updatedAt) return null;
    const formatted = formatRelativeDate(updatedAt);
    return formatted.iso ? formatted : null;
  }, [updatedAt]);

  return (
    <div className="flex-1">
      <Header
        title="Settings"
        subtitle="Default writing preferences"
        onMenuClick={openMobileNav}
      />

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
        <div className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </div>

        {loading ? (
          <SettingsSkeleton />
        ) : loadError ? (
          <ErrorState
            title="Could not load settings"
            message={loadError}
            onRetry={fetchPreferences}
          />
        ) : (
          <form
            onSubmit={handleSave}
            noValidate
            className="space-y-6 rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E1D8]/80 pb-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#252720]">
                  Writing Preferences
                </h2>
                <p className="mt-1 text-sm text-[#5F6258]">
                  Set your default tone, style, and custom instructions for future drafts.
                </p>
              </div>
              {formattedUpdatedAt && (
                <p className="text-xs text-[#5F6258]">
                  Last updated{' '}
                  <time dateTime={formattedUpdatedAt.iso} title={formattedUpdatedAt.full}>
                    {formattedUpdatedAt.relative}
                  </time>
                </p>
              )}
            </div>

            {saveError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8B4AC] bg-[#FDF7F5] px-4 py-3 text-sm text-[#9B4D3F]"
              >
                <span>{saveError}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving || !isDirty || !isValid}
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D8B4AC] bg-[#FCFBF8] px-2.5 py-1 text-xs font-medium text-[#9B4D3F] hover:bg-[#F9EAE6] disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSaveError(null)}
                    aria-label="Dismiss error"
                    className="rounded-md p-1 text-current opacity-70 hover:opacity-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {statusMessage && !saveError && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E1D8] bg-[#F7F5F0] px-4 py-3 text-sm text-[#252720]">
                <span>{statusMessage}</span>
                <button
                  type="button"
                  onClick={() => setStatusMessage('')}
                  aria-label="Dismiss status message"
                  className="rounded-md p-1 text-[#5F6258] hover:text-[#252720]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pref-default-tone"
                  className="block text-sm font-medium text-[#252720]"
                >
                  Default tone
                </label>
                <select
                  id="pref-default-tone"
                  value={draft.defaultTone}
                  onChange={handleFieldChange('defaultTone')}
                  disabled={saving}
                  className="mt-1.5 w-full rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3 py-2 text-sm text-[#252720] transition-colors focus:border-[#71816B] disabled:opacity-60"
                >
                  {toneOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pref-writing-style"
                  className="block text-sm font-medium text-[#252720]"
                >
                  Writing style
                </label>
                <select
                  id="pref-writing-style"
                  value={draft.writingStyle}
                  onChange={handleFieldChange('writingStyle')}
                  disabled={saving}
                  className="mt-1.5 w-full rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-3 py-2 text-sm text-[#252720] transition-colors focus:border-[#71816B] disabled:opacity-60"
                >
                  {styleOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                  htmlFor="pref-custom-instructions"
                  className="block text-sm font-medium text-[#252720]"
                >
                  Custom instructions
                </label>
                <span
                  data-testid="instructions-counter"
                  className={`text-xs tabular-nums ${
                    instructionsCount > MAX_INSTRUCTIONS_LENGTH
                      ? 'font-medium text-[#9B4D3F]'
                      : 'text-[#5F6258]'
                  }`}
                >
                  {instructionsCount} / {MAX_INSTRUCTIONS_LENGTH}
                </span>
              </div>
              <textarea
                id="pref-custom-instructions"
                rows={5}
                value={draft.customInstructions}
                onChange={handleFieldChange('customInstructions')}
                disabled={saving}
                aria-invalid={Boolean(instructionsError)}
                aria-describedby={instructionsError ? 'pref-instructions-error' : undefined}
                placeholder="Optional plain-text guidance (e.g., prefer concrete examples, avoid jargon)."
                className={`mt-1.5 w-full rounded-lg border bg-[#F7F5F0] px-3 py-2.5 text-sm leading-relaxed text-[#252720] placeholder:text-[#9A988E] transition-colors focus:border-[#71816B] disabled:opacity-60 ${
                  instructionsError ? 'border-[#9B4D3F]' : 'border-[#E6E1D8]'
                }`}
              />
              {instructionsError && (
                <p
                  id="pref-instructions-error"
                  role="alert"
                  className="mt-1.5 text-xs text-[#9B4D3F]"
                >
                  {instructionsError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-[#E6E1D8]/80 pt-5">
              <button
                type="submit"
                disabled={!isDirty || !isValid || saving}
                className="inline-flex items-center justify-center rounded-lg bg-[#71816B] px-4 py-2 text-sm font-medium text-[#FCFBF8] transition-colors hover:bg-[#5E6D58] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={handleDiscard}
                disabled={saving || !hasRawEdits}
                className="inline-flex items-center justify-center rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-4 py-2 text-sm font-medium text-[#252720] transition-colors hover:bg-[#EFECE4] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Discard changes
              </button>
            </div>
          </form>
        )}
      </main>

      <ConfirmationDialog
        open={blocker.state === 'blocked'}
        title="Leave with unsaved changes?"
        message={
          saving
            ? 'Your preferences are still being saved. Please wait for the save to finish before leaving this page.'
            : 'Your preference edits have not been saved yet. If you leave now, those changes will be lost.'
        }
        confirmLabel="Leave page"
        cancelLabel="Stay and keep editing"
        destructive
        confirmDisabled={saving}
        onConfirm={() => {
          if (!saving) blocker.proceed();
        }}
        onCancel={() => blocker.reset()}
      />
    </div>
  );
}
