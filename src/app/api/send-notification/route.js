import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { fcm } from "@/lib/firebaseAdmin";
import webpush from "web-push";

export async function POST(request) {
  await dbConnect();

  const { userId, title, body, url } = await request.json();

  const user = await User.findById(userId);

  if (!user) {
    return NextResponse.json({ success: false, error: "User not found" });
  }

  // Setup VAPID keys (IMPORTANT)
  webpush.setVapidDetails(
    "mailto:admin@yourapp.com",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  let sent = false;
  let errors = [];

  // --- ANDROID FCM (priority delivery) ---
  if (user.fcmToken) {
    try {
      await fcm.send({
        token: user.fcmToken,
        notification: { title, body },
        webpush: { fcmOptions: { link: url } },
      });

      console.log("Android FCM sent");
      sent = true;

    } catch (err) {
      console.error("FCM error", err);
      errors.push("FCM:" + err.message);
    }
  }

  // --- WEBPUSH fallback (iOS, Safari, Desktop) ---
  if (!sent && user.webPushSubscription) {
    try {
      await webpush.sendNotification(
        user.webPushSubscription,
        JSON.stringify({ title, body, url })
      );

      console.log("WebPush sent");
      sent = true;

    } catch (err) {
      console.error("WebPush error", err);
      errors.push("WebPush:" + err.message);
    }
  }

  return NextResponse.json({
    success: sent,
    errors: errors.length ? errors : null
  });
}
