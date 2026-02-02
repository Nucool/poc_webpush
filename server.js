// server.js
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const webpush = require("web-push");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ✅ ใส่ VAPID keys ของคุณ (generate มาจากคำสั่งด้านบน)
const VAPID_PUBLIC_KEY = "BID88hCXwLY7JCryqhlFkkMMuDLHqa2EZ25jFoTv9XWnkE7KlXvHA0uCg09XvGE7Rq-BBYaG2spNKU1-YfeovTM";
const VAPID_PRIVATE_KEY = "hb57PcQiTVzHV8dHkkZQ4ngPVp4VdqNwYewJpSz0A2o";

webpush.setVapidDetails(
  "mailto:you@example.com",
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

// เก็บ subscription แบบง่ายๆ ใน memory (โปรดเก็บลง DB ในงานจริง)
const subscriptions = new Map(); // key: userId, value: subscription

// 1) รับ subscription จาก client
app.post("/api/subscribe", (req, res) => {
  const { userId, subscription } = req.body;

  if (!userId || !subscription?.endpoint) {
    return res.status(400).json({ ok: false, error: "Invalid payload" });
  }

  subscriptions.set(userId, subscription);
  return res.json({ ok: true });
});

// 2) ส่ง notification ไปหา userId ที่ระบุ
app.post("/api/send", async (req, res) => {
  const { userId, title, body, url } = req.body;

  const subscription = subscriptions.get(userId);
  if (!subscription) {
    return res.status(404).json({ ok: false, error: "No subscription for user" });
  }

  const payload = JSON.stringify({
    title: title ?? "Hello from Web Push",
    body: body ?? "This is a test notification",
    url: url ?? "https://example.com",
  });

  console.log('server payload', payload)

  try {
    var webres = await webpush.sendNotification(subscription, payload, {
      // TTL วินาที (เก็บค้างไว้ถ้า user offline)
      TTL: 60,
    });


    console.log('webres', webres)

    return res.json({ ok: true });
  } catch (err) {
    // ถ้า subscription หมดอายุ / invalid จะเจอ 410/404
    const status = err?.statusCode;
    console.error("Push error:", status, err?.body || err);

    if (status === 410 || status === 404) {
      subscriptions.delete(userId);
    }
    return res.status(500).json({ ok: false, error: "Failed to send push" });
  }
});

// 3) endpoint ให้ client ดึง public key
app.get("/api/vapid-public-key", (req, res) => {
  res.json({ publicKey: VAPID_PUBLIC_KEY });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
