# studio nogui — site vitrine

Site statique (HTML / CSS / JS), sans dépendances ni build.
Mise en ligne : voir [docs/mise-en-ligne.md](docs/mise-en-ligne.md).

## L'idée du site

Le site présente **le studio** (designer, espace, objets). Les objets en vente sont
montrés par **collection** : aujourd'hui « collection 01 · porte-briquets », demain une autre.
Les porte-briquets sont un début, pas l'identité du studio.

La collection se parcourt avec **la roue** : chaque objet est posé sur le soleil du logo,
qui tourne d'un cran à chaque écran de défilement. Le fond prend la couleur de l'objet
et une flamme s'allume sur celui qui est sélectionné.

## Lancer en local

```bash
python3 -m http.server 8765
```

Puis ouvrir http://localhost:8765

(Il faut un serveur local : ouvrir `index.html` en double-cliquant empêche le chargement de la collection.)

## Où déposer les fichiers

| Quoi | Où | Nom attendu |
|---|---|---|
| Logo | `assets/logo/` | `logo.png` (barre et pied de page) et `soleil.png` (favicon), détourés à partir de `logo-horizontal.jpg` ; `soleil.svg` = le même soleil retracé en vectoriel (18 pointes, 36 rayons, mesuré sur le logo) pour la roue, net à toutes les tailles |
| Photos des objets | `assets/produits/` | un fichier par objet, référencé dans `data/produits.json` |
| Photos de l'espace | `assets/espace/` | `espace-1.jpg`, `espace-2.jpg`, `espace-3.jpg` |
| Portrait du designer | `assets/designer/` | `portrait.jpg` |

**Images des objets** : elles sont générées à partir des fichiers 3D (`.stl`), voir
« Générer les images depuis un fichier 3D » plus bas. Une vraie photo détourée
(PNG ou WebP à fond transparent, cadre carré, objet posé en bas) fonctionne aussi :
il suffit de la mettre dans `image` et de retirer `tour`.

## Ajouter / modifier un objet de la collection

Éditer `data/produits.json`. L'ordre du fichier est l'ordre de défilement.

```json
{
  "nom": "soleil",
  "accroche": "Une phrase courte et drôle.",
  "prix": 25,
  "image": "assets/produits/soleil.webp",
  "tour": "assets/produits/soleil-tour.webp",
  "vues": 36,
  "colonnes": 6,
  "haut": 0.938,
  "fond": "#fdbf1f",
  "texte": "#f04e0a"
}
```

- `prix` : nombre (affiché en €) ou texte (`"prix à venir"`).
- `image` : vue de face. `tour` : planche de vues de l'objet qui tourne sur lui-même
  (`vues` images rangées sur `colonnes` colonnes). Sans `tour`, l'objet ne tourne pas, c'est tout.
- `haut` : hauteur de l'objet dans son cadre (0 à 1), pour placer la flamme juste au-dessus.
- `fond` / `texte` : couleur de l'écran et du texte quand cet objet est sélectionné.
  Garder un bon contraste entre les deux.

## Générer les images depuis un fichier 3D

Les fichiers `.stl` restent à la racine du projet (ils ne vont ni dans git ni en ligne : trop lourds).

1. Dans `outils/rendu.html`, ajouter une ligne à la liste `OBJETS` : identifiant, fichier,
   `debout` (`'y'` objet plat montré de face, `'z'` étui qui tient debout), couleur(s).
   Pour un objet en plusieurs pièces, donner plusieurs couleurs et un `partage`
   (`'x'` gauche/droite, `'angle'` autour du centre).
2. Lancer l'outil puis ouvrir la page dans Chrome :

   ```bash
   python3 outils/rendu.py
   ```

   http://localhost:8766/outils/rendu.html (ajouter `?seul=identifiant` pour ne refaire qu'un objet,
   `?essai=1` pour regarder sans enregistrer).
3. La page enregistre `identifiant.webp` et `identifiant-tour.webp` dans `assets/produits/`
   et affiche les valeurs (`haut`, etc.) à recopier dans `data/produits.json`.

Changer la couleur d'un objet = changer sa couleur dans `OBJETS` et relancer le rendu.

## Changer de collection

Dans `index.html`, section `.wheel` : modifier `data-collection` et le libellé
« collection 01 · porte-briquets », puis remplacer le contenu de `data/produits.json`.
Le bandeau orange « à venir » juste en dessous annonce la collection suivante.

## Textes et couleurs

- Textes : directement dans `index.html` (accueil, studio, espace, contact).
- Couleurs et polices : variables en haut de `css/style.css` (`:root`).
- Réglages de la roue, dans `.wheel__stage` : `--R` (rayon du soleil), `--H` (taille des objets),
  `--step` (écart entre deux objets ; garder un multiple de 20° pour que chaque objet
  repose sur une pointe du soleil), `--sun-y` (hauteur du centre du soleil).
  Le cœur du soleil est le bouton « je le veux » (avec le prix).
- Après une modification du CSS ou du JS, incrémenter le `?v=` dans `index.html`.
