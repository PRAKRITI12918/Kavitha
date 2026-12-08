import { AlertTriangle, Check, Loader2, RefreshCw } from 'lucide-react';

export default function AutosaveIndicator({ status, error, onRetry }) {
  if (status === 'idle') {
    return <span className="text-xs text-[#5F6258]">Ready</span>;
  }

  if (status === 'unsaved') {
    return <span className="text-xs text-[#5F6258]">Unsaved changes</span>;
  }

  if (status === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[#5F6258]" role="status">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#71816B]" />
        <span>Saving…</span>
      </span>
    );
  }

  if (status === 'saved') {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[#55664F]" role="status">
        <Check className="h-3.5 w-3.5" />
        <span>Saved</span>
      </span>
    );
  }

  if (status === 'conflict') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#9B4D3F]" role="status">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Conflict</span>
      </span>
    );
  }

  if (status === 'deleted') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#9B4D3F]" role="status">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Blog deleted — changes not saved</span>
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2" role="status">
      <span className="text-xs font-medium text-[#9B4D3F]" title={error || 'Save failed'}>
        Save failed{error ? `: ${error}` : ''}
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-md border border-[#D8B4AC] bg-[#FDF7F5] px-2 py-0.5 text-xs font-medium text-[#9B4D3F] hover:bg-[#F9EAE6]"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
