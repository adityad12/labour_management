import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import { fcm } from "@/lib/firebaseAdmin";
import webpush from "@/lib/webpush";

export async function GET(request) {

  // 🔒 Validate CRON_SECRET to prevent public access
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();

  const now = new Date();
  const startOfDay = new Date(now.setHours(0, 0, 0, 0));
  const endOfDay = new Date(now.setHours(23, 59, 59, 999));

  // 🔥 Get list of all unique owner IDs
  const owners = await Worker.distinct("OwnerId");

  for (const ownerId of owners) {
    const workers = await Worker.find({ OwnerId: ownerId });

    for (const worker of workers) {
      const attendance = await Attendance.findOne({
        workerId: worker._id,
        date: { $gte: startOfDay, $lte: endOfDay },
      });

      const didMark = attendance?.status === "present"
        || attendance?.status === "absent"
        || attendance?.status === "half";

      if (!didMark) {
        const title = "Attendance Reminder";
        const body = "You haven't marked your attendance today.";
        const url = "/attendance";

        // FCM (Android)
        if (worker.fcmToken) {
          await fcm.send({
            token: worker.fcmToken,
            notification: { title, body },
            webpush: { fcmOptions: { link: url } }
          });
        }

        // WebPush (iOS, Desktop)
        if (worker.webPushSubscription) {
          await webpush.sendNotification(
            worker.webPushSubscription,
            JSON.stringify({ title, body, url })
          );
        }
      }
    }
  }

  return NextResponse.json({ success: true });
}
