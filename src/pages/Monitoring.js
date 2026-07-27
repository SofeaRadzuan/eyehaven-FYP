import "../styles/Monitoring.css";
import WebcamBox from "../components/WebcamBox";
import StatusCard from "../components/StatusCard";
import Navbar from "../components/Navbar";
import { useMonitoring } from "../context/MonitoringContext";

function Monitoring() {
  const {
    showBreakModal,
    setShowBreakModal,
    breakIntervalMinutes,
    breakDurationMinutes,
    breakReminderActive,
    startBreakReminder,
    stopBreakReminder,
    handleBreakIntervalChange,
    handleBreakDurationChange,

    showBreakPrompt,
    missedBreakCount,
    breakTakenCount,
    isOnBreak,
    breakSecondsLeft,
    handleStartBreak,
    handleSkipBreak,

    distanceStatus,
    monitoringState,
    countdown,
    sessionSeconds,
    faceStatus,
    postureStatus,
    backendConnected,
    cameraFrame,

    startCalibration,
    stopMonitoring,
  } = useMonitoring();

  return (
    <div className="monitoring-page">
      <Navbar />

      <div className="dashboard-area">
        <div
          className={`face-status-pill ${
            faceStatus === "Detected" ? "detected" : "not-detected"
          }`}
        >
          <div className="status-dot"></div>
          <span>
            {faceStatus === "Detected" ? "Face Detected" : "Face Not Detected"}
          </span>
        </div>

        <main className="monitoring-container">
          <WebcamBox
            monitoringState={monitoringState}
            countdown={countdown}
            cameraFrame={cameraFrame}
            startCalibration={startCalibration}
            stopMonitoring={stopMonitoring}
            postureStatus={postureStatus}
            distanceStatus={distanceStatus}
            faceStatus={faceStatus}
          />

          <section className="progress-panel">
            <div className="progress-card">
              <h3>Your Progress</h3>

              <p
                className={
                  backendConnected
                    ? "backend-status connected"
                    : "backend-status disconnected"
                }
              >
                {backendConnected
                  ? "Backend Connected"
                  : "Backend Not Connected"}
              </p>

              <div className="session-card">
                <span>Current Session</span>

                <strong>
                  {monitoringState === "monitoring"
                    ? "Active"
                    : monitoringState === "calibrating"
                    ? "Calibrating"
                    : "Inactive"}
                </strong>

                <p>{sessionSeconds}s</p>

                {isOnBreak && (
                  <p className="break-active-text">
                    Break active: {Math.floor(breakSecondsLeft / 60)}m{" "}
                    {breakSecondsLeft % 60}s
                  </p>
                )}
              </div>

              <div className="status-row">
                <StatusCard
                  title="Posture"
                  value={isOnBreak ? "On Break" : postureStatus}
                  extraClass="posture-card"
                />

                <StatusCard
                  title="Distance"
                  value={isOnBreak ? "Paused" : distanceStatus}
                  extraClass="distance-card"
                />
              </div>
            </div>

            <button
              className={
                breakReminderActive
                  ? "break-reminder-button active"
                  : "break-reminder-button"
              }
              onClick={() => setShowBreakModal(true)}
            >
              {breakReminderActive
                ? "Break Reminder Active 🔔"
                : "Break Reminder 🔔"}
            </button>
          </section>
        </main>
      </div>

      {showBreakModal && (
        <div className="break-modal-overlay">
          <div className="break-modal">
            <button
              className="break-modal-close"
              onClick={() => setShowBreakModal(false)}
            >
              ×
            </button>

            <h2>Break Reminder</h2>
            <p>Set a reminder to rest your eyes during long screen sessions.</p>

            <div className="break-form-group">
              <label>Break Interval</label>
              <select
                value={breakIntervalMinutes}
                onChange={(e) =>
                  handleBreakIntervalChange(Number(e.target.value))
                }
              >
                <option value={15}>Every 15 minutes</option>
                <option value={20}>Every 20 minutes</option>
                <option value={30}>Every 30 minutes</option>
                <option value={45}>Every 45 minutes</option>
                <option value={60}>Every 60 minutes</option>
              </select>
            </div>

            <div className="break-form-group">
              <label>Break Duration</label>
              <select
                value={breakDurationMinutes}
                onChange={(e) =>
                  handleBreakDurationChange(Number(e.target.value))
                }
              >
                <option value={1}>1 minute</option>
                <option value={3}>3 minutes</option>
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
              </select>
            </div>

            <div className="break-status-box">
              <span>Status</span>
              <strong>{breakReminderActive ? "Active" : "Inactive"}</strong>
            </div>

            <div className="break-modal-actions">
              <button className="start-break-button" onClick={startBreakReminder}>
                Start Reminder
              </button>

              <button className="stop-break-button" onClick={stopBreakReminder}>
                Stop Reminder
              </button>
            </div>
          </div>
        </div>
      )}

      {showBreakPrompt && (
        <div className="break-modal-overlay">
          <div className="break-modal">
            <h2>Time for an eye break 👀</h2>

            <p>
              Look away from your screen and rest your eyes for{" "}
              {breakDurationMinutes} minutes.
            </p>

            <div className="break-status-box">
              <span>Break Response</span>
              <strong>
                Taken: {breakTakenCount} | Missed: {missedBreakCount}
              </strong>
            </div>

            <div className="break-modal-actions">
              <button className="start-break-button" onClick={handleStartBreak}>
                Start Break
              </button>

              <button className="stop-break-button" onClick={handleSkipBreak}>
                Skip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Monitoring;