import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaChartBar,
  FaHistory,
  FaCog,
  FaUser,
  FaSignOutAlt,
  FaInfoCircle,
} from "react-icons/fa";
import { MdMonitorHeart } from "react-icons/md";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import logo from "../assets/eyehaven-logo.png";

function Navbar() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      alert("Logout failed: " + error.message);
    }
  };

  return (
    <>
      <nav className="top-navbar">
        <div className="logo">
          <img src={logo} alt="EyeHaven Logo" />
          <span>EyeHaven</span>
        </div>

        <div className="nav-links">
          <NavLink to="/">Home</NavLink>

          <div className="profile-menu-wrapper">
            <button className="profile-icon" aria-label="Profile"></button>

            <div className="profile-dropdown">
              <button onClick={() => navigate("/profile")}>
                <FaUser className="dropdown-icon" />
                <span>Profile</span>
              </button>

              <button onClick={handleLogout}>
                <FaSignOutAlt className="dropdown-icon" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <aside className="sidebar">
        <NavLink
          to="/monitoring"
          className={({ isActive }) =>
            isActive ? "sidebar-item active" : "sidebar-item"
          }
        >
          <MdMonitorHeart className="sidebar-icon" />
          <span>Monitoring</span>
        </NavLink>

        <NavLink
          to="/insights"
          className={({ isActive }) =>
            isActive ? "sidebar-item active" : "sidebar-item"
          }
        >
          <FaChartBar className="sidebar-icon" />
          <span>Your Insights</span>
        </NavLink>

        <NavLink
          to="/history"
          className={({ isActive }) =>
            isActive ? "sidebar-item active" : "sidebar-item"
          }
        >
          <FaHistory className="sidebar-icon" />
          <span>Session History</span>
        </NavLink>

        <div className="divider"></div>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            isActive ? "sidebar-item active" : "sidebar-item"
          }
        >
          <FaCog className="sidebar-icon" />
          <span>Settings</span>
        </NavLink>

      </aside>
    </>
  );
}

export default Navbar;