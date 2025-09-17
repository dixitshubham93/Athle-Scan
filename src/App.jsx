// App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from "react-router-dom";
import PushupTracker from "./components/PushupTracker";
import UploadedVideoPushupTracker from "./components/PushupTracker_video";
import LiveSitupTracker from "./components/situpTracker";
import UploadedVideoSitupTracker from "./components/situpTracker_video";
import UploadedVideoSquatTracker from "./components/squatsLive_video";
import LiveSquatTracker from "./components/squatsLive";


// Landing page with navigation buttons
const HomePage = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-r from-green-200 to-blue-200 p-6">
      <h1 className="text-4xl font-extrabold mb-8 text-gray-800">
        Fitness Tracker 🏋️
      </h1>
      <div className="flex flex-col gap-5 w-full max-w-xs">
        <Link
          to="/live-pushups"
          className="px-6 py-3 bg-blue-500 text-white text-center rounded-lg shadow-lg hover:bg-blue-600 transition"
        >
          Live Push-up Tracker
        </Link>
        <Link
          to="/uploaded-pushups"
          className="px-6 py-3 bg-green-500 text-white text-center rounded-lg shadow-lg hover:bg-green-600 transition"
        >
          Uploaded Video Push-up Tracker
        </Link>
        <Link
          to="/live-situps"
          className="px-6 py-3 bg-purple-500 text-white text-center rounded-lg shadow-lg hover:bg-purple-600 transition"
        >
          Live Sit-up Tracker
        </Link>
        <Link
          to="/uploaded-situps"
          className="px-6 py-3 bg-pink-500 text-white text-center rounded-lg shadow-lg hover:bg-pink-600 transition"
        >
          Uploaded Video Sit-up Tracker
        </Link>
        <Link
          to="/uploaded-squats"
          className="px-6 py-3 bg-pink-500 text-white text-center rounded-lg shadow-lg hover:bg-pink-600 transition"
        >
          Uploaded Video squats Tracker
        </Link>
        <Link
          to="/squats-live"
          className="px-6 py-3 bg-pink-500 text-white text-center rounded-lg shadow-lg hover:bg-pink-600 transition"
        >
           squats Tracker
        </Link>
        
      </div>
    </div>
  );
};

// Wrapper to add Back to Home button
const PageWrapper = ({ children }) => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-start bg-gray-100 p-6">
      <button
        onClick={() => navigate("/")}
        className="mb-4 px-4 py-2 bg-gray-700 text-white rounded-lg shadow hover:bg-gray-800 transition"
      >
        ← Back to Home
      </button>
      {children}
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/live-pushups"
          element={
            <PageWrapper>
              <PushupTracker />
            </PageWrapper>
          }
        />
        <Route
          path="/uploaded-pushups"
          element={
            <PageWrapper>
              <UploadedVideoPushupTracker />
            </PageWrapper>
          }
        />
        <Route
          path="/live-situps"
          element={
            <PageWrapper>
              <LiveSitupTracker />
            </PageWrapper>
          }
        />
        <Route
          path="/uploaded-situps"
          element={
            <PageWrapper>
              <UploadedVideoSitupTracker />
            </PageWrapper>
          }
        />
        <Route
          path="/squats-live"
          element={
            <PageWrapper>
              <LiveSquatTracker />
            </PageWrapper>
          }
        />
        <Route
          path="/uploaded-squats"
          element={
            <PageWrapper>
              <UploadedVideoSquatTracker />
            </PageWrapper>
          }
        />
        
      </Routes>
      
    </Router>
  );
}

export default App;
