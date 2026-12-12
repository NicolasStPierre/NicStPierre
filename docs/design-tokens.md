# Jetons de design Gaston Club

Relevés dans `prototypes/*.dc.html`. Repris dans `src/app/globals.css` (bloc `@theme`, Tailwind 4).
Largeur de référence : **390 px**. Sur grand écran, la colonne est centrée à 430 px maximum.

## Couleurs

| Nom Tailwind | Valeur | Usage |
|---|---|---|
| `fond` | `#2e2c2f` | Fond de page, avec grain (SVG `feTurbulence`, opacité 0,1) |
| `carte` | `#3a373b` | Cartes, champs, pastilles neutres |
| `barre` | `#232125` | Barre d'onglets |
| `trait` | `#4d494f` | Contours, séparateurs, pistes de barre |
| `encre` | `#0c0910` | Texte posé sur un accent |
| `doux` | `#cfcbd0` | Texte secondaire |
| `clair` | `#e8e5e9` | Texte courant sur carte |
| `indice` | `#a9a5ab` | Placeholder de champ |
| `orange` | `#ff7a33` | Accent principal, actions (`orange-fonce` `#d9601f` pour les dégradés) |
| `jaune` | `#f3b61f` | Onglet actif, cartes verdict (`jaune-fonce` `#d09a10`) |
| `bleu` | `#3f88c5` | Accent secondaire (`bleu-fonce` `#2f6aa0`) |
| `neutre` | `#625c68` | Vignette sans accent (`neutre-fonce` `#403b46`, texte blanc) |

Règles : le texte n'a jamais la couleur d'un accent. Sur un accent, le texte est en `encre`. Jamais de blanc sur un accent (sauf `neutre`, qui n'en est pas un).

## Polices

- Titres : **Anton**, majuscules, graisse 400. Tailles : 48 px (titre d'écran), 52 px (verdict), 120/80/64/56/48/38/28 px (chiffres), 24 px (logo, interlettrage `.03em`).
- Texte : **Outfit** 400 à 700. Tailles : 12 (pastilles, onglets), 13 (surtitres en capitales, interlettrage `.1em`), 14, 15, 16 (corps), 17 (champs, accroche), 18 (titre de ligne), 20-22 (titres de section).
- Chargées par `@fontsource` (même polices que Google Fonts, hébergées avec l'app, donc utilisables hors ligne dans la PWA).

## Rayons

| Valeur | Usage |
|---|---|
| 999 px | Pastilles, boutons principaux |
| 28 px | Grandes cartes d'accent (verdict, stock) |
| 24 px | Cartes d'information |
| 22 / 20 px | Lignes de liste, publications, grande affiche d'accueil |
| 18 px | Affiche de fiche |
| 16 px | Champ de recherche, onglets |
| 14 px | Champs, filtres, vignettes de scan |
| 12 px | Vignettes 16:9, boutons d'accueil |
| 6 px | Semaines (Stats), barres de critère |

## Espacements

- Marge latérale d'écran : **20 px** (24 px pour l'accroche d'accueil).
- Entre sections : 12-16 px (cartes), 24 px (rangées d'accueil), 28-32 px (avant un titre de section).
- Padding de carte : 18-24 px. Padding de ligne de liste : 12-14 px.
- Entête : `12px 20px`, logo 32 px.

## Zones tactiles

- 44 px minimum partout (boutons secondaires, pastilles-liens, fond rond du retour).
- 48 px filtres et sélecteurs, 50-52 px champs et boutons principaux, 56 px onglets, 64 px bandeau « Nouveau disque ».

## Images

- Affiche verticale **2:3** : grande affiche d'accueil, fiche disque, fiche wishlist, petites vignettes du scan, de la wishlist et du feed. Jamais recadrée, jamais couverte de texte (le format et les mentions vont sous l'image).
- Image horizontale **16:9** : rangées d'accueil (190 px de large), résultats de recherche de l'étagère.
- Tant qu'il n'y a pas d'image TMDB, un placeholder (dégradé + lettre) occupe le même cadre.
- Source : TMDB, `https://image.tmdb.org/t/p/`. Mention obligatoire dans le pied de page.

## Barre d'onglets

Fixe en bas, fond `barre`, trait `trait`, padding `8px` + `env(safe-area-inset-bottom)`. 5 entrées de 56 px : Accueil, Wishlist, Ajouter (code-barres), Stats, Feed. Onglet actif : fond `jaune`, texte `encre`.
