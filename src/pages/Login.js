import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { auth } from "../firebase";
import "../styles/Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleEmailLogin = async (e) => {
    e.preventDefault();

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/monitoring");
    } catch (error) {
      alert("Login failed: " + error.message);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      navigate("/monitoring");
    } catch (error) {
      alert("Google login failed: " + error.message);
    }
  };

  return (
    <div className="login-page">
      <button className="login-back-button" onClick={() => navigate("/")}>
        ←
      </button>

      <div className="login-card">
        <h2>Log in to your account</h2>

        <button
          type="button"
          className="google-login-button"
          onClick={handleGoogleLogin}
        >
          <span className="google-logo">G</span>
          Continue with Google
        </button>

        <div className="login-divider">
          <span>Or continue with</span>
        </div>

        <form onSubmit={handleEmailLogin}>
          <label>
            Email <span className="required-star">*</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>
            Password <span className="required-star">*</span>
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="login-options">
            <label className="remember-me">
              <input type="checkbox" />
              <span>Remember me</span>
            </label>

            <button type="button" className="forgot-password">
              Forgot Password?
            </button>
          </div>

          <button type="submit" className="login-submit-button">
            Login
          </button>
        </form>

        <div className="signup-divider">
          <span>Dont have an account?</span>
        </div>

        <button
          type="button"
          className="signup-button"
          onClick={() => navigate("/signup")}
        >
          Sign Up
        </button>
      </div>
    </div>
  );
}

export default Login;