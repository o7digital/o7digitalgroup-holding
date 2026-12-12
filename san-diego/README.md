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

Le widget adapté de `suitesmine-bot` utilise Olivia 3.6 sur le VPS via les fonctions Vercel de `api/olivia/`. Le service et ses règles HTTPS sont dans `services/olivia36/`. La clé `OLIVIA_WIDGET_GATEWAY_KEY` reste côté serveur et doit aussi être disponible dans l’environnement pour tester le chat sur l’aperçu local. Le HTML autonome reste consultable hors connexion.

- `src/data/catalogue.js` contient les contenus traduits, les pays, les cinq photos du carrousel et l’adresse de contact.
- `src/pages/[...lang].astro` génère les trois versions et la navigation.
- `src/components/` contient le logo, le carrousel et le formulaire.
- `src/styles/main.css` définit les couleurs et les mises en page.
- `src/client.js` gère le défilement, le clavier, les gestes tactiles, les horloges, les filtres et les formulaires.

## Périmètre de la maquette

Le formulaire de la section Contact envoie les demandes à Formspree, avec le pays et le motif sélectionnés. Une connexion est nécessaire pour l’envoi. L’adresse contact@o7digitalgroup.com reste disponible pour écrire directement.

Le futur siège du groupe est prévu à San Diego, en Californie. L’horloge utilise America/Los_Angeles et suit les changements d’heure du Pacifique. Les autres villes du bandeau sont des repères horaires. Les pages portent la directive noindex, nofollow. Aucun déploiement ni changement de DNS n’est inclus.
