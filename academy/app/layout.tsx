import "./globals.css";
import "./ambience.css";
export const metadata = { title: "VibeTech Academy | Formation interne", description: "La plateforme de progression et de formation de l'équipe VibeTech Solutions." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="fr"><body>{children}</body></html>; }
