import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";

import { useEffect, useState } from "react";

import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

const coloreStato = {
  Assegnato: "warning",
  Completato: "success",
  Scaduto: "error",
  Annullato: "default",
};

function DettaglioAssegnazione({ assegnazioneId, onClose, onCompletata }) {
  const [dettaglio, setDettaglio] = useState(null);
  const [caricamento, setCaricamento] = useState(false);
  const [errore, setErrore] = useState("");
  const [inInvio, setInInvio] = useState(false);

  useEffect(() => {
    if (!assegnazioneId) {
      setDettaglio(null);
      setErrore("");
      return;
    }

    const caricaDettaglio = async () => {
      const datiToken = getDatiToken();
      if (!datiToken) return;

      setCaricamento(true);
      setErrore("");
      try {
        const resp = await fetch(
          `${API_URL}/api/assegnazioni-corsi/${assegnazioneId}`,
          {
            headers: { Authorization: `Bearer ${datiToken.token}` },
          },
        );
        const data = await resp.json();
        if (!resp.ok) {
          setErrore(data.errore || "Errore nel caricamento del dettaglio.");
          return;
        }
        setDettaglio(data);
      } catch {
        setErrore("Impossibile contattare il server.");
      } finally {
        setCaricamento(false);
      }
    };

    caricaDettaglio();
  }, [assegnazioneId]);

  const handleCompleta = async () => {
    const datiToken = getDatiToken();
    if (!datiToken || !assegnazioneId) return;

    setInInvio(true);
    setErrore("");
    try {
      const resp = await fetch(
        `${API_URL}/api/assegnazioni-corsi/${assegnazioneId}/completa`,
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
      if (onCompletata) onCompletata();
      onClose();
    } catch {
      setErrore("Impossibile contattare il server.");
    } finally {
      setInInvio(false);
    }
  };

  return (
    <Dialog
      open={Boolean(assegnazioneId)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          className:
            "bg-white dark:bg-[#1B201E] text-[#121615] dark:text-[#F6F4F3] border border-black/10 dark:border-white/10 rounded-2xl",
        },
      }}
    >
      <DialogTitle className="flex items-center justify-between gap-2">
        <span className="font-serif font-bold">
          {dettaglio?.titolo || "Dettaglio corso"}
        </span>
        {dettaglio && (
          <Chip
            label={dettaglio.stato}
            size="small"
            color={coloreStato[dettaglio.stato] || "default"}
          />
        )}
      </DialogTitle>

      <Divider />

      <DialogContent className="flex flex-col gap-3 mt-2">
        {caricamento && (
          <div className="flex justify-center py-6">
            <CircularProgress />
          </div>
        )}
        {errore && <Alert severity="error">{errore}</Alert>}

        {!caricamento && dettaglio && (
          <>
            <p className="text-sm text-[#121615]/85 dark:text-[#F6F4F3]/85">
              {dettaglio.descrizione}
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm bg-black/[0.03] dark:bg-white/5 p-4 rounded-xl border border-black/10 dark:border-white/5">
              <div>
                <p className="text-xs text-[#121615]/50 dark:text-[#F6F4F3]/50">
                  Categoria
                </p>
                <p className="font-medium">{dettaglio.categoria}</p>
              </div>
              <div>
                <p className="text-xs text-[#121615]/50 dark:text-[#F6F4F3]/50">
                  Durata prevista
                </p>
                <p className="font-medium">{dettaglio.durata_ore} ore</p>
              </div>
              <div>
                <p className="text-xs text-[#121615]/50 dark:text-[#F6F4F3]/50">
                  Data assegnazione
                </p>
                <p className="font-medium">
                  {new Date(dettaglio.data_assegnazione).toLocaleDateString(
                    "it-IT",
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#121615]/50 dark:text-[#F6F4F3]/50">
                  Data scadenza
                </p>
                <p className="font-medium">
                  {new Date(dettaglio.data_scadenza).toLocaleDateString(
                    "it-IT",
                  )}
                </p>
              </div>
              {dettaglio.data_completamento && (
                <div className="col-span-2">
                  <p className="text-xs text-[#121615]/50 dark:text-[#F6F4F3]/50">
                    Completato il
                  </p>
                  <p className="font-medium text-[#23967F]">
                    {new Date(dettaglio.data_completamento).toLocaleDateString(
                      "it-IT",
                    )}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>

      <DialogActions className="px-6 pb-4">
        <Button
          onClick={onClose}
          className="text-[#121615]/80 dark:text-[#F6F4F3]/80"
        >
          Chiudi
        </Button>
        {dettaglio &&
          (dettaglio.stato === "Assegnato" ||
            dettaglio.stato === "Scaduto") && (
            <Button
              variant="contained"
              disabled={inInvio}
              onClick={handleCompleta}
              className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl"
            >
              {inInvio ? "Salvataggio..." : "Segna come completato"}
            </Button>
          )}
      </DialogActions>
    </Dialog>
  );
}

export default DettaglioAssegnazione;
