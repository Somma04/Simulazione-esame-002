import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcrypt";
import pg from "pg";
import jwt from "jsonwebtoken";

import {
  autentica,
  soloDipendenti,
  soloReferenti,
} from "./middleware/autenticazione.js";

const { Pool } = pg;

const PORT = process.env.PORT ?? 3000;

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL non è impostata.");
  process.exit(1);
}

// Generazione del segreto per firmare i token
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "1h";

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    "JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri).",
  );
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const app = express();

// Cors per far accettare al back le richieste che arrivano dal front
app.use(cors({ origin: "http://localhost:5173" }));

app.use(express.json());

// ===============================================================
// FUNZIONI UTILI
// ===============================================================
async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

async function verificaPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function controlloDate(
  dataScadenza,
  dataMinima = new Date().toISOString().slice(0, 10),
) {
  if (
    typeof dataScadenza !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dataScadenza)
  ) {
    return { errore: "Formato data non valido (usa YYYY-MM-DD)." };
  }

  const d = new Date(`${dataScadenza}T00:00:00Z`);
  if (
    Number.isNaN(d.getTime()) ||
    d.toISOString().slice(0, 10) !== dataScadenza
  ) {
    return { errore: "Data non valida." };
  }
  if (dataScadenza < dataMinima) {
    return {
      errore:
        "La data di scadenza non può essere precedente alla data minima consentita.",
    };
  }
  return { data_scadenza: dataScadenza };
}

async function trovaCorso(id) {
  const corsoId = Number(id);
  if (!Number.isInteger(corsoId) || corsoId <= 0) {
    return { status: 400, errore: "ID corso non valido." };
  }

  const { rows } = await pool.query("SELECT * FROM corsi WHERE corso_id = $1", [
    corsoId,
  ]);
  if (!rows[0]) {
    return { status: 404, errore: "Corso non trovato." };
  }
  return { corso: rows[0] };
}

// ===============================================================
// GET: Elenco dipendenti (solo per referenti)
// ===============================================================
app.get(
  "/api/utenti/dipendenti",
  autentica,
  soloReferenti,
  async (req, res) => {
    try {
      const { rows } = await pool.query(
        "SELECT utente_id, nome, cognome, email FROM utenti WHERE ruolo = 'Dipendente'",
      );

      if (!rows[0]) {
        return res.status(404).json({ errore: "Nessun dipendente trovato." });
      }
      res.status(200).json(rows);
    } catch (err) {
      throw err;
    }
  },
);

// ===============================================================
// GET: Elenco categorie disponibili
// ===============================================================
app.get("/api/categorie", autentica, async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM categorie_corso");
    if (!rows[0]) {
      return res.status(404).json({ errore: "Nessuna categoria disponibile!" });
    }
    res.status(200).json(rows);
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// GET: Visualizzazione dei corsi
// ===============================================================
app.get("/api/corsi", autentica, async (req, res) => {
  const { categoria, attivo } = req.query;
  const condizioni = [];
  const valori = [];

  if (categoria !== undefined && categoria !== "") {
    const categoriaId = Number(categoria);
    if (Number.isInteger(categoriaId) && categoriaId > 0) {
      valori.push(categoriaId);
      condizioni.push(`c.categoria_id = $${valori.length}`);
    } else {
      valori.push(String(categoria).trim());
      condizioni.push(`LOWER(cc.descrizione) = LOWER($${valori.length})`);
    }
  }

  if (attivo !== undefined && attivo !== "") {
    if (attivo !== "true" && attivo !== "false") {
      return res.status(400).json({ errore: "Parametro 'attivo' non valido." });
    }
    valori.push(attivo === "true");
    condizioni.push(`c.attivo = $${valori.length}`);
  }

  try {
    if (req.utente.ruolo === "Referente") {
      const whereClause = condizioni.length
        ? `WHERE ${condizioni.join(" AND ")}`
        : "";
      const { rows } = await pool.query(
        `SELECT c.*, cc.descrizione AS categoria
         FROM corsi c
         JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id
         ${whereClause}
         ORDER BY c.titolo`,
        valori,
      );
      return res.status(200).json(rows);
    }

    if (req.utente.ruolo === "Dipendente") {
      valori.push(req.utente.id);
      condizioni.push(`ac.dipendente_id = $${valori.length}`);
      const { rows } = await pool.query(
        `SELECT DISTINCT c.*, cc.descrizione AS categoria
         FROM corsi c
         JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id
         JOIN assegnazioni_corso ac ON ac.corso_id = c.corso_id
         WHERE ${condizioni.join(" AND ")}
         ORDER BY c.titolo`,
        valori,
      );
      return res.status(200).json(rows);
    }
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// GET: Visualizza un corso singolo
// ===============================================================
app.get("/api/corsi/:id", autentica, async (req, res) => {
  const corsoId = Number(req.params.id);
  if (!Number.isInteger(corsoId) || corsoId <= 0) {
    return res.status(400).json({ errore: "ID corso non valido." });
  }

  try {
    const { rows } = await pool.query(
      `SELECT c.*, cc.descrizione AS categoria
       FROM corsi c
       JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id
       WHERE c.corso_id = $1`,
      [corsoId],
    );
    if (!rows[0]) {
      return res.status(404).json({ errore: "Nessun corso trovato." });
    }
    res.status(200).json(rows[0]);
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// GET: Visualizza assegnazioni dei corsi
// ===============================================================
app.get("/api/assegnazioni-corsi", autentica, async (req, res) => {
  const utenteId = req.utente.id;
  const { stato, categoria, corso, dipendente } = req.query;
  const condizioni = [];
  const valori = [];

  const statiValidi = ["Assegnato", "Completato", "Scaduto", "Annullato"];
  if (stato !== undefined && stato !== "") {
    if (!statiValidi.includes(stato)) {
      return res.status(400).json({ errore: "Stato non valido." });
    }
    valori.push(stato);
    condizioni.push(`ac.stato = $${valori.length}`);
  }

  if (categoria !== undefined && categoria !== "") {
    const categoriaId = Number(categoria);
    if (Number.isInteger(categoriaId) && categoriaId > 0) {
      valori.push(categoriaId);
      condizioni.push(`c.categoria_id = $${valori.length}`);
    } else {
      valori.push(String(categoria).trim());
      condizioni.push(`LOWER(cc.descrizione) = LOWER($${valori.length})`);
    }
  }

  if (corso !== undefined && corso !== "") {
    const corsoId = Number(corso);
    if (!Number.isInteger(corsoId) || corsoId <= 0) {
      return res.status(400).json({ errore: "Corso non valido." });
    }
    valori.push(corsoId);
    condizioni.push(`c.corso_id = $${valori.length}`);
  }

  if (
    req.utente.ruolo === "Referente" &&
    dipendente !== undefined &&
    dipendente !== ""
  ) {
    const dipendenteId = Number(dipendente);
    if (!Number.isInteger(dipendenteId) || dipendenteId <= 0) {
      return res.status(400).json({ errore: "Dipendente non valido." });
    }
    valori.push(dipendenteId);
    condizioni.push(`ac.dipendente_id = $${valori.length}`);
  }

  try {
    await pool.query(
      "UPDATE assegnazioni_corso SET stato = 'Scaduto' WHERE stato = 'Assegnato' AND data_scadenza < CURRENT_DATE",
    );

    if (req.utente.ruolo === "Dipendente") {
      valori.push(utenteId);
      condizioni.push(`ac.dipendente_id = $${valori.length}`);
      const { rows } = await pool.query(
        `SELECT ac.assegnazione_id, ac.corso_id, ac.data_assegnazione, ac.data_scadenza,
                ac.stato, ac.data_completamento,
                c.titolo, c.descrizione, cc.descrizione AS categoria, c.durata_ore
         FROM assegnazioni_corso ac
         JOIN corsi c ON c.corso_id = ac.corso_id
         JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id
         WHERE ${condizioni.join(" AND ")}
         ORDER BY ac.data_scadenza ASC`,
        valori,
      );
      return res.status(200).json(rows);
    }

    if (req.utente.ruolo === "Referente") {
      const whereClause = condizioni.length
        ? `WHERE ${condizioni.join(" AND ")}`
        : "";
      const { rows } = await pool.query(
        `SELECT ac.assegnazione_id, ac.corso_id, ac.data_assegnazione, ac.data_scadenza,
                ac.stato, ac.data_completamento, ac.dipendente_id,
                c.titolo, c.descrizione, cc.descrizione AS categoria, c.durata_ore,
                u.nome, u.cognome
         FROM assegnazioni_corso ac
         JOIN corsi c ON c.corso_id = ac.corso_id
         JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id
         JOIN utenti u ON u.utente_id = ac.dipendente_id
         ${whereClause}
         ORDER BY ac.data_scadenza ASC, u.cognome, u.nome`,
        valori,
      );
      return res.status(200).json(rows);
    }
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// GET: Visualizza un'assegnazione singola
// ===============================================================
app.get("/api/assegnazioni-corsi/:id", autentica, async (req, res) => {
  const dipendenteId = req.utente.id;
  const assegnazioneId = Number(req.params.id);
  if (!Number.isInteger(assegnazioneId) || assegnazioneId <= 0) {
    return res.status(400).json({ errore: "ID assegnazione non valido." });
  }

  try {
    await pool.query(
      "UPDATE assegnazioni_corso SET stato = 'Scaduto' WHERE stato = 'Assegnato' AND data_scadenza < CURRENT_DATE",
    );
    if (req.utente.ruolo === "Dipendente") {
      const { rows } = await pool.query(
        `SELECT ac.assegnazione_id, ac.corso_id, ac.data_assegnazione, ac.data_scadenza,
                ac.stato, ac.data_completamento,
                c.titolo, c.descrizione, cc.descrizione AS categoria, c.durata_ore
         FROM assegnazioni_corso ac
         JOIN corsi c ON c.corso_id = ac.corso_id
         JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id WHERE ac.assegnazione_id = $1 AND ac.dipendente_id = $2`,
        [assegnazioneId, dipendenteId],
      );
      if (!rows[0]) {
        return res.status(404).json({ errore: "Assegnazione non trovata." });
      }
      return res.status(200).json(rows[0]);
    }
    if (req.utente.ruolo === "Referente") {
      const { rows } = await pool.query(
        `SELECT ac.assegnazione_id, ac.corso_id, ac.dipendente_id, ac.data_assegnazione, ac.data_scadenza,
                ac.stato, ac.data_completamento,
                c.titolo, c.descrizione, cc.descrizione AS categoria, c.durata_ore,
                u.nome, u.cognome
         FROM assegnazioni_corso ac
         JOIN corsi c ON c.corso_id = ac.corso_id
         JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id
         JOIN utenti u ON u.utente_id = ac.dipendente_id
         WHERE ac.assegnazione_id = $1`,
        [assegnazioneId],
      );
      if (!rows[0]) {
        return res.status(404).json({ errore: "Assegnazione non trovata." });
      }
      return res.status(200).json(rows[0]);
    }
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// POST: Registrazione di un utente
// ===============================================================
app.post("/api/utenti/register", async (req, res) => {
  const { nome, cognome, email, password } = req.body ?? {};
  if (
    typeof nome !== "string" ||
    typeof cognome !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({ errore: "Dati inseriti non validi!" });
  }

  const nomePulito = nome.trim();
  const cognomePulito = cognome.trim();
  const emailPulita = email.trim().toLowerCase();
  if (!nomePulito || !cognomePulito) {
    return res.status(400).json({ errore: "Nome e cognome sono obbligatori" });
  } else if (
    nomePulito.length > 50 ||
    cognomePulito.length > 50 ||
    emailPulita.length > 100
  ) {
    return res
      .status(400)
      .json({ errore: "Nome, cognome o email troppo lunghi" });
  } else if (!emailPulita || !emailPulita.includes("@")) {
    return res.status(400).json({ errore: "Email errata!" });
  } else if (password.length < 8) {
    return res.status(400).json({ errore: "Password troppo corta!" });
  }

  const passwordHashata = await hashPassword(password);
  try {
    const { rows } = await pool.query(
      "INSERT INTO utenti(nome, cognome, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING utente_id",
      [nomePulito, cognomePulito, emailPulita, passwordHashata],
    );
    const utente = rows[0];

    res.status(201).json({
      successo: "Utente aggiunto con successo",
      id: utente.utente_id,
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ errore: "Email già registrata!" });
    }
    throw err;
  }
});

// ===============================================================
// POST: Login di un utente
// ===============================================================
app.post("/api/utenti/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ errore: "Dati inseriti non validi." });
    }
    if (!email || !password) {
      return res.status(400).json({ errore: "Dati obbligatori!" });
    }

    const { rows } = await pool.query(
      "SELECT utente_id, nome, cognome, email, ruolo, password_hash FROM utenti WHERE email = $1",
      [email.trim().toLowerCase()],
    );
    const utente = rows[0];
    if (!utente) {
      return res.status(401).json({ errore: "Credenziali non valide!" });
    }

    const checkPassword = await verificaPassword(
      password,
      rows[0].password_hash,
    );
    if (!checkPassword) {
      return res.status(401).json({ errore: "Credenziali non valide!" });
    }

    // Genero il token
    const token = jwt.sign(
      { id: utente.utente_id, ruolo: utente.ruolo },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN },
    );

    res.status(200).json({
      token,
      utente: {
        id: utente.utente_id,
        nome: utente.nome,
        cognome: utente.cognome,
        email: utente.email,
        ruolo: utente.ruolo,
      },
    });
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// POST: Creazione di un nuovo corso
// ===============================================================
app.post("/api/corsi", autentica, soloReferenti, async (req, res) => {
  const { titolo, descrizione, categoria_id, durata_ore, obbligatorio } =
    req.body ?? {};

  if (typeof titolo !== "string" || typeof descrizione !== "string") {
    return res.status(400).json({ errore: "Dati inseriti non validi!" });
  }

  const titoloPulito = titolo.trim();
  const descrizionePulita = descrizione.trim();
  const categoriaId = Number(categoria_id);
  const durataOre = Number(durata_ore);

  if (!titoloPulito || !descrizionePulita) {
    return res
      .status(400)
      .json({ errore: "Titolo e descrizione sono obbligatori." });
  }
  if (titoloPulito.length > 100 || descrizionePulita.length > 250) {
    return res
      .status(400)
      .json({ errore: "Titolo o descrizione troppo lunghi." });
  }
  if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
    return res.status(400).json({ errore: "Categoria non valida." });
  }
  if (!Number.isInteger(durataOre) || durataOre <= 0) {
    return res
      .status(400)
      .json({ errore: "La durata deve essere un intero maggiore di 0." });
  }
  if (obbligatorio !== undefined && typeof obbligatorio !== "boolean") {
    return res
      .status(400)
      .json({ errore: "Il campo obbligatorio deve essere booleano." });
  }

  const isObbligatorio = obbligatorio ?? false;

  try {
    const { rows: categoria } = await pool.query(
      "SELECT categoria_id FROM categorie_corso WHERE categoria_id = $1",
      [categoriaId],
    );
    if (!categoria[0]) {
      return res.status(404).json({ errore: "Categoria errata." });
    }

    const { rows: corso } = await pool.query(
      "INSERT INTO corsi(titolo, descrizione, categoria_id, durata_ore, obbligatorio) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [titoloPulito, descrizionePulita, categoriaId, durataOre, isObbligatorio],
    );
    res.status(201).json({
      successo: "Corso inserito con successo.",
      corso: corso[0],
    });
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// POST: Assegnazione di un corso
// ===============================================================
app.post(
  "/api/assegnazioni-corsi",
  autentica,
  soloReferenti,
  async (req, res) => {
    const { corso_id, dipendente_id, data_scadenza } = req.body ?? {};

    const corsoId = Number(corso_id);
    const dipendenteId = Number(dipendente_id);

    if (!Number.isInteger(corsoId) || corsoId <= 0) {
      return res.status(400).json({ errore: "Corso non valido." });
    }
    if (!Number.isInteger(dipendenteId) || dipendenteId <= 0) {
      return res.status(400).json({ errore: "Dipendente non valido." });
    }
    if (!data_scadenza) {
      return res.status(400).json({ errore: "Data obbligatoria." });
    }

    const checkData = controlloDate(data_scadenza);
    if (checkData.errore) {
      return res.status(400).json({ errore: checkData.errore });
    }

    try {
      const { rows: corso } = await pool.query(
        "SELECT corso_id, attivo FROM corsi WHERE corso_id = $1",
        [corsoId],
      );
      if (!corso[0]) {
        return res.status(404).json({ errore: "Corso non trovato." });
      }
      if (corso[0].attivo === false) {
        return res.status(400).json({ errore: "Corso non attivo." });
      }
      const { rows: dipendente } = await pool.query(
        "SELECT utente_id FROM utenti WHERE utente_id = $1 AND ruolo = 'Dipendente'",
        [dipendenteId],
      );
      if (!dipendente[0]) {
        return res.status(404).json({ errore: "Dipendente non trovato." });
      }

      const { rows: assegnazione } = await pool.query(
        "INSERT INTO assegnazioni_corso(corso_id, dipendente_id, data_scadenza) VALUES ($1, $2, $3) RETURNING *",
        [corsoId, dipendenteId, data_scadenza],
      );
      res.status(201).json({
        successo: "Assegnazione effettuata con successo.",
        assegnazione: assegnazione[0],
      });
    } catch (err) {
      throw err;
    }
  },
);

// ===============================================================
// PUT: Modifica di un corso
// ===============================================================
app.put("/api/corsi/:id", autentica, soloReferenti, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      titolo,
      descrizione,
      categoria_id,
      durata_ore,
      obbligatorio,
      attivo,
    } = req.body ?? {};

    const cercaCorso = await trovaCorso(id);
    if (cercaCorso.errore) {
      return res.status(cercaCorso.status).json({ errore: cercaCorso.errore });
    }

    if (typeof titolo !== "string" || typeof descrizione !== "string") {
      return res.status(400).json({ errore: "Dati inseriti non validi!" });
    }

    const titoloPulito = titolo.trim();
    const descrizionePulita = descrizione.trim();
    const categoriaId = Number(categoria_id);
    const durataOre = Number(durata_ore);

    if (!titoloPulito || !descrizionePulita) {
      return res
        .status(400)
        .json({ errore: "Titolo e descrizione sono obbligatori." });
    }
    if (titoloPulito.length > 100 || descrizionePulita.length > 250) {
      return res
        .status(400)
        .json({ errore: "Titolo o descrizione troppo lunghi." });
    }
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return res.status(400).json({ errore: "Categoria non valida." });
    }
    if (!Number.isInteger(durataOre) || durataOre <= 0) {
      return res
        .status(400)
        .json({ errore: "La durata deve essere un intero maggiore di 0." });
    }
    if (obbligatorio !== undefined && typeof obbligatorio !== "boolean") {
      return res
        .status(400)
        .json({ errore: "Il campo obbligatorio deve essere booleano." });
    }
    if (attivo !== undefined && typeof attivo !== "boolean") {
      return res
        .status(400)
        .json({ errore: "Il campo 'attivo' deve essere booleano." });
    }

    const { rows: categoria } = await pool.query(
      "SELECT categoria_id FROM categorie_corso WHERE categoria_id = $1",
      [categoriaId],
    );
    if (!categoria[0]) {
      return res.status(404).json({ errore: "Categoria errata." });
    }

    const isObbligatorio = obbligatorio ?? false;
    const isAttivo = attivo ?? cercaCorso.corso.attivo;

    const { rows } = await pool.query(
      `UPDATE corsi
       SET titolo = $1, descrizione = $2, categoria_id = $3, durata_ore = $4, obbligatorio = $5, attivo = $6
       WHERE corso_id = $7
       RETURNING *`,
      [
        titoloPulito,
        descrizionePulita,
        categoriaId,
        durataOre,
        isObbligatorio,
        isAttivo,
        cercaCorso.corso.corso_id,
      ],
    );
    res.status(200).json({
      successo: "Corso modificato con successo.",
      corso: rows[0],
    });
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// PUT: Disattiva corso
// ===============================================================
app.put(
  "/api/corsi/:id/disattiva",
  autentica,
  soloReferenti,
  async (req, res) => {
    const { id } = req.params;

    try {
      const cercaCorso = await trovaCorso(id);
      if (cercaCorso.errore) {
        return res
          .status(cercaCorso.status)
          .json({ errore: cercaCorso.errore });
      }

      const { rows } = await pool.query(
        "UPDATE corsi SET attivo = false WHERE corso_id = $1 RETURNING *",
        [cercaCorso.corso.corso_id],
      );
      return res.status(200).json({
        successo: "Corso disattivato con successo.",
        corso: rows[0],
      });
    } catch (err) {
      throw err;
    }
  },
);

// ===============================================================
// PUT: Modifica di una assegnazione (solo referenti)
// ===============================================================
app.put(
  "/api/assegnazioni-corsi/:id",
  autentica,
  soloReferenti,
  async (req, res) => {
    const assegnazioneId = Number(req.params.id);
    if (!Number.isInteger(assegnazioneId) || assegnazioneId <= 0) {
      return res.status(400).json({ errore: "ID assegnazione non valido." });
    }

    const { data_scadenza, stato } = req.body ?? {};
    const statiValidi = ["Assegnato", "Completato", "Scaduto", "Annullato"];

    if (stato !== undefined && !statiValidi.includes(stato)) {
      return res.status(400).json({ errore: "Stato non valido." });
    }

    try {
      const { rows: cercaAssegnazione } = await pool.query(
        `SELECT *, to_char(data_assegnazione, 'YYYY-MM-DD') AS data_assegnazione,
                to_char(data_scadenza, 'YYYY-MM-DD') AS data_scadenza
         FROM assegnazioni_corso
         WHERE assegnazione_id = $1`,
        [assegnazioneId],
      );
      const assegnazione = cercaAssegnazione[0];
      if (!assegnazione) {
        return res.status(404).json({ errore: "Assegnazione non trovata." });
      }

      let nuovaScadenza = assegnazione.data_scadenza;
      if (data_scadenza !== undefined) {
        const checkData = controlloDate(
          data_scadenza,
          assegnazione.data_assegnazione,
        );
        if (checkData.errore) {
          return res.status(400).json({ errore: checkData.errore });
        }
        nuovaScadenza = checkData.data_scadenza;
      }

      const nuovoStato = stato ?? assegnazione.stato;
      const nuovaDataCompletamento =
        nuovoStato === "Completato"
          ? (assegnazione.data_completamento ?? new Date())
          : null;

      const { rows } = await pool.query(
        `UPDATE assegnazioni_corso
         SET data_scadenza = $1, stato = $2, data_completamento = $3
         WHERE assegnazione_id = $4
         RETURNING *`,
        [nuovaScadenza, nuovoStato, nuovaDataCompletamento, assegnazioneId],
      );

      return res.status(200).json({
        successo: "Assegnazione modificata con successo.",
        assegnazione: rows[0],
      });
    } catch (err) {
      throw err;
    }
  },
);

// ===============================================================
// PUT: Completa assegnazione (solo dipendente proprietario)
// ===============================================================
app.put(
  "/api/assegnazioni-corsi/:id/completa",
  autentica,
  soloDipendenti,
  async (req, res) => {
    const assegnazioneId = Number(req.params.id);
    if (!Number.isInteger(assegnazioneId) || assegnazioneId <= 0) {
      return res.status(400).json({ errore: "ID assegnazione non valido." });
    }

    try {
      const { rows: cercaAssegnazione } = await pool.query(
        "SELECT * FROM assegnazioni_corso WHERE assegnazione_id = $1",
        [assegnazioneId],
      );
      const assegnazione = cercaAssegnazione[0];
      if (!assegnazione) {
        return res.status(404).json({ errore: "Assegnazione non trovata." });
      }
      if (assegnazione.dipendente_id !== req.utente.id) {
        return res.status(403).json({
          errore: "Non puoi completare assegnazioni di altri dipendenti.",
        });
      }
      if (assegnazione.stato === "Annullato") {
        return res
          .status(400)
          .json({ errore: "Non puoi completare un'assegnazione annullata." });
      }
      if (assegnazione.stato === "Completato") {
        return res.status(400).json({ errore: "Assegnazione già completata." });
      }

      const { rows } = await pool.query(
        `UPDATE assegnazioni_corso
         SET stato = 'Completato', data_completamento = now()
         WHERE assegnazione_id = $1
         RETURNING *`,
        [assegnazioneId],
      );

      return res.status(200).json({
        successo: "Corso segnato come completato.",
        assegnazione: rows[0],
      });
    } catch (err) {
      throw err;
    }
  },
);

// ===============================================================
// PUT: Annulla assegnazione (solo referenti)
// ===============================================================
app.put(
  "/api/assegnazioni-corsi/:id/annulla",
  autentica,
  soloReferenti,
  async (req, res) => {
    const assegnazioneId = Number(req.params.id);
    if (!Number.isInteger(assegnazioneId) || assegnazioneId <= 0) {
      return res.status(400).json({ errore: "ID assegnazione non valido." });
    }

    try {
      const { rows: cercaAssegnazione } = await pool.query(
        "SELECT * FROM assegnazioni_corso WHERE assegnazione_id = $1",
        [assegnazioneId],
      );
      const assegnazione = cercaAssegnazione[0];
      if (!assegnazione) {
        return res.status(404).json({ errore: "Assegnazione non trovata." });
      }
      if (assegnazione.stato === "Completato") {
        return res.status(400).json({
          errore: "Non è possibile annullare un'assegnazione già completata.",
        });
      }
      if (assegnazione.stato === "Annullato") {
        return res.status(400).json({ errore: "Assegnazione già annullata." });
      }

      const { rows } = await pool.query(
        `UPDATE assegnazioni_corso
         SET stato = 'Annullato', data_completamento = NULL
         WHERE assegnazione_id = $1
         RETURNING *`,
        [assegnazioneId],
      );

      return res.status(200).json({
        successo: "Assegnazione annullata con successo.",
        assegnazione: rows[0],
      });
    } catch (err) {
      throw err;
    }
  },
);

// ===============================================================
// DELETE: Elimina un corso (solo se senza assegnazioni collegate)
// ===============================================================
app.delete("/api/corsi/:id", autentica, soloReferenti, async (req, res) => {
  const corsoId = Number(req.params.id);

  try {
    const cercaCorso = await trovaCorso(corsoId);
    if (cercaCorso.errore) {
      return res.status(cercaCorso.status).json({ errore: cercaCorso.errore });
    }

    await pool.query("DELETE FROM corsi WHERE corso_id = $1", [corsoId]);
    return res.status(204).send();
  } catch (err) {
    if (err.code === "23503") {
      return res.status(409).json({
        errore:
          "Impossibile eliminare il corso: esistono assegnazioni collegate.",
      });
    }
    throw err;
  }
});

// ===============================================================
// DELETE: Elimina una assegnazione (solo referenti)
// ===============================================================
app.delete(
  "/api/assegnazioni-corsi/:id",
  autentica,
  soloReferenti,
  async (req, res) => {
    const assegnazioneId = Number(req.params.id);
    if (!Number.isInteger(assegnazioneId) || assegnazioneId <= 0) {
      return res.status(400).json({ errore: "ID assegnazione non valido." });
    }

    try {
      const { rows } = await pool.query(
        "DELETE FROM assegnazioni_corso WHERE assegnazione_id = $1 RETURNING assegnazione_id",
        [assegnazioneId],
      );
      if (!rows[0]) {
        return res.status(404).json({ errore: "Assegnazione non trovata." });
      }
      return res.status(204).send();
    } catch (err) {
      throw err;
    }
  },
);

// ===============================================================
// GET: Statistiche Academy per mese e categoria (solo referenti)
// ===============================================================
app.get(
  "/api/statistiche/academy",
  autentica,
  soloReferenti,
  async (req, res) => {
    const { mese, categoria, dipendente } = req.query;
    const condizioni = [];
    const valori = [];

    if (mese !== undefined && mese !== "") {
      if (!/^\d{4}-\d{2}$/.test(mese)) {
        return res
          .status(400)
          .json({ errore: "Formato mese non valido (usa YYYY-MM)." });
      }
      valori.push(mese);
      condizioni.push(
        `to_char(ac.data_assegnazione, 'YYYY-MM') = $${valori.length}`,
      );
    }

    if (categoria !== undefined && categoria !== "") {
      const categoriaId = Number(categoria);
      if (Number.isInteger(categoriaId) && categoriaId > 0) {
        valori.push(categoriaId);
        condizioni.push(`c.categoria_id = $${valori.length}`);
      } else {
        valori.push(String(categoria).trim());
        condizioni.push(`LOWER(cc.descrizione) = LOWER($${valori.length})`);
      }
    }

    if (dipendente !== undefined && dipendente !== "") {
      const dipendenteId = Number(dipendente);
      if (!Number.isInteger(dipendenteId) || dipendenteId <= 0) {
        return res.status(400).json({ errore: "Dipendente non valido." });
      }
      valori.push(dipendenteId);
      condizioni.push(`ac.dipendente_id = $${valori.length}`);
    }

    const whereClause = condizioni.length
      ? `WHERE ${condizioni.join(" AND ")}`
      : "";

    try {
      await pool.query(
        "UPDATE assegnazioni_corso SET stato = 'Scaduto' WHERE stato = 'Assegnato' AND data_scadenza < CURRENT_DATE",
      );

      const { rows } = await pool.query(
        `SELECT to_char(ac.data_assegnazione, 'YYYY-MM') AS mese,
                cc.descrizione AS categoria,
                COUNT(*)::int AS "numeroAssegnazioni",
                COUNT(*) FILTER (WHERE ac.stato = 'Completato')::int AS "numeroCompletamenti",
                ROUND(
                  (COUNT(*) FILTER (WHERE ac.stato = 'Completato')::numeric / NULLIF(COUNT(*), 0)) * 100,
                  2
                )::float AS "percentualeCompletamento"
         FROM assegnazioni_corso ac
         JOIN corsi c ON c.corso_id = ac.corso_id
         JOIN categorie_corso cc ON cc.categoria_id = c.categoria_id
         ${whereClause}
         GROUP BY to_char(ac.data_assegnazione, 'YYYY-MM'), cc.descrizione
         ORDER BY mese DESC, cc.descrizione`,
        valori,
      );

      return res.status(200).json(rows);
    } catch (err) {
      throw err;
    }
  },
);

// ---------------------------------------------------------------
// Gestione degli errori
// ---------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ errore: "Rotta non trovata" });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ errore: "JSON non valido" });
  }
  console.error(err);
  res.status(500).json({ errore: "Errore interno del server" });
});

app.listen(PORT, () => {
  console.log(`Playground API su http://localhost:${PORT}`);
});
