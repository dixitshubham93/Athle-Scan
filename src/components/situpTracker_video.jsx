import React, { useRef, useState, useEffect } from "react";
import { Pose } from "@mediapipe/pose";

const UploadedVideoSitupTracker = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [count, setCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const countRef = useRef(0);
  const stateRef = useRef("up"); // "up" or "down"
  const poseRef = useRef(null);

  // Angle calculation function
  const calculateAngle = (a, b, c) => {
    const radians =
      Math.atan2(c.y - b.y, c.x - b.x) -
      Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs((radians * 180.0) / Math.PI);
    if (angle > 180) angle = 360 - angle;
    return angle;
  };

  // Draw skeleton
  const drawSkeleton = (ctx, landmarks) => {
    const drawLine = (i, j) => {
      ctx.beginPath();
      ctx.moveTo(landmarks[i].x * ctx.canvas.width, landmarks[i].y * ctx.canvas.height);
      ctx.lineTo(landmarks[j].x * ctx.canvas.width, landmarks[j].y * ctx.canvas.height);
      ctx.strokeStyle = "red";
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    drawLine(11, 13); drawLine(13, 15);
    drawLine(12, 14); drawLine(14, 16);
    drawLine(11, 12); drawLine(11, 23); drawLine(12, 24);
    drawLine(23, 24); drawLine(23, 25); drawLine(25, 27);
    drawLine(24, 26); drawLine(26, 28);
  };

  const onResults = (results) => {
    if (!canvasRef.current || !results.poseLandmarks || paused) return;

    const ctx = canvasRef.current.getContext("2d");
    ctx.save();
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    ctx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

    drawSkeleton(ctx, results.poseLandmarks);

    const landmarks = results.poseLandmarks;

    // Torso angle: hip -> shoulder -> nose
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    const midHip = { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 };

    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const midShoulder = { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2 };

    const nose = landmarks[0];

    const torsoAngle = calculateAngle(midHip, midShoulder, nose);

    // State machine
    if (stateRef.current === "up" && torsoAngle < 140) { // torso bent forward
      stateRef.current = "down";
    } else if (stateRef.current === "down" && torsoAngle > 155) { // back upright
      stateRef.current = "up";
      countRef.current += 1;
      setCount(countRef.current);
    }

    // Debug info
    ctx.fillStyle = "blue";
    ctx.font = "20px Arial";
    ctx.fillText(`TorsoAngle: ${torsoAngle.toFixed(1)}°`, 10, 30);
    ctx.fillText(`State: ${stateRef.current}`, 10, 60);
    ctx.fillText(`Count: ${countRef.current}`, 10, 90);

    ctx.restore();
  };

  useEffect(() => {
    poseRef.current = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });
    poseRef.current.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      enableSegmentation: false,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    poseRef.current.onResults(onResults);
  }, []);

  const handleVideoUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploadProgress(0);
    countRef.current = 0;
    setCount(0);
    stateRef.current = "up";

    const reader = new FileReader();

    reader.onprogress = (e) => {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 100);
        setUploadProgress(percent);
      }
    };

    reader.onloadend = () => {
      const video = videoRef.current;
      video.src = URL.createObjectURL(file);
      video.load();

      video.addEventListener("loadedmetadata", () => video.play());

      video.addEventListener("play", () => {
        const processFrame = async () => {
          if (video.paused || video.ended) return;
          if (poseRef.current) await poseRef.current.send({ image: video });
          requestAnimationFrame(processFrame);
        };
        processFrame();
      });
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="flex flex-col items-center mt-4">
      <h2 className="text-xl font-bold mb-2">Sit-up Counter (Uploaded Video)</h2>
      <input type="file" accept="video/*" onChange={handleVideoUpload} className="mb-4" />

      {uploadProgress > 0 && (
        <div className="w-72 border border-gray-300 rounded overflow-hidden mb-4">
          <div
            className="bg-green-500 h-5 transition-all"
            style={{ width: `${uploadProgress}%` }}
          ></div>
        </div>
      )}

      <div className="relative">
        <video
          ref={videoRef}
          width="640"
          height="480"
          style={{ display: "none" }}
          muted
        />
        <canvas
          ref={canvasRef}
          width="640"
          height="480"
          className="absolute top-0 left-0"
        />
      </div>

      <h2 className="text-xl font-bold mt-4">Sit-ups: {count}</h2>

      <button
        onClick={() => {
          const video = videoRef.current;
          if (paused) video.play();
          else video.pause();
          setPaused(!paused);
        }}
        className="mt-2 px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition"
      >
        {paused ? "Resume" : "Pause"}
      </button>
    </div>
  );
};

export default UploadedVideoSitupTracker;
