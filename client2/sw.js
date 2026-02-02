self.addEventListener("push", (event) => {
  let data = { title: "Notification", body: "No payload", url: "/" };

  console.log('push xxxx dss', data)
//   console.log('push event', event)
// event.waitUntil(
//     self.registration
//       .showNotification("TEST", { body: "If you see this, SW notification works." })
//       .then(() => console.log("showNotification resolved"))
//       .catch((err) => console.error("showNotification rejected:", err))
//   );
//   console.log('push event', event)
  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

  console.log('data', data.url)
  const options = {
    body: data.body,
    data: { url: data.url },
    // icon: "/icon.png", // ใส่ได้ถ้ามี
    // badge: "/badge.png",
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification?.data?.url || "/";

  event.waitUntil((async () => {
    const allClients = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of allClients) {
      if (client.url === url && "focus" in client) return client.focus();
    }
    if (clients.openWindow) return clients.openWindow(url);
  })());
});
