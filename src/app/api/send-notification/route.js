import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { fcm } from "@/lib/firebaseAdmin";
import webpush from "web-push";

export async function POST(request) {
  await dbConnect();

  const { userId, title, body, url } = await request.json();

  if (!userId || !title || !body) {
    return NextResponse.json({
      success: false,
      error: "Missing required fields"
    });
  }

  const user = await User.findById(userId);

  if (!user) {
    return NextResponse.json({ success: false, error: "User not found" });
  }

  // Setup VAPID keys for WebPush
  try {
    webpush.setVapidDetails(
      "mailto:admin@yourapp.com",
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
  } catch (e) {
    console.log("VAPID setup error:", e.message);
  }

  let sent = false;
  let method = null;
  let errors = [];

  // =======================
  // 🔵 1. ANDROID FCM FIRST
  // =======================
  if (user.fcmToken) {
    try {
      await fcm.send({
        token: user.fcmToken,
        notification: { title, body },
        data: { url: url || "" },
        webpush: { fcmOptions: { link: url || "" } },
      });

      console.log("✔ FCM notification sent");
      sent = true;
      method = "fcm";

    } catch (err) {
      console.error("❌ FCM error:", err.message);
      errors.push("FCM: " + err.message);
    }
  }

  // ==========================================
  // 🟠 2. WEBPUSH FALLBACK (iOS / Safari / Web)
  // ==========================================
  if (!sent && user.webPushSubscription?.endpoint) {
    try {
      await webpush.sendNotification(
        user.webPushSubscription,
        JSON.stringify({ title, body, url })
      );

      console.log("✔ WebPush notification sent");
      sent = true;
      method = "webpush";

    } catch (err) {
      console.error("❌ WebPush error:", err.message);
      errors.push("WebPush: " + err.message);
    }
  }

  // =======================
  // FINAL RESPONSE
  // =======================
  return NextResponse.json({
    success: sent,
    method: method,
    errors: errors.length ? errors : null,
  });
}
