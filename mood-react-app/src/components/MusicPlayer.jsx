import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react';

export default function MusicPlayer({ playlist, mood, isLoading }) {
    const [currentIdx, setCurrentIdx] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);

    const audioRef = useRef(null);

    const currentSong = playlist[currentIdx] || null;

    useEffect(() => {
        // Reset player when mood playlist changes
        setCurrentIdx(0);
        if (playlist.length > 0 && isPlaying) {
            audioRef.current?.play().catch(e => console.error("Autoplay blocked", e));
        }
    }, [playlist]);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    const handleNext = () => {
        let next = currentIdx + 1;
        if (next >= playlist.length) next = 0;
        setCurrentIdx(next);
    };

    const handlePrev = () => {
        let prev = currentIdx - 1;
        if (prev < 0) prev = playlist.length - 1;
        setCurrentIdx(prev);
    };

    const onTimeUpdate = () => {
        if (!audioRef.current) return;
        const { currentTime, duration } = audioRef.current;
        if (duration) {
            setProgress((currentTime / duration) * 100);
        }
    };

    return (
        <div className="w-full h-full flex flex-col gap-4">
            {/* Player Card */}
            <div className="w-full bg-black/30 backdrop-blur-lg border border-white/10 rounded-3xl p-6 flex flex-col items-center shadow-xl">

                <div className={`w-48 h-48 rounded-2xl overflow-hidden shadow-2xl mb-6 relative ${isPlaying ? 'animate-pulseFast' : ''}`}>
                    {isLoading || !currentSong ? (
                        <div className="w-full h-full bg-white/10 animate-pulse"></div>
                    ) : (
                        <img src={currentSong.thumb} alt="cover" className="w-full h-full object-cover" />
                    )}
                </div>

                <div className="text-center w-full mb-6">
                    <h2 className="text-xl font-bold truncate">
                        {isLoading ? "Fetching Mood..." : (currentSong?.title || "Waiting...")}
                    </h2>
                    <p className="text-sm text-white/60 truncate mt-1">
                        {isLoading ? "Syncing Playlist" : (currentSong?.artist || "Standby")}
                    </p>
                </div>

                <div className="w-full bg-white/20 h-1.5 rounded-full mb-6 overflow-hidden">
                    <div className="h-full bg-white transition-all duration-300 ease-linear" style={{ width: `${progress}%` }}></div>
                </div>

                <div className="flex items-center justify-center gap-6">
                    <button onClick={handlePrev} className="text-white/70 hover:text-white transition hover:scale-110">
                        <SkipBack size={24} />
                    </button>
                    <button onClick={togglePlay} className="w-14 h-14 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                        {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                    </button>
                    <button onClick={handleNext} className="text-white/70 hover:text-white transition hover:scale-110">
                        <SkipForward size={24} />
                    </button>
                </div>

                <audio
                    ref={audioRef}
                    src={currentSong?.url}
                    onTimeUpdate={onTimeUpdate}
                    onEnded={handleNext}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                />
            </div>

            {/* Playlist List (Live updating) */}
            <div className="flex-1 bg-black/20 backdrop-blur-md rounded-3xl border border-white/5 p-4 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-4 px-2">
                    <h3 className="font-semibold text-white/90">Up Next</h3>
                    <span className="text-xs bg-white/10 px-3 py-1 rounded-full">{mood} list</span>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-2">
                    {isLoading ? (
                        [1, 2, 3].map(i => (
                            <div key={i} className="flex gap-3 p-2 animate-pulse bg-white/5 rounded-xl">
                                <div className="w-12 h-12 bg-white/10 rounded-lg"></div>
                                <div className="flex-1 py-1"><div className="w-3/4 h-3 bg-white/10 rounded mb-2"></div><div className="w-1/2 h-2 bg-white/10 rounded"></div></div>
                            </div>
                        ))
                    ) : (
                        playlist.map((song, i) => (
                            <div
                                key={i}
                                onClick={() => { setCurrentIdx(i); setIsPlaying(true); }}
                                className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer transition ${i === currentIdx ? 'bg-white/10 border border-white/10' : 'hover:bg-white/5'}`}
                            >
                                <img src={song.thumb} alt="thumb" className="w-12 h-12 rounded-lg object-cover shadow-md" />
                                <div className="overflow-hidden flex-1">
                                    <p className="text-sm font-semibold truncate text-white">{song.title}</p>
                                    <p className="text-xs text-white/50 truncate mt-0.5">{song.artist}</p>
                                </div>
                                {i === currentIdx && isPlaying && <Volume2 size={16} className="text-white/80 animate-pulse" />}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
