import "./globals.css";
import Link from "next/link";
import MobileNavigation from "../components/MobileNavigation";

export const metadata = {
  title: "VibeTech Solutions Enterprise",
  description: "Votre vision. Notre expertise. Un impact réel."
};

const links: [string, string][] = [
  ["Accueil", "/"],
  ["Agence", "/agence"],
  ["Services", "/services"],
  ["Projets", "/projets"],
  ["Méthode", "/methode"],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
  ["Espace équipe", "/equipe"]
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <header>
          <Link className="logo" href="/">VibeTech<span>.</span></Link>
          <nav className="desktop-navigation" aria-label="Navigation principale">
            {links.map(([label, href]) => <Link href={href} key={href}>{label}</Link>)}
          </nav>
          <MobileNavigation links={links} />
          <Link className="button header-cta" href="/contact">Parlons de votre projet ↗</Link>
        </header>
        {children}
        <footer>© {new Date().getFullYear()} VibeTech Solutions Enterprise · Conçu avec ambition.</footer>
      </body>
    </html>
  );
}
