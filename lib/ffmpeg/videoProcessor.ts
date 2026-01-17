import '../../electron.d.ts';
import { Overlay, VideoState } from '../../types';
import { ffmpegService } from './ffmpegService';

export interface ExportOptions {
  video: VideoState;
  overlay: Overlay;
  quality: 'low' | 'medium' | 'high';
  outputFolder?: string;
  onProgress: (percent: number, stage: string) => void;
}

export interface ExportResult {
  filename: string;
  outputPath: string;
  duration: number;
}

export async function processVideoWithOverlay(
  options: ExportOptions
): Promise<ExportResult> {
  const { video, overlay, quality, outputFolder, onProgress } = options;
  const startTime = Date.now();

  if (!window.ffmpegBridge) {
    throw new Error('FFmpeg bridge not available. Are you running in Electron?');
  }

  onProgress(0, 'Preparing files...');

  // Get file paths using Electron's webUtils
  const inputPath = window.ffmpegBridge.getPathForFile(video.file!);
  const overlayPath = window.ffmpegBridge.getPathForFile(overlay.file);

  // Generate output filename
  const filename = `variation_${overlay.name.replace(/\.[^/.]+$/, '')}.mp4`;

  // Output either to selected folder or temp
  const outputPath = outputFolder
    ? `${outputFolder}/${filename}`
    : `/tmp/veloce_output_${Date.now()}.mp4`;

  onProgress(5, 'Setting up progress tracking...');

  // Set up progress callback
  ffmpegService.setProgressCallback((progress) => {
    const percent = 5 + progress.percent * 0.9;
    const speedInfo = progress.speed ? ` (${progress.speed})` : '';
    onProgress(percent, `Encoding: ${progress.time}${speedInfo}`);
  });

  onProgress(10, 'Starting hardware-accelerated encode...');

  try {
    // Call native FFmpeg via IPC
    await window.ffmpegBridge.processVideo({
      inputPath,
      overlayPath,
      outputPath,
      overlayConfig: {
        x: overlay.x,
        y: overlay.y,
        scale: overlay.scale,
        opacity: overlay.opacity,
        startTime: overlay.startTime,
        duration: overlay.duration,
        aspectRatio: overlay.aspectRatio,
      },
      videoWidth: video.width,
      videoHeight: video.height,
      quality,
    });

    ffmpegService.clearProgressCallback();

    const duration = (Date.now() - startTime) / 1000;
    onProgress(100, `Complete in ${duration.toFixed(1)}s`);

    return {
      filename,
      outputPath,
      duration,
    };
  } catch (error) {
    ffmpegService.clearProgressCallback();
    throw error;
  }
}
