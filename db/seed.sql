-- =====================================================================
-- Academy aziendale: dati di test
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 12)
--
-- Utenti:
--   Referente Academy: laura.bianchi@azienda.example
--   Dipendenti:        mario.rossi@azienda.example,
--                      giulia.verdi@azienda.example,
--                      luca.esposito@azienda.example
-- =====================================================================

BEGIN;

TRUNCATE assegnazioni_corso, corsi, categorie_corso, utenti RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
  ('Alessandro',  'Somma',  'alessandro.somma@email.com', '$2a$12$alvKs7gYG3Fm/CS6HPdAgOOHXaDVcOmHZng.yRuqSpkFMZYQht7bq', 'Referente'),
  ('Andres',  'Pelizzer',    'andres.pelizzer@email.com',   '$2a$12$0.2lKXVy15CaZvFuKABmNO2jVrivKAMeXFb/EXAkGQMqfiLjNcPXG', 'Dipendente'),
  ('Giulia', 'Verdi',    'giulia.verdi@azienda.example',  '$2a$12$AmGQZhj4j2aOMNQ9e/CsuOYLzHbxe4G51ZOG7DAb22N4FXjmzFTIe', 'Dipendente'),
  ('Luca',   'Esposito', 'luca.esposito@azienda.example', '$2a$12$F4y3zKQP0IZeaav07waANenMAJ6BPxjwqcTMsq8Z47vPR1iuIQKom', 'Dipendente');

-- ---------------------------------------------------------------------
-- Categorie corso
-- ---------------------------------------------------------------------
INSERT INTO categorie_corso (descrizione) VALUES
  ('Sicurezza'),
  ('Privacy e GDPR'),
  ('Competenze Digitali'),
  ('Soft Skills');

-- ---------------------------------------------------------------------
-- Corsi
-- - 2 corsi attivi con assegnazioni collegate (non eliminabili)
-- - 1 corso attivo senza assegnazioni (eliminabile)
-- - 1 corso non attivo (non assegnabile)
-- ---------------------------------------------------------------------
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
SELECT v.titolo, v.descrizione, c.categoria_id, v.durata_ore, v.obbligatorio, v.attivo
FROM (VALUES
  ('Sicurezza sul lavoro - Modulo Base',  'Formazione generale su prevenzione rischi e sicurezza in azienda', 'Sicurezza',           4, true,  true),
  ('GDPR e protezione dei dati',          'Principi fondamentali sul trattamento dei dati personali',          'Privacy e GDPR',      2, true,  true),
  ('Excel avanzato per analisi dati',     'Tabelle pivot, formule avanzate e automazione report',            'Competenze Digitali', 8, false, true),
  ('Comunicazione efficace (Ed. 2024)',   'Tecniche di comunicazione assertiva e lavoro in team',            'Soft Skills',         6, false, false)
) AS v(titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
JOIN categorie_corso c ON c.descrizione = v.categoria;

-- ---------------------------------------------------------------------
-- Assegnazioni corso
-- Copre tutti gli stati (Assegnato, Completato, Scaduto, Annullato)
-- e più mesi/categorie per verificare filtri e statistiche.
-- ---------------------------------------------------------------------
INSERT INTO assegnazioni_corso
  (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento)
SELECT co.corso_id,
       u.utente_id,
       v.data_assegnazione::date,
       v.data_scadenza::date,
       v.stato,
       v.data_completamento::timestamptz
FROM (VALUES
  -- Ottobre 2026 (Sicurezza: 3 assegnati, 2 completati -> 66.67%)
  ('Sicurezza sul lavoro - Modulo Base', 'mario.rossi@azienda.example',   '2026-10-05', '2026-10-31', 'Completato', '2026-10-20 15:30:00+01'),
  ('Sicurezza sul lavoro - Modulo Base', 'giulia.verdi@azienda.example',  '2026-10-05', '2026-10-31', 'Completato', '2026-10-28 11:00:00+01'),
  ('Sicurezza sul lavoro - Modulo Base', 'luca.esposito@azienda.example', '2026-10-05', '2026-10-31', 'Scaduto',    NULL),
  -- Ottobre 2026 (Privacy e GDPR)
  ('GDPR e protezione dei dati',         'giulia.verdi@azienda.example',  '2026-10-01', '2026-10-20', 'Scaduto',    NULL),

  -- Novembre 2026
  ('GDPR e protezione dei dati',         'luca.esposito@azienda.example', '2026-11-02', '2026-11-30', 'Completato', '2026-11-18 17:15:00+01'),
  ('Sicurezza sul lavoro - Modulo Base', 'giulia.verdi@azienda.example',  '2026-11-05', '2026-11-30', 'Annullato',  NULL),

  -- Dicembre 2026 (assegnazioni attive/in corso)
  ('GDPR e protezione dei dati',         'mario.rossi@azienda.example',   '2026-12-01', '2026-12-30', 'Assegnato',  NULL),
  ('Sicurezza sul lavoro - Modulo Base', 'luca.esposito@azienda.example', '2026-12-02', '2026-12-28', 'Assegnato',  NULL)
) AS v(titolo_corso, email_dipendente, data_assegnazione, data_scadenza, stato, data_completamento)
JOIN corsi co  ON co.titolo = v.titolo_corso
JOIN utenti u  ON u.email = v.email_dipendente;

COMMIT;
