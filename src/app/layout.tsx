import "./globals.css";
import Link from "next/link";
export const metadata={title:"VibeTech Solutions Enterprise",description:"Votre vision. Notre expertise. Un impact réel."};
const links=[["Accueil","/"],["Agence","/agence"],["Services","/services"],["Projets","/projets"],["Méthode","/methode"],["FAQ","/faq"],["Contact","/contact"],["Espace équipe","/equipe"]];
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fr"><body><header><Link className="logo" href="/">VibeTech<span>.</span></Link><nav>{links.map(([n,h])=><Link href={h} key={h}>{n}</Link>)}</nav><Link className="button" href="/contact">Parlons de votre projet ↗</Link></header>{children}<footer>© {new Date().getFullYear()} VibeTech Solutions Enterprise · Conçu avec ambition.</footer></body></html>}
