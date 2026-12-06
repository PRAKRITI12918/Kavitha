import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker, useLocation, useNavigate, useOutletContext, useParams } from 'react-router';
import { apiClient, ApiError } from '../api/client.js';
import { useAutosave } from '../autosave/useAutosave.js';
import Header from './Header.jsx';
import LoadingState from './LoadingState.jsx';
import ErrorState from './ErrorState.jsx';
import AutosaveIndicator from './AutosaveIndicator.jsx';
import ConflictBanner from './ConflictBanner.jsx';
import ConfirmationDialog from './ConfirmationDialog.jsx';
import TiptapEditor, { EMPTY_TIPTAP_DOC } from './TiptapEditor.jsx';

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export default function BlogEditorPage() {
  const { id } = useParams();
  const location = useLocation();
  const editorSessionKey =
    location.state?.editorSessionKey ?? (id === 'new' ? `new:${location.key}` : `blog:${id}`);

  return <BlogEditorSession key={editorSessionKey} routeId={id} sessionKey={editorSessionKey} />;
}

function BlogEditorSession({ routeId, sessionKey }) {
  const navigate = useNavigate();
  const { openMobileNav } = useOutletContext();

  const initialRouteIdRef = useRef(routeId);
  const isNewSession = initialRouteIdRef.current === 'new';
  const activeBlogIdRef = useRef(isNewSession ? null : initialRouteIdRef.current);
  const editorRef = useRef(null);

  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('DRAFT');
  const [contentJson, setContentJson] = useState(EMPTY_TIPTAP_DOC);
  const [loading, setLoading] = useState(!isNewSession);
  const [loadError, setLoadError] = useState(null);

  const [confirmLoadLatestOpen, setConfirmLoadLatestOpen] = useState(false);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [conflictLoadError, setConflictLoadError] = useState('');
  const [isFlushingNavigation, setIsFlushingNavigation] = useState(false);

  const latestTitleRef = useRef('');
  const latestStatusRef = useRef('DRAFT');
  const latestContentRef = useRef(EMPTY_TIPTAP_DOC);

  const handleCreated = useCallback(
    (saved) => {
      activeBlogIdRef.current = saved.id;
      navigate(`/blogs/${saved.id}`, {
        replace: true,
        state: { editorSessionKey: sessionKey },
      });
    },
    [navigate, sessionKey]
  );

  const {
    autosaveState,
    resetNew,
    initializeExisting,
    resolveConflictWithRemote,
    recordEdit,
    flush,
    retry,
    hasUnsavedChanges,
  } = useAutosave({
    onCreated: handleCreated,
  });

  const isDirty =
    autosaveState.editorRevision > autosaveState.lastSavedRevision ||
    autosaveState.status === 'unsaved' ||
    autosaveState.status === 'saving' ||
    autosaveState.status === 'failed' ||
    autosaveState.status === 'conflict';

  const dirtyRef = useRef(false);
  dirtyRef.current = hasUnsavedChanges();

  const statusRef = useRef(autosaveState.status);
  statusRef.current = autosaveState.status;

  // Block in-app navigation when unsaved changes exist, except the replace transition /blogs/new -> /blogs/{createdId}.
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) => {
        if (currentLocation.pathname === nextLocation.pathname) {
          return false;
        }
        if (nextLocation.state?.editorSessionKey === sessionKey) {
          return false;
        }
        if (
          currentLocation.pathname === '/blogs/new' &&
          activeBlogIdRef.current &&
          nextLocation.pathname === `/blogs/${activeBlogIdRef.current}`
        ) {
          return false;
        }
        return dirtyRef.current;
      },
      [sessionKey]
    )
  );

  const blockerRef = useRef(blocker);
  blockerRef.current = blocker;

  // Flush pending save before showing leave warning when blocked.
  useEffect(() => {
    if (blocker.state !== 'blocked') {
      setIsFlushingNavigation(false);
      return;
    }

    if (statusRef.current === 'failed' || statusRef.current === 'conflict') {
      setIsFlushingNavigation(false);
      return;
    }

    let cancelled = false;
    setIsFlushingNavigation(true);

    flush().then((savedOk) => {
      if (cancelled) return;
      setIsFlushingNavigation(false);
      if (savedOk && !hasUnsavedChanges()) {
        blockerRef.current.proceed();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [blocker.state, flush, hasUnsavedChanges]);

  // Attach beforeunload only while dirty.
  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Best-effort flush when tab becomes hidden.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasUnsavedChanges()) {
        void flush();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [flush, hasUnsavedChanges]);

  // Initialize session once per mounted editorSessionKey.
  useEffect(() => {
    const initialId = initialRouteIdRef.current;
    if (initialId === 'new') {
      resetNew();
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);

    apiClient
      .getBlog(initialId, controller.signal)
      .then((blog) => {
        if (controller.signal.aborted) return;
        const nextTitle = blog.title || '';
        const nextStatus = blog.status || 'DRAFT';
        const nextDoc = blog.contentJson || EMPTY_TIPTAP_DOC;

        latestTitleRef.current = nextTitle;
        latestStatusRef.current = nextStatus;
        latestContentRef.current = nextDoc;

        setTitle(nextTitle);
        setStatus(nextStatus);
        setContentJson(nextDoc);
        initializeExisting({
          blogId: blog.id,
          serverVersion: blog.version,
          snapshot: { title: nextTitle, contentJson: nextDoc, status: nextStatus },
        });
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return;
        }
        setLoading(false);
        if (err instanceof ApiError && err.isNotFound) {
          setLoadError({
            title: 'Blog not found',
            message: 'This blog does not exist or may have been deleted.',
          });
        } else {
          setLoadError({
            title: 'Unable to load blog',
            message: err?.message || 'Could not retrieve this document.',
          });
        }
      });

    return () => controller.abort();
  }, [initializeExisting, resetNew]);

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    latestTitleRef.current = nextTitle;
    setTitle(nextTitle);
    recordEdit({
      title: nextTitle,
      contentJson: latestContentRef.current,
      status: latestStatusRef.current,
    });
  };

  const handleStatusChange = (e) => {
    const nextStatus = e.target.value;
    latestStatusRef.current = nextStatus;
    setStatus(nextStatus);
    recordEdit(
      {
        title: latestTitleRef.current,
        contentJson: latestContentRef.current,
        status: nextStatus,
      },
      { immediate: true }
    );
  };

  const handleEditorChange = useCallback(
    (nextJson) => {
      latestContentRef.current = nextJson;
      setContentJson(nextJson);
      recordEdit({
        title: latestTitleRef.current,
        contentJson: nextJson,
        status: latestStatusRef.current,
      });
    },
    [recordEdit]
  );

  const handleCopyMyText = useCallback(async () => {
    const plain = editorRef.current?.getText() || '';
    const combined = [latestTitleRef.current.trim(), plain].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(combined);
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleConfirmLoadLatest = async () => {
    const targetId = autosaveState.blogId || (routeId !== 'new' ? routeId : null);
    if (!targetId) return;

    setLoadingRemote(true);
    setConflictLoadError('');
    try {
      const remote = await apiClient.getBlog(targetId);
      const nextTitle = remote.title || '';
      const nextStatus = remote.status || 'DRAFT';
      const nextDoc = remote.contentJson || EMPTY_TIPTAP_DOC;

      latestTitleRef.current = nextTitle;
      latestStatusRef.current = nextStatus;
      latestContentRef.current = nextDoc;

      setTitle(nextTitle);
      setStatus(nextStatus);
      setContentJson(nextDoc);
      editorRef.current?.setContentSilently(nextDoc);

      resolveConflictWithRemote({
        blogId: remote.id,
        serverVersion: remote.version,
        snapshot: { title: nextTitle, contentJson: nextDoc, status: nextStatus },
      });
      setConfirmLoadLatestOpen(false);
    } catch (err) {
      setConflictLoadError(err?.message || 'Failed to load the latest version.');
    } finally {
      setLoadingRemote(false);
    }
  };

  const showLeaveDialog = blocker.state === 'blocked' && !isFlushingNavigation;

  return (
    <div className="flex-1">
      <Header
        title={isNewSession && !autosaveState.blogId ? 'New Blog' : title.trim() || 'Untitled'}
        subtitle="Editorial studio"
        onMenuClick={openMobileNav}
        actions={
          <div className="flex items-center gap-3">
            {!loading && !loadError && (
              <AutosaveIndicator
                status={autosaveState.status}
                error={autosaveState.error}
                onRetry={retry}
              />
            )}
            <label htmlFor="blog-status" className="sr-only">
              Blog status
            </label>
            <select
              id="blog-status"
              value={status}
              onChange={handleStatusChange}
              disabled={loading || Boolean(loadError)}
              className="rounded-lg border border-[#E6E1D8] bg-[#FCFBF8] px-3 py-1.5 text-sm font-medium text-[#252720] transition-colors hover:border-[#71816B] disabled:opacity-50"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <main className="mx-auto max-w-[74ch] px-5 py-8 sm:px-8">
        {loading ? (
          <LoadingState label="Opening your document…" />
        ) : loadError ? (
          <ErrorState
            title={loadError.title}
            message={loadError.message}
            onRetry={() => navigate('/blogs')}
          />
        ) : (
          <div className="space-y-5">
            {autosaveState.status === 'conflict' && (
              <div className="space-y-2">
                <ConflictBanner
                  currentVersion={autosaveState.conflictDetails?.currentVersion}
                  loadingRemote={loadingRemote}
                  onRequestLoadLatest={() => setConfirmLoadLatestOpen(true)}
                  onCopyMyText={handleCopyMyText}
                />
                {conflictLoadError && (
                  <p className="text-xs text-[#9B4D3F]">{conflictLoadError}</p>
                )}
              </div>
            )}

            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              maxLength={200}
              placeholder="Untitled"
              aria-label="Blog title"
              className="w-full border-0 bg-transparent font-serif text-3xl font-semibold tracking-tight text-[#252720] placeholder:text-[#9A988E] focus:outline-none sm:text-4xl"
            />
            <TiptapEditor
              ref={editorRef}
              initialContent={contentJson}
              onUserChange={handleEditorChange}
            />
          </div>
        )}
      </main>

      <ConfirmationDialog
        open={confirmLoadLatestOpen}
        title="Load latest saved version?"
        message="This will replace your current title, status, and editor text with the newer version from the server. Any unsaved local edits will be lost."
        confirmLabel="Load latest version"
        cancelLabel="Keep my text"
        destructive
        busy={loadingRemote}
        onConfirm={handleConfirmLoadLatest}
        onCancel={() => setConfirmLoadLatestOpen(false)}
      />

      <ConfirmationDialog
        open={showLeaveDialog}
        title="Leave with unsaved changes?"
        message="Your latest edits have not been saved yet. If you leave now, those unsaved changes may be lost."
        confirmLabel="Leave page"
        cancelLabel="Stay and keep editing"
        destructive
        onConfirm={() => blocker.proceed()}
        onCancel={() => blocker.reset()}
      />
    </div>
  );
}
