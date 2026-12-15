import { Router } from "express";

import { pool } from "../middleware/db.js";
import {
  autentica,
  creaToken,
  hashPassword,
  soloReferenti,
  verificaPassword,
} from "../middleware/autenticazione.js";

const router = Router();

// ===============================================================
// POST: Registrazione di un utente
// ===============================================================
router.post("/register", async (req, res) => {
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
router.post("/login", async (req, res) => {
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

    const token = creaToken(utente);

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
// GET: Elenco dipendenti (solo per referenti)
// ===============================================================
router.get("/dipendenti", autentica, soloReferenti, async (req, res) => {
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
});

// ===============================================================
// PUT: Modifica utente
// ===============================================================
router.put("/me", autentica, async (req, res) => {
  const { nome, cognome, email, password } = req.body ?? {};
  const idUtente = req.utente.id;
  if (
    typeof nome !== "string" ||
    typeof cognome !== "string" ||
    typeof email !== "string"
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
  }

  const cambiaPassword = password !== undefined && password !== "";
  if (cambiaPassword) {
    if (typeof password !== "string" || password.length < 8) {
      return res
        .status(400)
        .json({ errore: "La password deve avere almeno 8 caratteri." });
    }
  }

  try {
    let query;
    let parametri;

    if (cambiaPassword) {
      const nuovaPasswordHash = await hashPassword(password);
      query =
        "UPDATE utenti SET nome = $1, cognome = $2, email = $3, password_hash = $4 WHERE utente_id = $5 RETURNING utente_id AS id, nome, cognome, email, ruolo";
      parametri = [
        nomePulito,
        cognomePulito,
        emailPulita,
        nuovaPasswordHash,
        idUtente,
      ];
    } else {
      query =
        "UPDATE utenti SET nome = $1, cognome = $2, email = $3 WHERE utente_id = $4 RETURNING utente_id AS id, nome, cognome, email, ruolo";
      parametri = [nomePulito, cognomePulito, emailPulita, idUtente];
    }

    const { rows } = await pool.query(query, parametri);
    if (!rows[0]) {
      return res.status(404).json({ errore: "Utente non trovato." });
    }

    res.status(200).json({
      successo: "Profilo aggiornato con successo.",
      utente: rows[0],
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ errore: "Email già registrata!" });
    }
    throw err;
  }
});

export default router;
