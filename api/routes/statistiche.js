import { Router } from "express";

import { pool } from "../middleware/db.js";
import { autentica, soloReferenti } from "../middleware/autenticazione.js";

const router = Router();

// ===============================================================
// GET: Statistiche Academy per mese e categoria (solo referenti)
// ===============================================================
router.get("/academy", autentica, soloReferenti, async (req, res) => {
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
});

export default router;
