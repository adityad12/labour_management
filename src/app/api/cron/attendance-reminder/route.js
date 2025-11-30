import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import User from "@/models/user"; // <-- IMPORTANT
import { fcm } from "@/lib/firebaseAdmin";
import webpush from "web-push";

export async function GET(request) {

  // Secure cron
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();

  // Setup VAPID
  webpush.setVapidDetails(
    "mailto:admin@labour-app.com",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  // Today’s time range
  const now = new Date();
  const startOfDay = new Date(now.setHours(0, 0, 0, 0));
  const endOfDay = new Date(now.setHours(23, 59, 59, 999));

  // STEP 1 → Get all owners based on workers
  const ownerIds = await Worker.distinct("OwnerId");

  for (const ownerId of ownerIds) {

    // STEP 2 → Fetch owner user record
    const owner = await User.findById(ownerId);
    if (!owner) continue;

    // STEP 3 → Fetch all workers under this owner
    const workers = await Worker.find({ OwnerId: ownerId });

    let unmarkedWorkers = [];

    // STEP 4 → Check each worker's attendance
    for (const worker of workers) {

      const attendance = await Attendance.findOne({
        workerId: worker._id,
        date: { $gte: startOfDay, $lte: endOfDay },
      });

      const didMark = ["present", "absent", "half"].includes(attendance?.status);

      if (!didMark) {
        unmarkedWorkers.push(worker.name);
      }
    }

    // If all workers under this owner marked attendance → skip this owner
    if (unmarkedWorkers.length === 0) continue;

    // Notification content
    const title = "Attendance Pending";
    const body = `${unmarkedWorkers.length} workers have not marked attendance today.`;

    // STEP 5 → Send to OWNER (not workers)

    // Android (FCM token)
    if (owner.fcmToken) {
      try {
        await fcm.send({
          token: owner.fcmToken,
          notification: { title, body },
          webpush: { fcmOptions: { link: "/attendance" } }
        });
        continue; // prevent double send
      } catch (err) {
        console.error("FCM error:", err.message);
      }
    }

    // iOS / Desktop WebPush
    if (owner.webPushSubscription) {
      try {
        await webpush.sendNotification(
          owner.webPushSubscription,
          JSON.stringify({ title, body, url: "/attendance" })
        );
      } catch (err) {
        console.error("WebPush error:", err.message);
      }
    }
  }

  return NextResponse.json({ success: true });
}
