// PROTOTYP, Wegwerfcode: schwebende Leiste zum Umschalten zwischen Varianten per ?variant=.
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export function PrototypeSwitcher({ variants }: { variants: { key: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get("variant") ?? variants[0]!.key;
  const index = Math.max(0, variants.findIndex((v) => v.key === current));

  function gehe(schritt: number) {
    const next = variants[(index + schritt + variants.length) % variants.length]!;
    const params = new URLSearchParams(searchParams.toString());
    params.set("variant", next.key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") gehe(-1);
      if (event.key === "ArrowRight") gehe(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (process.env.NODE_ENV === "production") return null;

  const variant = variants[index]!;
  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex max-w-[95vw] -translate-x-1/2 items-center gap-3 rounded-full bg-fuchsia-700 px-4 py-2 text-sm text-white shadow-xl">
      <button onClick={() => gehe(-1)} className="px-2 text-lg" aria-label="Vorherige Variante">
        ←
      </button>
      <span className="min-w-0 truncate font-mono">
        {variant.key} ({variant.name})
      </span>
      <button onClick={() => gehe(1)} className="px-2 text-lg" aria-label="Nächste Variante">
        →
      </button>
    </div>
  );
}
