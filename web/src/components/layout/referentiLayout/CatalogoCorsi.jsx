import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

const STATO_INIZIALE_MODULO = {
  titolo: "",
  descrizione: "",
  categoria_id: "",
  durata_ore: "",
  obbligatorio: false,
  attivo: true,
};

function CatalogoCorsi() {
  const [elencoCorsi, setElencoCorsi] = useState([]);
  const [elencoCategorie, setElencoCategorie] = useState([]);
  const [filtroCat, setFiltroCat] = useState("");
  const [filtroStatoAttivo, setFiltroStatoAttivo] = useState("");

  const [inCaricamento, setInCaricamento] = useState(true);
  const [msgErrore, setMsgErrore] = useState("");
  const [msgConferma, setMsgConferma] = useState("");

  const [finestraAperta, setFinestraAperta] = useState(false);
  const [idInModifica, setIdInModifica] = useState(null);
  const [moduloCorso, setModuloCorso] = useState(STATO_INIZIALE_MODULO);
  const [erroreModulo, setErroreModulo] = useState("");
  const [salvataggioInCorso, setSalvataggioInCorso] = useState(false);

  const [corsoDaEliminare, setCorsoDaEliminare] = useState(null);
  const [eliminazioneInCorso, setEliminazioneInCorso] = useState(false);

  const authInfo = getDatiToken();

  const recuperaCategorie = async () => {
    if (!authInfo) return;
    try {
      const r = await fetch(`${API_URL}/api/categorie`, {
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      if (r.ok) setElencoCategorie(await r.json());
    } catch {
      // gestito nel caricamento corsi
    }
  };

  const recuperaCatalogo = async () => {
    if (!authInfo) return;
    setInCaricamento(true);
    setMsgErrore("");
    try {
      const qs = new URLSearchParams();
      if (filtroCat) qs.append("categoria", filtroCat);
      if (filtroStatoAttivo !== "") qs.append("attivo", filtroStatoAttivo);
      const suffisso = qs.toString() ? `?${qs.toString()}` : "";

      const r = await fetch(`${API_URL}/api/corsi${suffisso}`, {
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      const payload = await r.json();
      if (!r.ok) {
        setMsgErrore(payload.errore || "Caricamento catalogo non riuscito.");
        return;
      }
      setElencoCorsi(payload);
    } catch {
      setMsgErrore("Connessione al backend non disponibile.");
    } finally {
      setInCaricamento(false);
    }
  };

  useEffect(() => {
    recuperaCategorie();
  }, []);

  useEffect(() => {
    recuperaCatalogo();
  }, [filtroCat, filtroStatoAttivo]);

  const apriNuovoCorso = () => {
    setIdInModifica(null);
    setModuloCorso(STATO_INIZIALE_MODULO);
    setErroreModulo("");
    setFinestraAperta(true);
  };

  const apriModificaCorso = (voce) => {
    setIdInModifica(voce.corso_id);
    setModuloCorso({
      titolo: voce.titolo,
      descrizione: voce.descrizione,
      categoria_id: voce.categoria_id,
      durata_ore: String(voce.durata_ore),
      obbligatorio: Boolean(voce.obbligatorio),
      attivo: Boolean(voce.attivo),
    });
    setErroreModulo("");
    setFinestraAperta(true);
  };

  const salvaCorso = async (e) => {
    e.preventDefault();
    setErroreModulo("");
    setMsgConferma("");

    const titolo = moduloCorso.titolo.trim();
    const descrizione = moduloCorso.descrizione.trim();
    const categoriaId = Number(moduloCorso.categoria_id);
    const durataOre = Number(moduloCorso.durata_ore);

    if (!titolo || !descrizione || !categoriaId || !durataOre) {
      setErroreModulo("Compila tutti i campi richiesti.");
      return;
    }
    if (durataOre <= 0 || !Number.isInteger(durataOre)) {
      setErroreModulo(
        "La durata in ore deve essere un numero intero positivo.",
      );
      return;
    }

    setSalvataggioInCorso(true);
    try {
      const url = idInModifica
        ? `${API_URL}/api/corsi/${idInModifica}`
        : `${API_URL}/api/corsi`;
      const metodo = idInModifica ? "PUT" : "POST";

      const r = await fetch(url, {
        method: metodo,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authInfo.token}`,
        },
        body: JSON.stringify({
          titolo,
          descrizione,
          categoria_id: categoriaId,
          durata_ore: durataOre,
          obbligatorio: moduloCorso.obbligatorio,
          ...(idInModifica ? { attivo: moduloCorso.attivo } : {}),
        }),
      });
      const payload = await r.json();
      if (!r.ok) {
        setErroreModulo(payload.errore || "Salvataggio non riuscito.");
        return;
      }
      setFinestraAperta(false);
      setMsgConferma(payload.successo || "Catalogo aggiornato.");
      recuperaCatalogo();
    } catch {
      setErroreModulo("Connessione al backend non disponibile.");
    } finally {
      setSalvataggioInCorso(false);
    }
  };

  const disattivaVoce = async (corsoId) => {
    setMsgErrore("");
    setMsgConferma("");
    try {
      const r = await fetch(`${API_URL}/api/corsi/${corsoId}/disattiva`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      const payload = await r.json();
      if (!r.ok) {
        setMsgErrore(payload.errore || "Disattivazione fallita.");
        return;
      }
      setMsgConferma(payload.successo || "Corso disattivato.");
      recuperaCatalogo();
    } catch {
      setMsgErrore("Connessione al backend non disponibile.");
    }
  };

  const attivaVoce = async (corsoId) => {
    setMsgErrore("");
    setMsgConferma("");
    try {
      const r = await fetch(`${API_URL}/api/corsi/${corsoId}/attiva`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      const payload = await r.json();
      if (!r.ok) {
        setMsgErrore(payload.errore || "Attivazione fallita.");
        return;
      }
      setMsgConferma(payload.successo || "Corso attivato.");
      recuperaCatalogo();
    } catch {
      setMsgErrore("Connessione al backend non disponibile.");
    }
  };

  const eliminaVoce = async (corsoId) => {
    setMsgErrore("");
    setMsgConferma("");
    setEliminazioneInCorso(true);
    try {
      const r = await fetch(`${API_URL}/api/corsi/${corsoId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      if (r.status === 204) {
        setCorsoDaEliminare(null);
        setMsgConferma("Corso rimosso dal catalogo.");
        recuperaCatalogo();
        return;
      }
      const payload = await r.json();
      setCorsoDaEliminare(null);
      setMsgErrore(payload.errore || "Impossibile eliminare il corso.");
    } catch {
      setCorsoDaEliminare(null);
      setMsgErrore("Connessione al backend non disponibile.");
    } finally {
      setEliminazioneInCorso(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
          CATALOGO CORSI
        </h2>
        <Button
          variant="contained"
          onClick={apriNuovoCorso}
          className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl font-semibold"
        >
          + Nuovo corso
        </Button>
      </div>
      <Divider />

      {msgErrore && <Alert severity="error">{msgErrore}</Alert>}
      {msgConferma && <Alert severity="success">{msgConferma}</Alert>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormControl size="small" fullWidth>
          <InputLabel>Filtra per categoria</InputLabel>
          <Select
            value={filtroCat}
            label="Filtra per categoria"
            onChange={(e) => setFiltroCat(e.target.value)}
          >
            <MenuItem value="">Tutte le categorie</MenuItem>
            {elencoCategorie.map((c) => (
              <MenuItem key={c.categoria_id} value={c.categoria_id}>
                {c.descrizione}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Stato corso</InputLabel>
          <Select
            value={filtroStatoAttivo}
            label="Stato corso"
            onChange={(e) => setFiltroStatoAttivo(e.target.value)}
          >
            <MenuItem value="">Tutti</MenuItem>
            <MenuItem value="true">Solo attivi</MenuItem>
            <MenuItem value="false">Solo non attivi</MenuItem>
          </Select>
        </FormControl>
      </div>

      {inCaricamento ? (
        <div className="flex justify-center py-12">
          <CircularProgress />
        </div>
      ) : elencoCorsi.length === 0 ? (
        <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60 py-6">
          Nessun corso presente per i criteri selezionati.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#141918]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 dark:border-white/10 text-xs uppercase text-[#121615]/60 dark:text-[#F6F4F3]/60">
              <tr>
                <th className="px-4 py-3">Titolo e descrizione</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Durata</th>
                <th className="px-4 py-3">Obbligatorio</th>
                <th className="px-4 py-3">Stato</th>
                <th className="px-4 py-3 text-right">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5">
              {elencoCorsi.map((voce) => (
                <tr
                  key={voce.corso_id}
                  className="hover:bg-black/[0.03] dark:hover:bg-white/5"
                >
                  <td className="px-4 py-3 max-w-xs">
                    <p className="font-semibold text-[#121615] dark:text-[#F6F4F3]">
                      {voce.titolo}
                    </p>
                    <p className="text-xs text-[#121615]/60 dark:text-[#F6F4F3]/60 mt-0.5">
                      {voce.descrizione}
                    </p>
                  </td>
                  <td className="px-4 py-3">{voce.categoria}</td>
                  <td className="px-4 py-3">{voce.durata_ore} ore</td>
                  <td className="px-4 py-3">
                    {voce.obbligatorio ? "Sì" : "No"}
                  </td>
                  <td className="px-4 py-3">
                    <Chip
                      size="small"
                      label={voce.attivo ? "Attivo" : "Non attivo"}
                      color={voce.attivo ? "success" : "default"}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => apriModificaCorso(voce)}
                      >
                        Modifica
                      </Button>
                      {voce.attivo ? (
                        <Button
                          size="small"
                          color="warning"
                          variant="outlined"
                          onClick={() => disattivaVoce(voce.corso_id)}
                        >
                          Disattiva
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          color="success"
                          variant="outlined"
                          onClick={() => attivaVoce(voce.corso_id)}
                        >
                          Attiva
                        </Button>
                      )}
                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => setCorsoDaEliminare(voce)}
                      >
                        Elimina
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={finestraAperta}
        onClose={() => setFinestraAperta(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            className:
              "bg-white dark:bg-[#1B201E] text-[#121615] dark:text-[#F6F4F3] border border-black/10 dark:border-white/10 rounded-2xl",
          },
        }}
      >
        <form onSubmit={salvaCorso}>
          <DialogTitle className="font-serif font-bold">
            {idInModifica ? "Modifica corso" : "Nuovo corso Academy"}
          </DialogTitle>
          <Divider />
          <DialogContent className="flex flex-col gap-4 mt-2">
            {erroreModulo && <Alert severity="error">{erroreModulo}</Alert>}

            <TextField
              fullWidth
              label="Titolo del corso"
              value={moduloCorso.titolo}
              onChange={(e) =>
                setModuloCorso((p) => ({ ...p, titolo: e.target.value }))
              }
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Descrizione"
              value={moduloCorso.descrizione}
              onChange={(e) =>
                setModuloCorso((p) => ({ ...p, descrizione: e.target.value }))
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormControl fullWidth>
                <InputLabel>Categoria</InputLabel>
                <Select
                  value={moduloCorso.categoria_id}
                  label="Categoria"
                  onChange={(e) =>
                    setModuloCorso((p) => ({
                      ...p,
                      categoria_id: e.target.value,
                    }))
                  }
                >
                  {elencoCategorie.map((c) => (
                    <MenuItem key={c.categoria_id} value={c.categoria_id}>
                      {c.descrizione}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                type="number"
                label="Durata prevista (ore)"
                value={moduloCorso.durata_ore}
                onChange={(e) =>
                  setModuloCorso((p) => ({ ...p, durata_ore: e.target.value }))
                }
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <FormControlLabel
                control={
                  <Checkbox
                    checked={moduloCorso.obbligatorio}
                    onChange={(e) =>
                      setModuloCorso((p) => ({
                        ...p,
                        obbligatorio: e.target.checked,
                      }))
                    }
                  />
                }
                label="Corso obbligatorio"
              />
            </div>
          </DialogContent>

          <DialogActions className="px-6 pb-4">
            <Button
              type="button"
              onClick={() => setFinestraAperta(false)}
              className="text-[#121615]/80 dark:text-[#F6F4F3]/80"
            >
              Annulla
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={salvataggioInCorso}
              className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl"
            >
              {salvataggioInCorso ? "Salvataggio..." : "Salva"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(corsoDaEliminare)}
        onClose={() => {
          if (!eliminazioneInCorso) setCorsoDaEliminare(null);
        }}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            className:
              "bg-white dark:bg-[#1B201E] text-[#121615] dark:text-[#F6F4F3] border border-black/10 dark:border-white/10 rounded-2xl",
          },
        }}
      >
        <DialogTitle className="flex items-center gap-3 font-serif font-bold">
          <span className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/25 text-red-400 flex items-center justify-center shrink-0">
            <WarningAmberOutlinedIcon fontSize="small" />
          </span>
          <span>Elimina corso</span>
        </DialogTitle>
        <Divider />
        <DialogContent className="flex flex-col gap-2 pt-4">
          <p className="text-sm text-[#121615] dark:text-[#F6F4F3]">
            Sei sicuro di voler eliminare il corso{" "}
            <span className="font-semibold text-[#121615] dark:text-white">
              &ldquo;{corsoDaEliminare?.titolo}&rdquo;
            </span>
            ?
          </p>
          <p className="text-xs text-[#121615]/60 dark:text-[#F6F4F3]/60">
            L&apos;operazione è definitiva ed è consentita solo se il corso non
            ha assegnazioni collegate.
          </p>
        </DialogContent>
        <DialogActions className="px-6 pb-4 gap-2">
          <Button
            type="button"
            disabled={eliminazioneInCorso}
            onClick={() => setCorsoDaEliminare(null)}
            className="text-[#121615]/80 dark:text-[#F6F4F3]/80 rounded-xl"
          >
            Annulla
          </Button>
          <Button
            type="button"
            color="error"
            variant="contained"
            disabled={eliminazioneInCorso}
            onClick={() => eliminaVoce(corsoDaEliminare.corso_id)}
            className="rounded-xl font-semibold"
          >
            {eliminazioneInCorso ? "Eliminazione..." : "Elimina"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default CatalogoCorsi;
