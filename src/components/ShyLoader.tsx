import React, { useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

// 🎮 Sneaky Load (Retro Blue & White Pixel Edition)
const ShyLoader: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement("canvas"));
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);

  const [progress, setProgress] = useState(0);
  const [isWatching, setIsWatching] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [message, setMessage] = useState("INITIALIZING CAMERA...");
  const [lookCount, setLookCount] = useState(0);
  const [showPunishment, setShowPunishment] = useState(false);

  const darkFrameCountRef = useRef(0);
  const brightFrameCountRef = useRef(0);

  // ---------------------------
  // Setup FaceLandmarker & Video
  // ---------------------------
  useEffect(() => {
    const init = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        const faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          },
          runningMode: "VIDEO",
          numFaces: 1,
        });

        faceLandmarkerRef.current = faceLandmarker;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadeddata = () => {
            requestAnimationFrame(detectLoop);
            setMessage("DON’T LOOK AT ME...");
          };
        }
      } catch (error) {
        console.error(error);
        setMessage("CAMERA ACCESS DENIED ❌");
      }
    };

    init();
  }, []);

  // ---------------------------
  // Detection Loop
  // ---------------------------
  const detectLoop = async () => {
    if (!videoRef.current || !faceLandmarkerRef.current) {
      requestAnimationFrame(detectLoop);
      return;
    }

    const nowInMs = Date.now();
    const results = faceLandmarkerRef.current.detectForVideo(
      videoRef.current,
      nowInMs
    );

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    if (video && ctx) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let total = 0;
      for (let i = 0; i < frame.data.length; i += 4) {
        total += (frame.data[i] + frame.data[i + 1] + frame.data[i + 2]) / 3;
      }
      const avgBrightness = total / (frame.data.length / 4);
      const isReallyDark = avgBrightness < 20;

      if (isReallyDark) {
        darkFrameCountRef.current++;
        brightFrameCountRef.current = 0;
      } else {
        brightFrameCountRef.current++;
        darkFrameCountRef.current = 0;
      }

      const isCovered = darkFrameCountRef.current > 15;

      if (isCovered) {
        setIsPaused(true);
        setMessage("HA! YOU TRIED TO HIDE 😈");
      } else if (results.faceLandmarks && results.faceLandmarks.length > 0) {
        setIsPaused(false);
        setIsWatching(true);
      } else {
        setIsPaused(false);
        setIsWatching(false);
      }
    }

    requestAnimationFrame(detectLoop);
  };

  // ---------------------------
  // Progress Controller
  // ---------------------------
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setMessage("LOADING COMPLETE! 🚀");
          setTimeout(() => {
            window.location.href = "https://slowroads.io/";
          }, 1500);
          return 100;
        }

        const increment = isWatching ? 0.05 : 0.5;
        return Math.min(prev + increment, 100);
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isWatching, isPaused]);

  // ---------------------------
  // Dynamic Behavior Messages
  // ---------------------------
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      if (isWatching) {
        setMessage(
          [
            "STOP STARING 👀",
            "I’M SHY WHEN YOU WATCH 😳",
            "LOOK AWAY, PLAYER 🙈",
          ][Math.floor(Math.random() * 3)]
        );
        setLookCount((c) => c + 1);
      } else {
        setMessage(
          [
            "GOOD! KEEP LOOKING AWAY 😎",
            "SPEED BOOST ACTIVATED ⚡",
            "NICE... KEEP IGNORING 😌",
          ][Math.floor(Math.random() * 3)]
        );
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [isWatching, isPaused]);

  useEffect(() => {
    if (lookCount >= 5) {
      setShowPunishment(true);
      setProgress(0);
      setLookCount(0);
      setMessage("🚨 RESET! YOU LOOKED TOO MUCH! 🚨");
      
      // Flash effect
      setTimeout(() => setShowPunishment(false), 2000);
    } else if (lookCount === 4) {
      setMessage("⚠️ FINAL WARNING! ONE MORE LOOK = RESET! ⚠️");
    } else if (lookCount === 3) {
      setMessage("⚠️ WARNING! 2 MORE LOOKS = RESET! ⚠️");
    }
  }, [lookCount]);

  // ---------------------------
  // Render
  // ---------------------------
  return (
    <div className={`flex flex-col items-center justify-center min-h-screen text-amber-100 text-center p-6 font-['Press_Start_2P'] select-none relative overflow-hidden transition-all ${showPunishment ? 'animate-pulse bg-red-900' : ''}`}>
      {/* Stardew Valley Background */}
      <div className="absolute inset-0" style={{
        backgroundImage: 'linear-gradient(to bottom, #1a1a2e 0%, #16213e 20%, #0f3460 40%, #2a9d8f 60%, #52b788 80%, #74c69d 100%)',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }} />
      
      {/* Background image */}
      <div className="absolute inset-0" style={{
        backgroundImage: `url(/images/bg.jpg), 
          linear-gradient(to bottom, transparent 0%, transparent 60%, rgba(34, 139, 34, 0.3) 70%, rgba(34, 139, 34, 0.5) 100%)`,
        backgroundSize: 'cover, 100% 100%',
        backgroundPosition: 'center, center',
        backgroundRepeat: 'no-repeat, no-repeat'
      }} />
      
      {/* Stars overlay */}
      <div className="absolute inset-0 opacity-20" style={{
        backgroundImage: 'radial-gradient(2px 2px at 20% 30%, white, transparent), radial-gradient(2px 2px at 60% 70%, white, transparent), radial-gradient(1px 1px at 50% 50%, white, transparent), radial-gradient(1px 1px at 80% 10%, white, transparent), radial-gradient(2px 2px at 90% 60%, white, transparent)',
        backgroundSize: '200px 200px'
      }} />
      
      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-black/30" />
      
      {/* Decorative wooden frame border */}
      <div className="absolute inset-8 border-8 border-amber-700 pointer-events-none" style={{
        boxShadow: 'inset 0 0 30px rgba(139, 69, 19, 0.3)',
        background: 'linear-gradient(to bottom, rgba(139, 69, 19, 0.1), transparent)'
      }} />

      {/* Punishment overlay */}
      {showPunishment && (
        <div className="absolute inset-0 bg-red-600/50 z-50 flex items-center justify-center animate-pulse">
          <div className="text-6xl font-bold text-white pixel-shadow">
            RESET!
          </div>
        </div>
      )}

      {/* Stardew Valley Style Title */}
      <div className="relative z-10 mb-8">
        <div className="relative inline-block">
          {/* Wooden banner background */}
          <div className="absolute inset-0 bg-gradient-to-b from-amber-700 via-amber-800 to-amber-900 transform -skew-y-1" style={{
            boxShadow: '0 4px 0 #5D4037, 0 6px 0 rgba(0,0,0,0.5)',
            border: '4px solid #6D4C41',
            borderRadius: '8px'
          }} />
          
          <h1 className="relative px-12 py-4 text-4xl md:text-6xl font-bold tracking-wider" style={{
            fontFamily: "'PixelFont', 'Press Start 2P', monospace",
            color: '#FFF9C4',
            textShadow: `
              3px 3px 0 #795548,
              4px 4px 0 #5D4037,
              5px 5px 0 #4E342E
            `,
            letterSpacing: '0.05em'
          }}>
            SNEAKY LOAD
          </h1>
        </div>
        
        <div className="mt-4 flex justify-center gap-2 text-sm text-lime-300" style={{
          textShadow: '2px 2px 0 #4E342E'
        }}>
          <span>★</span>
          <span className="tracking-wider">A Pixel Adventure</span>
          <span>★</span>
        </div>
      </div>

      {/* Wooden TV Frame video display */}
      <div className="relative mb-8 z-10">
        <div className="border-8 border-amber-900 p-4 bg-gradient-to-b from-amber-950 to-stone-900" style={{
          boxShadow: '6px 6px 0 rgba(0, 0, 0, 0.6), 0 4px 0 #5D4037'
        }}>
          <div className="relative border-4 border-yellow-700 bg-black" style={{
            boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.5)'
          }}>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-[640px] h-[480px] pixel-perfect"
              style={{ objectFit: "cover", filter: 'contrast(1.1) saturate(1.2)', transform: 'scaleX(-1)' }}
            />
            <div className="absolute top-0 left-0 w-full h-full bg-cyan-400/5 animate-scan pointer-events-none" />
            
            {/* Corner decorations */}
            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-lime-500" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-lime-500" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-lime-500" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-lime-500" />
          </div>
        </div>
        
        {/* Wooden TV stand */}
        <div className="mx-auto w-32 h-4 bg-amber-900 border-2 border-amber-950 pixel-shadow" />
        <div className="mx-auto w-40 h-2 bg-stone-900 border-2 border-stone-950" />
      </div>

      {/* Retro progress bar with pixel art style */}
      <div className="w-full max-w-md mb-6 z-10">
        <div className="mb-2 flex justify-between text-xs">
          <span className="text-lime-300">◄ PROGRESS ►</span>
          <div className="flex gap-4">
            <span className={`font-mono ${lookCount >= 3 ? 'text-red-400 animate-pulse' : 'text-amber-300'}`}>
              LOOKS: {lookCount}/5 {lookCount >= 3 ? '⚠️' : ''}
            </span>
            <span className="text-amber-300 font-mono">{Math.floor(progress)}%</span>
          </div>
        </div>
        <div className="h-8 bg-stone-900 border-4 border-amber-700 relative pixel-shadow overflow-hidden">
          {/* Progress bar background pattern */}
          <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 4px, #D4AF37 4px, #D4AF37 8px)'
          }} />
          
          <div
            className={`h-full relative transition-all duration-150 ${
              isPaused
                ? "bg-red-600"
                : isWatching
                ? "bg-orange-500"
                : "bg-gradient-to-r from-lime-500 to-green-500"
            }`}
            style={{ 
              width: `${progress}%`,
              boxShadow: isPaused ? 'none' : 'inset 0 0 10px rgba(255, 255, 255, 0.3)',
              imageRendering: 'pixelated'
            }}
          >
            {/* Progress bar pattern */}
            <div className="absolute inset-0" style={{
              backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(255, 255, 255, 0.2) 8px, rgba(255, 255, 255, 0.2) 16px)'
            }} />
          </div>
        </div>
      </div>

      {/* Status message with retro display */}
      <div className="relative z-10 mb-6 max-w-lg">
        <div className="bg-stone-900 border-4 border-amber-700 p-4 pixel-shadow" style={{
          boxShadow: '4px 4px 0 rgba(0,0,0,0.6)'
        }}>
          <p className="text-sm md:text-base text-yellow-100 leading-relaxed pixel-text">
            {message}
          </p>
        </div>
      </div>

      {/* Status indicators with pixel art style */}
      <div className="flex gap-4 items-center justify-center mb-8 z-10">
        <div className={`px-4 py-2 border-4 text-xs pixel-shadow ${
          isPaused 
            ? 'border-red-600 bg-red-950 text-red-300' 
            : isWatching 
            ? 'border-orange-600 bg-orange-950 text-orange-300 animate-pulse' 
            : 'border-lime-600 bg-green-950 text-lime-300'
        }`}>
          <div className="flex items-center gap-2">
            <span className="text-lg">
              {isPaused ? "⚠️" : isWatching ? "👁️" : "🙈"}
            </span>
            <span className="pixel-text">
              {isPaused
                ? "BLOCKED"
                : isWatching
                ? "WATCHING"
                : "LOADING"}
            </span>
          </div>
        </div>
        
        {!isPaused && !isWatching && (
          <div className="px-3 py-2 border-4 border-lime-600 bg-green-950 text-lime-300 text-xs pixel-shadow">
            <span className="animate-pulse">⚡ BOOST ACTIVE ⚡</span>
          </div>
        )}
      </div>

      {/* Credits and decorations */}
      <div className="relative z-10 space-y-2">
        <div className="flex justify-center gap-4 text-xs text-amber-400 opacity-70">
          <span>▲</span>
          <span>▼</span>
          <span>◄</span>
          <span>►</span>
          <span>[A]</span>
          <span>[B]</span>
        </div>
        <p className="text-xs opacity-60 text-lime-400 pixel-text">
          © 2025 SNEAKY STUDIOS™
        </p>
        <p className="text-xs opacity-40 text-amber-400">
          ★ PIXEL PERFECT LOADING ★
        </p>
      </div>
    </div>
  );
};

export default ShyLoader;
