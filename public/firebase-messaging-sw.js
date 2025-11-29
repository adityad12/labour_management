importScripts("https://www.gstatic.com/firebasejs/9.6.10/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.6.10/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDQaKPzKSP6k16-HQbBRaGEgMTO635Rnf0",
  authDomain: "labor-management-1f2b9.firebaseapp.com",
  projectId: "labor-management-1f2b9",
  storageBucket: "labor-management-1f2b9.firebasestorage.app",
  messagingSenderId: "253322085220",
  appId: "1:253322085220:web:ca5ee1514d570f6734b071"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("Background message received:", payload);

  const notificationTitle = payload.notification?.title ?? "New Message";
  const notificationOptions = {
    body: payload.notification?.body ?? "",
    icon: "/icons/icon-192.png",
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
