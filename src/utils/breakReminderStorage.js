const BREAK_INTERVAL_KEY = "eyehavenBreakInterval";
const BREAK_DURATION_KEY = "eyehavenBreakDuration";

export const getBreakReminderSettings = () => {
  return {
    interval: Number(localStorage.getItem(BREAK_INTERVAL_KEY)) || 20,
    duration: Number(localStorage.getItem(BREAK_DURATION_KEY)) || 5,
  };
};

export const saveBreakReminderSettings = (interval, duration) => {
  localStorage.setItem(BREAK_INTERVAL_KEY, interval);
  localStorage.setItem(BREAK_DURATION_KEY, duration);
};