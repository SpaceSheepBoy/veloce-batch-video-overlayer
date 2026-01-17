import { useState, useCallback, useRef, useEffect } from 'react';
import { ffmpegService } from '../lib/ffmpeg/ffmpegService';
import { processVideoWithOverlay, ExportResult } from '../lib/ffmpeg/videoProcessor';
import { VideoState, Overlay } from '../types';
import '../electron.d.ts';

export interface ExportProgress {
  isExporting: boolean;
  isLoading: boolean;
  currentIndex: number;
  totalCount: number;
  currentPercent: number;
  overallPercent: number;
  stage: string;
  error: string | null;
  results: ExportResult[];
}

export function useFFmpegExport() {
  const [progress, setProgress] = useState<ExportProgress>({
    isExporting: false,
    isLoading: false,
    currentIndex: 0,
    totalCount: 0,
    currentPercent: 0,
    overallPercent: 0,
    stage: '',
    error: null,
    results: [],
  });

  const abortRef = useRef(false);

  const preloadFFmpeg = useCallback(async () => {
    setProgress((p) => ({ ...p, isLoading: true, stage: 'Loading FFmpeg...' }));
    try {
      await ffmpegService.load((percent, message) => {
        setProgress((p) => ({ ...p, currentPercent: percent * 100, stage: message }));
      });
    } catch (error) {
      setProgress((p) => ({
        ...p,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to load FFmpeg',
      }));
      throw error;
    }
    setProgress((p) => ({ ...p, isLoading: false }));
  }, []);

  const exportBatch = useCallback(
    async (
      video: VideoState,
      overlays: Overlay[],
      quality: 'low' | 'medium' | 'high' = 'medium'
    ): Promise<ExportResult[]> => {
      if (overlays.length === 0) return [];

      // Select output folder first
      const outputFolder = await window.ffmpegBridge?.selectOutputFolder();
      if (!outputFolder) {
        throw new Error('No output folder selected');
      }

      abortRef.current = false;
      const results: ExportResult[] = [];

      setProgress({
        isExporting: true,
        isLoading: false,
        currentIndex: 0,
        totalCount: overlays.length,
        currentPercent: 0,
        overallPercent: 0,
        stage: 'Initializing...',
        error: null,
        results: [],
      });

      try {
        await ffmpegService.load();

        for (let i = 0; i < overlays.length; i++) {
          if (abortRef.current) {
            throw new Error('Export cancelled');
          }

          const overlay = overlays[i];

          setProgress((p) => ({
            ...p,
            currentIndex: i,
            currentPercent: 0,
            stage: `Processing ${overlay.name}...`,
          }));

          const result = await processVideoWithOverlay({
            video,
            overlay,
            quality,
            outputFolder,
            onProgress: (percent, stage) => {
              const overallPercent = ((i + percent / 100) / overlays.length) * 100;
              setProgress((p) => ({
                ...p,
                currentPercent: percent,
                overallPercent,
                stage,
              }));
            },
          });

          results.push(result);
        }

        setProgress((p) => ({
          ...p,
          isExporting: false,
          overallPercent: 100,
          stage: `Complete! Saved ${results.length} videos to ${outputFolder}`,
          results,
        }));

        return results;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Export failed';
        setProgress((p) => ({
          ...p,
          isExporting: false,
          error: message,
          stage: 'Error',
        }));
        throw error;
      }
    },
    []
  );

  const cancelExport = useCallback(() => {
    abortRef.current = true;
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current = true;
    };
  }, []);

  return {
    progress,
    preloadFFmpeg,
    exportBatch,
    cancelExport,
    isFFmpegReady: ffmpegService.isLoaded(),
  };
}
