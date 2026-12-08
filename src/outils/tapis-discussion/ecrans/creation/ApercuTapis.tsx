import { Symbole } from '../../composants/Symbole'
import type { Image } from '../../../../commun/pictos/types'
import type { Proposition, SymbolesZones, TextesZones } from '../../types'

interface Props {
  question: string
  imageQuestion?: Image
  photoJeune?: string
  textes: TextesZones
  symboles: SymbolesZones
  propositions: Proposition[]
}

/** Le tapis en miniature : l'éducateur voit en direct ce que le jeune verra. */
export function ApercuTapis({ question, imageQuestion, photoJeune, textes, symboles, propositions }: Props) {
  const premiere = propositions[0]
  return (
    <figure className="apercu" aria-label="Aperçu du tapis">
      <div className="apercu__tapis" aria-hidden="true">
        <div className="apercu__haut">
          {photoJeune ? (
            <img className="apercu__photo" src={photoJeune} alt="" />
          ) : (
            <span className="apercu__photo apercu__photo--vide">Photo</span>
          )}
        </div>
        <div className="apercu__zones">
          <div className="apercu__zone apercu__zone--aime">
            <Symbole nom={symboles.aime} className="apercu__symbole" />
            <span>{textes.aime || '…'}</span>
          </div>
          <div className="apercu__milieu">
            <div className="apercu__propose">
              {premiere ? (
                <span className="apercu__carte">
                  {premiere.image ? <img src={premiere.image.src} alt="" /> : null}
                  <span>{premiere.libelle}</span>
                </span>
              ) : (
                <span className="apercu__carte apercu__carte--vide">Image</span>
              )}
            </div>
            <div className="apercu__zone apercu__zone--neSaisPas">
              <Symbole nom={symboles.neSaisPas} className="apercu__symbole" />
              <span>{textes.neSaisPas || '…'}</span>
            </div>
          </div>
          <div className="apercu__zone apercu__zone--aimePas">
            <Symbole nom={symboles.aimePas} className="apercu__symbole" />
            <span>{textes.aimePas || '…'}</span>
          </div>
        </div>
        <div className="apercu__question">
          {imageQuestion && <img src={imageQuestion.src} alt="" />}
          <span>{question.trim() || 'Votre question'}</span>
        </div>
      </div>
      <figcaption className="apercu__legende">
        {propositions.length === 0
          ? 'Le jeune glissera chaque image dans une des trois zones.'
          : `${propositions.length} image${propositions.length > 1 ? 's' : ''} à ranger, présentée${propositions.length > 1 ? 's' : ''} une par une.`}
      </figcaption>
    </figure>
  )
}
