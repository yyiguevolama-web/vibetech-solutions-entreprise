# Exploitation sécurisée — VibeTech Solutions Enterprise

## Migration Supabase à exécuter

Dans Supabase > SQL Editor, exécuter les scripts dans cet ordre, sans en sauter :

1. `supabase/enterprise-upgrade.sql` — permissions projets/tâches, journal d'activité, messagerie, notifications et tables métier.
2. `supabase/realtime.sql` — active les événements temps réel.
3. `supabase/notifications.sql` — crée les notifications automatiques liées aux tâches et projets.
4. `supabase/workspace-permissions.sql` — limite les données métier au poste concerné.

Ces scripts sont additifs et conçus pour conserver les comptes, projets et tâches existants. Vérifier néanmoins le résultat de chaque exécution dans l'éditeur SQL.

## Double authentification administrateur

Après déploiement, la prochaine connexion administrateur redirige vers `/equipe/mfa`. Installer une application TOTP (Google Authenticator, Microsoft Authenticator ou équivalent), scanner le QR code, puis valider le code à six chiffres. Conserver la clé de secours hors du site.

Ne pas supprimer le facteur MFA de l'administrateur sans avoir un autre moyen de récupération.

## Protection contre les tentatives répétées

Supabase Auth applique des limites de débit aux endpoints d'authentification. Dans Supabase Dashboard > Authentication > Rate Limits, vérifier et régler les seuils adaptés au trafic, ainsi que la protection CAPTCHA/anti-bot si elle est disponible pour le projet. Ces réglages sont propres au projet Supabase et ne sont pas modifiables par un commit GitHub.

## Vérifications fonctionnelles à réaliser

- Créer un compte collaborateur de test avec une adresse que vous contrôlez.
- Se connecter avec ce compte et confirmer qu'il accède à son espace.
- Depuis l'administrateur, révoquer le compte de test.
- Confirmer que le compte ne peut plus se connecter, que sa session existante ne peut plus lire les données d'équipe et qu'il est absent de la liste des membres actifs.
- Réinviter ce même compte et vérifier la réception du courriel de réinitialisation.
- Tester qu'un collaborateur ne peut pas modifier son propre rôle ou le champ `invited`.
- Tester qu'un membre ne peut pas modifier/supprimer un projet qu'il n'a pas créé.
- Tester l'accès aux modules CRM, marketing, finances, QA, design et développement avec chaque rôle correspondant.
- Tester les messages, le journal d'activité et les notifications dans deux sessions navigateur.

## Sauvegardes et incidents

- Vérifier la politique de sauvegarde et la rétention réellement incluses dans le plan Supabase utilisé.
- Exporter périodiquement une sauvegarde indépendante des données importantes.
- Consulter les journaux de déploiement et d'application dans Render lors d'un incident.
- Les alertes d'erreur externes et la restauration automatique ne sont pas activées par ces scripts.

## Limites connues

- La révocation bloque le compte Auth et met `invited=false`; les règles RLS empêchent aussi l'accès aux données avec un ancien jeton. Les tests réels restent obligatoires.
- Les limites de connexion doivent être réglées dans Supabase Dashboard.
- Les modules métiers fournissent une première base de gestion et de suivi ; ils ne remplacent pas encore un CRM, un outil comptable ou une plateforme de design complète.
- Un avertissement de vulnérabilités npm a été observé dans les journaux Render. Examiner `npm audit` et appliquer les mises à jour de dépendances de façon contrôlée avant de déclarer l'application entièrement sécurisée.
