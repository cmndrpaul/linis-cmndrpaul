// Shared types and formatting. The data itself is loaded in lib/customer.ts.
export type Size = "Studio" | "1BR" | "2BR" | "3BR";
export const SIZES: Size[] = ["Studio", "1BR", "2BR", "3BR"];

export type Service = {
  id: string; name: string; blurb: string; includes: string[];
  price: Partial<Record<Size, number>>; minutes: Partial<Record<Size, number>>;
  rating: number | null; reviews: number; extras: boolean; photo: string | null;
};
export type Addon = { id: string; name: string; price: number; minutes: number };
export type Building = { id: string; name: string };
export type Unit = { id: string; building: string; tower: string; floor: string; number: string; size: Size; notes: string };
export type Status = "requested" | "confirmed" | "on_the_way" | "cleaning" | "done" | "cancelled";
export type Booking = {
  id: string; number: string; serviceId: string; serviceName: string; servicePhoto: string | null; unit: Unit; addons: string[]; minutes: number;
  date: string; time: string; status: Status; total: number; cleaner: string | null; rating: number | null; photos: JobPhoto[]; extras: string;
};
export const MAX_PHOTO = 5 * 1024 * 1024; // 5 MB
export type JobPhoto = { id: string; kind: "before" | "after" };
export type Notice = { id: string; title: string; body: string; at: string; unread: boolean; bookingId: string | null };
/** Notifications a customer can switch off. Everything else is "important" and always arrives. */
export const NOTICE_KINDS = ["booking", "progress", "finish"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];
export const MAX_BIO = 150;
/** birthday is "2000-01-31", or empty. avatar is a private link, or null. Only cleaners have a phone. */
export type Person = { id: string; name: string; email: string; birthday: string; bio: string; avatar: string | null; phone?: string };
export type AppUser = Person & { muted: NoticeKind[] };
/** What a cleaner's Profile page shows. stars counts their ratings, from 1 star to 5. */
export type Work = { cleans: number; joined: string; stars: number[] };
/** A booking the admin looked up. `inTime` says if cleaners could still take it, and `until` is when that ends. */
export type FoundBooking = {
  id: string; number: string; status: Status; date: string; time: string; ends: string; service: string; extras: string; total: number; paid: boolean;
  customer: string; place: string; cleaner: string | null; cleanerPhone: string | null; inTime: boolean; until: string;
};
/** What an admin's Profile page shows. */
export type Overview = { cleans: number; cash: number; booked: number; waiting: number; upcoming: number; active: number; unpaid: number; cleaners: number; pending: number };
export type CustomerData = { services: Service[]; addons: Addon[]; buildings: Building[]; units: Unit[]; bookings: Booking[]; notices: Notice[] };

/** Photos shipped with the app, by service id. Each has a full-size `file.webp` and a small `file-640.webp`. A photo the admin uploads is used instead. */
export const PHOTOS: Record<string, { file: string; alt: string }> = {
  regular: { file: "regular", alt: "Bright, tidy condo living room" },
  deep: { file: "deep", alt: "Cleaner in yellow gloves wiping a window" },
  move: { file: "move", alt: "Nearly empty apartment with wood floors" },
  reno: { file: "reno", alt: "Power drill on a paint-specked floor" },
  plumbing: { file: "plumbing", alt: "Hand turning on a kitchen faucet" },
  aircon: { file: "aircon", alt: "Outdoor aircon unit" },
  handyman: { file: "handyman", alt: "Hammer on a wooden table" },
  assembly: { file: "assembly", alt: "Wall of neatly hung hand tools" },
  sofa: { file: "sofa", alt: "Green velvet sofa in a bright room" },
  paint: { file: "paint", alt: "Roller painting a wall blue" },
};

export const STEPS: { id: Status; label: string; detail: string }[] = [
  { id: "requested", label: "Request sent", detail: "We’re looking for your cleaner" },
  { id: "confirmed", label: "Confirmed", detail: "You have a cleaner" },
  { id: "on_the_way", label: "On the way", detail: "Your cleaner is heading to your building" },
  { id: "cleaning", label: "In progress", detail: "Work has started in your unit" },
  { id: "done", label: "Done", detail: "All finished. Pay in cash and leave a rating" },
];
export const isPast = (s: Status) => s === "done" || s === "cancelled";
export const canChange = (s: Status) => s === "requested" || s === "confirmed";

export const quote = (s: Service, size: Size, picked: string[], addons: Addon[]) => {
  const extra = addons.filter((a) => picked.includes(a.id));
  return {
    total: (s.price[size] ?? 0) + extra.reduce((n, a) => n + a.price, 0),
    minutes: (s.minutes[size] ?? 0) + extra.reduce((n, a) => n + a.minutes, 0),
  };
};
export const peso = (n: number) => "₱" + Math.round(n).toLocaleString("en-PH");
export const hrs = (min: number) => (min < 60 ? `${min} min` : `${min / 60} ${min === 60 ? "hr" : "hrs"}`);
export const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
export const unitLabel = (u: Unit) => `${u.building}, Unit ${u.number}`;

// Schedule rules, all in Manila time. The server checks them again.
export const TIMES = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
export const DAYS_AHEAD = 14;
// Cleaner schedules: shifts on the hour from 8 AM to 9 PM, days off up to 90 days ahead.
export const HOURS = Array.from({ length: 14 }, (_, i) => `${String(i + 8).padStart(2, "0")}:00`);
export const WEEK: [number, string][] = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]];
export const DAYS_OFF_AHEAD = 90;
const CLOSE = 21 * 60; // every job must finish by 9 PM
export const fits = (time: string, minutes: number) => { const [h, m] = time.split(":").map(Number); return h * 60 + m + minutes <= CLOSE; };
/** "2026-01-31" for the day `offset` days from today in Manila. */
export const dayAt = (offset: number) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const d = new Date(today + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};
const part = (date: string, o: Intl.DateTimeFormatOptions) => new Date(date + "T00:00:00Z").toLocaleDateString("en-PH", { ...o, timeZone: "UTC" });
export const dateLabel = (date: string) => part(date, { weekday: "short", month: "short", day: "numeric" });
export const weekday = (date: string) => part(date, { weekday: "short" });
export const timeLabel = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
export const validSlot = (date: string, time: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= dayAt(1) && date <= dayAt(DAYS_AHEAD) && TIMES.includes(time);
export const ago = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  if (min < 1440) { const h = Math.floor(min / 60); return `${h} ${h === 1 ? "hr" : "hrs"} ago`; }
  const d = Math.floor(min / 1440); return `${d} ${d === 1 ? "day" : "days"} ago`;
};
