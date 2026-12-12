import {AlertTriangle, CheckCircle2, Info, Loader2} from 'lucide-react';
import type {SyncStatus} from '../types/catalog';

interface StatusStripProps {
  status: SyncStatus;
  catalogueVersion?: string;
}

export function StatusStrip({status, catalogueVersion}: StatusStripProps) {
  if (status.kind === 'idle') return null;

  const isFallback = status.kind === 'fallback_cached';
  const isError = status.kind === 'error_no_cache';
  const isUpdated = status.kind === 'updated';
  const isChecking = status.kind === 'checking';

  const containerStyle = isFallback
    ? 'bg-amber-50 border-amber-200 text-amber-950'
    : isError
    ? 'bg-red-50 border-red-200 text-red-950'
    : isUpdated
    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
    : 'bg-stone-100 border-stone-200 text-zinc-800';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`border-b text-xs sm:text-sm transition-colors ${containerStyle}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {isChecking && <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />}
          {isFallback && <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />}
          {isError && <AlertTriangle className="w-4 h-4 shrink-0 text-red-700" aria-hidden="true" />}
          {isUpdated && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />}
          {status.kind === 'up_to_date' && (
            <Info className="w-4 h-4 shrink-0 text-zinc-600" aria-hidden="true" />
          )}

          <p className="font-medium truncate">
            <span>{status.headlineGu}</span>
            {status.detailGu && (
              <>
                <span aria-hidden="true" className="mx-2 opacity-50">
                  ·
                </span>
                <span className="font-normal opacity-90">{status.detailGu}</span>
              </>
            )}
          </p>
        </div>

        {catalogueVersion && (
          <div className="font-mono-tabular text-xs opacity-75 whitespace-nowrap shrink-0">
            v{catalogueVersion}
          </div>
        )}
      </div>
    </div>
  );
}
