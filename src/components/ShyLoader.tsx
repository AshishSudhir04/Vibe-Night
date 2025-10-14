import React, { useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

// Main Shy Loader Component
const ShyLoader: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement("canvas"));
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);

  const [progress, setProgress] = useState(0);
  const [isWatching, setIsWatching] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [message, setMessage] = useState("Initializing camera...");
  const [lookCount, setLookCount] = useState(0);

  // Frame smoothing counters for brightness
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

        // Request webcam
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;

          // ✅ Wait until the video actually starts playing before detection
          videoRef.current.onloadeddata = () => {
            requestAnimationFrame(detectLoop);
            setMessage("Don't look at me... 😳");
          };
        }
      } catch (error) {
        console.error(error);
        setMessage("Camera access denied or not available.");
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

      // --- Average Brightness Detection ---
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let total = 0;
      for (let i = 0; i < frame.data.length; i += 4) {
        total += (frame.data[i] + frame.data[i + 1] + frame.data[i + 2]) / 3;
      }
      const avgBrightness = total / (frame.data.length / 4);
      const isReallyDark = avgBrightness < 20; // tune this if needed

      // --- Smooth the darkness signal ---
      if (isReallyDark) {
        darkFrameCountRef.current++;
        brightFrameCountRef.current = 0;
      } else {
        brightFrameCountRef.current++;
        darkFrameCountRef.current = 0;
      }

      // Only trigger pause if darkness lasts ~15 frames (≈0.25 sec)
      const isCovered = darkFrameCountRef.current > 15;

      // --- State Updates ---
      if (isCovered) {
        setIsPaused(true);
        setMessage("YOU THOUGHT YOU WERE SMART, UH?");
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
          setMessage("Loading complete! Redirecting...");
          setTimeout(() => {
            window.location.href = "https://slowroads.io/";
          }, 1500);
          return 100;
        }

        // Speed logic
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
          ["Stop staring 👀", "I’m shy when you’re watching 😳", "Look away please 🙈"][
            Math.floor(Math.random() * 3)
          ]
        );
        setLookCount((count) => count + 1);
      } else {
        setMessage(
          [
            "Good, keep looking away 😌",
            "See? Faster already ⚡",
            "That's better 😎",
          ][Math.floor(Math.random() * 3)]
        );
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [isWatching, isPaused]);

  // Reset loader if user keeps staring too long
  useEffect(() => {
    if (lookCount >= 5) {
      setProgress(0);
      setLookCount(0);
      setMessage("I ASKED YOU TO STOP LOOKING 😤");
    }
  }, [lookCount]);

  // ---------------------------
  // Render
  // ---------------------------
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-r from-pink-300 via-purple-300 to-indigo-400 text-center text-white p-6 transition-all">
      <h1 className="text-4xl font-bold mb-6">Shy Loader 😳</h1>

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-48 h-36 rounded-2xl shadow-lg border-2 border-white/40 mb-4"
        style={{ objectFit: "cover" }}
      />

      <div className="w-3/4 h-4 bg-white/30 rounded-full overflow-hidden mb-4">
        <div
          className={`h-full transition-all duration-200 ${
            isPaused
              ? "bg-gray-500"
              : isWatching
              ? "bg-yellow-400"
              : "bg-green-400"
          }`}
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      <p className="text-lg font-medium">{message}</p>

      <p className="mt-4 text-sm opacity-80">
        {isPaused
          ? "🚫 Camera Covered"
          : isWatching
          ? "👁️ Face Detected (Watching)"
          : "🙈 Not Watching (Speed Boost)"}
      </p>
    </div>
  );
};

export default ShyLoader;
