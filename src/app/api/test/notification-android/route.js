import { NextResponse } from "next/server";
import { fcm } from "@/lib/firebaseAdmin";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";

export async function GET(req) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const user = await User.findById(userId);

    if (!user || !user.fcmToken) {
      return NextResponse.json(
        { error: "No FCM token for this user" },
        { status: 404 }
      );
    }

    const message = {
      token: user.fcmToken,
      notification: {
        title: "Android Push Test",
        body: "This is from FCM token — should appear instantly!",
      },
      android: {
        priority: "high",
        notification: {
          channel_id: "default",
        }
      }
    };

    await fcm.send(message);

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error("Android push error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
