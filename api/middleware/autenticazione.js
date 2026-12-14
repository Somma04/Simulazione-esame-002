import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "1h";

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    "JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri). Vedi .env.example.",
  );
  process.exit(1);
}

// ===============================================================
// HASH E VERIFICA PASSWORD
// ===============================================================
export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function verificaPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

// ===============================================================
// CREAZIONE TOKEN
// ===============================================================
export function creaToken(utente) {
  return jwt.sign(
    { sub: String(utente.utente_id), ruolo: utente.ruolo },
    JWT_SECRET,
    { algorithm: "HS256", expiresIn: JWT_EXPIRES_IN },
  );
}

// ===============================================================
// AUTENTICAZIONE E RICHIESTA RUOLO
// ===============================================================
export function autentica(req, res, next) {
  const header = req.get("Authorization") ?? "";
  const [schema, token] = header.split(" ");

  if (schema !== "Bearer" || !token)
    return res.status(401).json({ errore: "Token mancante" });

  try {
    const verificaToken = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
    });

    req.utente = {
      id: Number(verificaToken.id ?? verificaToken.sub),
      ruolo: verificaToken.ruolo,
    };
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError")
      return res.status(401).json({ errore: "Token scaduto" });
    res.status(401).json({ errore: "Token non valido" });
  }
}

export function richiediRuolo(...ruoliAmmessi) {
  return (req, res, next) => {
    if (!req.utente) return res.status(401).json({ errore: "Token mancante" });
    if (!ruoliAmmessi.includes(req.utente.ruolo))
      return res.status(403).json({ errore: "Accesso non autorizzato" });

    next();
  };
}

export const soloReferenti = richiediRuolo("Referente");
export const soloDipendenti = richiediRuolo("Dipendente");
