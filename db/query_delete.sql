-- Eliminazione di un corso (solo Referente Academy, se non ha assegnazioni collegate)
DELETE FROM corsi
WHERE corso_id = {corsoId}
  AND NOT EXISTS (
      SELECT 1
      FROM assegnazioni_corso a
      WHERE a.corso_id = corsi.corso_id
  );

-- Eliminazione di una assegnazione (solo Referente Academy)
DELETE FROM assegnazioni_corso
WHERE assegnazione_id = {assegnazioneId};
