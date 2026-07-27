import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Monitoring from "./pages/Monitoring";
import Insights from "./pages/Insights";
import History from "./pages/History";
import BreakReminder from "./pages/BreakReminder";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import { MonitoringProvider } from "./context/MonitoringContext";

function App() {
  return (
    <BrowserRouter>
      <MonitoringProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/history" element={<History />} />
          <Route path="/break-reminder" element={<BreakReminder />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </MonitoringProvider>
    </BrowserRouter>
  );
}

export default App;