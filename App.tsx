import React, { useState, useEffect } from 'react';
import { EditorView, VideoState, Overlay } from './types';
import {
  Upload,
  Video as VideoIcon,
  Download,
  ChevronLeft,
  Loader2,
} from 'lucide-react';
import Editor from './components/Editor';
import ExportProgress from './components/ExportProgress';
import { useFFmpegExport } from './hooks/useFFmpegExport';

const App: React.FC = () => {
  const [view, setView] = useState<EditorView>(EditorView.UPLOAD);
  const [isDragging, setIsDragging] = useState(false);
  const [video, setVideo] = useState<VideoState>({
    file: null,
    url: null,
    duration: 0,
    width: 0,
    height: 0,
    currentTime: 0,
    isPlaying: false,
  });
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);

  const { progress, preloadFFmpeg, exportBatch, cancelExport } = useFFmpegExport();

  // Preload FFmpeg when entering editor view
  useEffect(() => {
    if (view === EditorView.EDITOR) {
      preloadFFmpeg().catch(console.error);
    }
  }, [view, preloadFFmpeg]);

  const processVideoFile = (file: File) => {
    if (!file.type.startsWith('video/')) return;
    const url = URL.createObjectURL(file);
    const tempVideo = document.createElement('video');
    tempVideo.src = url;
    tempVideo.onloadedmetadata = () => {
      setVideo({
        file,
        url,
        duration: tempVideo.duration,
        width: tempVideo.videoWidth,
        height: tempVideo.videoHeight,
        currentTime: 0,
        isPlaying: false,
      });
      setView(EditorView.EDITOR);
    };
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processVideoFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processVideoFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleImageBatchUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    addImagesToBatch(files);
  };

  const addImagesToBatch = (files: File[]) => {
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const newOverlay: Overlay = {
          id: Math.random().toString(36).substring(7),
          file,
          url,
          name: file.name,
          startTime: 0,
          duration: video.duration || 5,
          x: 15,
          y: 15,
          scale: 50,
          opacity: 1,
          aspectRatio: img.width / img.height,
        };
        setOverlays((prev) => {
          const updated = [...prev, newOverlay];
          if (updated.length === 1) setSelectedOverlayId(newOverlay.id);
          return updated;
        });
      };
      img.src = url;
    });
  };

  const removeOverlay = (id: string) => {
    setOverlays((prev) => prev.filter((o) => o.id !== id));
    if (selectedOverlayId === id) {
      const remaining = overlays.filter((o) => o.id !== id);
      setSelectedOverlayId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const updateOverlay = (id: string, updates: Partial<Overlay>) => {
    setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, ...updates } : o)));
  };

  const applyToAll = (sourceId: string) => {
    const source = overlays.find((o) => o.id === sourceId);
    if (!source) return;
    setOverlays((prev) =>
      prev.map((o) => ({
        ...o,
        startTime: source.startTime,
        duration: source.duration,
        x: source.x,
        y: source.y,
        scale: source.scale,
        opacity: source.opacity,
      }))
    );
  };

  const startBatchExport = async () => {
    if (overlays.length === 0) return;
    setShowExportModal(true);
    try {
      await exportBatch(video, overlays, 'medium');
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const handleExportClose = () => {
    setShowExportModal(false);
  };

  const isExporting = progress.isExporting || progress.isLoading;

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold italic">
            V
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Veloce{' '}
            <span className="text-indigo-400 font-medium text-sm ml-1 uppercase">
              Variations
            </span>
          </h1>
        </div>

        {view === EditorView.EDITOR && (
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (
                  confirm('Are you sure you want to reset? Current variations will be lost.')
                ) {
                  setView(EditorView.UPLOAD);
                  setOverlays([]);
                }
              }}
              disabled={isExporting}
              className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <ChevronLeft size={16} /> Reset
            </button>
            <button
              disabled={isExporting || overlays.length === 0}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-full font-semibold text-sm transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2 disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
              onClick={startBatchExport}
            >
              {isExporting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Processing...
                </>
              ) : (
                <>
                  <Download size={16} /> Export {overlays.length} Videos
                </>
              )}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col overflow-hidden relative min-h-0">
        {view === EditorView.UPLOAD && (
          <div
            className="flex-1 flex flex-col items-center justify-center p-6 text-center"
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <div
              className={`max-w-2xl w-full transition-all duration-300 ${
                isDragging ? 'scale-105' : ''
              }`}
            >
              <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Batch Video Variation Tool
              </h2>
              <p className="text-slate-400 text-lg mb-12">
                Overlay a batch of images on your video automatically. Perfect for creating
                unique content variations in seconds.
              </p>

              <label
                className={`group relative block w-full aspect-video border-2 border-dashed rounded-3xl transition-all cursor-pointer overflow-hidden ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-800 hover:border-indigo-500/50 hover:bg-slate-900/50'
                }`}
              >
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${
                      isDragging
                        ? 'bg-indigo-600 scale-110'
                        : 'bg-slate-800 group-hover:bg-indigo-600 group-hover:scale-110'
                    }`}
                  >
                    <VideoIcon
                      size={32}
                      className={`${
                        isDragging ? 'text-white' : 'text-slate-300 group-hover:text-white'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-semibold">
                      {isDragging ? 'Drop to start' : 'Step 1: Upload Video'}
                    </p>
                    <p className="text-slate-500 text-sm">Drag & drop or click to browse</p>
                  </div>
                </div>
              </label>
            </div>
          </div>
        )}

        {view === EditorView.EDITOR && (
          <Editor
            video={video}
            setVideo={setVideo}
            overlays={overlays}
            setOverlays={setOverlays}
            selectedOverlayId={selectedOverlayId}
            setSelectedOverlayId={setSelectedOverlayId}
            handleImageBatchUpload={handleImageBatchUpload}
            addImagesToBatch={addImagesToBatch}
            removeOverlay={removeOverlay}
            updateOverlay={updateOverlay}
            applyToAll={applyToAll}
            isExporting={isExporting}
          />
        )}

        {showExportModal && (
          <ExportProgress
            progress={progress}
            overlayNames={overlays.map((o) => o.name)}
            onCancel={cancelExport}
            onClose={handleExportClose}
          />
        )}
      </main>
    </div>
  );
};

export default App;
