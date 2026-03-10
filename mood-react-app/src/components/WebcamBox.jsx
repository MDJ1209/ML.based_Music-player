import React, { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import * as faceapi from '@vladmandic/face-api';
import { Camera, RefreshCw } from 'lucide-react';

export default function WebcamBox({ mood, setMood }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [isWarmingUp, setIsWarmingUp] = useState(true);
    const [cameraActive, setCameraActive] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [stream, setStream] = useState(null);

    // Load models on mount
    useEffect(() => {
        const loadModels = async () => {
            try {
                // Explicitly set WebGL backend for efficient execution
                await tf.setBackend('webgl');
                await tf.ready();
                console.log('TensorFlow backend set to:', tf.getBackend());

                await Promise.all([
                    faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
                    faceapi.nets.faceExpressionNet.loadFromUri('/models'),
                    faceapi.nets.faceLandmark68Net.loadFromUri('/models')
                ]);
                setIsWarmingUp(false);
            } catch (e) {
                console.error("Model load error", e);
                setErrorMsg("Failed to load AI models.");
            }
        };
        loadModels();
    }, []);

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
            setStream(mediaStream);
            setCameraActive(true);
        } catch (err) {
            console.error(err);
            setErrorMsg("Camera access denied: " + err.message);
        }
    };

    // Attach stream once video element is rendered
    useEffect(() => {
        if (cameraActive && videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [cameraActive, stream]);



    const handleVideoPlay = () => {
        let stabilityCount = 0;
        let lastMood = '';
        let canvasSized = false;

        setInterval(async () => {
            if (videoRef.current && canvasRef.current && !videoRef.current.paused) {
                const videoWidth = videoRef.current.videoWidth;
                const videoHeight = videoRef.current.videoHeight;

                if (videoWidth > 0 && !canvasSized) {
                    faceapi.matchDimensions(canvasRef.current, { width: videoWidth, height: videoHeight });
                    canvasSized = true;
                }

                const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.1 }); // Ultra sensitive
                const detections = await faceapi.detectAllFaces(
                    videoRef.current,
                    options
                ).withFaceLandmarks().withFaceExpressions();

                if (canvasSized && detections && detections.length > 0) {
                    const displaySize = { width: videoWidth, height: videoHeight };
                    const resizedDetections = faceapi.resizeResults(detections, displaySize);
                    const context = canvasRef.current.getContext('2d');
                    context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

                    // Draw authentic bounding boxes and face map
                    faceapi.draw.drawDetections(canvasRef.current, resizedDetections);
                    faceapi.draw.drawFaceLandmarks(canvasRef.current, resizedDetections);

                    // --- Authentic Geometric Facial Mapping ---
                    const pts = detections[0].landmarks.positions;
                    const getDist = (p1, p2) => Math.hypot(p1.x - p2.x, p1.y - p2.y);

                    // Normalization reference (Inner eye distance)
                    const eyeDist = getDist(pts[39], pts[42]);

                    // Mouth Analysis
                    const mouthWidth = getDist(pts[48], pts[54]);
                    const mouthCornersY = (pts[48].y + pts[54].y) / 2;
                    const mouthCenterY = (pts[51].y + pts[57].y) / 2;
                    const mouthCurve = (mouthCornersY - mouthCenterY) / mouthWidth; // Negative = Smile, Positive = Frown

                    // Eyebrow Analysis
                    const browDist = getDist(pts[21], pts[22]);
                    const browRatio = browDist / eyeDist; // Smaller = Knitted/Angry
                    const avgEyeY = (pts[39].y + pts[42].y) / 2;
                    const avgBrowY = (pts[21].y + pts[22].y) / 2;
                    const browHeightRatio = (avgEyeY - avgBrowY) / eyeDist; // Larger = Raised/Surprised

                    // Fallback to Neural Network base
                    const expressions = detections[0].expressions;
                    let dominantExpression = 'neutral';
                    let maxScore = 0.15;
                    for (const [expr, score] of Object.entries(expressions)) {
                        if (score > maxScore) {
                            maxScore = score;
                            dominantExpression = expr;
                        }
                    }

                    // Apply precise geometry overrides
                    let mappedMood = dominantExpression;

                    if (mouthCurve < -0.1) {
                        mappedMood = 'happy'; // Wide smile required
                    } else if (browRatio < 0.70) {
                        mappedMood = 'angry'; // Inner eyebrows pulled together (more sensitive)
                    } else if (mouthCurve > 0.02) {
                        mappedMood = 'sad'; // Lips moving down distinctly (more sensitive)
                    } else if (browHeightRatio > 0.55) {
                        mappedMood = 'chill'; // Eyebrows raised high (more relaxed)
                    }

                    // Map any neural net outliers explicitly
                    if (mappedMood === 'disgusted') mappedMood = 'angry';
                    if (mappedMood === 'surprised' || mappedMood === 'fearful') mappedMood = 'chill';

                    // Update UI authentically
                    if (mappedMood === lastMood) {
                        stabilityCount++;
                        // Require holding expression for ~0.6 seconds to switch songs (prevents flickering)
                        if (stabilityCount >= 6 && mappedMood !== mood) {
                            setMood(mappedMood);
                            stabilityCount = 0;
                        }
                    } else {
                        lastMood = mappedMood;
                        stabilityCount = 0;
                    }

                } else if (canvasSized) {
                    const context = canvasRef.current.getContext('2d');
                    context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                }
            }
        }, 100);
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 relative z-10 z-20">

            {!cameraActive ? (
                <div className="text-center bg-black/50 p-8 rounded-2xl backdrop-blur-md border border-white/10">
                    <Camera size={64} className="mx-auto mb-4 text-white/50" />
                    <h2 className="text-2xl font-bold mb-2">Webcam Sync</h2>
                    <p className="text-white/60 mb-6 max-w-sm mx-auto">
                        Enable your webcam to allow the AI to detect your real-time emotion and auto-generate a live playlist.
                    </p>
                    <button
                        disabled={isWarmingUp}
                        onClick={startCamera}
                        className="bg-white text-black px-6 py-3 rounded-full font-bold flex items-center justify-center gap-2 w-full hover:scale-105 transition disabled:opacity-50"
                    >
                        {isWarmingUp ? <><RefreshCw className="animate-spin" size={20} /> Loading AI Models...</> : "Start Detection"}
                    </button>
                    {errorMsg && <p className="text-red-400 mt-4 text-sm">{errorMsg}</p>}
                </div>
            ) : (
                <div className="relative w-full max-w-2xl aspect-video rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border-2 border-white/20 relative z-20 group">
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        onPlay={handleVideoPlay}
                        className="w-full h-full object-cover transform -scale-x-100"
                    />

                    {/* Canvas for drawing the face lines */}
                    <canvas
                        ref={canvasRef}
                        className="absolute top-0 left-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none z-30"
                    />

                    {/* Scanning Overlay indicator */}
                    <div className="absolute top-4 left-4 bg-black/60 backdrop-blur px-4 py-2 rounded-full border border-white/20 flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-green-400 animate-pulseFast shadow-[0_0_10px_#4ade80]"></div>
                        <span className="text-sm font-semibold tracking-wider text-white">ANALYZING</span>
                    </div>

                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-xl border border-white/20 px-8 py-3 rounded-2xl">
                        <p className="text-xs text-white/60 uppercase tracking-widest mb-1 text-center">Detected Mood</p>
                        <h3 className="text-3xl font-bold text-white text-center capitalize drop-shadow-md">{mood}</h3>
                    </div>
                </div>
            )}
        </div>
    );
}
