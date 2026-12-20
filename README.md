# Coach AI V1 — Coach conversationnel

Même application V1, même interface et même stockage local des séances. Le coach n'utilise plus de réponses préprogrammées. Il appelle `/api/coach`, une fonction Netlify qui utilise le SDK officiel OpenAI et AI Gateway. Aucun secret ne doit être placé dans dist/ ni dans le code JavaScript du navigateur.

## Activation sur le site existant

Le déploiement statique par Netlify Drop ne suffit pas pour publier la fonction serveur. Utiliser un ordinateur avec Node.js, puis :

1. Ouvrir un terminal à la racine du dépôt (celle qui contient netlify.toml). Travailler sur une branche de test, pas directement sur la branche de production.
2. Si package-lock.json est absent, exécuter `npm install --package-lock-only` et versionner le fichier sur la branche de test. Puis exécuter `npm ci` et `npm run check`.
3. Exécuter `npx netlify-cli@latest login` et suivre l'identification dans le navigateur.
4. Exécuter `npx netlify-cli@latest link`, puis `npx netlify-cli@latest status`. Confirmer le site existant **superb-biscuit-8cdc6e** ; ne pas créer de projet ni modifier son nom.
5. Dans le tableau de bord Netlify du site, renseigner la variable secrète **COACH_ACCESS_CODE** (portée Functions si disponible). Utiliser un code aléatoire robuste et, pour les aperçus, un code distinct si possible. Vérifier le contexte de déploiement des variables. Ne jamais transmettre de secret dans un chat ou dans Git. Vérifier AI Gateway, le plan à crédits, le solde et les réglages de recharge.
6. Si le site est lié à Git, préparer un Deploy Preview sans fusionner la branche de test dans celle de production. Sinon, créer un déploiement de test avec `npx netlify-cli@latest deploy --dir=dist --functions=netlify/functions` (sans l'option --prod).
7. Sur l'URL de test retournée, ouvrir #coach, saisir le code de test et appuyer sur Activer. Tester un code incorrect, puis deux messages successifs fictifs avec le code valide. Vérifier les réponses et les journaux de fonction sans exposer de secrets.
8. Ne publier en production qu'après validation de l'aperçu et accord explicite du propriétaire. Conserver l'adresse de production https://superb-biscuit-8cdc6e.netlify.app/#coach, la clé de stockage local coach-ai-v1, et noter le déploiement précédent pour un retour arrière.

Netlify AI Gateway utilise les identifiants OpenAI injectés côté serveur. Le modèle par défaut est gpt-6-luna (exemple officiel Netlify au moment de la préparation). Si ce modèle n'est pas proposé, configurer COACH_MODEL avec un identifiant OpenAI disponible sur ce projet, puis redéployer. Ne pas fournir une clé API au navigateur.

## Configuration de l'aperçu GitHub (PR de test)

Sur l'interface Netlify : Manage > Keys and secrets > Add a key (ou Import .env). Créer `COACH_ACCESS_CODE` avec une valeur aléatoire d'au moins 24 caractères, marquée comme secret. Dans « Use these values in », cocher uniquement « Previews » ; laisser « Live app », « Branches », « Agent runs » et « Your computer » décochés. Ne jamais enregistrer la valeur dans Git.

Après toute modification des variables de l'aperçu, relancer le déploiement de la PR de test. Vérifier que le contexte du nouveau déploiement est `deploy-preview` et que la version publiée reste inchangée. Ouvrir https://deploy-preview-1--superb-biscuit-8cdc6e.netlify.app/#coach et essayer des messages fictifs. Si le code de test a été partagé, générer un autre code privé avant tout passage en production.

## Contrôles de sécurité

Le code d'accès est vérifié côté serveur avant chaque appel au modèle, avec une limite de requêtes par IP. Il est gardé en mémoire dans la page, jamais dans l'historique de conversation ou dans l'appel vers le modèle. La fonction refuse les appels si aucun code robuste n'est configuré. Un code partagé peut cependant être redistribué : ne le communiquer qu'aux personnes autorisées. Surveiller la consommation de crédits, même si la limitation est active. Les messages, le niveau, l'objectif et le nombre de séances souhaitées sont envoyés au modèle ; le prénom et l'historique sportif ne le sont pas. Éviter les renseignements personnels ou médicaux sensibles.

## Vérification

Les tests unitaires exécutent la fonction centrale avec une réponse de test injectée, et vérifient les autorisations, les limites, la validation et la gestion des erreurs. Ils ne constituent pas une vérification d'une réponse IA en production. La disponibilité du modèle et du SDK doit être confirmée sur le déploiement de test avant toute publication en production. L'interface affiche les erreurs réelles, sans faux coach de secours.

Documentation officielle :
https://docs.netlify.com/build/ai-gateway/quickstart-for-ai-gateway/
https://docs.netlify.com/build/functions/get-started/
