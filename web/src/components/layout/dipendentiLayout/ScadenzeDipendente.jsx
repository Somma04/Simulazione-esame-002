import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";

import { useEffect, useState } from "react";

import { getDatiToken } from "../../../utils/token";
import DettaglioAssegnazione from "./DettaglioAssegnazione";
import { API_URL } from "../../../utils/api";

function ScadenzeDipendente() {
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [successo, setSuccesso] = useState("");
  const [dettaglioId, setDettaglioId] = useState(null);

  const datiToken = getDatiToken();

  const caricaScadenze = async () => {
    setCaricamento(true);
    setErrore("");
    try {
      const resp = await fetch(`${API_URL}/api/assegnazioni-corsi`, {
        headers: { Authorization: `Bearer ${datiToken.token}` },
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrore(data.errore || "Errore nel caricamento delle scadenze.");
        return;
      }
      setAssegnazioni(data);
    } catch {
      setErrore("Impossibile contattare il server.");
    } finally {
      setCaricamento(false);
    }
  };

  useEffect(() => {
    caricaScadenze();
  }, []);

  const handleCompleta = async (id) => {
    setErrore("");
    setSuccesso("");
    try {
      const resp = await fetch(
        `${API_URL}/api/assegnazioni-corsi/${id}/completa`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${datiToken.token}` },
        },
      );
      const data = await resp.json();
      if (!resp.ok) {
        setErrore(data.errore || "Impossibile completare il corso.");
        return;
      }
      setSuccesso(data.successo || "Corso segnato come completato.");
      caricaScadenze();
    } catch {
      setErrore("Impossibile contattare il server.");
    }
  };

  const scaduti = assegnazioni.filter((a) => a.stato === "Scaduto");
  const inCorso = assegnazioni.filter((a) => a.stato === "Assegnato");

  const renderCard = (a, isScaduto) => (
    <Card
      key={a.assegnazione_id}
      className={`bg-white dark:bg-[#141918] rounded-2xl border ${
        isScaduto
          ? "border-red-500/40"
          : "border-black/10 dark:border-white/10"
      }`}
    >
      <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-[#121615] dark:text-[#F6F4F3]">
              {a.titolo}
            </h4>
            <Chip
              label={a.stato}
              size="small"
              color={isScaduto ? "error" : "warning"}
            />
          </div>
          <p className="text-xs text-[#121615]/60 dark:text-[#F6F4F3]/60 mt-1">
            {a.categoria} • {a.durata_ore} ore • Scadenza:{" "}
            <span
              className={
                isScaduto ? "text-red-600 dark:text-red-400 font-medium" : ""
              }
            >
              {new Date(a.data_scadenza).toLocaleDateString("it-IT")}
            </span>
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            size="small"
            variant="outlined"
            onClick={() => setDettaglioId(a.assegnazione_id)}
          >
            Dettaglio
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={() => handleCompleta(a.assegnazione_id)}
            className="bg-[#23967F] hover:bg-[#1c7c69]"
          >
            Completa
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-3xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
        LE MIE SCADENZE
      </h2>
      <Divider />

      {errore && <Alert severity="error">{errore}</Alert>}
      {successo && <Alert severity="success">{successo}</Alert>}

      {caricamento ? (
        <div className="flex justify-center py-12">
          <CircularProgress />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-red-600 dark:text-red-400">
              Scaduti ({scaduti.length})
            </h3>
            {scaduti.length === 0 ? (
              <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60">
                Nessun corso scaduto.
              </p>
            ) : (
              scaduti.map((a) => renderCard(a, true))
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-amber-600 dark:text-amber-400">
              Da completare ({inCorso.length})
            </h3>
            {inCorso.length === 0 ? (
              <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60">
                Nessun corso in scadenza.
              </p>
            ) : (
              inCorso.map((a) => renderCard(a, false))
            )}
          </div>
        </>
      )}

      <DettaglioAssegnazione
        assegnazioneId={dettaglioId}
        onClose={() => setDettaglioId(null)}
        onCompletata={caricaScadenze}
      />
    </div>
  );
}

export default ScadenzeDipendente;
