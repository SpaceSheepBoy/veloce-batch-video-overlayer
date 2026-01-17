# Veloce Batch Video Overlayer

A professional desktop application for batch overlaying images onto videos. Perfect for creating multiple video variations with different comment overlays, logos, or graphics - ideal for social media content creation.

![Sample Comment Overlay](postfully-instagram-comment-1768484458604.png)

## Features

- 📹 **Video Overlay Processing**: Overlay multiple images onto a single video with precise control
- 🎯 **Batch Export**: Generate multiple video variations simultaneously
- ⚙️ **Precise Controls**: Adjust position, scale, opacity, timing, and duration for each overlay
- 🎨 **Visual Editor**: Real-time preview with drag-and-drop interface
- ⚡ **Fast Processing**: Uses native FFmpeg for hardware-accelerated video encoding
- 🔊 **Audio Preservation**: Original video audio is preserved in all exports

## Use Cases

- Creating Instagram Reels/TikTok videos with different comment overlays
- Adding logos or watermarks to video batches
- Generating social media content variations
- Testing different graphic placements on videos

## Instagram Comment Generator

For generating comment overlay images, check out:  
**https://postfully.app/tools/instagram-comment-generator/**

This tool helps you create realistic Instagram comment overlays that can be used with Veloce for batch video processing.

## Getting Started

### Prerequisites

- Node.js 18+ installed
- macOS (for Electron build)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd veloce-batch-video-overlayer
```

2. Install dependencies:
```bash
npm install
```

3. Run the application:

**Web Version (Browser):**
```bash
npm run dev
```
The app will be available at `http://localhost:3000`

**Electron Desktop App (Recommended):**
```bash
npm run electron:dev
```
This will:
1. Build the Vite app
2. Compile the Electron TypeScript files
3. Launch the app in Electron with native FFmpeg access

> 💡 **Note**: The Electron version uses native FFmpeg for faster video processing, while the web version uses FFmpeg.wasm (slower but works in browser).

### Building for Production

Build the Electron desktop app:
```bash
npm run electron:build
```

This creates a distributable `.dmg` file in the `release/` directory.

## Usage

1. **Upload Video**: Drag and drop or select your base video file
2. **Add Overlays**: Upload multiple images to overlay on the video
3. **Configure Settings**: 
   - Adjust position (X, Y coordinates)
   - Set scale (percentage)
   - Configure opacity
   - Set timing (start time and duration)
   - Use "Apply to All" to copy settings across overlays
4. **Batch Export**: Export all variations at once with progress tracking

## Technology Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Electron** - Desktop application framework
- **FFmpeg** - Video processing (native for Electron, WASM for web)
- **Tailwind CSS** - Styling

## Project Structure

```
├── components/        # React components (Editor, ExportProgress)
├── electron/         # Electron main process and preload scripts
├── hooks/            # Custom React hooks (useFFmpegExport)
├── lib/ffmpeg/       # FFmpeg service and video processor
└── types.ts          # TypeScript type definitions
```

## Development

### Available Scripts

- `npm run dev` - Start development server (web version at http://localhost:3000)
- `npm run build` - Build web version for production
- `npm run electron:dev` - Run Electron app in development
  - Builds the Vite app
  - Compiles the Electron TypeScript files
  - Launches the app in Electron with native FFmpeg access
- `npm run electron:build` - Build Electron app for distribution (creates .dmg file)

## Author

**Jiali** @ PhotoRoom

## License

This project is open source and available for public use.

## Contributing

Contributions, issues, and feature requests are welcome!

---

Made with ❤️ for content creators
