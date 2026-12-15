-- Comptes pour la page /admin (e-mail + mot de passe), sessions de connexion
-- et essais ratés (pour freiner qui essaierait de deviner un mot de passe).
CREATE TABLE IF NOT EXISTS comptes (
  email TEXT PRIMARY KEY,           -- en minuscules
  hash TEXT NOT NULL,               -- PBKDF2-SHA256, en hexadécimal
  sel TEXT NOT NULL,                -- en hexadécimal
  iterations INTEGER NOT NULL,
  cree_le TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  jeton_hash TEXT PRIMARY KEY,      -- SHA-256 du jeton du cookie (le jeton lui-même n'est jamais stocké)
  email TEXT NOT NULL REFERENCES comptes (email) ON DELETE CASCADE,
  expire_le TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS essais_rates (
  email TEXT NOT NULL,
  moment TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS essais_rates_email ON essais_rates (email, moment);
