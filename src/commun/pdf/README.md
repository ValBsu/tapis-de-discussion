# PDF commun

`telechargerPdfEcran(element, titre, nomFichier)` télécharge un PDF A4 de ce qui est affiché dans
`element`, tel quel, sans passer par la fenêtre d'impression et sans bibliothèque :

- `capture-ecran.ts` redessine l'écran sur un canvas à partir de la mise en page calculée par le
  navigateur (fonds, bordures, images, SVG, textes). Les éléments marqués `data-pdf-ignorer`
  (boutons…) sont laissés de côté. Les images distantes doivent autoriser CORS (c'est le cas d'ARASAAC).
- `pdf-image.ts` emballe l'image JPEG dans un PDF d'une page. L'orientation suit le rendu :
  paysage si l'écran est plus large que haut, sinon portrait.

En cas d'échec, l'outil peut retomber sur `window.print()`.
