import { useState } from "react";
import "../styles/Settings.css";
import Navbar from "../components/Navbar";

function Settings() {
  const [alertSensitivity, setAlertSensitivity] = useState("Medium");
  const [alertCooldown, setAlertCooldown] = useState("10 seconds");

  const [tooCloseAlert, setTooCloseAlert] = useState(true);
  const [poorPostureAlert, setPoorPostureAlert] = useState(true);
  const [tiltedAlert, setTiltedAlert] = useState(true);
  const [faceAlert, setFaceAlert] = useState(true);
  const [breakAlert, setBreakAlert] = useState(true);

  const handleClearHistory = () => {
    alert("Clear session history feature can be connected later.");
  };

  const handleResetSettings = () => {
    setAlertSensitivity("Medium");
    setAlertCooldown("10 seconds");
    setTooCloseAlert(true);
    setPoorPostureAlert(true);
    setTiltedAlert(true);
    setFaceAlert(true);
    setBreakAlert(true);

    alert("Settings have been reset.");
  };

  return (
    <div className="settings-page">
      <Navbar />

      <main className="settings-content">
        <section className="settings-header">
          <h1>Settings</h1>
          <p>Customize how EyeHaven supports your screen habits.</p>
        </section>

        <section className="settings-grid">
          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">🖥</div>

              <div>
                <h2>Monitoring Settings</h2>
                <p>Fine-tune how EyeHaven monitors your screen habits.</p>
              </div>
            </div>

            <div className="settings-row">
              <div>
                <span>Alert Sensitivity</span>
                <small>Controls how fast alerts appear.</small>
              </div>

              <select
                value={alertSensitivity}
                onChange={(e) => setAlertSensitivity(e.target.value)}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </div>

            <div className="settings-row">
              <div>
                <span>Alert Cooldown</span>
                <small>Controls how often alerts repeat.</small>
              </div>

              <select
                value={alertCooldown}
                onChange={(e) => setAlertCooldown(e.target.value)}
              >
                <option>10 seconds</option>
                <option>20 seconds</option>
                <option>30 seconds</option>
              </select>
            </div>

            <div className="settings-row">
              <div>
                <span>Auto-save on Stop</span>
                <small>Session saves when Stop Monitoring is clicked.</small>
              </div>

              <strong className="enabled-text">Enabled</strong>
            </div>

            <div className="settings-row">
              <div>
                <span>Recalibration Reminder</span>
                <small>Reminds users to set proper posture first.</small>
              </div>

              <strong className="enabled-text">Enabled</strong>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">🔔</div>

              <div>
                <h2>Notification Settings</h2>
                <p>Choose which alerts you want to receive.</p>
              </div>
            </div>

            <div className="toggle-row">
              <div>
                <span>Too Close Alert</span>
                <small>Notify when user is too close to screen.</small>
              </div>

              <button
                className={tooCloseAlert ? "toggle on" : "toggle"}
                onClick={() => setTooCloseAlert(!tooCloseAlert)}
              >
                <span></span>
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <span>Poor Posture Alert</span>
                <small>Notify when slouching is detected.</small>
              </div>

              <button
                className={poorPostureAlert ? "toggle on" : "toggle"}
                onClick={() => setPoorPostureAlert(!poorPostureAlert)}
              >
                <span></span>
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <span>Tilted Posture Alert</span>
                <small>Notify when head or shoulder is tilted.</small>
              </div>

              <button
                className={tiltedAlert ? "toggle on" : "toggle"}
                onClick={() => setTiltedAlert(!tiltedAlert)}
              >
                <span></span>
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <span>Face Not Detected Alert</span>
                <small>Notify when webcam cannot detect face.</small>
              </div>

              <button
                className={faceAlert ? "toggle on" : "toggle"}
                onClick={() => setFaceAlert(!faceAlert)}
              >
                <span></span>
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <span>Break Reminder Alert</span>
                <small>Notify when it is time to rest your eyes.</small>
              </div>

              <button
                className={breakAlert ? "toggle on" : "toggle"}
                onClick={() => setBreakAlert(!breakAlert)}
              >
                <span></span>
              </button>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">🔒</div>

              <div>
                <h2>Privacy & Safety</h2>
                <p>Understand what EyeHaven stores and does not store.</p>
              </div>
            </div>

            <div className="settings-row">
              <div>
                <span>Webcam Recording</span>
                <small>EyeHaven does not save webcam video.</small>
              </div>

              <strong className="privacy-text">Not recorded</strong>
            </div>

            <div className="settings-row">
              <div>
                <span>Stored Data</span>
                <small>Only monitoring results are saved.</small>
              </div>

              <strong className="privacy-text">Session results only</strong>
            </div>

            <div className="settings-row">
              <div>
                <span>Data Usage</span>
                <small>Used for insights and session history.</small>
              </div>

              <strong className="privacy-text">Insights & history</strong>
            </div>

            <div className="privacy-note">
              <span>🛡</span>
              <p>
                EyeHaven does not store webcam videos. Only posture, distance,
                alert count, and session duration are saved.
              </p>
            </div>

            <button className="danger-button" onClick={handleClearHistory}>
              Clear Session History
            </button>
          </div>

          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">⚙</div>

              <div>
                <h2>App Preferences</h2>
                <p>Adjust simple display preferences for comfort.</p>
              </div>
            </div>

            <div className="settings-row">
              <div>
                <span>Theme Mode</span>
                <small>Current app appearance.</small>
              </div>

              <strong className="enabled-text">Light Mode</strong>
            </div>

            <div className="settings-row">
              <div>
                <span>Font Size</span>
                <small>Current text size setting.</small>
              </div>

              <strong className="enabled-text">Default</strong>
            </div>

            <div className="settings-row">
              <div>
                <span>App Version</span>
                <small>Current EyeHaven prototype version.</small>
              </div>

              <strong className="enabled-text">1.0</strong>
            </div>

            <button className="settings-button" onClick={handleResetSettings}>
              Reset App Settings
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Settings;