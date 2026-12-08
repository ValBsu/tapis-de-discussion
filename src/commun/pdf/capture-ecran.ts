// Redessine sur un canvas ce qui est affiché à l'écran : fonds, bordures, images, dessins SVG et textes,
// à leur position réelle. Sans bibliothèque : on lit la mise en page calculée par le navigateur.
// Les éléments marqués data-pdf-ignorer (boutons…) ne sont pas dessinés.

const ATTRIBUT_IGNORER = 'data-pdf-ignorer'

type Rect = { x: number; y: number; l: number; h: number }

function estTransparent(couleur: string) {
  return couleur === 'transparent' || /rgba?\(.*,\s*0\)$/.test(couleur) || couleur === 'rgba(0, 0, 0, 0)'
}

function rayon(style: CSSStyleDeclaration, r: Rect) {
  const valeur = style.borderTopLeftRadius
  const px = valeur.endsWith('%') ? (parseFloat(valeur) / 100) * Math.min(r.l, r.h) : parseFloat(valeur) || 0
  return Math.min(px, r.l / 2, r.h / 2)
}

function chemin(ctx: CanvasRenderingContext2D, r: Rect, rayonPx: number) {
  ctx.beginPath()
  ctx.roundRect(r.x, r.y, r.l, r.h, rayonPx)
}

function chargerImage(src: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const image = new Image()
    // Indispensable pour pouvoir exporter le canvas ensuite (ARASAAC l'autorise).
    if (!src.startsWith('data:')) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(undefined)
    image.src = src
  })
}

/** Un SVG de la page, autonome : couleurs et variables CSS remplacées par leurs valeurs calculées. */
function svgAutonome(svg: SVGSVGElement, r: Rect): string {
  const copie = svg.cloneNode(true) as SVGSVGElement
  const originaux = [svg, ...svg.querySelectorAll('*')]
  const copies = [copie, ...copie.querySelectorAll('*')]
  originaux.forEach((original, index) => {
    const cible = copies[index]
    const style = getComputedStyle(original)
    cible.setAttribute('color', style.color)
    for (const attribut of ['fill', 'stroke']) {
      const valeur = cible.getAttribute(attribut)
      if (valeur && (valeur.includes('var(') || valeur === 'currentColor')) {
        cible.setAttribute(attribut, attribut === 'fill' ? style.fill : style.stroke)
      }
    }
  })
  copie.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copie.setAttribute('width', String(r.l))
  copie.setAttribute('height', String(r.h))
  copie.removeAttribute('class')
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copie))}`
}

/** Coupe le texte en lignes qui tiennent dans la largeur donnée. */
function couperEnLignes(ctx: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
  const lignes: string[] = []
  let ligne = ''
  for (const mot of texte.split(/\s+/).filter(Boolean)) {
    const essai = ligne ? `${ligne} ${mot}` : mot
    if (ligne && ctx.measureText(essai).width > largeur) {
      lignes.push(ligne)
      ligne = mot
    } else {
      ligne = essai
    }
  }
  if (ligne) lignes.push(ligne)
  return lignes
}

/** Une étape de dessin, préparée d'avance (les images doivent être chargées avant de dessiner). */
type Operation = (ctx: CanvasRenderingContext2D) => void

export async function capturerEcran(racine: HTMLElement, echelleVoulue = 2): Promise<HTMLCanvasElement> {
  const origine = racine.getBoundingClientRect()
  // Pas plus de 3 200 px de côté : le PDF reste léger et les iPad ne saturent pas.
  const echelle = Math.min(echelleVoulue, 3200 / Math.max(origine.width, origine.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(origine.width * echelle)
  canvas.height = Math.round(origine.height * echelle)

  const relatif = (r: DOMRect): Rect => ({ x: r.left - origine.left, y: r.top - origine.top, l: r.width, h: r.height })
  const operations: Operation[] = []
  const attentes: Promise<unknown>[] = []

  function imageAPlacer(src: string, dessiner: (ctx: CanvasRenderingContext2D, image: HTMLImageElement) => void) {
    let chargee: HTMLImageElement | undefined
    attentes.push(chargerImage(src).then((image) => (chargee = image)))
    operations.push((ctx) => {
      if (chargee) dessiner(ctx, chargee)
    })
  }

  function boite(element: Element, style: CSSStyleDeclaration, r: Rect) {
    const fond = style.backgroundColor
    const epaisseur = parseFloat(style.borderTopWidth) || 0
    const bordure = style.borderTopColor
    const rayonPx = rayon(style, r)
    const pointilles = style.borderTopStyle === 'dashed'
    const ombre = style.boxShadow !== 'none' && element.classList.contains('picto')
    if (estTransparent(fond) && (epaisseur === 0 || style.borderTopStyle === 'none')) return
    operations.push((ctx) => {
      if (!estTransparent(fond)) {
        ctx.save()
        if (ombre) {
          ctx.shadowColor = 'rgba(20, 49, 39, 0.12)'
          ctx.shadowBlur = 12
          ctx.shadowOffsetY = 4
        }
        ctx.fillStyle = fond
        chemin(ctx, r, rayonPx)
        ctx.fill()
        ctx.restore()
      }
      if (epaisseur > 0 && style.borderTopStyle !== 'none' && !estTransparent(bordure)) {
        ctx.save()
        ctx.strokeStyle = bordure
        ctx.lineWidth = epaisseur
        if (pointilles) ctx.setLineDash([epaisseur * 3, epaisseur * 2])
        const d = epaisseur / 2
        chemin(ctx, { x: r.x + d, y: r.y + d, l: r.l - epaisseur, h: r.h - epaisseur }, Math.max(0, rayonPx - d))
        ctx.stroke()
        ctx.restore()
      }
    })
  }

  function image(element: HTMLImageElement, style: CSSStyleDeclaration, r: Rect) {
    const src = element.currentSrc || element.src
    if (!src) return
    const rayonPx = rayon(style, r)
    const couvrir = style.objectFit === 'cover'
    const epaisseur = parseFloat(style.borderTopWidth) || 0
    const padding = parseFloat(style.paddingTop) || 0
    const contenu = {
      x: r.x + epaisseur + padding,
      y: r.y + epaisseur + padding,
      l: r.l - 2 * (epaisseur + padding),
      h: r.h - 2 * (epaisseur + padding),
    }
    imageAPlacer(src, (ctx, chargee) => {
      const ratio = chargee.naturalWidth / chargee.naturalHeight || 1
      const echelleImage = couvrir
        ? Math.max(contenu.l / ratio, contenu.h) / contenu.h
        : Math.min(contenu.l / ratio, contenu.h) / contenu.h
      const h = contenu.h * echelleImage
      const l = h * ratio
      ctx.save()
      chemin(ctx, contenu, Math.max(0, rayonPx - epaisseur))
      ctx.clip()
      ctx.drawImage(chargee, contenu.x + (contenu.l - l) / 2, contenu.y + (contenu.h - h) / 2, l, h)
      ctx.restore()
    })
  }

  function texte(noeud: Text, parent: Element) {
    const contenu = noeud.textContent?.replace(/\s+/g, ' ').trim()
    if (!contenu) return
    const plage = document.createRange()
    plage.selectNodeContents(noeud)
    const lignesEcran = [...plage.getClientRects()].filter((r) => r.width > 0)
    const zone = plage.getBoundingClientRect()
    if (zone.width === 0) return
    const style = getComputedStyle(parent)
    const taillePolice = parseFloat(style.fontSize)
    const r = relatif(zone)
    operations.push((ctx) => {
      ctx.save()
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      ctx.fillStyle = style.color
      ctx.textBaseline = 'middle'
      const lignes = couperEnLignes(ctx, contenu, r.l + 2)
      const hauteurLigne = lignesEcran.length > 1 ? r.h / lignesEcran.length : r.h / lignes.length || taillePolice
      const aligne = style.textAlign
      lignes.forEach((ligne, index) => {
        const y = r.y + hauteurLigne * (index + 0.5)
        if (aligne === 'center') {
          ctx.textAlign = 'center'
          ctx.fillText(ligne, r.x + r.l / 2, y)
        } else if (aligne === 'right' || aligne === 'end') {
          ctx.textAlign = 'right'
          ctx.fillText(ligne, r.x + r.l, y)
        } else {
          ctx.textAlign = 'left'
          ctx.fillText(ligne, r.x, y)
        }
      })
      ctx.restore()
    })
  }

  function parcourir(element: Element) {
    if (element.hasAttribute(ATTRIBUT_IGNORER)) return
    const style = getComputedStyle(element)
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return
    const r = relatif(element.getBoundingClientRect())

    if (element instanceof SVGSVGElement) {
      if (r.l > 0 && r.h > 0) {
        const src = svgAutonome(element, r)
        imageAPlacer(src, (ctx, chargee) => ctx.drawImage(chargee, r.x, r.y, r.l, r.h))
      }
      return
    }
    if (element instanceof HTMLImageElement) {
      if (r.l > 0 && r.h > 0) image(element, style, r)
      return
    }

    if (element !== racine) boite(element, style, r)

    // Les éléments qui coupent ce qui dépasse (zones) : on coupe aussi sur le dessin.
    const couper = element !== racine && style.overflow !== 'visible'
    if (couper) {
      // Comme le navigateur : on coupe à l'intérieur de la bordure, qui reste visible.
      const b = parseFloat(style.borderTopWidth) || 0
      const interieur = { x: r.x + b, y: r.y + b, l: r.l - 2 * b, h: r.h - 2 * b }
      const rayonPx = Math.max(0, rayon(style, r) - b)
      operations.push((ctx) => {
        ctx.save()
        chemin(ctx, interieur, rayonPx)
        ctx.clip()
      })
    }
    for (const enfant of element.childNodes) {
      if (enfant instanceof Text) texte(enfant, element)
      else if (enfant instanceof Element) parcourir(enfant)
    }
    if (couper) operations.push((ctx) => ctx.restore())
  }

  parcourir(racine)
  await Promise.all(attentes)

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Le dessin n’est pas disponible sur cet appareil.')
  ctx.scale(echelle, echelle)
  let fond = getComputedStyle(racine).backgroundColor
  if (estTransparent(fond)) fond = getComputedStyle(document.body).backgroundColor
  if (estTransparent(fond)) fond = getComputedStyle(document.documentElement).backgroundColor
  ctx.fillStyle = estTransparent(fond) ? '#ffffff' : fond
  ctx.fillRect(0, 0, origine.width, origine.height)
  for (const operation of operations) operation(ctx)
  return canvas
}
