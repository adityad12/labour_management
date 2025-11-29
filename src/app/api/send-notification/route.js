import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { fcm } from "@/lib/firebaseAdmin";
import webpush from "@/lib/webpush";

export async function POST(request) {
  await dbConnect();

  const { userId, title, body, url } = await request.json();

  const user = await User.findById(userId);

  if (!user) {
    return NextResponse.json({ success: false, error: "User not found" });
  }

  // --- ANDROID FCM NOTIFICATION ---
  if (user.fcmToken) {
    try {
      await fcm.send({
        token: user.fcmToken,
        notification: { title, body },
        webpush: { fcmOptions: { link: url } }
      });
      console.log("Android FCM sent");
    } catch (err) {
      console.error("FCM error", err);
    }
  }

  // --- iOS PWA WEB PUSH ---
  if (user.webPushSubscription) {
    try {
      await webpush.sendNotification(
        user.webPushSubscription,
        JSON.stringify({ title, body, url })
      );
      console.log("iOS WebPush sent");
    } catch (err) {
      console.error("WebPush error", err);
    }
  }

  return NextResponse.json({ success: true });
}
