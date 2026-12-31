# Configuration de VibeTech AI avec RunPod

L'interface de discussion intégrée et la route serveur sont installées. Le moteur utilise un modèle open-weight hébergé sur RunPod (par exemple Qwen via un endpoint vLLM). Aucune clé OpenAI n'est nécessaire.

## Variables Render

Dans le service VibeTech Academy → Environment, ajouter :

- `RUNPOD_API_KEY` : clé secrète créée dans le compte RunPod.
- `RUNPOD_ENDPOINT_ID` : identifiant du endpoint Serverless vLLM.
- `RUNPOD_MODEL` : nom exact du modèle chargé par le endpoint (par exemple `Qwen/Qwen3-32B-AWQ`, à confirmer selon le déploiement).

Ne jamais placer la clé RunPod dans le navigateur, dans un fichier commité ou dans une variable `NEXT_PUBLIC_*`. Ne pas supprimer les variables Supabase déjà présentes.

## Accès et consommation

La route vérifie la session Supabase, consomme un crédit via `academy_consume_ai_credit` avant l'inférence et restitue le crédit si RunPod échoue. Le contrôle des abonnements TEAM et le quota quotidien sont gérés par les fonctions SQL existantes. Le coach d'atelier transmet le programme, le module et le rôle pédagogique choisi.

## Déploiement

Après l'ajout des trois variables dans Render, enregistrer et laisser le service redéployer. Tester ensuite une question depuis `/assistant` et depuis un atelier du laboratoire.

Le compte RunPod, le endpoint GPU et sa facturation doivent être configurés dans RunPod par le propriétaire du projet. L'ajout des variables Render ne crée pas automatiquement le endpoint.
