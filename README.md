# Coach AI V1 — Coach conversationnel

Même application V1, même interface et même stockage local des séances. Le coach n'utilise plus de réponses préprogrammées. Il appelle `/api/coach`, une fonction Netlify qui utilise le SDK officiel OpenAI et AI Gateway. Aucun secret ne doit être placé dans dist/ ni dans le code JavaScript du navigateur.

## Activation sur le site existant

Le déploiement statique par Netlify Drop ne suffit pas pour publier la fonction serveur. Utiliser un ordinateur avec Node.js, puis :

1. Décompresser ce dossier et ouvrir un terminal à sa racine (celle qui contient netlify.toml).
2. Exécuter `npm install`.
3. Exécuter `npx netlify-cli@latest login` et suivre l'identification dans le navigateur.
4. Exécuter `npx netlify-cli@latest link`. Sélectionner **le site existant superb-biscuit-8cdc6e**, et non un nouveau projet.
5. Dans le tableau de bord Netlify du site, ajouter la variable secrète **COACH_ACCESS_CODE** (portée Functions), choisir une phrase aléatoire d'au moins 12 caractères et la conserver. Ne pas partager le secret en clair dans un chat. Vérifier qu'AI Gateway est activé pour l'équipe sur un plan à crédits compatible. Les appels consomment des crédits : vérifier le solde et les réglages de recharge avant de publier.
6. Si un déploiement Git est déjà configuré, un futur push pourrait remplacer le déploiement manuel ; intégrer les sources au dépôt à la place.
7. Exécuter `npm run check`, puis `npx netlify-cli@latest deploy --prod`.
8. Ouvrir https://superb-biscuit-8cdc6e.netlify.app/#coach. Saisir le code et appuyer sur Activer, puis envoyer un message. La première vraie réponse confirme que la fonction et le modèle sont accessibles.

Netlify AI Gateway utilise les identifiants OpenAI injectés côté serveur. Le modèle par défaut est gpt-6-luna (exemple officiel Netlify au moment de la préparation). Si ce modèle n'est pas proposé, configurer COACH_MODEL avec un identifiant OpenAI disponible sur ce projet, puis redéployer. Ne pas fournir une clé API au navigateur.

## Contrôles de sécurité

Le code d'accès est vérifié côté serveur avant chaque appel au modèle, avec une limite de requêtes par IP. Il est gardé en mémoire dans la page, jamais dans l'historique de conversation ou dans l'appel vers le modèle. La fonction refuse les appels si aucun code robuste n'est configuré. Un code partagé peut cependant être redistribué : ne le communiquer qu'aux personnes autorisées. Surveiller la consommation de crédits, même si la limitation est active. Les messages, le niveau, l'objectif et le nombre de séances souhaitées sont envoyés au modèle ; le prénom et l'historique sportif ne le sont pas. Éviter les renseignements personnels ou médicaux sensibles.

## Vérification

Les tests unitaires exécutent la fonction centrale avec une réponse de test injectée, et vérifient les autorisations, les limites, la validation et la gestion des erreurs. Ils ne constituent pas une vérification d'une réponse IA en production. La disponibilité du modèle est à confirmer après publication. L'interface affiche les erreurs réelles, sans faux coach de secours.

Documentation officielle :
https://docs.netlify.com/build/ai-gateway/quickstart-for-ai-gateway/
https://docs.netlify.com/build/functions/get-started/
