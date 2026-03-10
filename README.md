# Mood Sync Player 🎵🤖

A lightweight, purely frontend web application that uses your webcam to detect your real-time facial expressions and automatically plays music that perfectly matches your mood!

## 🌟 Features
* **Zero-Setup Emotion Detection**: Uses `face-api.js` directly in the browser to detect emotions (Happy, Sad, Angry, Surprised/Chill, Neutral). No backend API or paid services required!
* **Auto-Scraping Playlists**: The app dynamically connects to `moodplaylist.com` via a CORS proxy to fetch actual songs, thumbnails, and artists based entirely on the detected mood.
* **Auto-Play & Transitions**: When your mood shifts, the player smoothly transitions to a new matching playlist.
* **Ultra-Modern Glassmorphism UI**: The app's design is highly dynamic, with background gradients and styling that shift color alongside your emotional state. 

## 🛠️ Tech Stack
* **Frontend Structure**: HTML5
* **Styling**: Vanilla CSS3 (Custom Properties, Flexbox/Grid, Animations, Glassmorphism)
* **Logic & Audio**: Vanilla JavaScript (ES6+), HTML5 `<audio>` API
* **Machine Learning / AI**: `face-api.js` (running TensorFlow.js under the hood)
* **Data Fetching**: Fetch API with `allorigins.win` CORS Proxy

## 🚀 How to Run Locally 

Because this application relies on Webcam access (`getUserMedia()`) and fetches data across origins, it **must** be run on a local web server (you cannot simply double-click the `index.html` file).

**Option 1: Using Node.js (Recommended)**
1. Ensure you have Node.js installed.
2. Open your terminal in this project folder.
3. Run the following command to start a server:
   ```bash
   npx http-server . -p 8080
   ```
4. Open your browser and go to `http://localhost:8080` or `http://127.0.0.1:8080`.

**Option 2: Using VS Code**
1. Open this folder in Visual Studio Code.
2. Install the "Live Server" extension.
3. Right-click on `index.html` and select **"Open with Live Server"**.

## 📸 Usage Instructions
1. When the app loads, click the **"Start Camera"** button on the top right.
2. Allow your browser permission to use the camera.
3. Look into the camera—try smiling widely, frowning, or acting surprised.
4. Watch the UI colors shift and the music magically update to match your mood! You can manually control playback or let it run automatically.
