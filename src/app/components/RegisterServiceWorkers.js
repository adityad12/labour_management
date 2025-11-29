"use client";
import { useEffect } from "react";

export default function RegisterServiceWorkers() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js");
      navigator.serviceWorker.register("/firebase-messaging-sw.js");
    }
  }, []);

  return null;
}
