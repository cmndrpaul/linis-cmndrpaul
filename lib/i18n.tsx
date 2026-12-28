"use client";
import { createContext, useContext, useEffect, useMemo } from "react";
import { type Lang, useLangPref } from "./prefs";
import { type T, translate } from "./taglish";

// English unless a LangProvider is above. The customer and cleaner apps have one; login, applying and admin are English only.
const Ctx = createContext<{ lang: Lang; t: T }>({ lang: "en", t: translate("en") });
export function LangProvider({ children }: { children: React.ReactNode }) {
  const lang = useLangPref();
  useEffect(() => { document.documentElement.lang = lang; return () => { document.documentElement.lang = "en"; }; }, [lang]);
  return <Ctx.Provider value={useMemo(() => ({ lang, t: translate(lang) }), [lang])}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const useT = () => useContext(Ctx).t;
