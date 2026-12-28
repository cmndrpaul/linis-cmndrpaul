// Finds services from what a customer types. Keywords come from the job title by themselves, are worked out while searching,
// and are never shown. A new or renamed job works right away: its own title words count, plus the related words below.

type Item = { name: string; blurb: string; includes: string[] };

/** When a title has one of the first words, people may also look for it with the second ones, in English or Filipino. */
const RELATED: [string, string][] = [
  ["clean", "linis maglinis palinis magpalinis wash dust tidy housekeeping"],
  ["wash", "clean"],
  ["regular deep", "maid kasambahay housekeeping general"],
  ["move moving", "clean lipat turnover empty"],
  ["renovation construction", "clean construction debris"],
  ["sofa mattress couch upholstery carpet curtain", "clean shampoo stain mantsa"],
  ["sofa couch", "couch upholstery upuan"],
  ["mattress", "bed kutson kama"],
  ["plumb", "tubero tubo pipe leak tagas clog bara faucet gripo toilet inidoro sink lababo drain bidet water tubig"],
  ["aircon", "ac airconditioner conditioner hvac cooling freon"],
  ["repair handyman fix", "repair handyman fix broken sira ayos kumpuni shelf shelves door pinto hinge lock drill mount carpenter karpintero"],
  ["assembly furniture", "assemble build cabinet desk table bed ikea buo carpenter karpintero"],
  ["paint", "pintura pintor wall dingding"],
  ["electric electrical electrician wiring", "electrician kuryente ilaw light outlet switch"],
  ["pest termite", "ipis cockroach anay termite ant langgam daga rat bug"],
  ["laundry ironing", "labada laba wash clothes damit plantsa iron"],
  ["window", "bintana glass"],
  ["garden plant", "halaman plants"],
  ["appliance", "ref fridge oven microwave"],
];
const FILLER = new Set("a an and at for from i in is me my need needs of on or out post service services the to up ups want with ako ang gusto kailangan ko mga mo na ng para po sa".split(" "));

const words = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) ?? [];
/** "cleaning", "cleaner" and "cleans" all become "clean". */
const stem = (w: string) => (w.length > 5 ? w.replace(/(ing|ers|er|ed)$/, "") : w).replace(/([^s])s$/, w.length > 3 ? "$1" : "$&");
/** Also while someone is still typing: "clea" and "cleani" both find "clean". */
const same = (key: string, w: string) => key.startsWith(w) || key.startsWith(stem(w)) || (key.length > 3 && w.startsWith(key));

function keywords(titles: string[]) {
  const keys = new Set(titles.flatMap(words).filter((w) => !FILLER.has(w)).map(stem));
  // A set also visits what is added on the way, so sofa → clean → linis.
  for (const k of keys) for (const [when, also] of RELATED) if (when.split(" ").some((w) => stem(w) === k)) for (const w of also.split(" ")) keys.add(stem(w));
  return [...keys];
}

/** `t` gives the title in the customer's language. Matches on the title come first; the description and checklist are only used when no title fits. */
export function searchServices<S extends Item>(services: S[], query: string, t: (text: string) => string): S[] {
  const typed = words(query), useful = typed.filter((w) => !FILLER.has(w)), look = useful.length ? useful : typed;
  if (!look.length) return query.trim() ? [] : services;
  const all = services.map((s) => ({ s, keys: keywords([s.name, t(s.name)]), text: [s.blurb, ...s.includes].flatMap((x) => [...words(x), ...words(t(x))]).map(stem) }));
  const pick = (test: (x: (typeof all)[number]) => boolean) => all.filter(test).map((x) => x.s);
  const byTitle = pick(({ keys }) => look.every((w) => keys.some((k) => same(k, w))));
  if (byTitle.length) return byTitle;
  const byText = pick(({ keys, text }) => look.every((w) => [...keys, ...text].some((k) => same(k, w))));
  return byText.length ? byText : pick(({ keys }) => look.some((w) => keys.some((k) => same(k, w))));
}
