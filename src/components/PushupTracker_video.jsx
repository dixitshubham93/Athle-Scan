import React, { useRef, useState, useEffect } from "react";
import { Pose } from "@mediapipe/pose";

const VideoPushupTracker = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [count, setCount] = useState(0);
  const [videoFile, setVideoFile] = useState(null);
  const isDownRef = useRef(false);
  const startTorsoYRef = useRef(null);
  const startShoulderYRef = useRef(null);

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
    drawLine(23, 24); drawLine(23, 25); drawLine(25, 27); drawLine(24, 26); drawLine(26, 28);
  };

  const onResults = (results) => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.save();
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    ctx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

    if (results.poseLandmarks) {
      drawSkeleton(ctx, results.poseLandmarks);

      const shoulder = results.poseLandmarks[12];
      const elbow = results.poseLandmarks[14];
      const wrist = results.poseLandmarks[16];
      const leftHip = results.poseLandmarks[23];
      const rightHip = results.poseLandmarks[24];

      const elbowAngle = calculateAngle(shoulder, elbow, wrist);
      const torsoY = (leftHip.y + rightHip.y) / 2;
      const shoulderY = shoulder.y;

      if (!startTorsoYRef.current) startTorsoYRef.current = torsoY;
      if (!startShoulderYRef.current) startShoulderYRef.current = shoulderY;

      const downThreshold = startTorsoYRef.current + 0.05;
      const shoulderDownThreshold = startShoulderYRef.current + 0.03;
      const upThreshold = startTorsoYRef.current;

      if (
        elbowAngle < 150 &&
        !isDownRef.current &&
        torsoY > downThreshold &&
        shoulderY > shoulderDownThreshold
      ) isDownRef.current = true;

      if (
        elbowAngle > 160 &&
        isDownRef.current &&
        torsoY <= upThreshold &&
        shoulderY <= startShoulderYRef.current
      ) {
        setCount((prev) => prev + 1);
        isDownRef.current = false;
      }

      ctx.fillStyle = "blue";
      ctx.font = "20px Arial";
      ctx.fillText(`Elbow: ${Math.round(elbowAngle)}`, 10, 30);
      ctx.fillText(`TorsoY: ${torsoY.toFixed(2)}`, 10, 60);
      ctx.fillText(`ShoulderY: ${shoulderY.toFixed(2)}`, 10, 90);
      ctx.fillText(`isDown: ${isDownRef.current}`, 10, 120);
      ctx.fillText(`Count: ${count}`, 10, 150);
    }
    ctx.restore();
  };

  useEffect(() => {
    if (!videoFile) return;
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

    if (videoRef.current) {
      const camera = new window.Camera(videoRef.current, {
        onFrame: async () => await pose.send({ image: videoRef.current }),
        width: 640,
        height: 480,
      });
      camera.start();
    }
  }, [videoFile]);

  return (
    <div className="flex flex-col items-center">
      <input
        type="file"
        accept="video/*"
        onChange={(e) => {
          if (e.target.files.length > 0) {
            setVideoFile(URL.createObjectURL(e.target.files[0]));
            setCount(0); // reset count for new video
          }
        }}
      />
      {videoFile && (
        <>
          <video ref={videoRef} src={videoFile} width="640" height="480" controls />
          <canvas ref={canvasRef} width="640" height="480" />
          <h2 className="text-xl font-bold mt-4">Push-ups: {count}</h2>
        </>
      )}
    </div>
  );
};

export default VideoPushupTracker;
