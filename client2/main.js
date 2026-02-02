const SERVER = "http://localhost:3000"; // ถ้า deploy จริงต้องเป็น https domain
const logEl = document.getElementById("log");

function log(...args) {
  logEl.textContent += args.map(a => (typeof a === "string" ? a : JSON.stringify(a, null, 2))).join(" ") + "\n";
}

function urlBase64ToUint8Array(base64String) {
  // VAPID public key ต้องแปลงก่อนส่งเข้า subscribe
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}


async function registerSW() {
  if (!("serviceWorker" in navigator)) throw new Error("Service Worker not supported");
  const reg = await navigator.serviceWorker.register("./sw.js");
  log("SW registered:", reg.scope);
  return reg;
}

async function getVapidPublicKey() {
  const r = await fetch(`${SERVER}/api/vapid-public-key`);
  const { publicKey } = await r.json();
  return publicKey;
}

async function subscribePush() {
  if (!("PushManager" in window)) throw new Error("Push not supported");

  const reg = await registerSW();

  // ขอ permission
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notification permission denied");

  const vapidPublicKey = await getVapidPublicKey();
  const appServerKey = urlBase64ToUint8Array(vapidPublicKey);

  console.log('appServerKey', appServerKey)

  // ถ้ามี subscription เดิม ใช้อันเดิม
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appServerKey,
    });
  }

  log("Subscription:", sub);

  // ส่ง subscription ไปที่ server
  const userId = document.getElementById("userId").value.trim();
  await fetch(`${SERVER}/api/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, subscription: sub })
  });

  log("Subscribed and sent to server for userId:", userId);
}

async function sendTestPush() {
  const userId = document.getElementById("userId").value.trim();

  const payload = {
    userId,
    title: "Silver Push Test",
    body: "222 Hello! This push works on Firefox + Chrome (FCM endpoint).",
    url: "https://www.google.com"
  };

  const r = await fetch(`${SERVER}/api/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const out = await r.json();
  log("Send result:", out);
}

document.getElementById("btnEnable").addEventListener("click", () => {
  subscribePush().catch(err => log("Error:", err.message || err));
});

document.getElementById("btnSend").addEventListener("click", () => {
  sendTestPush().catch(err => log("Error:", err.message || err));
});
