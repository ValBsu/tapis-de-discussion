-- Statistiques d'utilisation : une ligne par action, sans aucun contenu.
CREATE TABLE IF NOT EXISTS evenements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jour TEXT NOT NULL,      -- date à Paris, AAAA-MM-JJ
  moment TEXT NOT NULL,    -- date et heure (UTC)
  type TEXT NOT NULL,      -- ouverture, seance_lancee…
  appareil TEXT            -- numéro tiré au hasard sur l'appareil (compter les appareils différents)
);
CREATE INDEX IF NOT EXISTS evenements_jour_type ON evenements (jour, type);
