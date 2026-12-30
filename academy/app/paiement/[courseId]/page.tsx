import { redirect } from "next/navigation";

export default function RetiredExamPaymentPage() {
  // L'ancienne page de certification gratuite est retirée.
  // L'accès à l'examen est désormais contrôlé depuis l'espace formateur.
  redirect("/");
}
