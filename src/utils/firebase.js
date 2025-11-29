// src/utils/firebase.js
import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

// Your Firebase config (from Firebase console)
const firebaseConfig = {
  apiKey: "AIzaSyDQaKPzKSP6k16-HQbBRaGEgMTO635Rnf0",
  authDomain: "labor-management-1f2b9.firebaseapp.com",
  projectId: "labor-management-1f2b9",
  storageBucket: "labor-management-1f2b9.firebasestorage.app",  // CORRECT
  messagingSenderId: "253322085220",
  appId: "1:253322085220:web:ca5ee1514d570f6734b071"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Messaging only runs in browser, not SSR
export const messaging =
  typeof window !== "undefined" ? getMessaging(app) : null;

// -----------------------------------------------------------
// FIXED VERSION: Request permission BEFORE getting FCM token
// -----------------------------------------------------------
export async function getFcmToken() {
  if (!messaging) return "";

  try {
    // FIRST: Ask user for notification permission
    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      console.warn("🚫 Notifications permission NOT granted.");
      return "";
    }

    // THEN: Get FCM token
    const token = await getToken(messaging, {
      vapidKey:
        "BJW2QKrC5hUSbw7LN51NuW8xkJcpJ-ua9Te_Wr6oNsPt0QTDB73DsE-j3e095aCLoFDom4uEKaL6wl86r7o1naI",
    });

    if (token) {
      console.log("🔥 REAL FCM Token generated:", token);
      return token;
    } else {
      console.log("⚠ FCM returned empty token.");
      return "";
    }
  } catch (error) {
    console.error("❌ Error getting FCM token:", error);
    return "";
  }
}

// Foreground messages
export function onMessageListener() {
  return new Promise((resolve) => {
    if (!messaging) return;
    onMessage(messaging, (payload) => {
      resolve(payload);
    });
  });
}
