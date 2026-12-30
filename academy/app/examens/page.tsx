import { redirect } from "next/navigation";

// L’ancien catalogue d’examens gratuits est retiré.
// Les examens sont désormais accessibles uniquement depuis une formation
// lorsque le formateur a publié et ouvert une session.
export default function ExamsPageRedirect(){
  redirect("/");
}
