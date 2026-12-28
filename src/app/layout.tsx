import "./globals.css";
import Link from "next/link";
import MobileNavigation from "../components/MobileNavigation";

const siteUrl = "https://vibetech-solutions-enterprise.onrender.com";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "VibeTech Solutions Enterprise",
    template: "%s | VibeTech Solutions"
  },
  description: "VibeTech Solutions accompagne les entreprises dans leurs projets numériques : développement web et mobile, solutions digitales et accompagnement technique.",
  applicationName: "VibeTech Solutions Enterprise",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
    siteName: "VibeTech Solutions Enterprise",
    title: "VibeTech Solutions Enterprise",
    description: "Votre vision. Notre expertise. Un impact réel."
  },
  twitter: {
    card: "summary_large_image",
    title: "VibeTech Solutions Enterprise",
    description: "Votre vision. Notre expertise. Un impact réel."
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true }
  }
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
