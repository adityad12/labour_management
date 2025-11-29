// src/utils/webpush.js

// Convert VAPID key from base64 to Uint8Array (required by the browser)
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeWebPush() {
  if (!("serviceWorker" in navigator)) return null;

  const registration = await navigator.serviceWorker.ready;

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array("BJW2QKrC5hUSbw7LN51NuW8xkJcpJ-ua9Te_Wr6oNsPt0QTDB73DsE-j3e095aCLoFDom4uEKaL6wl86r7o1naI")
  });

  return subscription;
}
