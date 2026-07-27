import { createContext, useContext, useEffect, useRef, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  getBreakReminderSettings,
  saveBreakReminderSettings,
} from "../utils/breakReminderStorage";

const MonitoringContext = createContext();

export const useMonitoring = () => {
  return useContext(MonitoringContext);
};

export function MonitoringProvider({ children }) {
  const savedBreakSettings = getBreakReminderSettings();

  const [showBreakModal, setShowBreakModal] = useState(false);
  const [breakIntervalMinutes, setBreakIntervalMinutes] = useState(
    savedBreakSettings.interval
  );
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(
    savedBreakSettings.duration
  );
  const [breakReminderActive, setBreakReminderActive] = useState(false);
  const [breakReminderTimer, setBreakReminderTimer] = useState(null);

  const [showBreakPrompt, setShowBreakPrompt] = useState(false);
  const [missedBreakCount, setMissedBreakCount] = useState(0);
  const [breakTakenCount, setBreakTakenCount] = useState(0);
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [breakSecondsLeft, setBreakSecondsLeft] = useState(0);

  const breakPromptTimeoutRef = useRef(null);
  const breakTimerRef = useRef(null);

  const [tooCloseCount, setTooCloseCount] = useState(0);
  const [slouchCount, setSlouchCount] = useState(0);
  const [tiltedCount, setTiltedCount] = useState(0);
  const [faceLostCount, setFaceLostCount] = useState(0);

  const [tooCloseStartTime, setTooCloseStartTime] = useState(null);
  const [slouchStartTime, setSlouchStartTime] = useState(null);
  const [tiltedStartTime, setTiltedStartTime] = useState(null);
  const [faceLostStartTime, setFaceLostStartTime] = useState(null);

  const [distanceStatus, setDistanceStatus] = useState("N/A");
  const [webcamReady, setWebcamReady] = useState(false);
  const [monitoringState, setMonitoringState] = useState("idle");
  const [countdown, setCountdown] = useState(5);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  const [faceStatus, setFaceStatus] = useState("Not Detected");
  const [postureStatus, setPostureStatus] = useState("Not Visible");
  const [backendConnected, setBackendConnected] = useState(false);

  const [baselineFaceWidth, setBaselineFaceWidth] = useState(null);
  const [baselineHeadDrop, setBaselineHeadDrop] = useState(null);
  const [isCalibrated, setIsCalibrated] = useState(false);

  const [cameraFrame, setCameraFrame] = useState("");

  const faceBaselineCaptured = useRef(false);
  const postureBaselineCaptured = useRef(false);
  const sessionStartTimeRef = useRef(null);
  const socketRef = useRef(null);

  const getMainIssue = () => {
    const postureIssueCount = slouchCount + tiltedCount;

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

  const resetAlertCounts = () => {
    setTooCloseCount(0);
    setSlouchCount(0);
    setTiltedCount(0);
    setFaceLostCount(0);

    setTooCloseStartTime(null);
    setSlouchStartTime(null);
    setTiltedStartTime(null);
    setFaceLostStartTime(null);
  };

  const resetBreakCounts = () => {
    setMissedBreakCount(0);
    setBreakTakenCount(0);
    setShowBreakPrompt(false);
    setIsOnBreak(false);
    setBreakSecondsLeft(0);

    if (breakPromptTimeoutRef.current) {
      clearTimeout(breakPromptTimeoutRef.current);
      breakPromptTimeoutRef.current = null;
    }

    if (breakTimerRef.current) {
      clearInterval(breakTimerRef.current);
      breakTimerRef.current = null;
    }
  };

  const saveMonitoringSession = async () => {
    const user = auth.currentUser;

    if (!user) {
      console.log("No logged-in user. Session not saved.");
      return;
    }

    if (!sessionStartTimeRef.current) {
      console.log("No session start time. Session not saved.");
      return;
    }

    const endTime = new Date();
    const totalAlerts =
      tooCloseCount + slouchCount + tiltedCount + faceLostCount;

    const sessionData = {
      userId: user.uid,
      userEmail: user.email,

      startTime: sessionStartTimeRef.current,
      endTime: endTime,
      durationSeconds: sessionSeconds,

      finalPostureStatus: postureStatus,
      finalDistanceStatus: distanceStatus,
      finalFaceStatus: faceStatus,

      tooCloseCount: tooCloseCount,
      slouchCount: slouchCount,
      tiltedCount: tiltedCount,
      faceLostCount: faceLostCount,
      totalAlerts: totalAlerts,

      missedBreakCount: missedBreakCount,
      breakTakenCount: breakTakenCount,
      isBreakUsed: breakTakenCount > 0,

      mainIssue: getMainIssue(),

      breakIntervalMinutes: breakIntervalMinutes,
      breakDurationMinutes: breakDurationMinutes,

      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, "sessions"), sessionData);
      console.log("Monitoring session saved:", sessionData);
    } catch (error) {
      console.error("Error saving monitoring session:", error);
      alert("Session could not be saved. Please check Firestore rules.");
    }
  };

  const startCalibration = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission();
      console.log("Notification Permission:", permission);
    }

    setIsCalibrated(false);
    setBaselineFaceWidth(null);
    setBaselineHeadDrop(null);

    resetAlertCounts();
    resetBreakCounts();

    setSessionSeconds(0);
    sessionStartTimeRef.current = null;

    setMonitoringState("calibrating");
    setCountdown(5);
  };

  const stopMonitoring = async () => {
    if (monitoringState === "monitoring") {
      await saveMonitoringSession();
    }

    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    if (breakPromptTimeoutRef.current) {
      clearTimeout(breakPromptTimeoutRef.current);
      breakPromptTimeoutRef.current = null;
    }

    if (breakTimerRef.current) {
      clearInterval(breakTimerRef.current);
      breakTimerRef.current = null;
    }

    setShowBreakPrompt(false);
    setIsOnBreak(false);
    setBreakSecondsLeft(0);

    setMonitoringState("idle");
    setSessionSeconds(0);
    setFaceStatus("Not Detected");
    setDistanceStatus("N/A");
    setPostureStatus("Not Visible");
    setBaselineFaceWidth(null);
    setBaselineHeadDrop(null);
    setIsCalibrated(false);
    setCameraFrame("");
    setBackendConnected(false);

    resetAlertCounts();

    faceBaselineCaptured.current = false;
    postureBaselineCaptured.current = false;
    sessionStartTimeRef.current = null;

    setWebcamReady(false);
  };

  const showAlertNotification = (title, message) => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body: message,
        icon: "/logo192.png",
      });
    }
  };

  const requestNotificationPermission = async () => {
    if ("Notification" in window && Notification.permission !== "granted") {
      await Notification.requestPermission();
    }
  };

  const showBreakNotification = () => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Time for an eye break 👀", {
        body: `Look away from your screen and relax your eyes for ${breakDurationMinutes} minutes.`,
      });
    }

    setShowBreakPrompt(true);

    if (breakPromptTimeoutRef.current) {
      clearTimeout(breakPromptTimeoutRef.current);
    }

    breakPromptTimeoutRef.current = setTimeout(() => {
      setMissedBreakCount((prev) => prev + 1);
      setShowBreakPrompt(false);
      breakPromptTimeoutRef.current = null;
    }, 60000);
  };

  const handleStartBreak = () => {
    if (breakPromptTimeoutRef.current) {
      clearTimeout(breakPromptTimeoutRef.current);
      breakPromptTimeoutRef.current = null;
    }

    setBreakTakenCount((prev) => prev + 1);
    setShowBreakPrompt(false);
    setIsOnBreak(true);

    const totalBreakSeconds = breakDurationMinutes * 60;
    setBreakSecondsLeft(totalBreakSeconds);

    if (breakTimerRef.current) {
      clearInterval(breakTimerRef.current);
    }

    breakTimerRef.current = setInterval(() => {
      setBreakSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(breakTimerRef.current);
          breakTimerRef.current = null;
          setIsOnBreak(false);
          return 0;
        }

        return prev - 1;
      });
    }, 1000);
  };

  const handleSkipBreak = () => {
    if (breakPromptTimeoutRef.current) {
      clearTimeout(breakPromptTimeoutRef.current);
      breakPromptTimeoutRef.current = null;
    }

    setMissedBreakCount((prev) => prev + 1);
    setShowBreakPrompt(false);
    setIsOnBreak(false);
    setBreakSecondsLeft(0);
  };

  const handleBreakIntervalChange = (value) => {
    setBreakIntervalMinutes(value);
    saveBreakReminderSettings(value, breakDurationMinutes);
  };

  const handleBreakDurationChange = (value) => {
    setBreakDurationMinutes(value);
    saveBreakReminderSettings(breakIntervalMinutes, value);
  };

  const startBreakReminder = async () => {
    await requestNotificationPermission();

    saveBreakReminderSettings(breakIntervalMinutes, breakDurationMinutes);

    if (breakReminderTimer) {
      clearInterval(breakReminderTimer);
    }

    const timer = setInterval(() => {
      showBreakNotification();
    }, breakIntervalMinutes * 60 * 1000);

    setBreakReminderTimer(timer);
    setBreakReminderActive(true);
    setShowBreakModal(false);

    alert(
      `Break reminder started. You will be reminded every ${breakIntervalMinutes} minutes.`
    );
  };

  const stopBreakReminder = () => {
    if (breakReminderTimer) {
      clearInterval(breakReminderTimer);
    }

    if (breakPromptTimeoutRef.current) {
      clearTimeout(breakPromptTimeoutRef.current);
      breakPromptTimeoutRef.current = null;
    }

    if (breakTimerRef.current) {
      clearInterval(breakTimerRef.current);
      breakTimerRef.current = null;
    }

    setBreakReminderTimer(null);
    setBreakReminderActive(false);
    setShowBreakModal(false);
    setShowBreakPrompt(false);
    setIsOnBreak(false);
    setBreakSecondsLeft(0);

    alert("Break reminder stopped.");
  };

  useEffect(() => {
    return () => {
      if (breakReminderTimer) {
        clearInterval(breakReminderTimer);
      }

      if (breakPromptTimeoutRef.current) {
        clearTimeout(breakPromptTimeoutRef.current);
      }

      if (breakTimerRef.current) {
        clearInterval(breakTimerRef.current);
      }
    };
  }, [breakReminderTimer]);

  useEffect(() => {
    if (monitoringState !== "calibrating") return;

    if (countdown === 0) {
      sessionStartTimeRef.current = new Date();
      setMonitoringState("monitoring");
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [monitoringState, countdown]);

  useEffect(() => {
    if (monitoringState !== "monitoring") return;

    const interval = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [monitoringState]);

  useEffect(() => {
    if (monitoringState !== "monitoring") return;

    if (socketRef.current) return;

    console.log("Trying to connect to Python backend...");

    const socket = new WebSocket("ws://127.0.0.1:8000/ws");
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("Connected to Python backend");
      setBackendConnected(true);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        setPostureStatus(data.posture || "Not Visible");
        setDistanceStatus(data.distance || "N/A");
        setCameraFrame(data.frame || "");
        setFaceStatus(data.faceDetected === true ? "Detected" : "Not Detected");
      } catch (error) {
        console.error("Error parsing backend data:", error);
      }
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
      setBackendConnected(false);
    };

    socket.onclose = () => {
      console.log("Disconnected from backend");
      setBackendConnected(false);
      socketRef.current = null;
    };
  }, [monitoringState]);

  useEffect(() => {
    if (monitoringState !== "monitoring") return;

    if (isOnBreak) {
      setTooCloseStartTime(null);
      setSlouchStartTime(null);
      setTiltedStartTime(null);
      setFaceLostStartTime(null);
      return;
    }

    const now = Date.now();

    if (distanceStatus === "Too Close") {
      if (!tooCloseStartTime) {
        setTooCloseStartTime(now);
      } else if (now - tooCloseStartTime >= 2000) {
        showAlertNotification(
          "EyeHaven Alert",
          "You are too close to the screen."
        );

        setTooCloseCount((prev) => prev + 1);
        setTooCloseStartTime(now + 10000);
      }
    } else {
      setTooCloseStartTime(null);
    }

    if (postureStatus === "Slouching") {
      if (!slouchStartTime) {
        setSlouchStartTime(now);
      } else if (now - slouchStartTime >= 3000) {
        showAlertNotification("EyeHaven Alert", "Please sit upright.");

        setSlouchCount((prev) => prev + 1);
        setSlouchStartTime(now + 10000);
      }
    } else {
      setSlouchStartTime(null);
    }

    if (postureStatus === "Tilted") {
      if (!tiltedStartTime) {
        setTiltedStartTime(now);
      } else if (now - tiltedStartTime >= 3000) {
        showAlertNotification(
          "EyeHaven Alert",
          "Your posture is tilted. Please sit straight."
        );

        setTiltedCount((prev) => prev + 1);
        setTiltedStartTime(now + 10000);
      }
    } else {
      setTiltedStartTime(null);
    }

    if (faceStatus === "Not Detected") {
      if (!faceLostStartTime) {
        setFaceLostStartTime(now);
      } else if (now - faceLostStartTime >= 2000) {
        showAlertNotification(
          "EyeHaven Alert",
          "Face detection stopped. Please recalibrate."
        );

        setFaceLostCount((prev) => prev + 1);
        setFaceLostStartTime(now + 10000);
      }
    } else {
      setFaceLostStartTime(null);
    }
  }, [
    postureStatus,
    distanceStatus,
    faceStatus,
    monitoringState,
    isOnBreak,
    tooCloseStartTime,
    slouchStartTime,
    tiltedStartTime,
    faceLostStartTime,
  ]);

  const value = {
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
    webcamReady,
    monitoringState,
    countdown,
    sessionSeconds,
    faceStatus,
    postureStatus,
    backendConnected,
    cameraFrame,

    startCalibration,
    stopMonitoring,
  };

  return (
    <MonitoringContext.Provider value={value}>
      {children}
    </MonitoringContext.Provider>
  );
}