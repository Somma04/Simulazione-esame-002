import "dotenv/config";
import express from "express";
import cors from "cors";

import rotteUtenti from "./routes/utenti.js";
import rotteCorsi from "./routes/corsi.js";
import rotteAssegnazioni from "./routes/assegnazioni.js";
import rotteCategorie from "./routes/categorie.js";
import rotteStatistiche from "./routes/statistiche.js";

const app = express();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Playground API su http://localhost:${PORT}`);
});

// Cors per far accettare al back le richieste che arrivano dal front
app.use(
  cors({
    origin:
      "http://localhost:5173" ?? "https://api-simulazione002.onrender.com",
  }),
);

app.use(express.json());

app.use("/api/utenti", rotteUtenti);
app.use("/api/corsi", rotteCorsi);
app.use("/api/assegnazioni-corsi", rotteAssegnazioni);
app.use("/api/categorie", rotteCategorie);
app.use("/api/statistiche", rotteStatistiche);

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
