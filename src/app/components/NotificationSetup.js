"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { getFcmToken } from "@/utils/firebase";
import { subscribeWebPush } from "@/utils/webpush";

export default function NotificationSetup() {
  const { data: session } = useSession();

  useEffect(() => {
    // Wait for session to load
    if (!session?.user) return;

    async function setup() {
      const ownerId = session.user._id || session.user.id;
      console.log("📣 NotificationSetup running. Owner ID:", ownerId);

      // -------- FCM TOKEN (Android / Desktop Chrome) --------
      try {
        const fcmToken = await getFcmToken();
        console.log("🔥 FCM token generated:", fcmToken);

        if (fcmToken && fcmToken !== "") {
          await fetch("/api/save-owner-fcm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: ownerId, token: fcmToken }),
          });
          console.log("💾 FCM token saved:", fcmToken);
        }
      } catch (err) {
        console.error("❌ FCM token error:", err);
      }

      // -------- Web Push (Safari + Desktop browsers) --------
      try {
        const subscription = await subscribeWebPush();
        if (subscription) {
          await fetch("/api/save-owner-webpush", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: ownerId, subscription }),
          });
          console.log("💾 WebPush subscription saved:", subscription);
        }
      } catch (err) {
        console.error("❌ WebPush error:", err);
      }
    }

    setup();
  }, [session]);

  return null;
}
