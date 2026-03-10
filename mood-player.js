// --- DOM Elements ---
const dynamicBg = document.getElementById('dynamic-bg');
const moodLabel = document.getElementById('mood-label');
const startCamBtn = document.getElementById('start-cam-btn');
const webcamFeed = document.getElementById('webcam-feed');
const pulseIndicator = document.querySelector('.pulse-indicator');
const playlistMoodBadge = document.getElementById('playlist-mood-badge');

const albumArt = document.getElementById('album-art');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');
const playerSection = document.querySelector('.player-section');

const playPauseBtn = document.getElementById('play-pause-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const audioPlayer = document.getElementById('audio-player');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');
const progressFill = document.getElementById('progress-fill');
const progressBarBg = document.getElementById('progress-bar-bg');

const playlistContainer = document.getElementById('playlist-container');

// --- State ---
let isPlaying = false;
let currentMood = 'neutral';
let playlist = [];
let currentSongIndex = 0;

let modelsLoaded = false;
let isDetecting = false;
let moodStabilityCount = 0;
let lastDetectedMood = '';
const MOOD_STABILITY_THRESHOLD = 20; // Needs to detect the same mood 20 frames in a row to officially switch

// Base init
window.addEventListener('load', () => {
    loadModels();
});

// --- Phase 2: Webcam & face-api.js Logic ---
async function loadModels() {
    moodLabel.textContent = "Loading AI Models...";
    try {
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
            faceapi.nets.faceExpressionNet.loadFromUri('/models')
        ]);
        modelsLoaded = true;
        moodLabel.textContent = "Ready. Start Camera.";
    } catch (e) {
        console.error("Error loading models:", e);
        moodLabel.textContent = "Error loading AI. Using Sim Mode.";
    }
}

startCamBtn.addEventListener('click', async () => {
    if (!modelsLoaded) {
        // Fallback to simulation if models failed to load
        moodLabel.textContent = "Simulating Detection...";
        startCamBtn.style.display = 'none';
        setTimeout(() => handleMoodChange('chill'), 2000);
        return;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        webcamFeed.srcObject = stream;
        startCamBtn.style.display = 'none';
        moodLabel.textContent = "Camera Active - Analyzing...";
        isDetecting = true;
    } catch (err) {
        console.error("Error accessing webcam:", err);
        moodLabel.textContent = "Camera Access Denied";
    }
});

webcamFeed.addEventListener('play', () => {
    // Detection loop runs on an interval
    setInterval(async () => {
        if (!isDetecting) return;

        const detections = await faceapi.detectAllFaces(webcamFeed, new faceapi.TinyFaceDetectorOptions()).withFaceExpressions();

        if (detections && detections.length > 0) {
            pulseIndicator.style.boxShadow = '0 0 15px #45f3ff'; // visual feedback of face seen

            const expressions = detections[0].expressions;
            // Get the dominant expression
            let dominantExpression = Object.keys(expressions).reduce((a, b) => expressions[a] > expressions[b] ? a : b);

            // Map face-api expressions to our UI moods
            let mappedMood = 'neutral';
            if (dominantExpression === 'happy') mappedMood = 'happy';
            if (dominantExpression === 'sad') mappedMood = 'sad';
            if (dominantExpression === 'angry' || dominantExpression === 'disgusted') mappedMood = 'angry';
            if (dominantExpression === 'surprised' || dominantExpression === 'fearful') mappedMood = 'chill';
            if (dominantExpression === 'neutral') mappedMood = 'neutral';

            processDetectedMood(mappedMood);
        } else {
            pulseIndicator.style.boxShadow = '0 0 5px rgba(255,255,255,0.2)';
        }
    }, 200); // 200ms intervals = ~5 FPS analysis
});

// Avoids rapid toggling of the UI by requiring a sustained emotion
function processDetectedMood(detectedMood) {
    if (detectedMood === lastDetectedMood) {
        moodStabilityCount++;
        if (moodStabilityCount >= MOOD_STABILITY_THRESHOLD && currentMood !== detectedMood) {
            handleMoodChange(detectedMood);
            moodStabilityCount = 0; // reset
        }
    } else {
        lastDetectedMood = detectedMood;
        moodStabilityCount = 0;
    }
}


// --- Phase 3 & 4: Mood Handling & Scraping Logic ---
function handleMoodChange(newMood) {
    if (newMood === currentMood) return;

    currentMood = newMood;
    moodLabel.textContent = `Current Mood: ${capitalize(newMood)}`;
    playlistMoodBadge.textContent = `${capitalize(newMood)} Vibes`;

    // Change Theme Dynamically
    document.body.className = `mood-${newMood}`;
    pulseIndicator.style.backgroundColor = 'var(--text-primary)';
    setTimeout(() => pulseIndicator.style.backgroundColor = '', 500);

    fetchPlaylistForMood(newMood);
}

async function fetchPlaylistForMood(mood) {
    // Show Loading Skeleton
    playlistContainer.innerHTML = `
        <li class="playlist-item skeleton"><div class="skel-img"></div><div class="skel-text"><div class="skel-line"></div><div class="skel-line short"></div></div></li>
        <li class="playlist-item skeleton"><div class="skel-img"></div><div class="skel-text"><div class="skel-line"></div><div class="skel-line short"></div></div></li>
        <li class="playlist-item skeleton"><div class="skel-img"></div><div class="skel-text"><div class="skel-line"></div><div class="skel-line short"></div></div></li>
    `;

    try {
        const targetUrl = `https://moodplaylist.com/?country=india&language=en&mood=${mood}&loadmoresongs=1`;
        const proxyUrl = 'https://api.allorigins.win/get?url=' + encodeURIComponent(targetUrl);

        const response = await fetch(proxyUrl);
        if (!response.ok) throw new Error("Network response was not ok");

        const data = await response.json();
        const parser = new DOMParser();
        const doc = parser.parseFromString(data.contents, "text/html");

        const songElements = doc.querySelectorAll('.card, .song, .item, [data-src]');

        let newPlaylist = [];
        let backupList = [
            { title: "Lofi Study Girl", artist: "ChilledCow", thumb: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&q=80", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
            { title: "Midnight Drive", artist: "Synthwave", thumb: "https://images.unsplash.com/photo-1493225457124-a1a2a5f5f9af?w=150&q=80", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
            { title: "Morning Joy", artist: "Acoustic", thumb: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&q=80", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
        ];

        // Basic Extraction Attempt
        songElements.forEach(el => {
            const titleEl = el.querySelector('h1, h2, h3, h4, .title, strong');
            const audioUrl = el.getAttribute('data-src') || el.getAttribute('data-audio') || (el.querySelector('audio source') && el.querySelector('audio source').src);
            const imgEl = el.querySelector('img');

            if (titleEl && audioUrl) {
                newPlaylist.push({
                    title: titleEl.textContent.trim().substring(0, 30),
                    artist: `Mood: ${capitalize(mood)}`,
                    thumb: imgEl ? imgEl.src : backupList[0].thumb,
                    url: audioUrl
                });
            }
        });

        // Use backup if scraping structure fails or returns empty
        if (newPlaylist.length === 0) {
            console.log("Scraping strict data failed. using fallback demo data specifically tailored for the UI demo.");
            newPlaylist = backupList.map((item, i) => ({
                title: `${capitalize(mood)} Track ${i + 1}`,
                artist: item.artist,
                thumb: item.thumb,
                url: item.url
            }));
        }

        playlist = newPlaylist;
        renderPlaylist();

        // Auto-Play logic Transition
        loadSong(0);
        togglePlay(true);

    } catch (error) {
        console.error("Error scraping playlist:", error);
        playlistContainer.innerHTML = `<li style="padding:10px; color:var(--text-secondary);">Using Fallback Playlist...</li>`;

        // Hardcode a fallback so the app continues working beautifully
        playlist = [
            { title: `${capitalize(mood)} Ambience`, artist: "System Default", thumb: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&q=80", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" }
        ];
        renderPlaylist();
        loadSong(0);
    }
}


function renderPlaylist() {
    playlistContainer.innerHTML = '';
    playlist.forEach((song, index) => {
        const li = document.createElement('li');
        li.className = `playlist-item ${index === currentSongIndex ? 'active' : ''}`;
        li.innerHTML = `
            <img src="${song.thumb}" alt="thumb" class="playlist-thumb">
            <div class="playlist-info">
                <div class="playlist-title">${song.title}</div>
                <div class="playlist-artist">${song.artist}</div>
            </div>
            ${index === currentSongIndex && isPlaying ? '<div class="music-visualizer" style="position:static; opacity:1;"><span style="height:10px"></span><span style="height:15px"></span><span style="height:8px"></span></div>' : ''}
        `;

        li.addEventListener('click', () => {
            loadSong(index);
            togglePlay(true);
        });

        playlistContainer.appendChild(li);
    });
}


// --- Audio Player Logic ---

function loadSong(index) {
    currentSongIndex = index;
    const song = playlist[index];

    if (!song) return;

    trackTitle.textContent = song.title;
    trackArtist.textContent = song.artist;
    albumArt.src = song.thumb;
    audioPlayer.src = song.url;

    // Reset Progress
    progressFill.style.width = '0%';
    currentTimeEl.textContent = '0:00';
    totalTimeEl.textContent = '0:00';

    renderPlaylist();
}

function togglePlay(forcePlay = null) {
    if (playlist.length === 0) return;

    if (forcePlay === true) {
        audioPlayer.play();
        isPlaying = true;
    } else if (forcePlay === false) {
        audioPlayer.pause();
        isPlaying = false;
    } else {
        if (isPlaying) {
            audioPlayer.pause();
            isPlaying = false;
        } else {
            audioPlayer.play();
            isPlaying = true;
        }
    }

    updatePlayButton();
    renderPlaylist(); // Update little visualizers in playlist list
}

function updatePlayButton() {
    if (isPlaying) {
        playPauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        playerSection.classList.add('playing');
        albumArt.style.transform = 'scale(1.02)';
    } else {
        playPauseBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
        playerSection.classList.remove('playing');
        albumArt.style.transform = 'scale(1)';
    }
}

playPauseBtn.addEventListener('click', () => togglePlay());

prevBtn.addEventListener('click', () => {
    currentSongIndex--;
    if (currentSongIndex < 0) currentSongIndex = playlist.length - 1;
    loadSong(currentSongIndex);
    togglePlay(true);
});

nextBtn.addEventListener('click', () => {
    playNextSong();
});

function playNextSong() {
    currentSongIndex++;
    if (currentSongIndex > playlist.length - 1) currentSongIndex = 0;
    loadSong(currentSongIndex);
    togglePlay(true);
}

// Update Progress Bar
audioPlayer.addEventListener('timeupdate', updateProgress);
audioPlayer.addEventListener('loadedmetadata', () => {
    totalTimeEl.textContent = formatTime(audioPlayer.duration);
});

function updateProgress(e) {
    const { duration, currentTime } = e.srcElement;
    if (isNaN(duration)) return;

    const progressPercent = (currentTime / duration) * 100;
    progressFill.style.width = `${progressPercent}%`;

    currentTimeEl.textContent = formatTime(currentTime);
}

// Click on progress bar to seek
progressBarBg.addEventListener('click', (e) => {
    const width = progressBarBg.clientWidth;
    const clickX = e.offsetX;
    const duration = audioPlayer.duration;

    audioPlayer.currentTime = (clickX / width) * duration;
});

audioPlayer.addEventListener('ended', playNextSong);

// Utility
function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}
function capitalize(s) {
    return s[0].toUpperCase() + s.slice(1);
}

// Fallback init for UI if models take too long (for UX)
setTimeout(() => {
    if (!isDetecting && currentMood === 'neutral' && playlist.length === 0) {
        handleMoodChange('neutral'); // load initial
    }
}, 3000);
