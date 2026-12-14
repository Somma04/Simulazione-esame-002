import { Router } from "express";

import { pool } from "../middleware/db.js";
import { autentica } from "../middleware/autenticazione.js";

const router = Router();

// ===============================================================
// GET: Elenco categorie disponibili
// ===============================================================
router.get("/", autentica, async (req, res) => {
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

export default router;
