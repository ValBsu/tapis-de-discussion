// Lecture à voix haute avec la synthèse vocale de l'appareil (aucun envoi sur internet).

const CLE_LECTURE_AUTO = 'tapis-lecture-auto'

export function voixDisponible(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

function voixFrancaise(): SpeechSynthesisVoice | undefined {
  const voix = window.speechSynthesis.getVoices()
  return (
    voix.find((v) => v.lang === 'fr-FR' && v.localService) ??
    voix.find((v) => v.lang === 'fr-FR') ??
    voix.find((v) => v.lang.toLowerCase().startsWith('fr'))
  )
}

/**
 * Lit un texte. Par défaut, coupe ce qui était en train d'être lu ;
 * avec interrompre = false, le texte est lu à la suite.
 */
export function parler(texte: string, interrompre = true) {
  if (!voixDisponible() || !texte.trim()) return
  const synthese = window.speechSynthesis
  if (interrompre) synthese.cancel()
  const enonce = new SpeechSynthesisUtterance(texte)
  enonce.lang = 'fr-FR'
  enonce.rate = 0.9 // un peu plus lent : plus facile à comprendre
  const voix = voixFrancaise()
  if (voix) enonce.voice = voix
  synthese.speak(enonce)
}

export function taire() {
  if (voixDisponible()) window.speechSynthesis.cancel()
}

/**
 * Sur iPad, la voix ne peut démarrer qu'après un geste de l'utilisateur.
 * À appeler dans un clic (ex. « Commencer avec le jeune ») : la lecture automatique marchera ensuite.
 */
export function preparerVoix() {
  if (!voixDisponible()) return
  const silence = new SpeechSynthesisUtterance(' ')
  silence.volume = 0
  window.speechSynthesis.speak(silence)
}

/** Lecture automatique de la question et des images : activée par défaut, mémorisée sur l'appareil. */
export function lectureAutoActivee(): boolean {
  try {
    return localStorage.getItem(CLE_LECTURE_AUTO) !== 'non'
  } catch {
    return true
  }
}

export function memoriserLectureAuto(active: boolean) {
  try {
    localStorage.setItem(CLE_LECTURE_AUTO, active ? 'oui' : 'non')
  } catch {
    /* stockage indisponible : le réglage ne sera pas gardé */
  }
}
