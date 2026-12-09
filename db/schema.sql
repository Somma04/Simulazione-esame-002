BEGIN;

DROP TABLE IF EXISTS corsi CASCADE;
DROP TABLE IF EXISTS categorie_corso CASCADE;
DROP TABLE IF EXISTS utenti CASCADE;
DROP TABLE IF EXISTS assegnazioni_corso CASCADE;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------
CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Categorie corso
-- ---------------------------------------------------------------------
CREATE TABLE categorie_corso (
    categoria_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    descrizione    VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(descrizione) <> '')
);

-- ---------------------------------------------------------------------
-- Corsi
-- ---------------------------------------------------------------------
CREATE TABLE corsi (
    corso_id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo          VARCHAR(100)  NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione     VARCHAR(250)  NOT NULL CHECK (btrim(descrizione) <> ''),
    categoria_id    INTEGER NOT NULL REFERENCES categorie_corso (categoria_id),
    durata_ore      INTEGER NOT NULL CHECK (durata_ore > 0),
    obbligatorio BOOLEAN NOT NULL DEFAULT false,
    attivo  BOOLEAN NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------
-- Assegnazione corso
-- ---------------------------------------------------------------------
CREATE TABLE assegnazioni_corso (
    assegnazione_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id INTEGER NOT NULL REFERENCES corsi (corso_id),
    dipendente_id INTEGER NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
    data_assegnazione DATE NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza DATE NOT NULL,
    stato VARCHAR(20) NOT NULL DEFAULT 'Assegnato' CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
    data_completamento TIMESTAMPTZ,

    CONSTRAINT controllo_date_ck CHECK (
        (data_scadenza >= data_assegnazione)
        AND (data_completamento IS NULL OR data_completamento >= data_assegnazione)
    ),

    CONSTRAINT assegnazione_completata_ck CHECK (
        (stato IN ('Assegnato', 'Scaduto', 'Annullato') AND data_completamento IS NULL)
        OR (stato = 'Completato' AND data_completamento IS NOT NULL)
    )
);

COMMIT;