# Academy Aziendale - Gestione percorsi formativi interni

Applicazione web full stack sviluppata per la simulazione d'esame. Il progetto permette di gestire i corsi di formazione interni di un'azienda, distinguendo tra l'area operativa del **Referente Academy** (gestione catalogo corsi, assegnazioni ai dipendenti, statistiche mensili) e quella del **Dipendente** (consultazione dei propri corsi assegnati, monitoraggio scadenze e completamento).

## Tecnologie usate

- **Database**: PostgreSQL 17 + pgAdmin 4 (avviati tramite Docker Compose)
- **Backend**: Node.js, Express, `pg`, autenticazione JWT (`jsonwebtoken`) e hashing password con `bcrypt`
- **Frontend**: React (Vite), React Router, Material UI e Tailwind CSS

## Struttura del progetto

- `db/` — schema delle tabelle (`schema.sql`), dati iniziali di test (`seed.sql`), configurazione server pgAdmin e file con le query SQL principali.
- `api/` — server Express (`server.js`), middleware per autenticazione/ruoli, riepilogo endpoint (`tabella-api.md`) e file per testare le chiamate (`mock/mock.http`).
- `web/` — applicazione React divisa tra autenticazione, layout comune con sidebar dinamica per ruolo, area Dipendente e area Referente.

## Come avviare il progetto in locale

### 1. Database (Docker)

Assicurarsi che Docker Desktop sia attivo, poi dalla cartella principale del progetto eseguire:

```bash
docker compose up -d
```

Al primo avvio PostgreSQL esegue automaticamente `db/schema.sql` e `db/seed.sql`.
- **PostgreSQL**: porta `5432` (utente `simulazione002`, password `esame2026`, db `simulazione002`)
- **pgAdmin**: `http://localhost:5050` (il server `simulazione002 (Docker)` è già preconfigurato, basta inserire la password `esame2026`)

> Nota: se la porta `5432` sul PC è già occupata da un'altra istanza di Postgres, basta fermarla oppure cambiare la porta esterna in `docker-compose.yml` (es. `"5433:5432"`) aggiornando di conseguenza `DATABASE_URL` nel file `.env`.

### 2. Backend (`api`)

Entrare nella cartella `api`, installare le dipendenze e creare un file `.env`:

```bash
cd api
npm install
```

Contenuto del file `api/.env`:

```env
DATABASE_URL=postgres://simulazione002:esame2026@localhost:5432/simulazione002
PORT=3000
JWT_SECRET=chiave_segreta_molto_lunga_almeno_32_caratteri_per_jwt
JWT_EXPIRES_IN=1h
```

Avviare il server:

```bash
npm run dev
```

Il backend risponde su `http://localhost:3000`.

### 3. Frontend (`web`)

In un secondo terminale entrare nella cartella `web`, installare i pacchetti e avviare Vite:

```bash
cd web
npm install
npm run dev
```

L'interfaccia web sarà raggiungibile su `http://localhost:5173`.

## Credenziali utenti di test

Il file `db/seed.sql` carica già utenti, categorie, corsi (attivi, non attivi, con e senza assegnazioni) e assegnazioni in tutti gli stati previsti (`Assegnato`, `Completato`, `Scaduto`, `Annullato`).

Tutti gli utenti di test hanno la stessa password: **`Password123!`**

| Ruolo | Nome | Email | Password |
| --- | --- | --- | --- |
| Referente | Laura Bianchi | `laura.bianchi@azienda.example` | `Password123!` |
| Dipendente | Mario Rossi | `mario.rossi@azienda.example` | `Password123!` |
| Dipendente | Giulia Verdi | `giulia.verdi@azienda.example` | `Password123!` |
| Dipendente | Luca Esposito | `luca.esposito@azienda.example` | `Password123!` |

## Test e riepilogo delle API

- L'elenco completo delle rotte esposte dal backend è in `api/tabella-api.md`.
- Per testare rapidamente le chiamate HTTP è presente `api/mock/mock.http` (utilizzabile con l'estensione *REST Client* di VS Code, oppure importando gli endpoint su Postman/Insomnia).
