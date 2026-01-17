import React, { useRef, useEffect, useState, useCallback } from 'react';
import { VideoState, Overlay } from '../types';
import {
  Play,
  Pause,
  Plus,
  Trash2,
  SlidersHorizontal,
  Image as ImageIcon,
  Ruler,
  Clock,
  Crosshair,
  Copy,
  Upload,
  Move,
} from 'lucide-react';

// Preset positions for overlay (x, y percentages)
const POSITION_PRESETS = [
  { name: 'TL', x: 15, y: 15 },
  { name: 'TC', x: 50, y: 15 },
  { name: 'TR', x: 85, y: 15 },
  { name: 'ML', x: 15, y: 50 },
  { name: 'C', x: 50, y: 50 },
  { name: 'MR', x: 85, y: 50 },
  { name: 'BL', x: 15, y: 85 },
  { name: 'BC', x: 50, y: 85 },
  { name: 'BR', x: 85, y: 85 },
];

// Snap step for dragging (percentage)
const SNAP_STEP = 5;

interface EditorProps {
  video: VideoState;
  setVideo: React.Dispatch<React.SetStateAction<VideoState>>;
  overlays: Overlay[];
  setOverlays: React.Dispatch<React.SetStateAction<Overlay[]>>;
  selectedOverlayId: string | null;
  setSelectedOverlayId: React.Dispatch<React.SetStateAction<string | null>>;
  handleImageBatchUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  addImagesToBatch: (files: File[]) => void;
  removeOverlay: (id: string) => void;
  updateOverlay: (id: string, updates: Partial<Overlay>) => void;
  applyToAll: (id: string) => void;
  isExporting: boolean;
}

const Editor: React.FC<EditorProps> = ({
  video,
  setVideo,
  overlays,
  selectedOverlayId,
  setSelectedOverlayId,
  handleImageBatchUpload,
  addImagesToBatch,
  removeOverlay,
  updateOverlay,
  applyToAll,
  isExporting,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);

  const [isDraggingBatch, setIsDraggingBatch] = useState(false);
  const [isDraggingOverlay, setIsDraggingOverlay] = useState(false);

  const activeOverlay = overlays.find((o) => o.id === selectedOverlayId);

  // Snap value to nearest step
  const snapToStep = (value: number): number => {
    return Math.round(value / SNAP_STEP) * SNAP_STEP;
  };

  // Handle canvas mouse events for dragging overlay
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!activeOverlay || isExporting) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    // Check if click is on the overlay
    const ow = activeOverlay.scale;
    const oh = ow / activeOverlay.aspectRatio * (canvas.width / canvas.height);
    const ox = activeOverlay.x - ow / 2;
    const oy = activeOverlay.y - oh / 2;

    if (x >= ox && x <= ox + ow && y >= oy && y <= oy + oh) {
      setIsDraggingOverlay(true);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingOverlay || !activeOverlay || isExporting) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    // Clamp and snap to step
    const snappedX = snapToStep(Math.max(0, Math.min(100, x)));
    const snappedY = snapToStep(Math.max(0, Math.min(100, y)));

    updateOverlay(activeOverlay.id, { x: snappedX, y: snappedY });
  };

  const handleCanvasMouseUp = () => {
    setIsDraggingOverlay(false);
  };

  const handleCanvasMouseLeave = () => {
    setIsDraggingOverlay(false);
  };

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const v = videoRef.current;

    if (canvas && ctx && v) {
      const container = canvas.parentElement;
      if (container) {
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;
        const videoRatio = video.width / video.height;
        const containerRatio = containerWidth / containerHeight;

        let renderWidth, renderHeight;
        if (videoRatio > containerRatio) {
          renderWidth = containerWidth;
          renderHeight = containerWidth / videoRatio;
        } else {
          renderHeight = containerHeight;
          renderWidth = containerHeight * videoRatio;
        }

        if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
          canvas.width = renderWidth;
          canvas.height = renderHeight;
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Only draw video if it has loaded enough data (prevents black frame)
      if (v.readyState < 2) {
        return;
      }

      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);

      if (activeOverlay) {
        const currentTime = v.currentTime;
        const isActive =
          currentTime >= activeOverlay.startTime &&
          currentTime <= activeOverlay.startTime + activeOverlay.duration;

        if (isActive) {
          const img = new Image();
          img.src = activeOverlay.url;

          const ow = (activeOverlay.scale / 100) * canvas.width;
          const oh = ow / activeOverlay.aspectRatio;

          const ox = (activeOverlay.x / 100) * canvas.width - ow / 2;
          const oy = (activeOverlay.y / 100) * canvas.height - oh / 2;

          ctx.globalAlpha = activeOverlay.opacity;
          ctx.drawImage(img, ox, oy, ow, oh);

          ctx.strokeStyle = '#6366f1';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.strokeRect(ox, oy, ow, oh);

          ctx.globalAlpha = 1.0;
          ctx.setLineDash([]);
        }
      }
    }
  }, [video, activeOverlay]);

  const animate = useCallback(() => {
    drawFrame();
    requestRef.current = requestAnimationFrame(animate);
  }, [drawFrame]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current !== null) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  const handleBatchDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingBatch(false);
    const files = Array.from(e.dataTransfer.files);
    addImagesToBatch(files);
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (video.isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setVideo((prev) => ({ ...prev, isPlaying: !prev.isPlaying }));
    }
  };

  const seek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setVideo((prev) => ({ ...prev, currentTime: time }));
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden min-h-0">
      <aside
        className={`w-80 border-r border-slate-800 bg-slate-900/50 flex flex-col transition-colors ${
          isDraggingBatch ? 'bg-indigo-600/10' : ''
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingBatch(true);
        }}
        onDragLeave={() => setIsDraggingBatch(false)}
        onDrop={handleBatchDrop}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-slate-300">
            <ImageIcon size={18} className="text-indigo-400" />
            <span>Variations ({overlays.length})</span>
          </div>
          <label className="p-2 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors text-indigo-400">
            <Plus size={20} />
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageBatchUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar relative">
          {isDraggingBatch && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-indigo-600/20 backdrop-blur-sm pointer-events-none border-2 border-indigo-500 border-dashed rounded-xl m-2">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center mb-3 animate-pulse">
                <Upload size={32} className="text-white" />
              </div>
              <p className="font-bold text-indigo-300 text-sm">
                Drop to add variations
              </p>
            </div>
          )}

          {overlays.length === 0 ? (
            <label className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-4 cursor-pointer border-2 border-dashed border-slate-700 rounded-xl mx-2 my-2 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all group">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageBatchUpload}
                className="hidden"
              />
              <div className="w-16 h-16 rounded-2xl bg-slate-800 group-hover:bg-indigo-600 flex items-center justify-center mb-4 transition-all group-hover:scale-110">
                <Upload size={32} className="text-slate-400 group-hover:text-white transition-colors" />
              </div>
              <p className="text-sm font-semibold text-slate-300 mb-1">
                Drop images here
              </p>
              <p className="text-xs text-slate-500">
                or click to browse
              </p>
            </label>
          ) : (
            <>
              {overlays.map((overlay) => (
                <div
                  key={overlay.id}
                  onClick={() => !isExporting && setSelectedOverlayId(overlay.id)}
                  className={`group p-2 rounded-xl border transition-all cursor-pointer ${
                    selectedOverlayId === overlay.id && !isExporting
                      ? 'bg-indigo-600/15 border-indigo-500 shadow-lg'
                      : 'bg-slate-800/30 border-transparent hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-900 border border-slate-700 flex-shrink-0 relative">
                      <img src={overlay.url} className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-xs font-medium truncate text-slate-300">
                        {overlay.name}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="w-2 h-2 rounded-full bg-green-500"></span>
                        <span className="text-[10px] text-slate-500 uppercase font-black tracking-tighter">
                          Ready
                        </span>
                      </div>
                    </div>
                    {!isExporting && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeOverlay(overlay.id);
                        }}
                        className="p-1.5 opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-slate-700 rounded-xl cursor-pointer hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all text-slate-500 hover:text-indigo-400">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageBatchUpload}
                  className="hidden"
                />
                <Plus size={16} />
                <span className="text-xs font-medium">Add more or drop here</span>
              </label>
            </>
          )}
        </div>
      </aside>

      <section className="flex-1 flex flex-col bg-black overflow-hidden relative min-w-0">
        <div className="flex-1 relative flex items-center justify-center p-4 bg-slate-950/50 min-h-0">
          <canvas
            ref={canvasRef}
            className={`shadow-2xl rounded-lg ring-1 ring-slate-800 object-contain ${
              activeOverlay && !isExporting ? 'cursor-move' : ''
            }`}
            style={{ maxWidth: '100%', maxHeight: '100%' }}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseLeave}
          />
          <video
            ref={videoRef}
            src={video.url || ''}
            crossOrigin="anonymous"
            onTimeUpdate={() =>
              setVideo((v) => ({
                ...v,
                currentTime: videoRef.current?.currentTime || 0,
              }))
            }
            className="hidden"
          />
        </div>

        <div className="h-44 border-t border-slate-800 bg-slate-900/90 p-6 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              disabled={isExporting}
              className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-500 transition-all shadow-lg disabled:opacity-50"
            >
              {video.isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-1" />}
            </button>
            <div
              className="flex-1 relative h-1.5 bg-slate-800 rounded-full group cursor-pointer"
              onClick={(e) => {
                if (isExporting) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const percent = (e.clientX - rect.left) / rect.width;
                seek(percent * video.duration);
              }}
            >
              <div
                className="absolute top-0 left-0 h-full bg-indigo-500 rounded-full"
                style={{ width: `${(video.currentTime / video.duration) * 100}%` }}
              />
            </div>
            <div className="text-xs font-mono text-slate-500 tabular-nums">
              {formatTime(video.currentTime)} / {formatTime(video.duration)}
            </div>
          </div>

          <div className="flex-1 bg-slate-800/20 rounded-xl relative overflow-hidden border border-slate-800/50">
            {activeOverlay && (
              <div
                className="absolute h-10 top-1/2 -translate-y-1/2 rounded-lg bg-indigo-500/30 border border-indigo-400/50 text-[10px] px-3 flex items-center shadow-inner"
                style={{
                  left: `${(activeOverlay.startTime / video.duration) * 100}%`,
                  width: `${(activeOverlay.duration / video.duration) * 100}%`,
                }}
              >
                <div className="flex items-center gap-2">
                  <ImageIcon size={12} className="text-indigo-400" />
                  <span className="font-bold text-indigo-100 uppercase tracking-tighter">
                    Overlay Visibility
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <aside className="w-80 border-l border-slate-800 bg-slate-900/50 p-6 overflow-y-auto no-scrollbar">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2 font-semibold text-slate-300">
            <SlidersHorizontal size={18} className="text-indigo-400" />
            <span>Adjustment</span>
          </div>
          {activeOverlay && !isExporting && (
            <button
              onClick={() => applyToAll(activeOverlay.id)}
              className="p-2 hover:bg-indigo-500/20 text-indigo-400 rounded-lg transition-all"
              title="Copy settings to all variants"
            >
              <Copy size={16} />
            </button>
          )}
        </div>

        {activeOverlay ? (
          <div className={`space-y-8 ${isExporting ? 'opacity-50 pointer-events-none' : ''}`}>
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                <Clock size={12} /> <span>Timing</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700">
                  <label className="text-[10px] text-slate-500 mb-1 block font-bold uppercase">
                    Start (s)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={activeOverlay.startTime}
                    onChange={(e) => {
                      const newStart = parseFloat(e.target.value) || 0;
                      updateOverlay(activeOverlay.id, { startTime: newStart });
                      seek(newStart);
                    }}
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700">
                  <label className="text-[10px] text-slate-500 mb-1 block font-bold uppercase">
                    Duration (s)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={activeOverlay.duration}
                    onChange={(e) => {
                      const newDuration = parseFloat(e.target.value) || 0;
                      updateOverlay(activeOverlay.id, { duration: newDuration });
                      // Seek to end of overlay to preview where it ends
                      const endTime = Math.min(activeOverlay.startTime + newDuration, video.duration);
                      seek(endTime);
                    }}
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                <Ruler size={12} /> <span>Scaling</span>
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 uppercase font-bold mb-2">
                    <span>Size</span>
                    <span>{activeOverlay.scale}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="200"
                    value={activeOverlay.scale}
                    onChange={(e) =>
                      updateOverlay(activeOverlay.id, { scale: parseInt(e.target.value) })
                    }
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 uppercase font-bold mb-2">
                    <span>Opacity</span>
                    <span>{Math.round(activeOverlay.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={activeOverlay.opacity}
                    onChange={(e) =>
                      updateOverlay(activeOverlay.id, { opacity: parseFloat(e.target.value) })
                    }
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                <Crosshair size={12} /> <span>Position</span>
              </div>

              {/* Preset position grid */}
              <div className="bg-slate-800/30 p-3 rounded-xl border border-slate-700">
                <label className="text-[10px] text-slate-500 mb-2 block font-bold uppercase">
                  Quick Position
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {POSITION_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() =>
                        updateOverlay(activeOverlay.id, { x: preset.x, y: preset.y })
                      }
                      className={`p-2 rounded-lg text-[10px] font-bold transition-all ${
                        activeOverlay.x === preset.x && activeOverlay.y === preset.y
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700 hover:text-slate-300'
                      }`}
                    >
                      <div className="w-full aspect-square flex items-center justify-center">
                        <div
                          className={`w-2 h-2 rounded-sm ${
                            activeOverlay.x === preset.x && activeOverlay.y === preset.y
                              ? 'bg-white'
                              : 'bg-slate-500'
                          }`}
                        />
                      </div>
                    </button>
                  ))}
                </div>
                <p className="text-[9px] text-slate-600 mt-2 flex items-center gap-1">
                  <Move size={10} /> Drag overlay on preview to position freely
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 uppercase font-bold mb-2">
                    <span>X Position</span>
                    <span>{activeOverlay.x}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={activeOverlay.x}
                    onChange={(e) =>
                      updateOverlay(activeOverlay.id, { x: parseInt(e.target.value) })
                    }
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 uppercase font-bold mb-2">
                    <span>Y Position</span>
                    <span>{activeOverlay.y}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={activeOverlay.y}
                    onChange={(e) =>
                      updateOverlay(activeOverlay.id, { y: parseInt(e.target.value) })
                    }
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              </div>
            </section>

            <div className="pt-6 border-t border-slate-800">
              <button
                onClick={() => applyToAll(activeOverlay.id)}
                className="w-full py-3 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-600/30 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 uppercase tracking-widest shadow-lg"
              >
                <Copy size={14} /> Sync All Variants
              </button>
            </div>
          </div>
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-center gap-4">
            <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center">
              <SlidersHorizontal size={24} className="opacity-30" />
            </div>
            <p className="text-xs uppercase font-bold tracking-widest opacity-50 px-8">
              Select a variation to adjust its layout.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

export default Editor;
