# Veloce Batch Video Overlayer

A simple desktop app that lets you add images on top of videos. Perfect for making Instagram Reels or TikTok videos with different comment overlays, logos, or graphics.

![Veloce Batch Video Overlayer](app-screenshot.png)

## Features

- 📹 **Add Images to Videos**: Put multiple images on top of your video
- 🎯 **Export Many at Once**: Create multiple video versions at the same time
- ⚙️ **Easy Controls**: Move images around, make them bigger or smaller, adjust how see-through they are, and set when they appear
- 🎨 **See Before You Export**: Watch your video with overlays in real-time before saving
- ⚡ **Fast**: Uses FFmpeg to process videos quickly
- 🔊 **Keeps Audio**: Your video's sound stays the same in all exports

## What You Can Do

- Make Instagram Reels or TikTok videos with different comment overlays
- Add logos or watermarks to multiple videos at once
- Create different versions of the same video for social media
- Test how different graphics look on your video

## Instagram Comment Generator

Want to make comment overlay images? Check out:  
**https://postfully.app/tools/instagram-comment-generator/**

This tool helps you create realistic Instagram comment overlays that you can use with Veloce.

## Getting Started

### What You Need

- Node.js 18 or newer
- macOS (for building the desktop app)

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

3. Run the app:

**In Your Browser:**
```bash
npm run dev
```
Open `http://localhost:3000` in your browser

**Desktop App (Recommended):**
```bash
npm run electron:dev
```
This will:
1. Build the app
2. Compile the code
3. Open the desktop app with faster video processing

> 💡 **Tip**: The desktop app is faster because it uses your computer's built-in video processing. The browser version is slower but works anywhere.

### Building for Distribution

To create a desktop app you can share:
```bash
npm run electron:build
```

This creates a `.dmg` file in the `release/` folder that you can share with others.

## How to Use

1. **Upload Your Video**: Drag and drop or click to choose your video
2. **Add Images**: Upload one or more images you want to put on your video
3. **Set Them Up**: 
   - Move images to where you want them (X, Y position)
   - Make them bigger or smaller
   - Change how see-through they are
   - Choose when they appear and how long they show
   - Use "Apply to All" to copy the same settings to all overlays
4. **Export Everything**: Click export to create all your video variations at once

## Technology Stack

- **React 19** - Makes the user interface
- **TypeScript** - Makes the code more reliable
- **Vite** - Builds the app quickly
- **Electron** - Turns it into a desktop app
- **FFmpeg** - Processes videos
- **Tailwind CSS** - Makes it look nice

## Project Structure

```
├── components/        # UI components (Editor, ExportProgress)
├── electron/         # Desktop app code
├── hooks/            # Reusable code functions
├── lib/ffmpeg/       # Video processing code
└── types.ts          # Type definitions
```

## Development

### Available Commands

- `npm run dev` - Run app in browser (http://localhost:3000)
- `npm run build` - Build web version
- `npm run electron:dev` - Run desktop app
  - Builds the app
  - Compiles the code
  - Opens the desktop app with fast video processing
- `npm run electron:build` - Create a desktop app file (.dmg)

## Author

**Jiali** @ PhotoRoom

## License

This project is open source and free to use.

## Contributing

Contributions, issues, and ideas are welcome!

---

Made with ❤️ for content creators
