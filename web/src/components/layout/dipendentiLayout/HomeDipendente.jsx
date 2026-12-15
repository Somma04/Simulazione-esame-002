import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

function giorniAllaScadenza(dataIso) {
  const [anno, mese, giorno] = String(dataIso).slice(0, 10).split("-").map(Number);
  const scadenza = new Date(anno, mese - 1, giorno);
  const oggi = new Date();
  oggi.setHours(0, 0, 0, 0);
  return Math.round((scadenza - oggi) / (1000 * 60 * 60 * 24));
}

function etichettaGiorni(giorni) {
  if (giorni === 0) return "Scade oggi";
  if (giorni === 1) return "Scade domani";
  if (giorni > 1) return `Tra ${giorni} giorni`;
  return `Scaduto da ${Math.abs(giorni)} giorni`;
}

function HomeDipendente() {
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const caricaAssegnazioni = async () => {
      const datiToken = getDatiToken();
      if (!datiToken) return;

      try {
        const resp = await fetch(`${API_URL}/api/assegnazioni-corsi`, {
          headers: { Authorization: `Bearer ${datiToken.token}` },
        });
        const data = await resp.json();
        if (!resp.ok) {
          setErrore(data.errore || "Errore nel caricamento dei corsi.");
          return;
        }
        setAssegnazioni(data);
      } catch {
        setErrore("Impossibile contattare il server.");
      } finally {
        setCaricamento(false);
      }
    };

    caricaAssegnazioni();
  }, []);

  const totale = assegnazioni.length;
  const daCompletare = assegnazioni.filter(
    (a) => a.stato === "Assegnato",
  ).length;
  const completati = assegnazioni.filter(
    (a) => a.stato === "Completato",
  ).length;
  const scaduti = assegnazioni.filter((a) => a.stato === "Scaduto").length;

  const prossimeScadenze = assegnazioni
    .filter((a) => a.stato === "Assegnato")
    .sort(
      (a, b) =>
        new Date(String(a.data_scadenza).slice(0, 10)) -
        new Date(String(b.data_scadenza).slice(0, 10)),
    )
    .slice(0, 3);

  if (caricamento) {
    return (
      <div className="flex justify-center py-12">
        <CircularProgress />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-24 mt-10">
      {errore && <Alert severity="error">{errore}</Alert>}

      {/* Statistiche inline senza card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-black/10 dark:divide-white/10">
        {[
          {
            label: "Totale assegnazioni",
            valore: totale,
            colore: "text-[#121615] dark:text-[#F6F4F3]",
            rotta: "/miei-corsi",
            classeColonna: "lg:pr-6",
          },
          {
            label: "Da completare",
            valore: daCompletare,
            colore: "text-amber-600 dark:text-amber-400",
            rotta: "/scadenze",
            classeColonna: "lg:px-6",
          },
          {
            label: "Completate",
            valore: completati,
            colore: "text-[#23967F]",
            rotta: "/miei-corsi",
            classeColonna: "lg:px-6",
          },
          {
            label: "Scadute",
            valore: scaduti,
            colore: "text-red-600 dark:text-red-400",
            rotta: "/scadenze",
            classeColonna: "lg:pl-6",
          },
        ].map((stat) => (
          <div key={stat.label} className={stat.classeColonna}>
            <button
              type="button"
              onClick={() => navigate(stat.rotta)}
              className="group w-full text-left cursor-pointer rounded-xl p-2 -m-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <p className="text-xs uppercase tracking-widest text-[#121615]/55 dark:text-[#F6F4F3]/55 group-hover:text-[#121615]/85 dark:group-hover:text-[#F6F4F3]/85 transition-colors flex items-center justify-between">
                <span>{stat.label}</span>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[#23967F]">
                  →
                </span>
              </p>
              <p className={`text-4xl font-bold mt-2 ${stat.colore}`}>
                {stat.valore}
              </p>
            </button>
          </div>
        ))}
      </div>

      {/* Prime 3 assegnazioni aperte più vicine alla scadenza */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm uppercase tracking-widest text-[#121615]/70 dark:text-[#F6F4F3]/70 font-semibold">
            Prossime 3 assegnazioni in scadenza
          </h3>
          <Button
            size="small"
            onClick={() => navigate("/scadenze")}
            className="text-[#23967F] hover:bg-black/5 dark:hover:bg-white/5"
          >
            Vedi tutte →
          </Button>
        </div>

        {prossimeScadenze.length === 0 ? (
          <p className="text-sm text-[#121615]/55 dark:text-[#F6F4F3]/55 py-4 border-t border-black/10 dark:border-white/10">
            Nessun corso in scadenza al momento.
          </p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10 border-t border-black/10 dark:border-white/10">
            {prossimeScadenze.map((item) => {
              const giorni = giorniAllaScadenza(item.data_scadenza);
              const urgente = giorni <= 7;

              return (
                <li
                  key={item.assegnazione_id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-4"
                >
                  <div>
                    <p className="font-medium text-[#121615] dark:text-[#F6F4F3]">
                      {item.titolo}
                    </p>
                    <p className="text-xs text-[#121615]/55 dark:text-[#F6F4F3]/55 mt-0.5">
                      {item.categoria} • {item.durata_ore} ore
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-left sm:text-right">
                      <p className="text-sm text-[#121615] dark:text-[#F6F4F3]">
                        {new Date(item.data_scadenza).toLocaleDateString("it-IT")}
                      </p>
                      <p
                        className={`text-xs ${
                          urgente
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-[#121615]/55 dark:text-[#F6F4F3]/55"
                        }`}
                      >
                        {etichettaGiorni(giorni)}
                      </p>
                    </div>
                    <Chip label={item.stato} size="small" color="warning" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export default HomeDipendente;
