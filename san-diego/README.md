# o7 Digital Group  ·  San Diego · Maquette V3.1

Projet Astro 5.18.2 statique en français, anglais et espagnol. Testé avec Node.js 24 et npm 11. Les sources contiennent les photos, le portfolio, la police Manrope et sa licence.

## Démarrage local

```sh
npm ci
npm run dev
```

## Vérifier la compilation et créer une maquette autonome

```sh
npm run mockup
npm run preview
```

Astro crée dans `dist/` les pages `/`, `/en/` et `/es/`. Le script `portable.mjs` transforme les trois sorties en un fichier local `o7_Digital_Group_San_Diego.html` utilisable hors connexion avec JavaScript activé.

## Modifications

Le chat Olivia IA est disponible sur l’aperçu local. Il utilise le widget adapté de `suitesmine-bot` et le moteur Olivia v2 sur le VPS configuré par l’alias SSH `o7-vps`. Astro transmet les messages depuis son serveur local après l’acceptation de l’avis de confidentialité. Le HTML autonome reste consultable hors connexion.

- `src/data/catalogue.js` contient les contenus traduits, les pays, les cinq photos du carrousel et l’adresse de contact.
- `src/pages/[...lang].astro` génère les trois versions et la navigation.
- `src/components/` contient le logo, le carrousel et le formulaire.
- `src/styles/main.css` définit les couleurs et les mises en page.
- `src/client.js` gère le défilement, le clavier, les gestes tactiles, les horloges, les filtres et les formulaires.

## Périmètre de la maquette

Les demandes préparent un brouillon à contact@o7digitalgroup.com dans la messagerie du visiteur. Le pays et la demande sont inscrits dans l’objet. Le bouton de copie permet aussi de récupérer le message. Aucune donnée client n’est envoyée à un serveur.

Le futur siège du groupe est prévu à San Diego, en Californie. L’horloge utilise America/Los_Angeles et suit les changements d’heure du Pacifique. Les autres villes du bandeau sont des repères horaires. Les pages portent la directive noindex, nofollow. Aucun déploiement ni changement de DNS n’est inclus.
