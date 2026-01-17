import { spawn, ChildProcess } from 'node:child_process';

export interface ProcessOptions {
  inputPath: string;
  overlayPath: string;
  outputPath: string;
  overlayConfig: {
    x: number;
    y: number;
    scale: number;
    opacity: number;
    startTime: number;
    duration: number;
    aspectRatio: number;
  };
  videoWidth: number;
  videoHeight: number;
  quality: 'low' | 'medium' | 'high';
}

export interface ProgressInfo {
  percent: number;
  time: string;
  frame: number;
  speed: string;
}

function parseTimeToSeconds(timeStr: string): number {
  const parts = timeStr.split(':');
  if (parts.length === 3) {
    const hours = parseFloat(parts[0]);
    const minutes = parseFloat(parts[1]);
    const seconds = parseFloat(parts[2]);
    return hours * 3600 + minutes * 60 + seconds;
  }
  return 0;
}

function parseProgress(line: string, totalDuration: number): ProgressInfo | null {
  const frameMatch = line.match(/frame=\s*(\d+)/);
  const timeMatch = line.match(/time=(\d{2}:\d{2}:\d{2}\.\d{2})/);
  const speedMatch = line.match(/speed=\s*([\d.]+x)/);

  if (timeMatch) {
    const currentTime = parseTimeToSeconds(timeMatch[1]);
    const percent = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

    return {
      percent: Math.round(percent * 10) / 10,
      time: timeMatch[1],
      frame: frameMatch ? parseInt(frameMatch[1]) : 0,
      speed: speedMatch ? speedMatch[1] : '0x',
    };
  }
  return null;
}

export function processVideo(
  options: ProcessOptions,
  ffmpegPath: string,
  onProgress: (progress: ProgressInfo) => void,
  onComplete: (outputPath: string) => void,
  onError: (error: string) => void
): ChildProcess {
  const { inputPath, overlayPath, outputPath, overlayConfig, videoWidth, videoHeight, quality } = options;

  // Calculate overlay dimensions and position
  const overlayWidth = Math.round((overlayConfig.scale / 100) * videoWidth);
  const overlayHeight = Math.round(overlayWidth / overlayConfig.aspectRatio);

  // Position conversion: percentage center-based to top-left pixel coordinates
  const overlayX = Math.round((overlayConfig.x / 100) * videoWidth - overlayWidth / 2);
  const overlayY = Math.round((overlayConfig.y / 100) * videoHeight - overlayHeight / 2);

  const endTime = overlayConfig.startTime + overlayConfig.duration;

  // Build filter_complex with explicit width and height
  const filterComplex = [
    `[1:v]scale=${overlayWidth}:${overlayHeight},format=rgba,colorchannelmixer=aa=${overlayConfig.opacity}[ov]`,
    `[0:v][ov]overlay=${overlayX}:${overlayY}:enable='between(t,${overlayConfig.startTime},${endTime})'[outv]`
  ].join(';');

  // Quality settings - using VideoToolbox for hardware acceleration on macOS
  const qualitySettings: Record<string, string[]> = {
    low: ['-c:v', 'h264_videotoolbox', '-q:v', '75'],
    medium: ['-c:v', 'h264_videotoolbox', '-q:v', '65'],
    high: ['-c:v', 'h264_videotoolbox', '-q:v', '50'],
  };

  const args = [
    '-y', // Overwrite output
    '-i', inputPath,
    '-i', overlayPath,
    '-filter_complex', filterComplex,
    '-map', '[outv]',
    '-map', '0:a?', // Include audio if present
    ...qualitySettings[quality],
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    outputPath,
  ];

  console.log('[FFmpeg] Running:', ffmpegPath, args.join(' '));

  let totalDuration = 0;
  const ffmpeg = spawn(ffmpegPath, args);

  let stderrBuffer = '';

  ffmpeg.stderr.on('data', (data: Buffer) => {
    const text = data.toString();
    stderrBuffer += text;

    // Extract duration from initial output
    if (totalDuration === 0) {
      const durationMatch = text.match(/Duration:\s*(\d{2}:\d{2}:\d{2}\.\d{2})/);
      if (durationMatch) {
        totalDuration = parseTimeToSeconds(durationMatch[1]);
        console.log('[FFmpeg] Video duration:', totalDuration, 'seconds');
      }
    }

    // Parse progress
    const progress = parseProgress(text, totalDuration);
    if (progress) {
      onProgress(progress);
    }
  });

  ffmpeg.on('close', (code) => {
    if (code === 0) {
      console.log('[FFmpeg] Encoding complete:', outputPath);
      onComplete(outputPath);
    } else {
      const errorMsg = `FFmpeg process exited with code ${code}\n${stderrBuffer.slice(-1000)}`;
      console.error('[FFmpeg] Error:', errorMsg);

      // If VideoToolbox failed, suggest fallback
      if (stderrBuffer.includes('videotoolbox') || stderrBuffer.includes('VideoToolbox')) {
        onError(`Hardware encoding failed. Try using software encoding or check if VideoToolbox is available.\n${errorMsg}`);
      } else {
        onError(errorMsg);
      }
    }
  });

  ffmpeg.on('error', (err) => {
    console.error('[FFmpeg] Spawn error:', err);
    onError(`Failed to start FFmpeg: ${err.message}`);
  });

  return ffmpeg;
}
