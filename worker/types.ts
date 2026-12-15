// Types minimaux de Cloudflare (évite une dépendance de plus).

export interface D1Resultat<T> {
  results: T[]
}

export interface D1Requete {
  bind(...valeurs: unknown[]): D1Requete
  run(): Promise<unknown>
  all<T>(): Promise<D1Resultat<T>>
  first<T>(): Promise<T | null>
}

export interface D1 {
  prepare(sql: string): D1Requete
  batch(requetes: D1Requete[]): Promise<D1Resultat<unknown>[]>
}

export interface Env {
  DB: D1
  ASSETS: { fetch(requete: Request): Promise<Response> }
  /** Supabase de Recueil des attentes : il vérifie l'e-mail et le mot de passe (compte commun aux outils). */
  SUPABASE_URL: string
  SUPABASE_PUBLISHABLE_KEY: string
}
