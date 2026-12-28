import "server-only";
import { after } from "next/server";
import { sendNotification } from "web-push";
import { sql } from "./db";
import { translate } from "./taglish";

const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, key = process.env.VAPID_PRIVATE_KEY;
/** Push services ask who is sending. The live address is enough. */
const site = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "linis.example"}`;

/**
 * Sends the new notifications of these bookings to people's devices, after the reply to the browser.
 * Call it after saving them. `by` is who made the change: they are looking at the app, so they get no alert.
 */
export function alertDevices(bookings: string[], by: string) {
  if (!pub || !key || !bookings.length) return;
  after(async () => {
    try {
      // Marking and reading in one step means two requests can't send the same alert.
      const rows = await sql`
        with n as (update notifications set pushed_at = now()
          where booking_id = any(${bookings}::uuid[]) and pushed_at is null and created_at > now() - interval '5 minutes' returning id, user_id, booking_id, title, body)
        select n.id, n.booking_id, n.title, n.body, p.role, d.endpoint, d.p256dh, d.auth, d.lang
        from n join push_devices d on d.user_id = n.user_id join profiles p on p.id = n.user_id where n.user_id <> ${by}`;
      await Promise.all(rows.map(async (r) => {
        const t = translate(r.lang);
        const message = { id: r.id, title: t(r.title), body: r.body && t(r.body), url: r.role === "customer" ? `/home?booking=${r.booking_id}` : "/cleaner" };
        try {
          await sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, JSON.stringify(message),
            { vapidDetails: { subject: site, publicKey: pub, privateKey: key }, TTL: 6 * 3600, urgency: "high", timeout: 8000 });
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          // The person removed the permission or the browser. That address will never work again.
          if (code === 404 || code === 410) await sql`delete from push_devices where endpoint = ${r.endpoint}`;
          else console.error("Alert not sent", code ?? (e as Error).name);
        }
      }));
    } catch (e) { console.error("Alerts failed", e); }
  });
}
