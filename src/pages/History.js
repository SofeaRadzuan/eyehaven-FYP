import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import "../styles/History.css";
import Navbar from "../components/Navbar";
import { auth, db } from "../firebase";

function History() {
  const navigate = useNavigate();

  const [activeFilter, setActiveFilter] = useState("today");
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/login");
        return;
      }

      await loadSessions(user.uid);
    });

    return () => unsubscribe();
  }, [navigate]);

  const loadSessions = async (userId) => {
    try {
      setIsLoading(true);

      const sessionsRef = collection(db, "sessions");
      const q = query(sessionsRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);

      const sessionList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      sessionList.sort((a, b) => {
        const dateA = getDateFromTimestamp(a.createdAt || a.endTime);
        const dateB = getDateFromTimestamp(b.createdAt || b.endTime);
        return dateB - dateA;
      });

      setSessions(sessionList);
    } catch (error) {
      console.error("Error loading sessions:", error);
      alert("Failed to load session history.");
    } finally {
      setIsLoading(false);
    }
  };

  const getDateFromTimestamp = (timestamp) => {
    if (!timestamp) return new Date(0);

    if (timestamp.toDate) {
      return timestamp.toDate();
    }

    return new Date(timestamp);
  };

  const formatDate = (timestamp) => {
    const date = getDateFromTimestamp(timestamp);

    return date.toLocaleDateString("en-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (timestamp) => {
    const date = getDateFromTimestamp(timestamp);

    return date.toLocaleTimeString("en-MY", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (seconds) => {
    if (!seconds || seconds <= 0) return "0s";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes === 0) {
      return `${remainingSeconds}s`;
    }

    return `${minutes}m ${remainingSeconds}s`;
  };

  const isToday = (timestamp) => {
    const date = getDateFromTimestamp(timestamp);
    const today = new Date();

    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isThisWeek = (timestamp) => {
    const date = getDateFromTimestamp(timestamp);
    const today = new Date();

    const firstDayOfWeek = new Date(today);
    firstDayOfWeek.setDate(today.getDate() - today.getDay());
    firstDayOfWeek.setHours(0, 0, 0, 0);

    const lastDayOfWeek = new Date(firstDayOfWeek);
    lastDayOfWeek.setDate(firstDayOfWeek.getDate() + 7);

    return date >= firstDayOfWeek && date < lastDayOfWeek;
  };

  const getTotalAlerts = (session) => {
    return (
      (session.tooCloseCount || 0) +
      (session.slouchCount || 0) +
      (session.tiltedCount || 0) +
      (session.faceLostCount || 0)
    );
  };

  const getPostureIssueCount = (session) => {
    return (session.slouchCount || 0) + (session.tiltedCount || 0);
  };

  const filteredSessions = sessions.filter((session) => {
    const sessionDate = session.createdAt || session.endTime;

    if (activeFilter === "today") {
      return isToday(sessionDate);
    }

    if (activeFilter === "week") {
      return isThisWeek(sessionDate);
    }

    return true;
  });

  const getStatusClass = (session) => {
    const totalAlerts = getTotalAlerts(session);

    if (totalAlerts >= 5) return "danger";
    if (totalAlerts >= 1) return "warning";
    return "good";
  };

  const getStatusText = (session) => {
    const totalAlerts = getTotalAlerts(session);

    if (totalAlerts >= 5) return "Needs Attention";
    if (totalAlerts >= 1) return "Minor Issues";
    return "Good Session";
  };

  const getMainIssue = (session) => {
    const tooCloseCount = session.tooCloseCount || 0;
    const postureIssueCount = getPostureIssueCount(session);
    const faceLostCount = session.faceLostCount || 0;

    if (
      tooCloseCount >= postureIssueCount &&
      tooCloseCount >= faceLostCount &&
      tooCloseCount > 0
    ) {
      return "Too close to screen";
    }

    if (
      postureIssueCount >= tooCloseCount &&
      postureIssueCount >= faceLostCount &&
      postureIssueCount > 0
    ) {
      return "Poor posture";
    }

    if (
      faceLostCount >= tooCloseCount &&
      faceLostCount >= postureIssueCount &&
      faceLostCount > 0
    ) {
      return "Face not detected";
    }

    return "No major issue";
  };

  const getSessionAnalysis = (session) => {
    const mainIssue = session.mainIssue || getMainIssue(session);

    if (mainIssue === "Too close to screen") {
      return "Your main issue during this session was sitting too close to the screen. Try to keep your screen at arm’s length and avoid leaning forward.";
    }

    if (mainIssue === "Poor posture") {
      if ((session.tiltedCount || 0) > (session.slouchCount || 0)) {
        return "Your main issue during this session was tilted posture. Try to keep your head and shoulders aligned while using the screen.";
      }

      return "Your main issue during this session was poor posture. Try to sit upright with your shoulders relaxed and your back supported.";
    }

    if (mainIssue === "Face not detected") {
      return "Face detection was interrupted during this session. Make sure your face is clearly visible and the lighting is suitable.";
    }

    return "Good session. No major screen habit issue was detected during this monitoring session.";
  };

  const getTip = (session) => {
    const mainIssue = session.mainIssue || getMainIssue(session);

    if (mainIssue === "Too close to screen") {
      return "Move your laptop slightly further away and keep your screen at arm’s length.";
    }

    if (mainIssue === "Poor posture") {
      if ((session.tiltedCount || 0) > (session.slouchCount || 0)) {
        return "Keep your head centered and avoid tilting your neck while looking at the screen.";
      }

      return "Adjust your chair and sit with your back straight during your next session.";
    }

    if (mainIssue === "Face not detected") {
      return "Improve your lighting and make sure your webcam can clearly see your face.";
    }

    return "Keep maintaining healthy screen habits and take regular breaks.";
  };

  return (
    <div className="history-page">
      <Navbar />

      <main className="history-content">
        <section className="history-title-section">
          <h1>Session History</h1>
          <p>View detailed analysis for each individual session.</p>
        </section>

        <div className="history-tabs">
          <button
            className={activeFilter === "today" ? "active" : ""}
            onClick={() => setActiveFilter("today")}
          >
            Today
          </button>

          <button
            className={activeFilter === "week" ? "active" : ""}
            onClick={() => setActiveFilter("week")}
          >
            This Week
          </button>

          <button
            className={activeFilter === "all" ? "active" : ""}
            onClick={() => setActiveFilter("all")}
          >
            All Time
          </button>
        </div>

        {isLoading ? (
          <div className="empty-history">
            <h3>Loading sessions...</h3>
            <p>Please wait while we load your monitoring records.</p>
          </div>
        ) : (
          <section className="session-list">
            {filteredSessions.map((session, index) => (
              <div className="session-analysis-card" key={session.id}>
                <div className="session-analysis-top">
                  <div className="session-time">
                    <span className="time-icon">🕘</span>

                    <div>
                      <strong>{formatTime(session.startTime)}</strong>
                      <p>
                        {formatDate(session.startTime)} • Session #{index + 1}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`session-status-badge ${getStatusClass(
                      session
                    )}`}
                  >
                    {getStatusText(session)}
                  </span>
                </div>

                <div className="analysis-box-front">
                  <h2>Session Analysis</h2>
                  <p>{getSessionAnalysis(session)}</p>
                </div>

                <div className="summary-divider">
                  <span>Session Summary</span>
                </div>

                <div className="session-summary-cards">
                  <div className="summary-mini-card posture">
                    <span>Posture</span>
                    <strong>{session.finalPostureStatus || "N/A"}</strong>
                  </div>

                  <div className="summary-mini-card distance">
                    <span>Distance</span>
                    <strong>{session.finalDistanceStatus || "N/A"}</strong>
                  </div>

                  <div className="summary-mini-card alerts">
                    <span>Alerts</span>
                    <strong>{getTotalAlerts(session)}</strong>
                  </div>
                </div>

                <div className="session-summary-cards">
                  <div className="summary-mini-card posture">
                    <span>Duration</span>
                    <strong>{formatDuration(session.durationSeconds)}</strong>
                  </div>

                  <div className="summary-mini-card distance">
                    <span>Too Close</span>
                    <strong>{session.tooCloseCount || 0}</strong>
                  </div>

                  <div className="summary-mini-card alerts">
                    <span>Posture Issues</span>
                    <strong>{getPostureIssueCount(session)}</strong>
                  </div>
                </div>

                <div className="session-tip-box">
                  <span>💡 Tip</span>
                  <p>{getTip(session)}</p>
                </div>
              </div>
            ))}

            {filteredSessions.length === 0 && (
              <div className="empty-history">
                <h3>No sessions found</h3>
                <p>Start monitoring to create your first session record.</p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default History;