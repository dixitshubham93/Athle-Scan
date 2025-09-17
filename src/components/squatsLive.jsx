import React, { useRef, useState, useEffect } from "react";
import Webcam from "react-webcam";
import { Pose } from "@mediapipe/pose";

const LiveSquatTracker = () => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);

  const [count, setCount] = useState(0);
  const [paused, setPaused] = useState(false);

  const countRef = useRef(0);
  const stateRef = useRef("up"); // "up" or "down"

  const calculateAngle = (a, b, c) => {
    const radians =
      Math.atan2(c.y - b.y, c.x - b.x) -
      Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs((radians * 180.0) / Math.PI);
    if (angle > 180) angle = 360 - angle;
    return angle;
  };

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

    const hip = results.poseLandmarks[24];   // Right hip
    const knee = results.poseLandmarks[26];  // Right knee
    const ankle = results.poseLandmarks[28]; // Right ankle

    const kneeAngle = calculateAngle(hip, knee, ankle);

    if (stateRef.current === "up" && kneeAngle < 100) {
      stateRef.current = "down";
    } else if (stateRef.current === "down" && kneeAngle > 160) {
      stateRef.current = "up";
      countRef.current += 1;
      setCount(countRef.current);
    }

    ctx.fillStyle = "blue";
    ctx.font = "20px Arial";
    ctx.fillText(`KneeAngle: ${kneeAngle.toFixed(1)}°`, 10, 30);
    ctx.fillText(`State: ${stateRef.current}`, 10, 60);
    ctx.fillText(`Count: ${countRef.current}`, 10, 90);

    ctx.restore();
  };

  useEffect(() => {
    const pose = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });

    pose.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      enableSegmentation: false,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    pose.onResults(onResults);

    if (webcamRef.current && webcamRef.current.video) {
      const camera = new window.Camera(webcamRef.current.video, {
        onFrame: async () => {
          if (!paused) {
            await pose.send({ image: webcamRef.current.video });
          }
        },
        width: 640,
        height: 480,
      });
      camera.start();
    }
  }, [paused]);

  return (
    <div className="flex flex-col items-center mt-4">
      {!paused && (
        <Webcam ref={webcamRef} style={{ display: "none" }} mirrored />
      )}
      <canvas ref={canvasRef} width="640" height="480" />
      <h2 className="text-xl font-bold mt-4">Squats: {count}</h2>
      <button
        onClick={() => setPaused(!paused)}
        className="mt-2 px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition"
      >
        {paused ? "Resume" : "Pause"}
      </button>
    </div>
  );
};

export default LiveSquatTracker;
