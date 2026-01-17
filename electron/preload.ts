import { contextBridge, ipcRenderer, webUtils } from 'electron';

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
    x: number;         // 0-100 percentage
    y: number;         // 0-100 percentage
    scale: number;     // 1-200 percentage of video width
    opacity: number;   // 0-1
    startTime: number; // seconds
    duration: number;  // seconds
    aspectRatio: number; // width/height
  };
  videoWidth: number;
  videoHeight: number;
  quality: 'low' | 'medium' | 'high';
}

contextBridge.exposeInMainWorld('ffmpegBridge', {
  processVideo: (options: ProcessOptions): Promise<string> => {
    return ipcRenderer.invoke('ffmpeg:process', options);
  },

  onProgress: (callback: (progress: FFmpegProgress) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: FFmpegProgress) => {
      callback(progress);
    };
    ipcRenderer.on('ffmpeg:progress', handler);
    return () => {
      ipcRenderer.removeListener('ffmpeg:progress', handler);
    };
  },

  getPathForFile: (file: File): string => {
    return webUtils.getPathForFile(file);
  },

  getFFmpegPath: (): Promise<string> => {
    return ipcRenderer.invoke('ffmpeg:getPath');
  },

  readFile: (filePath: string): Promise<string> => {
    return ipcRenderer.invoke('file:read', filePath);
  },

  deleteFile: (filePath: string): Promise<boolean> => {
    return ipcRenderer.invoke('file:delete', filePath);
  },

  selectOutputFolder: (): Promise<string | null> => {
    return ipcRenderer.invoke('dialog:selectFolder');
  },

  copyToFolder: (sourcePath: string, destFolder: string, filename: string): Promise<string> => {
    return ipcRenderer.invoke('file:copyTo', sourcePath, destFolder, filename);
  },
});

// Expose platform info
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
});
