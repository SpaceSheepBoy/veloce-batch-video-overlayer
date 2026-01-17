
export interface Overlay {
  id: string;
  file: File;
  url: string;
  name: string;
  startTime: number;
  duration: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  scale: number; // percentage 1-200
  opacity: number;
  aspectRatio: number; // width / height
}

export interface VideoState {
  file: File | null;
  url: string | null;
  duration: number;
  width: number;
  height: number;
  currentTime: number;
  isPlaying: boolean;
}

export enum EditorView {
  UPLOAD,
  EDITOR,
  EXPORTING
}
