// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDA9ll0ZNMGECLmxwnBRpMGIKQTpO0fEXc",
  authDomain: "eyehaven-244c2.firebaseapp.com",
  projectId: "eyehaven-244c2",
  storageBucket: "eyehaven-244c2.firebasestorage.app",
  messagingSenderId: "80948937121",
  appId: "1:80948937121:web:730168ce572a05ef7dcbe0",
  measurementId: "G-P1BZJ65NKD",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Firestore Database
export const db = getFirestore(app);

// Initialize Analytics safely
isSupported().then((supported) => {
  if (supported) {
    getAnalytics(app);
  }
});

export default app;