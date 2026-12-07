"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import {
  DEFAULT_LOCALE,
  DEFAULT_THEME,
  LANG_COOKIE,
  THEME_COOKIE,
  type AppLocale,
  type AppTheme,
} from "@/lib/i18n/types";

interface PreferencesContextValue {
  lang: AppLocale;
  setLang: (next: AppLocale) => void;
  theme: AppTheme;
  setTheme: (next: AppTheme) => void;
  toggleTheme: () => void;
}

const PreferencesContext = React.createContext<PreferencesContextValue>({
  lang: DEFAULT_LOCALE,
  setLang: () => {},
  theme: DEFAULT_THEME,
  setTheme: () => {},
  toggleTheme: () => {},
});

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

export function PreferencesProvider({
  initialLang = DEFAULT_LOCALE,
  initialTheme = DEFAULT_THEME,
  children,
}: {
  initialLang?: AppLocale;
  initialTheme?: AppTheme;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [lang, setLangState] = React.useState<AppLocale>(initialLang);
  const [theme, setThemeState] = React.useState<AppTheme>(initialTheme);

  React.useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.lang = lang;
  }, [theme, lang]);

  const setLang = React.useCallback(
    (next: AppLocale) => {
      setLangState(next);
      writeCookie(LANG_COOKIE, next);
      try {
        localStorage.setItem(LANG_COOKIE, next);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = next;
      router.refresh();
    },
    [router]
  );

  const setTheme = React.useCallback((next: AppTheme) => {
    setThemeState(next);
    writeCookie(THEME_COOKIE, next);
    try {
      localStorage.setItem(THEME_COOKIE, next);
    } catch {
      // Ignore storage errors
    }
    const root = document.documentElement;
    if (next === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = React.useMemo(
    () => ({ lang, setLang, theme, setTheme, toggleTheme }),
    [lang, setLang, theme, setTheme, toggleTheme]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return React.useContext(PreferencesContext);
}

export function ThemeToggleButton({ className = "" }: { className?: string }) {
  const { theme, toggleTheme, lang } = usePreferences();
  const isDark = theme === "dark";
  const label = isDark
    ? lang === "bn"
      ? "লাইট মোড"
      : "Light mode"
    : lang === "bn"
    ? "ডার্ক মোড"
    : "Dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </button>
  );
}

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = usePreferences();
  return (
    <div
      className={`inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800 ${className}`}
      role="group"
      aria-label="Language switch"
    >
      <button
        type="button"
        onClick={() => setLang("bn")}
        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
          lang === "bn"
            ? "bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-400"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        }`}
      >
        বাংলা
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
          lang === "en"
            ? "bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-400"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        }`}
      >
        EN
      </button>
    </div>
  );
}
