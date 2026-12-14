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

function HomeReferente() {
  const [corsi, setCorsi] = useState([]);
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const caricaDati = async () => {
      const datiToken = getDatiToken();
      if (!datiToken) return;

      const headers = { Authorization: `Bearer ${datiToken.token}` };
      try {
        const [respCorsi, respAssegnazioni, respDipendenti] = await Promise.all(
          [
            fetch(`${API_URL}/api/corsi`, { headers }),
            fetch(`${API_URL}/api/assegnazioni-corsi`, { headers }),
            fetch(`${API_URL}/api/utenti/dipendenti`, { headers }),
          ],
        );

        if (respCorsi.ok) setCorsi(await respCorsi.json());
        if (respAssegnazioni.ok) setAssegnazioni(await respAssegnazioni.json());
        if (respDipendenti.ok) setDipendenti(await respDipendenti.json());
      } catch {
        setErrore("Impossibile contattare il server.");
      } finally {
        setCaricamento(false);
      }
    };

    caricaDati();
  }, []);

  const corsiAttivi = corsi.filter((c) => c.attivo).length;
  const completate = assegnazioni.filter(
    (a) => a.stato === "Completato",
  ).length;
  const scadute = assegnazioni.filter((a) => a.stato === "Scaduto").length;

  const daMonitorare = assegnazioni
    .filter((a) => a.stato === "Scaduto" || a.stato === "Assegnato")
    .slice(0, 4);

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

      {/* Card KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Corsi attivi",
            valore: `${corsiAttivi} / ${corsi.length}`,
            colore: "text-[#F6F4F3]",
          },
          {
            label: "Dipendenti",
            valore: dipendenti.length,
            colore: "text-[#F6F4F3]",
          },
          {
            label: "Completate",
            valore: `${completate} / ${assegnazioni.length}`,
            colore: "text-[#23967F]",
          },
          {
            label: "Scadute",
            valore: scadute,
            colore: "text-red-400",
          },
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

      {/* Assegnazioni da monitorare */}
      <Card className="bg-[#141918] border border-white/10 rounded-2xl">
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-[#F6F4F3]">
              Assegnazioni aperte o scadute
            </h3>
            <Button
              size="small"
              onClick={() => navigate("/assegnazioni")}
              className="text-[#23967F]"
            >
              Vedi tutte
            </Button>
          </div>

          {daMonitorare.length === 0 ? (
            <p className="text-sm text-[#F6F4F3]/60">
              Nessuna assegnazione aperta o scaduta al momento.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {daMonitorare.map((item) => (
                <div
                  key={item.assegnazione_id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5"
                >
                  <div>
                    <p className="font-medium text-[#F6F4F3]">{item.titolo}</p>
                    <p className="text-xs text-[#F6F4F3]/60">
                      {item.nome} {item.cognome} • {item.categoria} • Scadenza:{" "}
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

      {/* Azioni rapide */}
      <div className="flex flex-wrap gap-3">
        <Button
          variant="contained"
          onClick={() => navigate("/corsi")}
          className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl"
        >
          Gestisci corsi
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigate("/assegnazioni")}
          className="border-white/20 text-[#F6F4F3] rounded-xl"
        >
          Gestisci assegnazioni
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigate("/statistiche")}
          className="border-white/20 text-[#F6F4F3] rounded-xl"
        >
          Vedi statistiche
        </Button>
      </div>
    </div>
  );
}

export default HomeReferente;
