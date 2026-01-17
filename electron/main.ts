import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { processVideo, ProcessOptions } from './ffmpeg/nativeFFmpeg';

let mainWindow: BrowserWindow | null = null;

function getFFmpegPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'ffmpeg');
  }
  // In development, use ffmpeg-static
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('ffmpeg-static');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // In development, load from Vite dev server
  // In production, load the built file
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC Handlers for FFmpeg
ipcMain.handle('ffmpeg:process', async (event, options: ProcessOptions) => {
  return new Promise((resolve, reject) => {
    processVideo(
      options,
      getFFmpegPath(),
      // Progress callback
      (progress) => {
        event.sender.send('ffmpeg:progress', progress);
      },
      // Complete callback
      (result) => {
        resolve(result);
      },
      // Error callback
      (error) => {
        reject(error);
      }
    );
  });
});

ipcMain.handle('ffmpeg:getPath', () => {
  return getFFmpegPath();
});

// Read file as base64 for transfer to renderer
ipcMain.handle('file:read', async (_event, filePath: string) => {
  const buffer = await fs.promises.readFile(filePath);
  return buffer.toString('base64');
});

// Delete temp file
ipcMain.handle('file:delete', async (_event, filePath: string) => {
  try {
    await fs.promises.unlink(filePath);
    return true;
  } catch {
    return false;
  }
});

// Select output folder dialog
ipcMain.handle('dialog:selectFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Select Export Folder',
    buttonLabel: 'Select Folder',
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  return result.filePaths[0];
});

// Copy file to destination
ipcMain.handle('file:copyTo', async (_event, sourcePath: string, destFolder: string, filename: string) => {
  const destPath = path.join(destFolder, filename);
  await fs.promises.copyFile(sourcePath, destPath);
  return destPath;
});
