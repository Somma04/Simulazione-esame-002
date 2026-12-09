-- Inserimento utente nella registrazione
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo)
VALUES ({nome}, {cognome}, {email}, {passwordHash}, {ruolo})
RETURNING utente_id, nome, cognome, email, ruolo, data_creazione;

-- Recupero utente per il login
SELECT utente_id, nome, cognome, email, password_hash, ruolo
FROM utenti
WHERE email = {email};

-- Creazione di un nuovo corso (solo Referente Academy)
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
VALUES ({titolo}, {descrizione}, {categoriaId}, {durataOre}, {obbligatorio}, true)
RETURNING corso_id, titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo;

-- Assegnazione di un corso attivo a un dipendente (solo Referente Academy)
INSERT INTO assegnazioni_corso (corso_id, dipendente_id, data_assegnazione, data_scadenza)
SELECT c.corso_id, {dipendenteId}, {dataAssegnazione}, {dataScadenza}
FROM corsi c
WHERE c.corso_id = {corsoId} AND c.attivo = true
RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza, stato;
