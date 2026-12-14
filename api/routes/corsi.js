import { Router } from "express";

import { pool } from "../middleware/db.js";
import { autentica, soloReferenti } from "../middleware/autenticazione.js";

const router = Router();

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
// GET: Visualizzazione dei corsi
// ===============================================================
router.get("/", autentica, async (req, res) => {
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
router.get("/:id", autentica, async (req, res) => {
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
// POST: Creazione di un nuovo corso
// ===============================================================
router.post("/", autentica, soloReferenti, async (req, res) => {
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
// PUT: Modifica di un corso
// ===============================================================
router.put("/:id", autentica, soloReferenti, async (req, res) => {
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
// PUT: Attiva corso
// ===============================================================
router.put("/:id/attiva", autentica, soloReferenti, async (req, res) => {
  const { id } = req.params;

  try {
    const cercaCorso = await trovaCorso(id);
    if (cercaCorso.errore) {
      return res.status(cercaCorso.status).json({ errore: cercaCorso.errore });
    }

    const { rows } = await pool.query(
      "UPDATE corsi SET attivo = true WHERE corso_id = $1 RETURNING *",
      [cercaCorso.corso.corso_id],
    );
    return res.status(200).json({
      successo: "Corso attivato con successo.",
      corso: rows[0],
    });
  } catch (err) {
    throw err;
  }
});

// ===============================================================
// PUT: Disattiva corso
// ===============================================================
router.put("/:id/disattiva", autentica, soloReferenti, async (req, res) => {
  const { id } = req.params;

  try {
    const cercaCorso = await trovaCorso(id);
    if (cercaCorso.errore) {
      return res.status(cercaCorso.status).json({ errore: cercaCorso.errore });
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
});

// ===============================================================
// DELETE: Elimina un corso (solo se senza assegnazioni collegate)
// ===============================================================
router.delete("/:id", autentica, soloReferenti, async (req, res) => {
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

export default router;
