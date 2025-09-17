import React, { useRef, useState, useEffect } from "react";
import { Pose } from "@mediapipe/pose";

const UploadedVideoPushupTracker = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [count, setCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const countRef = useRef(0);
  const startTorsoYRef = useRef(null);
  const startShoulderYRef = useRef(null);
  const stateRef = useRef("up"); // "up" or "down"

  const poseRef = useRef(null);

  // Angle calculation
  const calculateAngle = (a, b, c) => {
    const radians =
      Math.atan2(c.y - b.y, c.x - b.x) -
      Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs((radians * 180.0) / Math.PI);
    if (angle > 180) angle = 360 - angle;
    return angle;
  };

  // Skeleton drawing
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
    if (!canvasRef.current || !results.poseLandmarks) return;

    const ctx = canvasRef.current.getContext("2d");
    ctx.save();
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    ctx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

    drawSkeleton(ctx, results.poseLandmarks);

    const shoulder = results.poseLandmarks[12];
    const elbow = results.poseLandmarks[14];
    const wrist = results.poseLandmarks[16];
    const leftHip = results.poseLandmarks[23];
    const rightHip = results.poseLandmarks[24];

    const elbowAngle = calculateAngle(shoulder, elbow, wrist);
    const torsoY = (leftHip.y + rightHip.y) / 2;
    const shoulderY = shoulder.y;

    // Initialize start pose
    if (!startTorsoYRef.current && elbowAngle > 160) {
      startTorsoYRef.current = torsoY;
      startShoulderYRef.current = shoulderY;
      return;
    }
    if (!startTorsoYRef.current) {
      ctx.restore();
      return;
    }

    // Thresholds
    const elbowDownAngle = 140; // elbow less than this = down
    const elbowUpAngle = 160;   // elbow greater than this = up

    // State machine (elbow-angle only)
    if (stateRef.current === "up" && elbowAngle < elbowDownAngle) {
      stateRef.current = "down";
    } else if (stateRef.current === "down" && elbowAngle > elbowUpAngle) {
      stateRef.current = "up";
      countRef.current += 1;
      setCount(countRef.current);
    }

    // Debug info
    ctx.fillStyle = "blue";
    ctx.font = "20px Arial";
    ctx.fillText(`Elbow: ${Math.round(elbowAngle)}`, 10, 30);
    ctx.fillText(`TorsoY: ${torsoY.toFixed(3)}`, 10, 60);
    ctx.fillText(`ShoulderY: ${shoulderY.toFixed(3)}`, 10, 90);
    ctx.fillText(`State: ${stateRef.current}`, 10, 120);
    ctx.fillText(`Count: ${countRef.current}`, 10, 150);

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
          if (video.paused || video.ended) {
            requestAnimationFrame(processFrame);
            return;
          }
          if (poseRef.current) await poseRef.current.send({ image: video });
          requestAnimationFrame(processFrame);
        };
        processFrame();
      });
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="flex flex-col items-center">
      <h2 className="text-xl font-bold mb-2">Push-up Counter (Uploaded Video)</h2>
      <input type="file" accept="video/*" onChange={handleVideoUpload} />

      {uploadProgress > 0 && (
        <div style={{ width: "300px", border: "1px solid #ccc", margin: "10px 0" }}>
          <div
            style={{
              width: `${uploadProgress}%`,
              background: "green",
              height: "20px",
              transition: "width 0.3s",
            }}
          />
        </div>
      )}

      <div style={{ position: "relative" }}>
        <video ref={videoRef} width="640" height="480" style={{ display: "block" }} muted />
        <canvas
          ref={canvasRef}
          width="640"
          height="480"
          style={{ position: "absolute", top: 0, left: 0 }}
        />
      </div>

      <h2 className="text-xl font-bold mt-4">Push-ups: {count}</h2>
      <button
        onClick={() => {
          const video = videoRef.current;
          if (paused) video.play();
          else video.pause();
          setPaused(!paused);
        }}
        className="mt-2 px-4 py-2 bg-yellow-500 text-white rounded"
      >
        {paused ? "Resume" : "Pause"}
      </button>
    </div>
  );
};

export default UploadedVideoPushupTracker;
