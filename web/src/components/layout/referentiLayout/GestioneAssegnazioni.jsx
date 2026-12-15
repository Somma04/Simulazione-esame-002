import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";

import { useEffect, useState } from "react";

import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

const BADGE_STATO = {
  Assegnato: "warning",
  Completato: "success",
  Scaduto: "error",
  Annullato: "default",
};

function GestioneAssegnazioni() {
  const [listaAssegnazioni, setListaAssegnazioni] = useState([]);
  const [listaDipendenti, setListaDipendenti] = useState([]);
  const [listaCorsi, setListaCorsi] = useState([]);
  const [listaCategorie, setListaCategorie] = useState([]);

  const [fDipendente, setFDipendente] = useState("");
  const [fCorso, setFCorso] = useState("");
  const [fCategoria, setFCategoria] = useState("");
  const [fStato, setFStato] = useState("");

  const [caricamento, setCaricamento] = useState(true);
  const [avvisoErrore, setAvvisoErrore] = useState("");
  const [avvisoOk, setAvvisoOk] = useState("");

  // Dialog nuova assegnazione
  const [dialogNuova, setDialogNuova] = useState(false);
  const [nuovaDati, setNuovaDati] = useState({
    dipendente_id: "",
    corso_id: "",
    data_scadenza: "",
  });
  const [errDialogNuova, setErrDialogNuova] = useState("");

  // Dialog modifica assegnazione
  const [voceInModifica, setVoceInModifica] = useState(null);
  const [modDati, setModDati] = useState({ data_scadenza: "", stato: "" });
  const [errDialogMod, setErrDialogMod] = useState("");
  const [invioInCorso, setInvioInCorso] = useState(false);

  const authInfo = getDatiToken();

  const caricaAnagrafiche = async () => {
    if (!authInfo) return;
    const headers = { Authorization: `Bearer ${authInfo.token}` };
    try {
      const [rDip, rCor, rCat] = await Promise.all([
        fetch(`${API_URL}/api/utenti/dipendenti`, { headers }),
        fetch(`${API_URL}/api/corsi`, { headers }),
        fetch(`${API_URL}/api/categorie`, { headers }),
      ]);
      if (rDip.ok) setListaDipendenti(await rDip.json());
      if (rCor.ok) setListaCorsi(await rCor.json());
      if (rCat.ok) setListaCategorie(await rCat.json());
    } catch {
      // gestito nel caricamento principale
    }
  };

  const caricaAssegnazioni = async () => {
    if (!authInfo) return;
    setCaricamento(true);
    setAvvisoErrore("");
    try {
      const qs = new URLSearchParams();
      if (fDipendente) qs.append("dipendente", fDipendente);
      if (fCorso) qs.append("corso", fCorso);
      if (fCategoria) qs.append("categoria", fCategoria);
      if (fStato) qs.append("stato", fStato);
      const query = qs.toString() ? `?${qs.toString()}` : "";

      const r = await fetch(`${API_URL}/api/assegnazioni-corsi${query}`, {
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      const payload = await r.json();
      if (!r.ok) {
        setAvvisoErrore(
          payload.errore || "Errore nel caricamento assegnazioni.",
        );
        return;
      }
      setListaAssegnazioni(payload);
    } catch {
      setAvvisoErrore("Connessione al backend non disponibile.");
    } finally {
      setCaricamento(false);
    }
  };

  useEffect(() => {
    caricaAnagrafiche();
  }, []);

  useEffect(() => {
    caricaAssegnazioni();
  }, [fDipendente, fCorso, fCategoria, fStato]);

  const corsiSoloAttivi = listaCorsi.filter((c) => c.attivo);

  const creaAssegnazione = async (e) => {
    e.preventDefault();
    setErrDialogNuova("");
    setAvvisoOk("");

    if (
      !nuovaDati.dipendente_id ||
      !nuovaDati.corso_id ||
      !nuovaDati.data_scadenza
    ) {
      setErrDialogNuova(
        "Seleziona dipendente, corso attivo e data di scadenza.",
      );
      return;
    }

    setInvioInCorso(true);
    try {
      const r = await fetch(`${API_URL}/api/assegnazioni-corsi`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authInfo.token}`,
        },
        body: JSON.stringify({
          dipendente_id: Number(nuovaDati.dipendente_id),
          corso_id: Number(nuovaDati.corso_id),
          data_scadenza: nuovaDati.data_scadenza,
        }),
      });
      const payload = await r.json();
      if (!r.ok) {
        setErrDialogNuova(payload.errore || "Assegnazione non riuscita.");
        return;
      }
      setDialogNuova(false);
      setNuovaDati({ dipendente_id: "", corso_id: "", data_scadenza: "" });
      setAvvisoOk(payload.successo || "Corso assegnato con successo.");
      caricaAssegnazioni();
    } catch {
      setErrDialogNuova("Connessione al backend non disponibile.");
    } finally {
      setInvioInCorso(false);
    }
  };

  const apriModifica = (riga) => {
    const scadenzaIso = String(riga.data_scadenza).slice(0, 10);
    setVoceInModifica(riga);
    setModDati({ data_scadenza: scadenzaIso, stato: riga.stato });
    setErrDialogMod("");
  };

  const salvaModifica = async (e) => {
    e.preventDefault();
    if (!voceInModifica) return;
    setErrDialogMod("");
    setAvvisoOk("");

    if (!modDati.data_scadenza || !modDati.stato) {
      setErrDialogMod("Data di scadenza e stato sono obbligatori.");
      return;
    }

    setInvioInCorso(true);
    try {
      const r = await fetch(
        `${API_URL}/api/assegnazioni-corsi/${voceInModifica.assegnazione_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authInfo.token}`,
          },
          body: JSON.stringify(modDati),
        },
      );
      const payload = await r.json();
      if (!r.ok) {
        setErrDialogMod(payload.errore || "Modifica non riuscita.");
        return;
      }
      setVoceInModifica(null);
      setAvvisoOk(payload.successo || "Assegnazione aggiornata.");
      caricaAssegnazioni();
    } catch {
      setErrDialogMod("Connessione al backend non disponibile.");
    } finally {
      setInvioInCorso(false);
    }
  };

  const annullaRiga = async (id) => {
    setAvvisoErrore("");
    setAvvisoOk("");
    try {
      const r = await fetch(`${API_URL}/api/assegnazioni-corsi/${id}/annulla`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      const payload = await r.json();
      if (!r.ok) {
        setAvvisoErrore(payload.errore || "Annullamento non riuscito.");
        return;
      }
      setAvvisoOk(payload.successo || "Assegnazione annullata.");
      caricaAssegnazioni();
    } catch {
      setAvvisoErrore("Connessione al backend non disponibile.");
    }
  };

  const eliminaRiga = async (id) => {
    setAvvisoErrore("");
    setAvvisoOk("");
    try {
      const r = await fetch(`${API_URL}/api/assegnazioni-corsi/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authInfo.token}` },
      });
      if (r.status === 204) {
        setAvvisoOk("Assegnazione eliminata.");
        caricaAssegnazioni();
        return;
      }
      const payload = await r.json();
      setAvvisoErrore(payload.errore || "Eliminazione non riuscita.");
    } catch {
      setAvvisoErrore("Connessione al backend non disponibile.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
          GESTIONE ASSEGNAZIONI
        </h2>
        <Button
          variant="contained"
          onClick={() => {
            setErrDialogNuova("");
            setDialogNuova(true);
          }}
          className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl font-semibold"
        >
          + Assegna corso
        </Button>
      </div>
      <Divider />

      {avvisoErrore && <Alert severity="error">{avvisoErrore}</Alert>}
      {avvisoOk && <Alert severity="success">{avvisoOk}</Alert>}

      {/* Barra filtri: dipendente, corso, categoria, stato */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <FormControl size="small" fullWidth>
          <InputLabel>Dipendente</InputLabel>
          <Select
            value={fDipendente}
            label="Dipendente"
            onChange={(e) => setFDipendente(e.target.value)}
          >
            <MenuItem value="">Tutti i dipendenti</MenuItem>
            {listaDipendenti.map((d) => (
              <MenuItem key={d.utente_id} value={d.utente_id}>
                {d.cognome} {d.nome}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Corso</InputLabel>
          <Select
            value={fCorso}
            label="Corso"
            onChange={(e) => setFCorso(e.target.value)}
          >
            <MenuItem value="">Tutti i corsi</MenuItem>
            {listaCorsi.map((c) => (
              <MenuItem key={c.corso_id} value={c.corso_id}>
                {c.titolo}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Categoria</InputLabel>
          <Select
            value={fCategoria}
            label="Categoria"
            onChange={(e) => setFCategoria(e.target.value)}
          >
            <MenuItem value="">Tutte le categorie</MenuItem>
            {listaCategorie.map((cat) => (
              <MenuItem key={cat.categoria_id} value={cat.categoria_id}>
                {cat.descrizione}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Stato</InputLabel>
          <Select
            value={fStato}
            label="Stato"
            onChange={(e) => setFStato(e.target.value)}
          >
            <MenuItem value="">Tutti gli stati</MenuItem>
            <MenuItem value="Assegnato">Assegnato</MenuItem>
            <MenuItem value="Completato">Completato</MenuItem>
            <MenuItem value="Scaduto">Scaduto</MenuItem>
            <MenuItem value="Annullato">Annullato</MenuItem>
          </Select>
        </FormControl>
      </div>

      {caricamento ? (
        <div className="flex justify-center py-12">
          <CircularProgress />
        </div>
      ) : listaAssegnazioni.length === 0 ? (
        <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60 py-6">
          Nessuna assegnazione trovata per i filtri selezionati.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#141918]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 dark:border-white/10 text-xs uppercase text-[#121615]/60 dark:text-[#F6F4F3]/60">
              <tr>
                <th className="px-4 py-3">Dipendente</th>
                <th className="px-4 py-3">Corso</th>
                <th className="px-4 py-3">Assegnato il</th>
                <th className="px-4 py-3">Scadenza</th>
                <th className="px-4 py-3">Stato</th>
                <th className="px-4 py-3">Completamento</th>
                <th className="px-4 py-3 text-right">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5">
              {listaAssegnazioni.map((riga) => (
                <tr
                  key={riga.assegnazione_id}
                  className="hover:bg-black/[0.03] dark:hover:bg-white/5"
                >
                  <td className="px-4 py-3 font-medium">
                    {riga.cognome} {riga.nome}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#121615] dark:text-[#F6F4F3]">
                      {riga.titolo}
                    </p>
                    <p className="text-xs text-[#121615]/60 dark:text-[#F6F4F3]/60">
                      {riga.categoria}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {new Date(riga.data_assegnazione).toLocaleDateString(
                      "it-IT",
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {new Date(riga.data_scadenza).toLocaleDateString("it-IT")}
                  </td>
                  <td className="px-4 py-3">
                    <Chip
                      size="small"
                      label={riga.stato}
                      color={BADGE_STATO[riga.stato] || "default"}
                    />
                  </td>
                  <td className="px-4 py-3">
                    {riga.data_completamento
                      ? new Date(riga.data_completamento).toLocaleDateString(
                          "it-IT",
                        )
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => apriModifica(riga)}
                      >
                        Modifica
                      </Button>
                      {riga.stato !== "Completato" &&
                        riga.stato !== "Annullato" && (
                          <Button
                            size="small"
                            color="warning"
                            variant="outlined"
                            onClick={() => annullaRiga(riga.assegnazione_id)}
                          >
                            Annulla
                          </Button>
                        )}
                      {modDati.stato === "Attivo" && (
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          onClick={() => eliminaRiga(riga.assegnazione_id)}
                        >
                          Elimina
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dialog Nuova Assegnazione (solo corsi attivi) */}
      <Dialog
        open={dialogNuova}
        onClose={() => setDialogNuova(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            className:
              "bg-white dark:bg-[#1B201E] text-[#121615] dark:text-[#F6F4F3] border border-black/10 dark:border-white/10 rounded-2xl",
          },
        }}
      >
        <form onSubmit={creaAssegnazione}>
          <DialogTitle className="font-serif font-bold">
            Nuova assegnazione corso
          </DialogTitle>
          <Divider />
          <DialogContent className="flex flex-col gap-4 mt-2">
            {errDialogNuova && <Alert severity="error">{errDialogNuova}</Alert>}

            <FormControl fullWidth>
              <InputLabel>Dipendente</InputLabel>
              <Select
                value={nuovaDati.dipendente_id}
                label="Dipendente"
                onChange={(e) =>
                  setNuovaDati((p) => ({ ...p, dipendente_id: e.target.value }))
                }
              >
                {listaDipendenti.map((d) => (
                  <MenuItem key={d.utente_id} value={d.utente_id}>
                    {d.cognome} {d.nome} ({d.email})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Corso attivo</InputLabel>
              <Select
                value={nuovaDati.corso_id}
                label="Corso attivo"
                onChange={(e) =>
                  setNuovaDati((p) => ({ ...p, corso_id: e.target.value }))
                }
              >
                {corsiSoloAttivi.map((c) => (
                  <MenuItem key={c.corso_id} value={c.corso_id}>
                    {c.titolo} ({c.categoria})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              type="date"
              label="Data di scadenza"
              value={nuovaDati.data_scadenza}
              onChange={(e) =>
                setNuovaDati((p) => ({ ...p, data_scadenza: e.target.value }))
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </DialogContent>

          <DialogActions className="px-6 pb-4">
            <Button
              type="button"
              onClick={() => setDialogNuova(false)}
              className="text-[#121615]/80 dark:text-[#F6F4F3]/80"
            >
              Chiudi
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={invioInCorso}
              className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl"
            >
              {invioInCorso ? "Salvataggio..." : "Assegna"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Dialog Modifica Assegnazione */}
      <Dialog
        open={Boolean(voceInModifica)}
        onClose={() => setVoceInModifica(null)}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            className:
              "bg-white dark:bg-[#1B201E] text-[#121615] dark:text-[#F6F4F3] border border-black/10 dark:border-white/10 rounded-2xl",
          },
        }}
      >
        <form onSubmit={salvaModifica}>
          <DialogTitle className="font-serif font-bold">
            Modifica assegnazione
          </DialogTitle>
          <Divider />
          <DialogContent className="flex flex-col gap-4 mt-2">
            {errDialogMod && <Alert severity="error">{errDialogMod}</Alert>}

            <TextField
              fullWidth
              type="date"
              label="Data di scadenza"
              value={modDati.data_scadenza}
              onChange={(e) =>
                setModDati((p) => ({ ...p, data_scadenza: e.target.value }))
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <FormControl fullWidth>
              <InputLabel>Stato</InputLabel>
              <Select
                value={modDati.stato}
                label="Stato"
                onChange={(e) =>
                  setModDati((p) => ({ ...p, stato: e.target.value }))
                }
              >
                <MenuItem value="Assegnato">Assegnato</MenuItem>
                <MenuItem value="Completato">Completato</MenuItem>
                <MenuItem value="Scaduto">Scaduto</MenuItem>
                <MenuItem value="Annullato">Annullato</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>

          <DialogActions className="px-6 pb-4">
            <Button
              type="button"
              onClick={() => setVoceInModifica(null)}
              className="text-[#121615]/80 dark:text-[#F6F4F3]/80"
            >
              Chiudi
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={invioInCorso}
              className="bg-[#23967F] hover:bg-[#1c7c69] rounded-xl"
            >
              {invioInCorso ? "Salvataggio..." : "Aggiorna"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}

export default GestioneAssegnazioni;
