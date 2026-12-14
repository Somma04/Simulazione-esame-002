import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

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
    .filter((a) => a.stato === "Assegnato" || a.stato === "Scaduto")
    .slice(0, 3);

  if (caricamento) {
    return (
      <div className="flex justify-center py-12">
        <CircularProgress />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 mt-5">
      {errore && <Alert severity="error">{errore}</Alert>}

      {/* 1. Card KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Totale assegnati",
            valore: totale,
            colore: "text-[#F6F4F3]",
          },
          {
            label: "Da completare",
            valore: daCompletare,
            colore: "text-amber-400",
          },
          { label: "Completati", valore: completati, colore: "text-[#23967F]" },
          { label: "Scaduti", valore: scaduti, colore: "text-red-400" },
        ].map((kpi) => (
          <Card
            key={kpi.label}
            className="bg-[#141918] border border-white/10 rounded-2xl"
          >
            <CardContent>
              <p className="text-xs uppercase tracking-wider text-[#F6F4F3]/60">
                {kpi.label}
              </p>
              <p className={`text-3xl font-bold mt-2 ${kpi.colore}`}>
                {kpi.valore}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 2. Prossime scadenze */}
      <Card className="bg-[#141918] border border-white/10 rounded-2xl">
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[#F6F4F3]">
              Prossime scadenze
            </h3>
            <Button
              size="small"
              onClick={() => navigate("/scadenze")}
              className="text-[#23967F]"
            >
              Vedi tutte
            </Button>
          </div>

          {prossimeScadenze.length === 0 ? (
            <p className="text-sm text-[#F6F4F3]/60">
              Nessun corso in scadenza al momento.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {prossimeScadenze.map((item) => (
                <div
                  key={item.assegnazione_id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5"
                >
                  <div>
                    <p className="font-medium text-[#F6F4F3]">{item.titolo}</p>
                    <p className="text-xs text-[#F6F4F3]/60">
                      {item.categoria} • Scadenza:{" "}
                      {new Date(item.data_scadenza).toLocaleDateString("it-IT")}
                    </p>
                  </div>
                  <Chip
                    label={item.stato}
                    size="small"
                    color={item.stato === "Scaduto" ? "error" : "warning"}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Azioni rapide */}
      <div className="flex gap-3">
        <Button
          variant="contained"
          onClick={() => navigate("/miei-corsi")}
          className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl"
        >
          Vai ai miei corsi
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigate("/scadenze")}
          className="border-white/20 text-[#F6F4F3] rounded-xl"
        >
          Controlla scadenze
        </Button>
      </div>
    </div>
  );
}

export default HomeDipendente;
