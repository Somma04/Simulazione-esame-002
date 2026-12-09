-- Elenco categorie disponibili
SELECT categoria_id, descrizione
FROM categorie_corso
ORDER BY descrizione;

-- Elenco dipendenti (per Referente Academy)
SELECT utente_id, nome, cognome, email
FROM utenti
WHERE ruolo = 'Dipendente'
ORDER BY cognome, nome;

-- Elenco corsi con filtri opzionali (categoria, attivo)
SELECT c.corso_id, c.titolo, c.descrizione, cat.descrizione AS categoria,
       c.durata_ore, c.obbligatorio, c.attivo
FROM corsi c
JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
WHERE ({categoriaId} IS NULL OR c.categoria_id = {categoriaId})
  AND ({attivo} IS NULL OR c.attivo = {attivo})
ORDER BY c.titolo;

-- Dettaglio singolo corso
SELECT c.corso_id, c.titolo, c.descrizione, c.categoria_id, cat.descrizione AS categoria,
       c.durata_ore, c.obbligatorio, c.attivo
FROM corsi c
JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
WHERE c.corso_id = {corsoId};

-- Visualizzazione di tutte le assegnazioni (per Referente Academy, con filtri)
SELECT a.assegnazione_id,
       u.utente_id AS dipendente_id, u.cognome, u.nome, u.email,
       c.corso_id, c.titolo AS corso, cat.descrizione AS categoria, c.durata_ore,
       a.data_assegnazione, a.data_scadenza, a.stato, a.data_completamento
FROM assegnazioni_corso a
JOIN utenti u ON u.utente_id = a.dipendente_id
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
WHERE ({stato} IS NULL OR a.stato = {stato})
  AND ({categoriaId} IS NULL OR c.categoria_id = {categoriaId})
  AND ({corsoId} IS NULL OR c.corso_id = {corsoId})
  AND ({dipendenteId} IS NULL OR a.dipendente_id = {dipendenteId})
ORDER BY a.data_scadenza ASC, u.cognome, u.nome;

-- Visualizzazione assegnazioni personali (per Dipendente, con filtri)
SELECT a.assegnazione_id,
       c.corso_id, c.titolo AS corso, c.descrizione, cat.descrizione AS categoria, c.durata_ore,
       a.data_assegnazione, a.data_scadenza, a.stato, a.data_completamento
FROM assegnazioni_corso a
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
WHERE a.dipendente_id = {idConnesso}
  AND ({stato} IS NULL OR a.stato = {stato})
  AND ({categoriaId} IS NULL OR c.categoria_id = {categoriaId})
ORDER BY a.data_scadenza ASC;

-- Dettaglio singola assegnazione
SELECT a.assegnazione_id, a.dipendente_id, u.cognome, u.nome,
       c.corso_id, c.titolo AS corso, c.descrizione, cat.descrizione AS categoria,
       c.durata_ore, c.obbligatorio,
       a.data_assegnazione, a.data_scadenza, a.stato, a.data_completamento
FROM assegnazioni_corso a
JOIN utenti u ON u.utente_id = a.dipendente_id
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
WHERE a.assegnazione_id = {assegnazioneId};

-- Statistiche per mese e categoria (per Referente Academy)
SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
       cat.descrizione AS categoria,
       COUNT(*)::int AS numero_assegnazioni,
       COUNT(*) FILTER (WHERE a.stato = 'Completato')::int AS numero_completamenti,
       ROUND(
           (COUNT(*) FILTER (WHERE a.stato = 'Completato')::numeric / NULLIF(COUNT(*), 0)) * 100,
           2
       ) AS percentuale_completamento
FROM assegnazioni_corso a
JOIN corsi c ON c.corso_id = a.corso_id
JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
WHERE ({mese} IS NULL OR to_char(a.data_assegnazione, 'YYYY-MM') = {mese})
  AND ({categoriaId} IS NULL OR c.categoria_id = {categoriaId})
  AND ({dipendenteId} IS NULL OR a.dipendente_id = {dipendenteId})
GROUP BY to_char(a.data_assegnazione, 'YYYY-MM'), cat.descrizione
ORDER BY mese DESC, cat.descrizione;
