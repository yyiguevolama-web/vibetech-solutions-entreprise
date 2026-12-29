import "./globals.css";
import "./ambience.css";
export const metadata = { title: "VibeTech Academy | Apprendre, pratiquer, réussir", description: "Des formations pratiques et accessibles aux étudiants et apprenants d’Afrique. Apprends à ton rythme, développe tes compétences et valorise tes acquis." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="fr"><body>{children}</body></html>; }
