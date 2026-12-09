-- Modifica di un corso (solo Referente Academy)
UPDATE corsi
SET titolo = {titolo},
    descrizione = {descrizione},
    categoria_id = {categoriaId},
    durata_ore = {durataOre},
    obbligatorio = {obbligatorio},
    attivo = {attivo}
WHERE corso_id = {corsoId}
RETURNING corso_id, titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo;

-- Disattivazione di un corso (solo Referente Academy)
UPDATE corsi
SET attivo = false
WHERE corso_id = {corsoId}
RETURNING corso_id, titolo, attivo;

-- Modifica di una assegnazione (solo Referente Academy)
UPDATE assegnazioni_corso
SET data_scadenza = {dataScadenza},
    stato = {stato}
WHERE assegnazione_id = {assegnazioneId}
RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento;

-- Completamento di una assegnazione (Dipendente solo sulle proprie)
UPDATE assegnazioni_corso
SET stato = 'Completato',
    data_completamento = now()
WHERE assegnazione_id = {assegnazioneId}
  AND dipendente_id = {idConnesso}
  AND stato IN ('Assegnato', 'Scaduto')
RETURNING assegnazione_id, stato, data_completamento;

-- Annullamento di una assegnazione (solo Referente Academy)
UPDATE assegnazioni_corso
SET stato = 'Annullato',
    data_completamento = NULL
WHERE assegnazione_id = {assegnazioneId}
  AND stato <> 'Completato'
RETURNING assegnazione_id, stato;

-- Aggiornamento automatico assegnazioni scadute (opzionale prima delle letture)
UPDATE assegnazioni_corso
SET stato = 'Scaduto'
WHERE stato = 'Assegnato'
  AND data_scadenza < CURRENT_DATE;
