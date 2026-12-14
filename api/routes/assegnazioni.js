import { Router } from "express";

import { pool } from "../middleware/db.js";
import {
  autentica,
  soloDipendenti,
  soloReferenti,
} from "../middleware/autenticazione.js";

const router = Router();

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

// ===============================================================
// GET: Visualizza assegnazioni dei corsi
// ===============================================================
router.get("/", autentica, async (req, res) => {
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
router.get("/:id", autentica, async (req, res) => {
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
// POST: Assegnazione di un corso
// ===============================================================
router.post("/", autentica, soloReferenti, async (req, res) => {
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
});

// ===============================================================
// PUT: Modifica di una assegnazione (solo referenti)
// ===============================================================
router.put("/:id", autentica, soloReferenti, async (req, res) => {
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
});

// ===============================================================
// PUT: Completa assegnazione (solo dipendente proprietario)
// ===============================================================
router.put("/:id/completa", autentica, soloDipendenti, async (req, res) => {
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
});

// ===============================================================
// PUT: Annulla assegnazione (solo referenti)
// ===============================================================
router.put("/:id/annulla", autentica, soloReferenti, async (req, res) => {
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
});

// ===============================================================
// DELETE: Elimina una assegnazione (solo referenti)
// ===============================================================
router.delete("/:id", autentica, soloReferenti, async (req, res) => {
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
});

export default router;
