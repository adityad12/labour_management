// -----------------------------
// INSTALL EVENT (REQUIRED)
// -----------------------------
self.addEventListener("install", (event) => {
  console.log("SW: Installed");
  self.skipWaiting(); // Activate immediately
});

// -----------------------------
// ACTIVATE EVENT (REQUIRED)
// -----------------------------
self.addEventListener("activate", (event) => {
  console.log("SW: Activated");
  clients.claim(); // Take control of all pages immediately
});

// -----------------------------
// PUSH NOTIFICATION HANDLER
// -----------------------------
self.addEventListener("push", (event) => {
  console.log("SW: Push event received:", event);

  let data = {};

  try {
    data = event.data.json();
  } catch (e) {
    console.warn("SW: Non-JSON push data received:", e);

    // Fallback for plain text push (DevTools)
    data = {
      title: "Notification",
      body: event.data.text(),
      url: "/"
    };
  }

  const title = data.title || "New Notification";
  const options = {
    body: data.body || "",
    icon: "/icons/icon-192.png",
    data: {
      url: data.url || "/"
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});


// -----------------------------
// NOTIFICATION CLICK HANDLER
// -----------------------------
self.addEventListener("notificationclick", (event) => {
  console.log("SW: Notification clicked");
  event.notification.close();

  const targetUrl = event.notification.data.url || "/";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // Reuse an existing tab if available
      for (const client of clientList) {
        if (client.url === targetUrl && "focus" in client) {
          return client.focus();
        }
      }
      // Otherwise open a new tab
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// -----------------------------
// OPTIONAL FETCH LISTENER (Keeps SW alive on iOS & some browsers)
// -----------------------------
self.addEventListener("fetch", () => {});
