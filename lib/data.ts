// Sample data for the clickable design. Neon Postgres replaces this in step 2.
export type Size = "Studio" | "1BR" | "2BR" | "3BR";
export const SIZES: Size[] = ["Studio", "1BR", "2BR", "3BR"];

export type ServiceId = "regular" | "deep" | "move" | "reno";
export type Service = {
  id: ServiceId; name: string; blurb: string; photo: string; alt: string;
  rating: number; reviews: number;
  price: Record<Size, number>; hours: Record<Size, number>; includes: string[];
};
export const SERVICES: Service[] = [
  { id: "regular", name: "Regular clean", blurb: "Weekly upkeep for a lived-in unit", photo: "regular.jpg", alt: "Bright, tidy condo living room",
    rating: 4.8, reviews: 212, price: { Studio: 650, "1BR": 850, "2BR": 1200, "3BR": 1600 }, hours: { Studio: 2, "1BR": 2.5, "2BR": 3.5, "3BR": 4.5 },
    includes: ["Sweep and mop all floors", "Dust surfaces and shelves", "Wipe kitchen counters and stove", "Scrub toilet, sink and shower", "Make beds and take out trash"] },
  { id: "deep", name: "Deep clean", blurb: "Grout, corners and behind furniture", photo: "deep.jpg", alt: "Cleaner in yellow gloves wiping a window",
    rating: 4.9, reviews: 148, price: { Studio: 1400, "1BR": 1900, "2BR": 2700, "3BR": 3500 }, hours: { Studio: 4, "1BR": 5, "2BR": 6.5, "3BR": 8 },
    includes: ["Everything in Regular clean", "Scrub tile grout and shower glass", "Degrease stove and range hood", "Clean behind movable furniture", "Wipe doors, switches and baseboards"] },
  { id: "move", name: "Move-in or out", blurb: "Empty unit, ready for turnover", photo: "move.jpg", alt: "Nearly empty apartment with wood floors",
    rating: 4.7, reviews: 96, price: { Studio: 1700, "1BR": 2300, "2BR": 3200, "3BR": 4100 }, hours: { Studio: 4, "1BR": 5.5, "2BR": 7, "3BR": 8.5 },
    includes: ["Full deep clean of an empty unit", "Inside cabinets and closets", "Inside windows and tracks", "Remove tape and light marks", "Photos for your turnover report"] },
  { id: "reno", name: "Post-renovation", blurb: "Fine dust, paint specks and debris", photo: "reno.jpg", alt: "Power drill on a paint-specked floor",
    rating: 4.8, reviews: 61, price: { Studio: 2400, "1BR": 3200, "2BR": 4400, "3BR": 5600 }, hours: { Studio: 5, "1BR": 6.5, "2BR": 8, "3BR": 9.5 },
    includes: ["Vacuum fine construction dust", "Remove paint and cement specks", "Wipe walls, lights and vents", "Polish floors and glass", "Bag light debris for disposal"] },
];
export const service = (id: ServiceId) => SERVICES.find((s) => s.id === id)!;

export type AddonId = "fridge" | "oven" | "windows" | "laundry" | "sofa" | "balcony";
export const ADDONS: { id: AddonId; name: string; price: number; hours: number }[] = [
  { id: "fridge", name: "Inside fridge", price: 200, hours: 0.5 },
  { id: "oven", name: "Inside oven", price: 250, hours: 0.5 },
  { id: "windows", name: "Inside windows", price: 300, hours: 0.5 },
  { id: "laundry", name: "Wash and fold", price: 350, hours: 1 },
  { id: "sofa", name: "Sofa vacuum", price: 400, hours: 0.5 },
  { id: "balcony", name: "Balcony", price: 180, hours: 0.5 },
];

export type Unit = { id: string; building: string; tower: string; floor: string; number: string; size: Size; notes: string };
export const UNITS: Unit[] = [
  { id: "u1", building: "Alder Residences", tower: "Tower 2", floor: "18", number: "1804", size: "1BR", notes: "Gate pass needed. Leave an ID at the lobby." },
  { id: "u2", building: "Marisol Place", tower: "North", floor: "7", number: "7C", size: "Studio", notes: "Use the service elevator." },
];
export const BUILDINGS = ["Alder Residences", "Marisol Place", "The Calle Uno", "Harborline Suites"];
export const TIMES = ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"];

export type Status = "confirmed" | "onway" | "cleaning" | "done" | "cancelled";
export const STEPS: { id: Status; label: string; detail: string }[] = [
  { id: "confirmed", label: "Confirmed", detail: "Cleaner assigned and gate pass details sent" },
  { id: "onway", label: "On the way", detail: "Your cleaner is heading to your building" },
  { id: "cleaning", label: "Cleaning", detail: "Work has started in your unit" },
  { id: "done", label: "Done", detail: "All finished. Pay in cash and leave a rating" },
];
export type Booking = {
  id: string; service: ServiceId; unit: Unit; addons: AddonId[]; day: number; time: string;
  status: Status; total: number; cleaner: string; rating?: number;
};
export type Notice = { id: string; kind: "booking" | "cleaner" | "rate"; title: string; body: string; when: string; unread: boolean; bookingId?: string };

export const quote = (s: Service, size: Size, addons: AddonId[]) => {
  const extra = ADDONS.filter((a) => addons.includes(a.id));
  return {
    total: s.price[size] + extra.reduce((n, a) => n + a.price, 0),
    hours: s.hours[size] + extra.reduce((n, a) => n + a.hours, 0),
  };
};
export const peso = (n: number) => "₱" + Math.round(n).toLocaleString("en-PH");
export const hrs = (n: number) => `${n} ${n === 1 ? "hr" : "hrs"}`;
/** Midnight, local time, `offset` days from today. */
export const dayAt = (offset: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d.getTime(); };
export const dateLabel = (t: number) => new Date(t).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });
export const unitLabel = (u: Unit) => `${u.building}, Unit ${u.number}`;

export const seedBookings = (): Booking[] => [
  { id: "LN-2087", service: "regular", unit: UNITS[0], addons: ["fridge"], day: dayAt(2), time: "9:00 AM", status: "confirmed", total: 1050, cleaner: "Marites D." },
  { id: "LN-2041", service: "deep", unit: UNITS[0], addons: [], day: dayAt(-16), time: "1:00 PM", status: "done", total: 1900, cleaner: "Joel R." },
  { id: "LN-1996", service: "regular", unit: UNITS[1], addons: ["laundry"], day: dayAt(-34), time: "10:00 AM", status: "done", total: 1000, cleaner: "Marites D.", rating: 5 },
];
export const seedNotices = (): Notice[] => [
  { id: "n1", kind: "cleaner", title: "Marites is assigned to your booking", body: "Regular clean, Unit 1804", when: "2 hrs ago", unread: true, bookingId: "LN-2087" },
  { id: "n2", kind: "rate", title: "How was your deep clean?", body: "Rate Joel's work on Unit 1804", when: "2 weeks ago", unread: false, bookingId: "LN-2041" },
];
