import React, { useState, useEffect } from 'react';
import WebcamBox from './components/WebcamBox';
import MusicPlayer from './components/MusicPlayer';

function App() {
  const [currentMood, setCurrentMood] = useState('neutral');
  const [lockedMood, setLockedMood] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [playlist, setPlaylist] = useState([]);
  const [isLoadingSkel, setIsLoadingSkel] = useState(false);
  const [lockProgress, setLockProgress] = useState(0);

  // 5-Second Mood Lock Logic
  useEffect(() => {
    let timer;
    if (!isLocked && currentMood !== lockedMood) {
      let progress = 0;
      timer = setInterval(() => {
        progress += (100 / 50); // 50 steps of 100ms = 5 focus seconds
        setLockProgress(progress);
        if (progress >= 100) {
          setLockedMood(currentMood);
          setIsLocked(true);
          setLockProgress(0);
          clearInterval(timer);
        }
      }, 100);
    } else if (!isLocked) {
      setLockProgress(0);
    }
    return () => clearInterval(timer);
  }, [currentMood, lockedMood, isLocked]);

  // When locked mood changes, fetch new playlist accurately
  useEffect(() => {
    async function fetchPlaylist() {
      setIsLoadingSkel(true);
      try {
        // Using a highly reliable API for smooth thumbnails and audio previews
        // Specifically targeting Hindi/Telugu Bollywood tracks for the user!
        let term = 'bollywood';
        if (lockedMood === 'chill') term = 'bollywood lofi telugu';
        else if (lockedMood === 'romantic') term = 'bollywood romantic hindi telugu';
        else if (lockedMood === 'happy') term = 'bollywood dance party hindi telugu';
        else if (lockedMood === 'sad') term = 'bollywood sad hindi telugu';
        else if (lockedMood === 'angry') term = 'bollywood rock intense hindi';
        else term = 'bollywood pop hindi telugu';

        const targetUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=50&country=IN`;

        const response = await fetch(targetUrl);
        if (!response.ok) throw new Error("Network response was not ok");

        const data = await response.json();
        let newPlaylist = [];

        if (data.results && data.results.length > 0) {
          let tracks = data.results.filter(track => track.previewUrl).map(track => ({
            title: track.trackName,
            artist: track.artistName,
            thumb: track.artworkUrl100 ? track.artworkUrl100.replace('100x100', '300x300') : "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=150",
            url: track.previewUrl
          }));

          // Fisher-Yates Shuffle to guarantee randomized presentation every single time
          for (let i = tracks.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [tracks[i], tracks[j]] = [tracks[j], tracks[i]];
          }

          // Pick top 15 randomized tracks
          newPlaylist = tracks.slice(0, 15);
        }

        if (newPlaylist.length === 0) {
          throw new Error("No tracks found");
        }

        setPlaylist(newPlaylist);
      } catch (err) {
        console.error("API error", err);
        setPlaylist([
          { title: `${lockedMood.toUpperCase()} VIBES 1`, artist: "System AI", thumb: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
          { title: `${lockedMood.toUpperCase()} FLOW 2`, artist: "System AI", thumb: "https://images.unsplash.com/photo-1493225457124-a1a2a5f5f9af?w=150", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" }
        ]);
      } finally {
        setIsLoadingSkel(false);
      }
    }

    fetchPlaylist();
  }, [lockedMood]);

  return (
    <div className={`theme-${lockedMood} relative min-h-screen w-full flex flex-col md:flex-row items-center justify-center p-6 gap-6`}>
      <div className="bg-animated"></div>

      <main className="glass w-full max-w-[1400px] h-[90vh] rounded-3xl p-6 flex flex-col md:flex-row gap-6 relative z-10">

        {/* Left Side: Webcam and Live Sensing Box */}
        <div className="flex-1 rounded-2xl overflow-hidden relative border border-white/10 flex flex-col items-center justify-center bg-black/40 shadow-2xl">
          <WebcamBox mood={currentMood} setMood={setCurrentMood} />

          {/* Large dynamic mood text background */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 z-0">
            <h1 className="text-8xl md:text-9xl font-bold uppercase tracking-widest text-white drop-shadow-lg transform -rotate-6 translate-y-12">
              {currentMood}
            </h1>
          </div>

          {/* Locking Progress UI */}
          <div className="absolute top-6 right-6 z-30 flex flex-col items-end gap-2">
            <div className={`px-4 py-2 rounded-full border backdrop-blur-md font-bold text-sm tracking-widest transition-all ${isLocked ? 'bg-green-500/80 border-green-300 text-white shadow-[0_0_15px_#4ade80]' : lockProgress > 0 ? 'bg-white/20 border-white/40 text-white' : 'bg-black/50 border-transparent text-white/50'}`}>
              {isLocked ? `LOCKED: ${(lockedMood || currentMood).toUpperCase()}` : lockProgress > 0 && lockProgress < 100 ? `HOLD: ${Math.round(lockProgress)}%` : `DETECTING...`}
            </div>

            {!isLocked && lockProgress > 0 && lockProgress < 100 && (
              <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/10">
                <div className="h-full bg-white transition-all duration-100 ease-linear" style={{ width: `${lockProgress}%` }}></div>
              </div>
            )}

            {isLocked && (
              <button
                onClick={() => {
                  setIsLocked(false);
                  setLockProgress(0);
                  setLockedMood(''); // Force UI to instantly pick up the real live mood again
                }}
                className="mt-2 px-4 py-2 bg-white text-black text-xs font-bold rounded-full shadow-lg hover:bg-gray-200 hover:scale-105 active:scale-95 transition-all text-center flex items-center gap-2"
              >
                <span>Unlock & Restart</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Side: Live updating music player & playlist synced to locked mood */}
        <div className="md:w-[450px] w-full flex flex-col gap-4">
          <MusicPlayer playlist={playlist} mood={lockedMood} isLoading={isLoadingSkel} />
        </div>

      </main>

    </div>
  );
}

export default App;
