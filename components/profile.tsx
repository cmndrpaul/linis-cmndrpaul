"use client";
import { Bell, Camera, CaretRight, Check, type Icon, Info, LockKey, Moon, PencilSimple, ShieldCheck, SignOut, Translate } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { changePassword, updateProfile } from "@/app/profile-actions";
import { attempt } from "@/lib/attempt";
import { authClient } from "@/lib/auth/client";
import { useBack } from "@/lib/back";
import { MAX_BIO, type Person, dayAt } from "@/lib/data";
import { useLang, useT } from "@/lib/i18n";
import { setDark, setLangPref, useDark } from "@/lib/prefs";
import { Crop, type Spot } from "./crop";
import { LogOut } from "./logout";
import { upload } from "./photos";
import { Avatar, Field, Knob, Popup, Press, Primary, Problem, Quiet, Sheet, TopBar } from "./ui";

// The parts of the Profile page that customers, cleaners and admins share.
export type SettingsPage = "security" | "alerts" | "privacy" | "about";
const LANGS = [["en", "English (US)"], ["fil", "Filipino"]] as const;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4 md:first:mt-0">
      <h2 className="mb-1.5 flex items-center gap-3 px-1 text-sm font-semibold text-mute">{title}<span aria-hidden className="h-px flex-1 bg-line" /></h2>
      <div className="divide-y divide-line rounded-2xl bg-surface px-3.5">{children}</div>
    </section>
  );
}
const row = "flex h-13 w-full items-center gap-3";
function Item({ I, label, value, onClick }: { I: Icon; label: string; value?: string; onClick: () => void }) {
  return <Press onClick={onClick} className={row}><I size={22} className="shrink-0 text-leaf" /><span className="flex-1 truncate font-semibold">{label}</span>{value && <span className="text-[15px] text-mute">{value}</span>}<CaretRight size={16} weight="bold" className="shrink-0 text-mute" /></Press>;
}

/** The whole page: who you are and `children` on one side, the settings on the other. `badge` is a short line under the bio.
 * `admin` pages are in English only and have no alerts yet, so those two settings are left out. They also bring their own `header`. */
export function ProfilePage({ user, badge, admin = false, header, go, say, children }: { user: Person; admin?: boolean; header?: React.ReactNode; badge?: React.ReactNode; go: (page: SettingsPage) => void; say: (text: string) => void; children: React.ReactNode }) {
  const { t, lang } = useLang(), dark = useDark();
  const [open, setOpen] = useState<"edit" | "lang" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      {header ?? <TopBar wide title={t("Profile")} />}
      <div className={`noscroll flex-1 overflow-y-auto pb-28 pt-1 ${admin ? "max-w-6xl px-3 sm:px-4 lg:px-6" : "px-4 sm:wide"} md:grid md:grid-cols-2 md:content-start md:gap-x-8 lg:pb-8`}>
        <div>
          <div className="grid grid-cols-1 justify-items-center text-center">
            <span className="relative"><Avatar user={user} className="size-24 text-3xl" />
              <Press onClick={() => setOpen("edit")} aria-label={t("Change photo")} className="absolute -bottom-2 -right-2 grid size-11 place-items-center"><span className="grid size-8 place-items-center rounded-full border-2 border-surface bg-ink text-surface"><PencilSimple size={15} weight="fill" /></span></Press></span>
            <div className="mt-1 flex max-w-full items-center pl-11"><p className="min-w-0 truncate text-xl font-bold">{user.name}</p>
              <Press onClick={() => setOpen("edit")} aria-label={t("Edit profile")} className="grid size-11 shrink-0 place-items-center text-mute"><PencilSimple size={19} weight="fill" /></Press></div>
            <p className="-mt-1.5 max-w-full truncate text-[15px] text-mute">{user.email}</p>
            {user.bio && <p className="mt-2 max-w-full whitespace-pre-line text-[15px] [overflow-wrap:anywhere]">{user.bio}</p>}
            {badge && <p className="num mt-2 flex items-center gap-1 rounded-full bg-mint px-3 py-0.5 text-sm font-semibold text-leaf">{badge}</p>}
          </div>
          {children}
        </div>
        <div>
          <Group title={t("General")}>
            <Item I={ShieldCheck} label={t("Security")} onClick={() => go("security")} />
            {!admin && <><Item I={Bell} label={t("Notification settings")} onClick={() => go("alerts")} />
            <Item I={Translate} label={t("Language")} value={LANGS.find(([l]) => l === lang)![1]} onClick={() => setOpen("lang")} /></>}
            <button type="button" role="switch" aria-checked={dark} onClick={() => setDark(!dark)} className={row}><Moon size={22} className="shrink-0 text-leaf" /><span className="flex-1 font-semibold">{t("Dark mode")}</span>
              <Knob on={dark} /></button>
          </Group>
          <Group title={t("About")}>
            <Item I={LockKey} label={t("Privacy policy")} onClick={() => go("privacy")} />
            <Item I={Info} label={t("About Linis")} onClick={() => go("about")} />
            <LogOut className={`${row} font-semibold text-rust`}><SignOut size={22} className="shrink-0" />{t("Log out")}</LogOut>
          </Group>
        </div>
      </div>

      <Popup open={open === "edit"} onClose={close} title={t("Edit profile")}><EditProfile user={user} admin={admin} say={say} onDone={close} /></Popup>
      <Sheet open={open === "lang"} onClose={close} title={t("Choose your language")}>
        <div className="grid gap-2">{LANGS.map(([l, name]) => (
          <Press key={l} aria-pressed={l === lang} onClick={() => { setLangPref(l); close(); }} className={`flex h-14 items-center justify-between rounded-2xl border px-4 font-semibold ${l === lang ? "border-ink" : "border-line"}`}>{name}{l === lang && <Check size={19} weight="bold" />}</Press>))}</div>
      </Sheet>
    </>
  );
}

/** Cleaners edit their mobile number here instead of their name. */
function EditProfile({ user, admin, say, onDone }: { user: Person; admin: boolean; say: (text: string) => void; onDone: () => void }) {
  const t = useT(), router = useRouter();
  const [name, setName] = useState(user.name), [bio, setBio] = useState(user.bio);
  const [birthday, setBirthday] = useState(user.birthday), [phone, setPhone] = useState(user.phone?.replace(/^\+63(\d{3})(\d{3})/, "0$1 $2 ")), cleaner = phone !== undefined;
  // `picked` is the whole photo from the device. `photo` is the square cut from it, ready to upload.
  const [picked, setPicked] = useState<{ src: string; spot?: Spot } | null>(null);
  const [photo, setPhoto] = useState<{ file: File; src: string } | null>(null);
  const [cropping, setCropping] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const photoSrc = photo?.src, pickedSrc = picked?.src;
  useEffect(() => () => { if (photoSrc) URL.revokeObjectURL(photoSrc); }, [photoSrc]);
  useEffect(() => () => { if (pickedSrc) URL.revokeObjectURL(pickedSrc); }, [pickedSrc]);
  useBack(cropping && picked ? 1 : 0, () => setCropping(false));
  if (cropping && picked) return (
    <Crop key={picked.src} src={picked.src} start={picked.spot} onBack={() => setCropping(false)}
      onFail={() => { setPicked(null); setPhoto(null); setCropping(false); setError("We couldn’t open that photo. Try a JPG or PNG."); }}
      onDone={(file, spot) => { setPhoto({ file, src: URL.createObjectURL(file) }); setPicked({ ...picked, spot }); setCropping(false); }} />
  );
  return (
    <form className="flex min-h-0 flex-col" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError("");
      // The photo goes first: if it fails, nothing else has changed yet.
      const problem = photo ? await upload("to=avatar", photo.file) : "";
      if (problem) { setError(problem); setBusy(false); return; }
      const r = await attempt(() => updateProfile({ name, birthday, bio, phone }));
      setBusy(false);
      if (r.ok) { say("Profile updated"); onDone(); }
      else { setError(r.error); if (photo) { setPhoto(null); setPicked(null); router.refresh(); } }
    }}>
      <div className="noscroll grid min-h-0 grid-cols-1 gap-3 overflow-y-auto p-4">
        <div className="grid grid-cols-1 justify-items-center">
          <label className="relative cursor-pointer rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-leaf">
            <Avatar user={{ ...user, name: name.trim() || user.name, avatar: photo?.src ?? user.avatar }} className="size-24 text-3xl" />
            <span className="absolute -bottom-1 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full border-2 border-surface bg-ink text-surface"><Camera size={17} weight="fill" /></span>
            <input type="file" accept="image/*" disabled={busy} aria-label={t("Change photo")} className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) { setError(""); setPicked({ src: URL.createObjectURL(file) }); setCropping(true); } e.target.value = ""; }} />
          </label>
          {photo && <button type="button" disabled={busy} onClick={() => setCropping(true)} className="mt-2 h-9 px-3 text-[15px] font-semibold underline">{t("Move photo")}</button>}
          <h2 className="mt-3 max-w-full truncate text-xl font-bold">{name.trim() || user.name}</h2>
        </div>
        {cleaner ? <div><Field label={t("Name")} value={name} readOnly aria-describedby="name-note" /><p id="name-note" className="mt-1 text-[13px] text-mute">{t("We checked this name against your ID. Ask the team if it needs to change.")}</p></div>
          : <Field label={t("Name")} name="name" autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}
        <div><Field label={t("Email")} type="email" value={user.email} readOnly aria-describedby="email-note" /><p id="email-note" className="mt-1 text-[13px] text-mute">{t("You log in with this email, so it can’t be changed here.")}</p></div>
        {cleaner && <Field label={t("Mobile number")} type="tel" name="phone" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />}
        <Field label={t("Birthday")} type="date" name="birthday" autoComplete="bday" min="1900-01-01" max={dayAt(0)} value={birthday} onChange={(e) => setBirthday(e.target.value)} />
        <label className="block text-sm font-semibold">{t("Bio")}
          <span className="relative mt-1 block"><textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={MAX_BIO} rows={3} placeholder={t(admin ? "Example: I look after the Linis team." : cleaner ? "Example: Five years of condo cleaning. Kitchens are my favorite." : "Example: Condo life with two cats and too many plants.")} className="block w-full resize-none rounded-xl border border-line bg-surface px-3 pb-6 pt-2 font-medium placeholder:text-hint" />
            <span className="num pointer-events-none absolute bottom-1.5 right-3 text-[13px] font-medium text-mute">{bio.length}/{MAX_BIO}</span></span></label>
        <Problem>{error && t(error)}</Problem>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-line p-3"><Quiet className="h-12" disabled={busy} onClick={onDone}>{t("Back")}</Quiet><Primary type="submit" disabled={busy}>{t(busy ? "Updating…" : "Update")}</Primary></div>
    </form>
  );
}

export function Security({ back, say }: { back: () => void; say: (text: string) => void }) {
  const t = useT();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [google, setGoogle] = useState(false);
  // People who only use Google have no password here, so don't ask them for one.
  useEffect(() => { let on = true; authClient().then((c) => c.listAccounts()).then(({ data }) => { if (on && data?.length) setGoogle(!data.some((a) => a.providerId === "credential")); }).catch(() => {}); return () => { on = false; }; }, []);
  return (
    <>
      <TopBar title={t("Security")} onBack={() => back()} />
      <div className="noscroll flex-1 overflow-y-auto px-4 pb-6 pt-1 sm:slim">
        {google ? <p className="rounded-2xl bg-surface p-3.5">{t("You log in with Google, so there’s no password to change here.")}</p> : (
          <form className="grid grid-cols-1 gap-3 rounded-2xl bg-surface p-3.5" onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? "");
            if (g("next") !== g("again")) return setError("The new passwords don’t match.");
            setBusy(true); setError("");
            const r = await attempt(() => changePassword({ current: g("current"), next: g("next") }));
            setBusy(false);
            if (r.ok) { say("Password changed"); back(); } else setError(r.error);
          }}>
            <div><h2 className="text-lg font-bold">{t("Change your password")}</h2><p className="text-[15px] text-mute">{t("You’ll stay logged in here. Other devices will be logged out.")}</p></div>
            <Field label={t("Current password")} type="password" name="current" autoComplete="current-password" required maxLength={128} />
            <Field label={t("New password")} type="password" name="next" autoComplete="new-password" required minLength={8} maxLength={128} placeholder={t("At least 8 characters")} />
            <Field label={t("Confirm new password")} type="password" name="again" autoComplete="new-password" required minLength={8} maxLength={128} />
            <Problem>{error && t(error)}</Problem>
            <Primary type="submit" disabled={busy}>{t(busy ? "Changing…" : "Change password")}</Primary>
          </form>)}
      </div>
    </>
  );
}
