import React from 'react';
import { ExportProgress as ProgressType } from '../hooks/useFFmpegExport';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

interface ExportProgressProps {
  progress: ProgressType;
  overlayNames: string[];
  onCancel: () => void;
  onClose: () => void;
}

// Convert overlay image name to output video name
function toVideoName(overlayName: string): string {
  return `variation_${overlayName.replace(/\.[^/.]+$/, '')}.mp4`;
}

const ExportProgress: React.FC<ExportProgressProps> = ({
  progress,
  overlayNames,
  onCancel,
  onClose,
}) => {
  if (!progress.isExporting && !progress.isLoading && progress.overallPercent < 100 && !progress.error) {
    return null;
  }

  const isComplete = progress.overallPercent >= 100 && !progress.error;
  const hasError = !!progress.error;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-6">
          {hasError ? (
            <XCircle size={48} className="mx-auto text-red-500 mb-4" />
          ) : isComplete ? (
            <CheckCircle size={48} className="mx-auto text-green-500 mb-4" />
          ) : (
            <Loader2 size={48} className="mx-auto text-indigo-500 animate-spin mb-4" />
          )}

          <h3 className="text-xl font-bold">
            {hasError
              ? 'Export Failed'
              : isComplete
              ? 'Export Complete'
              : 'Generating Variations'}
          </h3>
          <p className="text-slate-400 text-sm mt-2">{progress.stage}</p>
          {hasError && (
            <p className="text-red-400 text-xs mt-2">{progress.error}</p>
          )}
        </div>

        <div className="mb-6">
          <div className="flex justify-between text-xs text-slate-500 mb-2">
            <span>Overall Progress</span>
            <span>{Math.round(progress.overallPercent)}%</span>
          </div>
          <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${progress.overallPercent}%` }}
            />
          </div>
        </div>

        {progress.isExporting && (
          <div className="mb-6">
            <div className="flex justify-between text-xs text-slate-500 mb-2">
              <span className="truncate mr-2">Current: {toVideoName(overlayNames[progress.currentIndex]) || 'Processing...'}</span>
              <span>{Math.round(progress.currentPercent)}%</span>
            </div>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-400 transition-all duration-150"
                style={{ width: `${progress.currentPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="max-h-48 overflow-y-auto mb-6 no-scrollbar">
          {overlayNames.map((name, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-3 py-2 px-3 rounded-lg mb-1 ${
                idx === progress.currentIndex && progress.isExporting
                  ? 'bg-indigo-500/20'
                  : idx < progress.currentIndex ||
                    (isComplete && idx === overlayNames.length - 1)
                  ? 'bg-green-500/10'
                  : 'bg-slate-800/30'
              }`}
            >
              {idx < progress.currentIndex || (isComplete && idx <= progress.currentIndex) ? (
                <CheckCircle size={16} className="text-green-500" />
              ) : idx === progress.currentIndex && progress.isExporting ? (
                <Loader2 size={16} className="text-indigo-400 animate-spin" />
              ) : (
                <div className="w-4 h-4 rounded-full border border-slate-600" />
              )}
              <span className="text-sm truncate">{toVideoName(name)}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          {progress.isExporting && (
            <button
              onClick={onCancel}
              className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-medium transition-colors"
            >
              Cancel
            </button>
          )}
          {(isComplete || hasError) && (
            <button
              onClick={onClose}
              className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-medium transition-colors"
            >
              {isComplete ? 'Done' : 'Close'}
            </button>
          )}
        </div>

        <p className="text-[10px] text-slate-600 text-center mt-4 uppercase tracking-wider">
          FFmpeg.wasm processing - faster than real-time
        </p>
      </div>
    </div>
  );
};

export default ExportProgress;
