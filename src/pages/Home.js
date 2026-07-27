import "../styles/Home.css";
import { useNavigate } from "react-router-dom";
import logo from "../assets/eyehaven-logo.png";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { useEffect, useState } from "react";

function Home() {

  const [currentUser, setCurrentUser] = useState(null);
  const navigate = useNavigate();

  const handleStartMonitoring = () => {
    if (currentUser) {
      navigate("/monitoring");
    } else {
      navigate("/login");
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="home-page">
      <nav className="home-top-navbar">
        <div className="home-logo">
          <img src={logo} alt="EyeHaven Logo" />
          <span>EyeHaven</span>
        </div>

        <div className="home-nav-links">
          <a href="/profile" className="home-profile-icon" aria-label="Profile"></a>
        </div>
      </nav>

      <main className="home-content">
        <section className="home-hero">
          <h1>Monitor your eye health and posture effortlessly.</h1>

          <div className="hero-line"></div>

          <p>
            Improve your eye health and posture with real-time monitoring using
            just your webcam.
            <br />
            No additional hardware required.
          </p>

          <div className="feature-row">
            <div className="feature-card">
              <div className="feature-icon">👁</div>
              <p>Poor screen habits can lead to eye fatigue</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">🧠</div>
              <p>Long usage without breaks causes mental fatigue</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">🧍</div>
              <p>Bad posture affects comfort and focus</p>
            </div>
          </div>

          <button className="start-button" onClick={handleStartMonitoring}>
            Start Monitoring
          </button>
        </section>
      </main>
    </div>
  );
}

export default Home;