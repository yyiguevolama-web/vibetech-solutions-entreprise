# Configuration de l’assistant IA VibeTech Academy

L’interface et la route serveur sont installées. Pour activer les réponses IA :

1. Ouvrir le service VibeTech Academy dans Render.
2. Aller dans **Environment**.
3. Ajouter `OPENAI_API_KEY` avec une clé API OpenAI valide.
4. Ajouter éventuellement `OPENAI_MODEL` avec `gpt-4.1-mini` (valeur par défaut).
5. Enregistrer et laisser Render redéployer le service.

La clé doit rester dans les variables d’environnement Render. Ne jamais la mettre dans un fichier commité, dans le navigateur ou dans une variable `NEXT_PUBLIC_*`.

L’endpoint vérifie la session Supabase avant d’appeler l’API. Il limite l’historique transmis aux 12 derniers messages et tronque les messages individuels.
