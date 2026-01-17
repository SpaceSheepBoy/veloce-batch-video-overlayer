import '../../electron.d.ts';

type ProgressCallback = (progress: number, message: string) => void;

class FFmpegService {
  private loaded = false;
  private progressUnsubscribe: (() => void) | null = null;

  isElectron(): boolean {
    return !!window.electronAPI?.isElectron;
  }

  async load(onProgress?: ProgressCallback): Promise<void> {
    if (this.loaded) {
      return;
    }

    if (!this.isElectron()) {
      throw new Error(
        'This app requires Electron with native FFmpeg for fast video processing.'
      );
    }

    onProgress?.(0, 'Checking FFmpeg...');

    // Verify FFmpeg is available
    try {
      const ffmpegPath = await window.ffmpegBridge!.getFFmpegPath();
      console.log('[FFmpeg] Native FFmpeg at:', ffmpegPath);
    } catch (err) {
      throw new Error('Failed to locate FFmpeg binary');
    }

    this.loaded = true;
    onProgress?.(1, 'FFmpeg ready');
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  setProgressCallback(callback: (progress: { percent: number; time: string; speed: string }) => void): void {
    // Clean up any existing listener
    if (this.progressUnsubscribe) {
      this.progressUnsubscribe();
    }
    this.progressUnsubscribe = window.ffmpegBridge!.onProgress(callback);
  }

  clearProgressCallback(): void {
    if (this.progressUnsubscribe) {
      this.progressUnsubscribe();
      this.progressUnsubscribe = null;
    }
  }

  async terminate(): Promise<void> {
    this.clearProgressCallback();
    this.loaded = false;
  }
}

export const ffmpegService = new FFmpegService();
