"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { links: [string, string][] };

export default function MobileNavigation({ links }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="mobile-menu">
      <button
        type="button"
        className="mobile-menu-toggle"
        aria-label={open ? "Fermer le menu de navigation" : "Ouvrir le menu de navigation"}
        aria-expanded={open}
        aria-controls="mobile-navigation-panel"
        onClick={() => setOpen(value => !value)}
      >
        <span>{open ? "Fermer" : "Menu"}</span>
        <span className="mobile-menu-icon" aria-hidden="true">{open ? "×" : "☰"}</span>
      </button>
      {open && (
        <>
          <button
            type="button"
            className="mobile-menu-backdrop"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
          />
          <nav id="mobile-navigation-panel" className="mobile-menu-panel" aria-label="Navigation mobile">
            {links.map(([label, href]) => (
              <Link
                href={href}
                key={href}
                aria-current={pathname === href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
