# Miskatonic's Archives : guide de mise en ligne pas à pas

Miskatonic's Archives est un lecteur d'albums audio qui s'installe depuis le navigateur (iPhone, iPad, Android,
ordinateur), sans App Store. Il lit un dossier Google Drive : **un sous-dossier = un album** (les mp3 et une image
`cover.jpg` pour la pochette).

Fonctions : albums et pochettes, affichage liste/mosaïque, recherche, tri (alphabétique, artistes, date d'ajout),
±15 s, morceau précédent/suivant, reprise là où l'on s'est arrêté, lecture en arrière-plan, écran de chargement
avec le logo.

Il faut environ 20 minutes, une seule fois. Tout est gratuit. Il faut :
un compte Google, un compte GitHub (à créer si besoin) et ce dossier décompressé sur l'ordinateur.

---

## Étape 1 : le dossier Drive

1. Dans Google Drive, créez un dossier (par exemple « Archives »). Dedans, un **sous-dossier par album**, contenant
   les fichiers mp3 et une image nommée `cover.jpg`.
2. Clic droit sur le dossier principal ▸ **Partager** ▸ « Accès général » ▸ **Tous les utilisateurs disposant du lien**
   ▸ rôle **Lecteur** ▸ Terminé.
3. Ouvrez le dossier : dans la barre d'adresse, copiez l'identifiant, c'est la fin de l'adresse :
   `https://drive.google.com/drive/folders/`**`1AbCdEf...`**
   Gardez-le de côté : c'est le **FOLDER_ID**.

## Étape 2 : la clé Google (pour que le site puisse lire le dossier)

1. Allez sur https://console.cloud.google.com avec votre compte Google (acceptez les conditions si c'est la
   première fois ; aucune carte bancaire n'est nécessaire).
2. En haut, menu des projets ▸ **Nouveau projet** ▸ nom libre (« Archives ») ▸ Créer, puis sélectionnez-le.
3. Menu **API et services ▸ Bibliothèque** ▸ cherchez **Google Drive API** ▸ **Activer**.
4. **API et services ▸ Identifiants ▸ Créer des identifiants ▸ Clé API**. Une clé s'affiche : laissez la fenêtre
   ouverte ou notez-la (elle commence par `AIza`). C'est l'**API_KEY**.
5. Cliquez sur la clé (ou « Modifier la clé ») pour la restreindre, c'est important :
   - **Restrictions relatives aux applications** ▸ « Sites Web » ▸ ajoutez
     `https://VOTRE-PSEUDO-GITHUB.github.io/*`
     (vous connaîtrez le pseudo à l'étape 3 ; vous pourrez revenir ici ensuite).
   - **Restrictions relatives aux API** ▸ « Restreindre la clé » ▸ cochez **Google Drive API** seulement.
   - **Enregistrer.** Une restriction peut mettre quelques minutes à s'appliquer.

## Étape 3 : le site sur GitHub

1. Créez un compte gratuit sur https://github.com si vous n'en avez pas. Le **pseudo** choisi fera partie de
   l'adresse du site : `https://pseudo.github.io/…`
2. Bouton **+** (en haut à droite) ▸ **New repository** ▸ nom : `miskatonic-archives` ▸ visibilité **Public**
   (obligatoire pour l'hébergement gratuit) ▸ **Create repository**.
3. Sur la page du dépôt vide : **uploading an existing file**. Ouvrez le dossier décompressé et **glissez-déposez
   tout son contenu** dans la page : `index.html`, `app.js`, `style.css`, `config.js`, `sw.js`,
   `manifest.webmanifest` et le dossier `icons`. Puis **Commit changes**.
4. Ouvrez `config.js` dans le dépôt ▸ icône **crayon** ▸ remplacez les deux champs entre guillemets :
   ```
   API_KEY: "AIza...votre clé...",
   FOLDER_ID: "1AbCdEf...l'identifiant du dossier...",
   ```
   ▸ **Commit changes**.
5. **Settings ▸ Pages** ▸ « Build and deployment » ▸ Source : **Deploy from a branch** ▸ Branch : **main** et
   **/ (root)** ▸ **Save**.
   Après une à deux minutes, l'adresse du site apparaît en haut de cette page :
   `https://pseudo.github.io/miskatonic-archives/`
6. Retournez à l'étape 2, point 5, et vérifiez que l'adresse autorisée dans la clé est bien
   `https://pseudo.github.io/*` (avec votre pseudo).

## Étape 4 : installer l'application

- **iPhone / iPad :** ouvrez l'adresse du site **dans Safari** ▸ bouton **Partager** ▸ **Sur l'écran d'accueil** ▸ Ajouter.
- **Android :** ouvrez l'adresse dans Chrome ▸ menu ⋮ ▸ **Installer l'application** (ou « Ajouter à l'écran d'accueil »).

L'icône est le logo des archives et l'application s'appelle « Miskatonic's Archives ». Lancez-la depuis cette icône.

---

## Utilisation

- **Chargement :** au lancement et avec le bouton ⟳, le logo apparaît avec une lumière tamisée qui oscille.
  La liste se met à jour toute seule à chaque ouverture : les albums ajoutés ou retirés dans le Drive apparaissent.
- **Lecture :** touchez un album pour l'écouter. La lecture continue quand on réduit l'application ou qu'on verrouille
  l'écran (commandes sur l'écran de verrouillage).
- **Fermeture :** quand l'application est fermée (glissée hors du sélecteur d'applications), le système arrête la lecture.
  La position est enregistrée toutes les 2 secondes : à la réouverture, le bandeau **« Reprendre la lecture »**
  relance l'album au bon morceau, à quelques secondes près.
- **Données :** la position est enregistrée sur chaque appareil séparément. Elle est perdue si l'on supprime l'icône
  ou si l'on efface les données du site dans le navigateur.
- **Internet :** nécessaire pour écouter. La liste déjà chargée reste visible sans connexion.

## En cas de problème

| Symptôme | À vérifier |
|---|---|
| « Archives non configurées » | `API_KEY` et `FOLDER_ID` sont-ils renseignés dans `config.js` (entre guillemets) ? |
| « clé API refusée » / « accès refusé » | Google Drive API activée ? Adresse du site exacte dans la restriction (`https://pseudo.github.io/*`) ? Attendre quelques minutes. |
| « dossier introuvable » | Le dossier est-il partagé « à toute personne disposant du lien » ? L'identifiant est-il le bon ? |
| Aucun album | Chaque album doit être un **sous-dossier** contenant des mp3. |
| Pas de pochette | L'image doit s'appeler `cover.jpg` et être dans le dossier de l'album. |
| La page ne change pas après modification | Fermez complètement l'application et rouvrez-la (le site se met à jour à l'ouverture, avec internet). |

## Bon à savoir

- La clé figure dans le code du site : c'est normal. Grâce à la restriction, elle ne fonctionne que depuis votre adresse
  `github.io` et ne permet que de lire les dossiers Drive partagés par lien.
- Quiconque connaît l'adresse du site peut écouter les albums du dossier (comme avec le lien Drive lui-même).
  Protégez votre compte GitHub (double authentification) : celui qui le contrôle peut modifier le site.
