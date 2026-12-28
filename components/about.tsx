"use client";
import { Broom } from "@phosphor-icons/react";
import { type Lang } from "@/lib/prefs";
import { useLang } from "@/lib/i18n";
import { TopBar } from "./ui";

type Part = { title: string; text: string[] };
const UPDATED: Record<Lang, string> = { en: "Last updated December 28, 2026", fil: "Huling in-update: December 28, 2026" };

// Keep this true to what the app really does. When the app starts to collect or share something new, change it here in both languages.
const PRIVACY: Record<Lang, Part[]> = {
  en: [
    { title: "The short version", text: ["We only ask for what we need to do your booking. We don’t sell your information, and we don’t show ads."] },
    { title: "What we collect", text: ["Your account: name, email and password. The password is stored scrambled, so we can’t read it. If you use Google, we get your name and email from Google.", "Your profile, if you add it: photo, birthday and bio.", "Your units: building, tower, floor, unit number, size and access notes.", "Your bookings: service, schedule, price, payment status, photos of the clean, ratings and reviews.", "From cleaners: mobile number, valid ID, NBI clearance and work schedule."] },
    { title: "How we use it", text: ["To arrange your booking, find you a cleaner, tell you about changes, check who our cleaners are, and keep the service safe."] },
    { title: "Who can see it", text: ["Before someone takes your booking, our approved cleaners see only the building, address, unit size, service, extras, price, date and time.", "Your cleaner sees your first name, unit, access notes, booking details and the rating you give for their job.", "Our admin team can see bookings, units, photos and cleaner documents.", "Your birthday and bio only show on your own profile.", "Neon keeps our database, logins and photos, and Vercel runs the app. They handle this data for us.", "We may share information when the law requires it."] },
    { title: "Photos", text: ["Photos are kept in private storage. Only you, the cleaner on that job and our admin team can open photos of a job. We remove hidden details, such as location, from every photo."] },
    { title: "On your device", text: ["We use cookies to keep you logged in. Your language and dark mode choices are saved on your device. We don’t use tracking cookies.", "If you allow alerts, we keep the address your browser gives us for this device. Alerts travel through your browser’s own service, such as Google’s or Apple’s. Switching alerts off or logging out removes the address."] },
    { title: "How long we keep it", text: ["We keep your information while your account is open. We may keep booking records longer when the law asks us to."] },
    { title: "Your rights", text: ["Under the Data Privacy Act of 2012, you can ask to see, correct, block or delete your information, get a copy of it, or object to how we use it. You can also complain to the National Privacy Commission at privacy.gov.ph."] },
  ],
  fil: [
    { title: "Sa madaling salita", text: ["Kinukuha lang namin ang kailangan para malinis ang unit mo. Hindi namin ibinebenta ang information mo, at wala kaming ads."] },
    { title: "Ano ang kinokolekta namin", text: ["Account mo: pangalan, email at password. Naka-scramble ang password, kaya hindi namin ito mababasa. Kung Google ang gamit mo, galing sa Google ang pangalan at email mo.", "Profile mo, kung idinagdag mo: photo, birthday at bio.", "Mga unit mo: building, tower, floor, unit number, laki at access notes.", "Mga booking mo: service, schedule, presyo, payment status, photos ng linis, ratings at reviews.", "Galing sa cleaners: mobile number, valid ID, NBI clearance at work schedule."] },
    { title: "Paano namin ginagamit", text: ["Para ayusin ang booking mo, hanapan ka ng cleaner, sabihan ka kapag may nagbago, i-check kung sino ang cleaners namin, at panatilihing safe ang service."] },
    { title: "Sino ang nakakakita", text: ["Bago may kumuha ng booking mo, ang nakikita lang ng approved cleaners namin ay building, address, laki ng unit, service, extras, presyo, araw at oras.", "Nakikita ng cleaner mo ang first name, unit, access notes, booking details at ang rating na ibinigay mo sa trabaho niya.", "Nakikita ng admin team namin ang bookings, units, photos at documents ng cleaners.", "Ang birthday at bio mo ay lumalabas lang sa sarili mong profile.", "Sa Neon naka-save ang database, logins at photos namin, at Vercel ang nagpapatakbo ng app. Hina-handle nila ang data na ito para sa amin.", "Puwede kaming magbigay ng information kapag hinihingi ng batas."] },
    { title: "Mga photo", text: ["Naka-private storage ang mga photo. Ikaw, ang cleaner sa job na ’yon at ang admin team lang ang makakabukas ng photos ng job. Tinatanggal namin ang mga nakatagong detalye, tulad ng location, sa bawat photo."] },
    { title: "Sa device mo", text: ["Gumagamit kami ng cookies para manatili kang naka-log in. Naka-save sa device mo ang pinili mong wika at dark mode. Wala kaming tracking cookies.", "Kapag pinayagan mo ang alerts, itinatago namin ang address na ibinibigay ng browser mo para sa device na ’to. Dumadaan ang alerts sa sariling service ng browser mo, tulad ng sa Google o Apple. Natatanggal ang address kapag in-off mo ang alerts o nag-log out ka."] },
    { title: "Gaano katagal namin itinatago", text: ["Itinatago namin ang information mo habang bukas ang account mo. Puwedeng mas matagal ang booking records kapag hinihingi ng batas."] },
    { title: "Mga karapatan mo", text: ["Sa ilalim ng Data Privacy Act of 2012, puwede mong hilinging makita, itama, i-block o burahin ang information mo, kumuha ng kopya nito, o tumutol sa paggamit namin. Puwede ka ring magreklamo sa National Privacy Commission sa privacy.gov.ph."] },
  ],
};

const INTRO: Record<Lang, string> = { en: "Come home to a clean condo.", fil: "Umuwi sa malinis na condo." };
const ABOUT: Record<Lang, Part[]> = {
  en: [
    { title: "What we do", text: ["Linis helps condo residents in the Philippines book cleaning and small home jobs in a few taps. Pick a service, choose a time, and we’ll send someone to your unit."] },
    { title: "How it works", text: ["1. Choose a service and your unit size. You see the full price before you book.", "2. Pick a date and time. The first cleaner who is free takes your booking, and we’ll let you know.", "3. Follow your booking from request to done.", "4. Pay in cash after the job, then rate your cleaner."] },
    { title: "Our cleaners", text: ["Every cleaner sends a valid ID and an NBI clearance. Our team checks both before they can take a job."] },
    { title: "Made for condos", text: ["Save your tower, floor and access notes once. Your cleaner sees them on every booking, along with your building’s gate pass rules."] },
  ],
  fil: [
    { title: "Ano ang ginagawa namin", text: ["Tinutulungan ng Linis ang mga nakatira sa condo sa Pilipinas na mag-book ng linis at maliliit na trabaho sa bahay sa ilang tap lang. Pumili ng service at oras, at magpapadala kami ng cleaner sa unit mo."] },
    { title: "Paano ito gumagana", text: ["1. Pumili ng service at laki ng unit mo. Kita mo agad ang buong presyo bago mag-book.", "2. Pumili ng araw at oras. Ang unang cleaner na free ang kukuha ng booking mo, at sasabihan ka namin.", "3. Sundan ang booking mo mula request hanggang matapos.", "4. Magbayad ng cash pagkatapos ng trabaho, tapos i-rate ang cleaner mo."] },
    { title: "Mga cleaner namin", text: ["Bawat cleaner ay nagpapasa ng valid ID at NBI clearance. China-check ng team namin ang dalawang ’to bago sila makakuha ng job."] },
    { title: "Ginawa para sa condo", text: ["I-save nang isang beses ang tower, floor at access notes mo. Makikita ito ng cleaner sa bawat booking, kasama ang gate pass rules ng building mo."] },
  ],
};

function Parts({ parts }: { parts: Part[] }) {
  return parts.map((p) => (
    <section key={p.title} className="rounded-2xl bg-surface p-3.5"><h2 className="mb-1 font-bold">{p.title}</h2><div className="grid gap-2 text-[15px] leading-relaxed text-mute">{p.text.map((x) => <p key={x}>{x}</p>)}</div></section>
  ));
}
const page = "noscroll grid flex-1 grid-cols-1 content-start gap-2.5 overflow-y-auto px-4 pb-6 pt-1 sm:slim";

export function Privacy({ back }: { back: () => void }) {
  const { t, lang } = useLang();
  return <><TopBar title={t("Privacy policy")} onBack={back} /><div className={page}><Parts parts={PRIVACY[lang]} /><p className="px-1 text-sm text-mute">{UPDATED[lang]}</p></div></>;
}

export function About({ back }: { back: () => void }) {
  const { t, lang } = useLang();
  return (
    <>
      <TopBar title={t("About Linis")} onBack={back} />
      <div className={page}>
        <div className="grid justify-items-center gap-2 py-4 text-center"><span className="grid size-16 place-items-center rounded-2xl bg-sun"><Broom size={36} weight="fill" /></span><p className="text-xl font-bold">Linis</p><p className="text-mute">{INTRO[lang]}</p></div>
        <Parts parts={ABOUT[lang]} />
      </div>
    </>
  );
}
