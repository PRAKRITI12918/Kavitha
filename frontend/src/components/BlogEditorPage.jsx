import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router';
import { apiClient, ApiError } from '../api/client.js';
import { useAutosave } from '../autosave/useAutosave.js';
import Header from './Header.jsx';
import LoadingState from './LoadingState.jsx';
import ErrorState from './ErrorState.jsx';
import AutosaveIndicator from './AutosaveIndicator.jsx';
import TiptapEditor, { EMPTY_TIPTAP_DOC } from './TiptapEditor.jsx';

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export default function BlogEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openMobileNav } = useOutletContext();

  const isNewRoute = id === 'new';
  const activeBlogIdRef = useRef(isNewRoute ? null : id);
  const editorRef = useRef(null);

  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('DRAFT');
  const [contentJson, setContentJson] = useState(EMPTY_TIPTAP_DOC);
  const [loading, setLoading] = useState(!isNewRoute);
  const [loadError, setLoadError] = useState(null);

  const latestTitleRef = useRef('');
  const latestStatusRef = useRef('DRAFT');
  const latestContentRef = useRef(EMPTY_TIPTAP_DOC);

  const handleCreated = useCallback(
    (saved) => {
      activeBlogIdRef.current = saved.id;
      navigate(`/blogs/${saved.id}`, { replace: true });
    },
    [navigate]
  );

  const {
    autosaveState,
    resetNew,
    initializeExisting,
    recordEdit,
    retry,
  } = useAutosave({
    onCreated: handleCreated,
  });

  useEffect(() => {
    if (id === 'new') {
      activeBlogIdRef.current = null;
      latestTitleRef.current = '';
      latestStatusRef.current = 'DRAFT';
      latestContentRef.current = EMPTY_TIPTAP_DOC;
      setTitle('');
      setStatus('DRAFT');
      setContentJson(EMPTY_TIPTAP_DOC);
      setLoading(false);
      setLoadError(null);
      resetNew();
      editorRef.current?.setContentSilently(EMPTY_TIPTAP_DOC);
      return;
    }

    if (activeBlogIdRef.current === id && !loading) {
      return;
    }

    const controller = new AbortController();
    activeBlogIdRef.current = id;
    setLoading(true);
    setLoadError(null);

    apiClient
      .getBlog(id, controller.signal)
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
        setTimeout(() => {
          editorRef.current?.setContentSilently(nextDoc);
        }, 0);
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
  }, [id, initializeExisting, resetNew]);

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

  return (
    <div className="flex-1">
      <Header
        title={isNewRoute && !autosaveState.blogId ? 'New Blog' : title.trim() || 'Untitled'}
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
    </div>
  );
}
