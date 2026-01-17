export interface FFmpegProgress {
  percent: number;
  time: string;
  frame: number;
  speed: string;
}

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

export interface FFmpegBridge {
  processVideo: (options: ProcessOptions) => Promise<string>;
  onProgress: (callback: (progress: FFmpegProgress) => void) => () => void;
  getPathForFile: (file: File) => string;
  getFFmpegPath: () => Promise<string>;
  readFile: (filePath: string) => Promise<string>;
  deleteFile: (filePath: string) => Promise<boolean>;
  selectOutputFolder: () => Promise<string | null>;
  copyToFolder: (sourcePath: string, destFolder: string, filename: string) => Promise<string>;
}

export interface ElectronAPI {
  platform: string;
  isElectron: boolean;
}

declare global {
  interface Window {
    ffmpegBridge?: FFmpegBridge;
    electronAPI?: ElectronAPI;
  }
}
