# CookFactory

**▶ Jouer : https://firetaleshy.github.io/WBwyzanfiret/play/cookfactory/** (sur GameBank)

Adresse propre au dépôt, une fois GitHub Pages activé (Settings → Pages → branche `main`, dossier racine) : https://firetaleshy.github.io/CookFactory13/

Jeu de gestion de restaurant de cuisine du monde, dans le navigateur. HTML, CSS et JavaScript, sans dépendance.

- **Niveaux et cartes** : servir, réussir des coups de main, découvrir des plats et fidéliser des habitués donne de l'expérience. À chaque niveau, tu choisis **1 carte parmi 3** (31 cartes, quatre raretés : commune, rare, épique, légendaire) dont les effets se cumulent : cuisson plus rapide, clients plus patients, pourboires, sous-chef fantôme, heure sup', étoile au guide… Les cartes se retournent une à une, la plus rare en dernier.
- **Boucles d'accroche** : combo qui monte quand les clients repartent ravis (pourboires multipliés), 3 objectifs du jour calés sur tes résultats, clients dorés, coffre du soir jusqu'à 3 étoiles, série de jours rentables qui booste l'expérience. Un service dure environ 3 minutes.
- **Effets spéciaux** : auras et rayons selon la rareté des cartes, rayons divins et rafales de vent pour les plats légendaires, pilier de lumière et pluie de pièces pour les clients dorés, brume de givre pour les plats froids, braises pour les plats saisis, confettis, ondes de choc, tremblements.
- **Une pièce par écran** : la salle, la cuisine, le bar et le bureau du chef, chacun avec sa vue et son panneau. Touches 1 à 4, et des pastilles signalent ce qui demande ton attention.
- **Des PNJ vivants** : clients et équipe parlent dans des bulles (arrivée, commande, dégustation, impatience, adieux…). Des **habitués** reviennent, s'attachent à toi, font ta pub, te confient leurs recettes et finissent par venir avec des amis. Célébrités et critique gastronomique pimentent le service.
- **Mini-jeux de cuisine** : clique sur « Aider » pour couper, retourner, frire ou remuer toi-même. Plat meilleur, cuisson plus rapide.
- **Événements du jour** : car de touristes, happy hour, jour de pluie, jour de marché, célébrité, critique attendu.
- **Chef Mireille**, la mentore : un tutoriel guidé pas à pas, puis des conseils au fil du jeu.
- **Service en direct** dans un restaurant en pixel art, vue 3/4 : cuisine, salle et bar animés, lumière qui change de 11 h à 23 h.
- **Labo de recettes** : base, protéine, technique, légumes, sauce, garnitures. Note, nom, cuisine d'origine et prix conseillé en direct. **12 recettes légendaires** cachées (pad thaï, ramen, butter chicken, tacos al pastor…).
- **Plats en pixel art** : chaque plat est dessiné en code, couche par couche, puis réduit en 64 × 64 pixels avec une palette resserrée et un contour d'un pixel, pour parler la même langue que le restaurant. Vapeur, grésillement et flammes restent animés. Le rendu HD d'origine reste disponible (`CFDish.setStyle("hd")`).
- **Scène de présentation** de chaque plat : particules propres au pays (pétales de sakura pour le Japon, confettis pour le Mexique, soucis pour l'Inde…), flou de profondeur, rayons de lumière, ruban doré.
- **Personnel** : cuisiniers, serveurs, barman avec vitesse, talent, endurance, fatigue et progression.
- **Aménagement** : postes de cuisine, tables, tabourets, déco.
- **Encyclopédie** animée des plats, ingrédients et boissons.

## Répertoire : 60 classiques à découvrir

Des pâtes au pesto à la tartiflette, en passant par le sandwich pain de mie mayo-œuf, le croque-madame, les pizzas, le bánh mì, le phở ou le couscous merguez. Compose-les dans le **Labo** (base, protéine, technique, sauce et garnitures exactes) pour les débloquer. L'onglet **Répertoire** de l'encyclopédie donne un indice pour chacun. 14 cuisines au total, dont 5 nouvelles : Espagne, États-Unis, Maroc, Grèce et Vietnam.

## Jouer en local

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000. La partie est sauvegardée dans le navigateur.

## Fichiers

```
index.html          structure de la page
css/ui.css          interface
js/data.js          contenu : ingrédients, techniques, légendaires, classiques, boissons, mobilier, clients
js/cards.js         les 31 cartes d'amélioration, raretés, tirage
js/fx.js            effets spéciaux plein écran (particules, rayons, vent, givre, chaleur)
js/lines.js         dialogues des clients, de l'équipe et de la mentore, événements, traits des habitués
js/minigames.js     mini-jeux de cuisine (couper, retourner, frire, remuer)
js/dish.js          rendu HD des plats, ingrédients et boissons
js/showcase.js      scène de présentation (particules par pays, lumières, ruban doré)
js/world.js         restaurant en pixel art : plan, chemins, décor, personnages, bureau du chef
js/game.js          logique : recettes, service, personnel, réputation, sauvegarde
js/ui.js            pièces et caméra, bulles de dialogue, mentore et tutoriel, panneaux, labo, encyclopédie, bilan
assets/sprites/     sprites pixel art (personnages et mobilier) + sprites.json
tools/sprites.mts   script qui génère les sprites
```

## Sprites

Les personnages et le mobilier sont dessinés par `tools/sprites.mts` avec le moteur de
[pixel-art-mcp](https://github.com/davidkim9/pixel-art-mcp) (MIT) : palette indexée à rampes,
formes au pixel près, ombrage automatique, contours, export PNG indexé.

```bash
git clone https://github.com/davidkim9/pixel-art-mcp /chemin/pixel-art-mcp
PIXEL_ART_MCP=/chemin/pixel-art-mcp npx tsx tools/sprites.mts
```

Sans les sprites, le jeu se rabat sur des versions dessinées en code.

## Modifier le contenu

Tout se règle dans `js/data.js`. Une nouvelle recette légendaire, par exemple, s'ajoute dans `LEGENDS` avec la base, la protéine, la technique, la sauce et les éléments obligatoires.
