import { cookies } from "next/headers";
import {
  DEFAULT_LOCALE,
  DEFAULT_THEME,
  LANG_COOKIE,
  THEME_COOKIE,
  type AppLocale,
  type AppTheme,
} from "./types";

export async function getServerLocale(): Promise<AppLocale> {
  const store = await cookies();
  const val = store.get(LANG_COOKIE)?.value;
  return val === "en" ? "en" : DEFAULT_LOCALE;
}

export async function getServerTheme(): Promise<AppTheme> {
  const store = await cookies();
  const val = store.get(THEME_COOKIE)?.value;
  return val === "dark" ? "dark" : DEFAULT_THEME;
}

export async function getServerPreferences(): Promise<{
  lang: AppLocale;
  theme: AppTheme;
}> {
  const store = await cookies();
  const langVal = store.get(LANG_COOKIE)?.value;
  const themeVal = store.get(THEME_COOKIE)?.value;
  return {
    lang: langVal === "en" ? "en" : DEFAULT_LOCALE,
    theme: themeVal === "dark" ? "dark" : DEFAULT_THEME,
  };
}
