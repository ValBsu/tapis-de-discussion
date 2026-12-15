-- Connexion commune à tous les outils : l'e-mail et le mot de passe sont vérifiés par le
-- Supabase de Recueil des attentes. Ici, on ne garde plus de mot de passe, seulement
-- la liste des adresses qui ont accès à l'admin du tapis.
CREATE TABLE IF NOT EXISTS acces (
  email TEXT PRIMARY KEY,           -- en minuscules
  ajoute_le TEXT NOT NULL
);

DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS comptes;

CREATE TABLE sessions (
  jeton_hash TEXT PRIMARY KEY,      -- SHA-256 du jeton du cookie (le jeton lui-même n'est jamais stocké)
  email TEXT NOT NULL,
  expire_le TEXT NOT NULL
);
