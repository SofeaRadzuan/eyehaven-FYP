import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { auth } from "../firebase";
import "../styles/Signup.css";

function Signup() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("Password and confirm password do not match.");
      return;
    }

    try {
      await createUserWithEmailAndPassword(auth, email, password);
      navigate("/monitoring");
    } catch (error) {
      alert("Sign up failed: " + error.message);
    }
  };

  const handleGoogleSignup = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      navigate("/monitoring");
    } catch (error) {
      alert("Google sign up failed: " + error.message);
    }
  };

  return (
    <div className="signup-page">
      <button className="signup-back-button" onClick={() => navigate("/login")}>
        ←
      </button>

      <div className="signup-card">
        <h2>Create your account</h2>

        <button
          type="button"
          className="google-signup-button"
          onClick={handleGoogleSignup}
        >
          <span className="google-logo">G</span>
          Continue with Google
        </button>

        <div className="signup-or-divider">
          <span>Or</span>
        </div>

        <form onSubmit={handleSignup}>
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

          <label>
            Confirm Password <span className="required-star">*</span>
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <button type="submit" className="signup-submit-button">
            Sign Up
          </button>
        </form>

        <div className="login-link-divider">
          <span>
            Already have an account?{" "}
            <button type="button" onClick={() => navigate("/login")}>
              Login
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

export default Signup;