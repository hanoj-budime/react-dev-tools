import { useCallback, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CommandPalette } from "./CommandPalette";
import { useHotkey } from "@/lib/hooks";

export function AppLayout() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { pathname } = useLocation();

  useHotkey("k", { meta: true, ctrl: true }, (e) => {
    e.preventDefault();
    setPaletteOpen((v) => !v);
  });

  const closePalette = useCallback(() => setPaletteOpen(false), []);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[110] focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-sm focus:text-brand-fg"
      >
        Skip to content
      </a>

      <Header onOpenPalette={() => setPaletteOpen(true)} />

      <main
        id="main"
        key={pathname}
        className="mx-auto w-full max-w-7xl flex-1 animate-fade-in px-4 py-6 sm:px-6"
      >
        <Outlet />
      </main>

      <Footer />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
    </div>
  );
}
