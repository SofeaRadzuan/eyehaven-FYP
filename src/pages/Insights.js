import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import "../styles/Insights.css";
import Navbar from "../components/Navbar";
import { auth, db } from "../firebase";
import scoreGuide from "../assets/score-guide.png";

function Insights() {
  const navigate = useNavigate();

  const [activeView, setActiveView] = useState("daily");
  const [sessions, setSessions] = useState([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [showScoreInfo, setShowScoreInfo] = useState(false);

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
      const sessionsRef = collection(db, "sessions");
      const q = query(sessionsRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);

      const sessionList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setSessions(sessionList);
    } catch (error) {
      console.error("Error loading insights data:", error);
    }
  };

  const getDateFromTimestamp = (timestamp) => {
    if (!timestamp) return new Date(0);

    if (timestamp.toDate) {
      return timestamp.toDate();
    }

    return new Date(timestamp);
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

  const getStartOfWeek = (date) => {
    const start = new Date(date);
    const day = start.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;

    start.setDate(start.getDate() + diffToMonday);
    start.setHours(0, 0, 0, 0);

    return start;
  };

  const getSelectedWeekRange = () => {
    const today = new Date();
    const startOfWeek = getStartOfWeek(today);

    startOfWeek.setDate(startOfWeek.getDate() + weekOffset * 7);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return {
      start: startOfWeek,
      end: endOfWeek,
    };
  };

  const isInSelectedWeek = (timestamp) => {
    const date = getDateFromTimestamp(timestamp);
    const { start, end } = getSelectedWeekRange();

    return date >= start && date <= end;
  };

  const formatWeekDate = (date) => {
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
  };

  const getWeekLabel = () => {
    if (weekOffset === 0) return "This Week";
    if (weekOffset === -1) return "Last Week";
    return `${Math.abs(weekOffset)} Weeks Ago`;
  };

  const getHabitScore = (session) => {
    const totalAlerts = session.totalAlerts || 0;
    const missedBreakCount = session.missedBreakCount || 0;
    const duration = session.durationSeconds || 1;

    const alertsPerMinute = totalAlerts / Math.max(duration / 60, 1);
    const score = 100 - alertsPerMinute * 15 - missedBreakCount * 10;

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getPostureScore = (session) => {
    const slouchCount = session.slouchCount || 0;
    const tiltedCount = session.tiltedCount || 0;

    const postureIssueCount = slouchCount + tiltedCount;
    const score = 100 - postureIssueCount * 12;

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getDistanceScore = (session) => {
    const tooCloseCount = session.tooCloseCount || 0;
    const score = 100 - tooCloseCount * 12;

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getBreakScore = (session) => {
    const missedBreakCount = session.missedBreakCount || 0;
    const breakTakenCount = session.breakTakenCount || 0;

    if (missedBreakCount === 0 && breakTakenCount === 0) return 100;

    const totalBreaks = missedBreakCount + breakTakenCount;
    const score = 100 - (missedBreakCount / totalBreaks) * 100;

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getMissedBreakCount = (session) => {
    return session.missedBreakCount || 0;
  };

  const createEmptyBucket = (label) => ({
    label,
    habitScore: 0,
    postureScore: 0,
    distanceScore: 0,
    breakScore: 0,
    tooCloseCount: 0,
    poorPostureCount: 0,
    missedBreakCount: 0,
    sessionCount: 0,
  });

  const averageBucket = (bucket) => {
    if (bucket.sessionCount === 0) {
      return bucket;
    }

    return {
      ...bucket,
      habitScore: Math.round(bucket.habitScore / bucket.sessionCount),
      postureScore: Math.round(bucket.postureScore / bucket.sessionCount),
      distanceScore: Math.round(bucket.distanceScore / bucket.sessionCount),
      breakScore: Math.round(bucket.breakScore / bucket.sessionCount),
    };
  };

  const dailyLabels = ["12 AM", "6 AM", "12 PM", "6 PM"];
  const dailySessions = dailyLabels.map((label) => createEmptyBucket(label));

  sessions.forEach((session) => {
    const sessionDate =
      session.createdAt || session.endTime || session.startTime;

    if (!isToday(sessionDate)) return;

    const date = getDateFromTimestamp(sessionDate);
    const hour = date.getHours();

    let bucketIndex = 0;

    if (hour >= 6 && hour < 12) {
      bucketIndex = 1;
    } else if (hour >= 12 && hour < 18) {
      bucketIndex = 2;
    } else if (hour >= 18) {
      bucketIndex = 3;
    }

    dailySessions[bucketIndex].habitScore += getHabitScore(session);
    dailySessions[bucketIndex].postureScore += getPostureScore(session);
    dailySessions[bucketIndex].distanceScore += getDistanceScore(session);
    dailySessions[bucketIndex].breakScore += getBreakScore(session);
    dailySessions[bucketIndex].tooCloseCount += session.tooCloseCount || 0;
    dailySessions[bucketIndex].poorPostureCount +=
      (session.slouchCount || 0) + (session.tiltedCount || 0);
    dailySessions[bucketIndex].missedBreakCount += getMissedBreakCount(session);
    dailySessions[bucketIndex].sessionCount += 1;
  });

  const finalDailySessions = dailySessions.map(averageBucket);

  const weeklyLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weeklySessions = weeklyLabels.map((label) => createEmptyBucket(label));

  sessions.forEach((session) => {
    const sessionDate =
      session.createdAt || session.endTime || session.startTime;

    if (!isInSelectedWeek(sessionDate)) return;

    const date = getDateFromTimestamp(sessionDate);
    const day = date.getDay();

    let bucketIndex;

    if (day === 0) {
      bucketIndex = 6;
    } else {
      bucketIndex = day - 1;
    }

    weeklySessions[bucketIndex].habitScore += getHabitScore(session);
    weeklySessions[bucketIndex].postureScore += getPostureScore(session);
    weeklySessions[bucketIndex].distanceScore += getDistanceScore(session);
    weeklySessions[bucketIndex].breakScore += getBreakScore(session);
    weeklySessions[bucketIndex].tooCloseCount += session.tooCloseCount || 0;
    weeklySessions[bucketIndex].poorPostureCount +=
      (session.slouchCount || 0) + (session.tiltedCount || 0);
    weeklySessions[bucketIndex].missedBreakCount += getMissedBreakCount(session);
    weeklySessions[bucketIndex].sessionCount += 1;
  });

  const finalWeeklySessions = weeklySessions.map(averageBucket);

  const selectedSessions =
    activeView === "daily" ? finalDailySessions : finalWeeklySessions;

  const getAverage = (key) => {
    const activeSessions = selectedSessions.filter(
      (session) => session.sessionCount > 0
    );

    if (activeSessions.length === 0) return 0;

    return Math.round(
      activeSessions.reduce((sum, session) => sum + session[key], 0) /
        activeSessions.length
    );
  };

  const postureScore = getAverage("postureScore");
  const distanceScore = getAverage("distanceScore");
  const breakScore = getAverage("breakScore");

  const tooCloseTotal = selectedSessions.reduce(
    (sum, session) => sum + session.tooCloseCount,
    0
  );

  const poorPostureTotal = selectedSessions.reduce(
    (sum, session) => sum + session.poorPostureCount,
    0
  );

  const missedBreakTotal = selectedSessions.reduce(
    (sum, session) => sum + session.missedBreakCount,
    0
  );

  const getStatus = (score) => {
    if (score >= 80) return "Good";
    if (score >= 60) return "Moderate";
    return "Needs Attention";
  };

  const scoreCards = [
    {
      title: "Posture",
      score: postureScore,
      status: getStatus(postureScore),
      sentence: "Your sitting posture is mostly stable.",
      color: "#0f7a1f",
    },
    {
      title: "Distance",
      score: distanceScore,
      status: getStatus(distanceScore),
      sentence: "Screen distance needs more attention.",
      color: "#d1a900",
    },
    {
      title: "Break",
      score: breakScore,
      status: getStatus(breakScore),
      sentence: "You are taking breaks fairly well.",
      color: "#005ecb",
    },
  ];

  const commonIssues = [
    {
      icon: "👁",
      title: "Too Close to the Screen",
      count: tooCloseTotal,
      colorClass: "red",
    },
    {
      icon: "🧍",
      title: "Poor Posture",
      count: poorPostureTotal,
      colorClass: "yellow",
    },
    {
      icon: "🕒",
      title: "Missed Breaks",
      count: missedBreakTotal,
      colorClass: "blue",
    },
  ];

  const highestIssue = commonIssues.reduce((highest, current) =>
    current.count > highest.count ? current : highest
  );

  const improvementPercentage =
    selectedSessions[selectedSessions.length - 1].habitScore -
    selectedSessions[0].habitScore;

  const createPolylinePoints = () => {
    const chartWidth = 400;
    const chartHeight = 180;
    const startX = 35;
    const startY = 210;
    const gap = chartWidth / (selectedSessions.length - 1);

    return selectedSessions
      .map((session, index) => {
        const x = startX + index * gap;
        const y = startY - (session.habitScore / 100) * chartHeight;
        return `${x},${y}`;
      })
      .join(" ");
  };

  const habitTrendPoints = createPolylinePoints();
  const selectedWeekRange = getSelectedWeekRange();

  return (
    <div className="insights-page">
      <Navbar />

      <main className="insights-content">
        <section className="insights-header">
          <h1>Your Journey 🔥</h1>
          <p>Track your screen health and improvement over time</p>

          <div className="insights-tabs">
            <button
              className={activeView === "daily" ? "active" : ""}
              onClick={() => setActiveView("daily")}
            >
              Daily
            </button>

            <button
              className={activeView === "weekly" ? "active" : ""}
              onClick={() => setActiveView("weekly")}
            >
              Weekly
            </button>
          </div>

          {activeView === "weekly" && (
            <div className="week-switcher">
              <button
                className="week-arrow"
                onClick={() => setWeekOffset((prev) => prev - 1)}
              >
                ‹
              </button>

              <div className="week-label">
                <strong>{getWeekLabel()}</strong>
                <span>
                  {formatWeekDate(selectedWeekRange.start)} -{" "}
                  {formatWeekDate(selectedWeekRange.end)}
                </span>
              </div>

              <button
                className="week-arrow"
                disabled={weekOffset === 0}
                onClick={() => setWeekOffset((prev) => prev + 1)}
              >
                ›
              </button>
            </div>
          )}
        </section>

        <section className="insights-main-card">
          <h2>
            {activeView === "daily" ? "Daily Overview" : "Weekly Overview"}
          </h2>

          <div className="overview-row">
            {scoreCards.map((card) => (
              <div className="score-card" key={card.title}>
                <h3>{card.title}</h3>

                <div
                  className="score-ring"
                  style={{
                    background: `conic-gradient(${card.color} 0deg ${
                      card.score * 3.6
                    }deg, #eef2f7 ${card.score * 3.6}deg 360deg)`,
                  }}
                >
                  <span>{card.score}</span>
                </div>

                <strong style={{ color: card.color }}>{card.status}</strong>
                <p>{card.sentence}</p>
              </div>
            ))}
          </div>

          <section className="analysis-box">
            <h3>Insights Analysis</h3>
            <p>
              Your main issue is <strong>{highestIssue.title}</strong>, detected{" "}
              <strong>{highestIssue.count}</strong> times. Try to maintain a
              comfortable screen distance and avoid leaning forward during long
              sessions.
            </p>
          </section>

          <div className="bottom-grid">
            <section className="trend-card">
              <div
                className={`trend-flip-card ${
                  showScoreInfo ? "flipped" : ""
                }`}
              >
                <div className="trend-flip-inner">
                  <div className="trend-front">
                    <div className="trend-title-row">
                      <div>
                        <h3>Screen Habit Trend</h3>
                        <p className="trend-description">
                          Shows how healthy your screen habits are based on
                          posture, distance, and breaks.
                        </p>
                      </div>

                      <span className="score-guide-badge">Score / 100</span>
                    </div>

                    <button
                      type="button"
                      className="score-info-link"
                      onClick={() => setShowScoreInfo(true)}
                    >
                      How do the scores work?
                    </button>

                    <div className="score-guide-row">
                      <span>
                        <strong>80–100</strong> Good
                      </span>
                      <span>
                        <strong>60–79</strong> Moderate
                      </span>
                      <span>
                        <strong>0–59</strong> Needs Attention
                      </span>
                    </div>

                    <div className="chart-area">
                      <svg viewBox="0 0 470 240" className="trend-chart">
                        <text
                          x="-180"
                          y="-5"
                          transform="rotate(-90)"
                          className="chart-axis-title"
                        >
                          Screen Habit Score
                        </text>

                        <line x1="35" y1="25" x2="35" y2="210" />
                        <line x1="35" y1="210" x2="435" y2="210" />

                        {[25, 50, 75, 100].map((value) => {
                          const y = 210 - (value / 100) * 180;

                          return (
                            <g key={value}>
                              <line
                                x1="35"
                                y1={y}
                                x2="435"
                                y2={y}
                                className="chart-grid-line"
                              />
                              <text
                                x="5"
                                y={y + 4}
                                className="chart-y-label"
                              >
                                {value}
                              </text>
                            </g>
                          );
                        })}

                        {selectedSessions.map((session, index) => {
                          const x =
                            35 +
                            index * (400 / (selectedSessions.length - 1));

                          return (
                            <g key={index}>
                              <line
                                x1={x}
                                y1="25"
                                x2={x}
                                y2="210"
                                className="chart-grid-line"
                              />
                              <text
                                x={x - 18}
                                y="228"
                                className="chart-label"
                              >
                                {session.label}
                              </text>
                            </g>
                          );
                        })}

                        <polyline
                          className="trend-line habit-line"
                          points={habitTrendPoints}
                        />

                        {selectedSessions.map((session, index) => {
                          const x =
                            35 +
                            index * (400 / (selectedSessions.length - 1));
                          const y =
                            210 - (session.habitScore / 100) * 180;

                          return (
                            <circle
                              key={index}
                              cx={x}
                              cy={y}
                              r="4"
                              className="trend-dot"
                            />
                          );
                        })}
                      </svg>
                    </div>

                    <div className="improvement-box">
                      <span className="trend-icon">
                        {improvementPercentage >= 0 ? "↗" : "↘"}
                      </span>

                      <div>
                        <strong>Habit Score Change</strong>
                        <p>
                          {improvementPercentage >= 0
                            ? `Habit score improved by ${Math.abs(
                                improvementPercentage
                              )}%`
                            : `Habit score decreased by ${Math.abs(
                                improvementPercentage
                              )}%`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="trend-back">
                    <div className="score-guide-image-header">
                      <button
                        type="button"
                        className="score-info-back-button"
                        onClick={() => setShowScoreInfo(false)}
                      >
                        Back to graph
                      </button>
                    </div>

                    <img
                      src={scoreGuide}
                      alt="How your screen habit score works"
                      className="score-guide-image"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="issues-card">
              <h3>Common Issues Detected</h3>

              <div className="issues-list">
                {commonIssues.map((issue) => (
                  <div
                    className={`issue-item ${issue.colorClass}`}
                    key={issue.title}
                  >
                    <div className="issue-icon">{issue.icon}</div>

                    <div>
                      <strong>{issue.title}</strong>
                      <span>{issue.count} times</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="tip-box">
                <span>💡</span>
                <p>
                  Tip: Focus on reducing <strong>{highestIssue.title}</strong>{" "}
                  during your next monitoring session.
                </p>
              </div>
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Insights;