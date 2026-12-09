import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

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
