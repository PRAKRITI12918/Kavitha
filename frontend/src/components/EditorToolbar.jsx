import { useEffect, useState } from 'react';
import { useEditorState } from '@tiptap/react';
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Undo2,
  Redo2,
  Check,
  X,
  Unlink,
} from 'lucide-react';

function validateAndNormalizeLink(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { error: 'Enter a URL starting with https://, http://, or mailto:' };
  }

  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
      return { error: 'Only http, https, and mailto links are allowed.' };
    }
    return { url: parsed.toString() };
  } catch {
    return { error: 'Please enter a valid URL.' };
  }
}

function ToolbarButton({ onClick, active = false, disabled = false, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'bg-[#71816B] text-[#FCFBF8]'
          : 'text-[#5F6258] hover:bg-[#EFECE4] hover:text-[#252720]'
      }`}
    >
      {children}
    </button>
  );
}

export default function EditorToolbar({ editor, disabled = false }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');

  useEffect(() => {
    if (disabled) {
      setLinkOpen(false);
      setLinkError('');
    }
  }, [disabled]);

  const state = useEditorState({
    editor,
    selector: (ctx) => {
      const ed = ctx.editor;
      if (!ed) {
        return {
          bold: false,
          italic: false,
          h1: false,
          h2: false,
          h3: false,
          bulletList: false,
          orderedList: false,
          blockquote: false,
          link: false,
          canUndo: false,
          canRedo: false,
          currentLinkHref: '',
        };
      }
      return {
        bold: ed.isActive('bold'),
        italic: ed.isActive('italic'),
        h1: ed.isActive('heading', { level: 1 }),
        h2: ed.isActive('heading', { level: 2 }),
        h3: ed.isActive('heading', { level: 3 }),
        bulletList: ed.isActive('bulletList'),
        orderedList: ed.isActive('orderedList'),
        blockquote: ed.isActive('blockquote'),
        link: ed.isActive('link'),
        canUndo: ed.can().undo(),
        canRedo: ed.can().redo(),
        currentLinkHref: ed.getAttributes('link')?.href || '',
      };
    },
  });

  if (!editor) {
    return null;
  }

  const openLinkPopover = () => {
    if (disabled || !editor.isEditable) return;
    setLinkUrl(state.currentLinkHref || '');
    setLinkError('');
    setLinkOpen((prev) => !prev);
  };

  const applyLink = (e) => {
    e.preventDefault();
    if (disabled || !editor.isEditable) return;
    const { url, error } = validateAndNormalizeLink(linkUrl);
    if (error) {
      setLinkError(error);
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: url, target: '_blank', rel: 'noopener noreferrer' })
      .run();
    setLinkOpen(false);
    setLinkUrl('');
    setLinkError('');
  };

  const removeLink = () => {
    if (disabled || !editor.isEditable) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkOpen(false);
    setLinkUrl('');
    setLinkError('');
  };

  return (
    <div className="border-b border-[#E6E1D8] bg-[#FCFBF8] px-3 py-2">
      <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Formatting toolbar">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={state.bold}
          disabled={disabled}
          label="Bold"
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={state.italic}
          disabled={disabled}
          label="Italic"
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-[#E6E1D8]" aria-hidden="true" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          active={state.h1}
          disabled={disabled}
          label="Heading 1"
        >
          <Heading1 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          active={state.h2}
          disabled={disabled}
          label="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          active={state.h3}
          disabled={disabled}
          label="Heading 3"
        >
          <Heading3 className="h-4 w-4" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-[#E6E1D8]" aria-hidden="true" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          active={state.bulletList}
          disabled={disabled}
          label="Bullet list"
        >
          <List className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          active={state.orderedList}
          disabled={disabled}
          label="Numbered list"
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          active={state.blockquote}
          disabled={disabled}
          label="Blockquote"
        >
          <Quote className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={openLinkPopover}
          active={state.link || linkOpen}
          disabled={disabled}
          label="Insert or edit link"
        >
          <LinkIcon className="h-4 w-4" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-[#E6E1D8]" aria-hidden="true" />

        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={disabled || !state.canUndo}
          aria-label="Undo"
          title="Undo"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sm text-[#5F6258] transition-colors hover:bg-[#EFECE4] hover:text-[#252720] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Undo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={disabled || !state.canRedo}
          aria-label="Redo"
          title="Redo"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sm text-[#5F6258] transition-colors hover:bg-[#EFECE4] hover:text-[#252720] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Redo2 className="h-4 w-4" />
        </button>
      </div>

      {linkOpen && (
        <form onSubmit={applyLink} className="mt-2 border-t border-[#E6E1D8] pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                if (linkError) setLinkError('');
              }}
              placeholder="https://example.com or mailto:name@example.com"
              aria-label="Link URL"
              autoFocus
              className="min-w-0 flex-1 rounded-md border border-[#E6E1D8] bg-[#F7F5F0] px-2.5 py-1.5 text-xs text-[#252720] placeholder:text-[#9A988E]"
            />
            <button
              type="submit"
              aria-label="Apply link"
              className="inline-flex items-center gap-1 rounded-md bg-[#71816B] px-2.5 py-1.5 text-xs font-medium text-[#FCFBF8] hover:bg-[#5E6D58]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Apply</span>
            </button>
            {state.link && (
              <button
                type="button"
                onClick={removeLink}
                aria-label="Remove link"
                className="inline-flex items-center gap-1 rounded-md border border-[#E6E1D8] bg-[#F7F5F0] px-2.5 py-1.5 text-xs font-medium text-[#5F6258] hover:bg-[#EFECE4] hover:text-[#252720]"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>Unlink</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLinkOpen(false);
                setLinkError('');
              }}
              aria-label="Cancel link editing"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#5F6258] hover:bg-[#EFECE4] hover:text-[#252720]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {linkError && <p className="mt-1.5 text-xs text-[#9B4D3F]">{linkError}</p>}
        </form>
      )}
    </div>
  );
}
