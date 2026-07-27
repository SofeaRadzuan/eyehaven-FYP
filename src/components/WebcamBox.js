import React from "react";
import { FaVideo } from "react-icons/fa";
import calibrationGuide from "../assets/calibration-guide.png";

function WebcamBox({
  monitoringState,
  countdown,
  cameraFrame,
  startCalibration,
  stopMonitoring,
  postureStatus,
  distanceStatus,
  faceStatus,
}) {
  const getOverlayClass = () => {
    if (faceStatus === "Not Detected") {
      return "danger";
    }

    if (distanceStatus === "Too Close") {
      return "danger";
    }

    if (postureStatus === "Slouching" || postureStatus === "Tilted") {
      return "warning";
    }

    if (postureStatus === "Good" && distanceStatus === "Optimal") {
      return "good";
    }

    return "neutral";
  };

  return (
    <section className="camera-panel">
      <div className="camera-box">
        {monitoringState === "idle" && (
          <>
            <FaVideo className="camera-icon" />
            <p>Ready to monitor your screen habits?</p>

            <p className="monitoring-note">
              Monitoring continues in the background even when you open other EyeHaven pages, browser tabs, or applications. Click Stop Monitoring to end the session.
            </p>

            <button onClick={startCalibration}>
              Start Monitoring
            </button>
          </>
        )}

        {monitoringState === "calibrating" && (
          <div className="calibration-card">
            <img
              src={calibrationGuide}
              alt="Correct sitting posture and laptop distance guide"
              className="calibration-guide-image"
            />

            <p className="calibration-short-note">
              Sit upright, keep your face and shoulders visible, and stay about
              50–70 cm from the screen.
            </p>

            <p className="countdown-text">
              Calibration will start in {countdown} seconds...
            </p>
          </div>
        )}

        {monitoringState === "monitoring" && (
          <>
            <div
              className={`webcam-placeholder posture-overlay ${getOverlayClass()}`}
            >
              {cameraFrame ? (
                <img
                  src={`data:image/jpeg;base64,${cameraFrame}`}
                  alt="Python Webcam"
                  className="python-camera-feed"
                />
              ) : (
                <>
                  <FaVideo className="camera-icon" />
                  <p>Monitoring is running through Python backend</p>
                </>
              )}
            </div>

            <button onClick={stopMonitoring}>Stop Monitoring</button>
          </>
        )}
      </div>
    </section>
  );
}

export default WebcamBox;