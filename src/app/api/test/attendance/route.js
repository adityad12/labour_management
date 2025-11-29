import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import User from "@/models/user";
import { fcm } from "@/lib/firebaseAdmin";
import webpush from "@/lib/webpush";

export async function GET(req) {
  try {
    await dbConnect();

    const now = new Date();
    const start = new Date(now.setHours(0, 0, 0, 0));
    const end = new Date(now.setHours(23, 59, 59, 999));

    console.log("→ Connected to DB");

    // Check if any owners exist
    const owner = await User.findOne();
    console.log("→ Owner:", owner);

    if (!owner) {
      return NextResponse.json({ error: "No owner found" }, { status: 404 });
    }

    const workers = await Worker.find({ OwnerId: owner._id });
    console.log("→ Workers found:", workers.length);

    let missing = 0;

    for (const worker of workers) {
      const attendance = await Attendance.findOne({
        workerId: worker._id,
        date: { $gte: start, $lte: end },
      });

      if (!attendance) missing++;
    }

    console.log("→ Missing attendance count:", missing);

    if (missing === 0) {
      return NextResponse.json({ message: "No missing attendance" });
    }

    const title = "Attendance Reminder (TEST)";
    const body = `${missing} worker(s) did not mark attendance today.`;
    const url = "/attendance";

    let fcmStatus = "not sent";
    let webpushStatus = "not sent";

    // Try sending FCM
    if (owner.fcmToken) {
      try {
        await fcm.send({
          token: owner.fcmToken,
          notification: { title, body },
          webpush: { fcmOptions: { link: url } },
        });
        fcmStatus = "sent";
      } catch (err) {
        console.error("FCM error:", err);
        fcmStatus = `error: ${err.message}`;
      }
    }

    // Try sending WebPush
    if (owner.webPushSubscription) {
      try {
        await webpush.sendNotification(
          owner.webPushSubscription,
          JSON.stringify({ title, body, url })
        );
        webpushStatus = "sent";
      } catch (err) {
        console.error("WebPush error:", err);
        webpushStatus = `error: ${err.message}`;
      }
    }

    return NextResponse.json({
      success: true,
      missingWorkers: missing,
      fcmStatus,
      webpushStatus,
    });
  } catch (err) {
    console.error("🔥 INTERNAL ERROR:", err);
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}
