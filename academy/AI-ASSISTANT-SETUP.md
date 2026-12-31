# Configuration de VibeTech AI avec RunPod

L'interface de discussion intégrée et la route serveur sont installées. Le moteur recommandé est **Qwen3 32B AWQ**, un modèle hébergé par RunPod. Il n'est pas nécessaire de créer un serveur GPU ni de déployer son propre endpoint : RunPod fournit déjà ce modèle via son Model API.

## Ce qu'il reste à faire

1. Créer un compte sur https://www.runpod.io/.
2. Dans RunPod, ouvrir les paramètres **API Keys** et créer une clé.
3. Ajouter du crédit ou un moyen de paiement dans RunPod.
4. Dans Render → service VibeTech Academy → **Environment**, ajouter uniquement :
   - `RUNPOD_API_KEY` : la clé secrète RunPod.

L'application utilise automatiquement l'endpoint public `qwen3-32b-awq` et le modèle `Qwen/Qwen3-32B-AWQ`. Les variables `RUNPOD_ENDPOINT_ID` et `RUNPOD_MODEL` restent facultatives si un autre modèle est choisi plus tard.

**Ne m'envoie pas la clé RunPod dans le chat.** Ajoute-la directement dans Render. Ne la place jamais dans le navigateur, dans un fichier commité ou dans une variable `NEXT_PUBLIC_*`. Ne supprime pas les variables Supabase existantes.

## Coût du modèle

La documentation RunPod affiche actuellement un tarif de **10 USD par million de tokens** pour Qwen3 32B AWQ, soit environ 0,01 USD pour 1 000 tokens. La facturation dépend de l'utilisation réelle. Vérifie le tarif affiché dans ton compte avant d'ajouter du crédit.

## Accès et consommation dans VibeTech

La route vérifie la session Supabase, consomme un crédit via `academy_consume_ai_credit` avant l'inférence et restitue le crédit si RunPod échoue. Le contrôle des abonnements TEAM et le quota quotidien sont gérés par les fonctions SQL existantes. Le coach d'atelier transmet le programme, le module et le rôle pédagogique choisi.

Après l'ajout de `RUNPOD_API_KEY` dans Render, enregistrer et laisser le service redéployer. Tester ensuite une question depuis `/assistant` et depuis un atelier du laboratoire.
