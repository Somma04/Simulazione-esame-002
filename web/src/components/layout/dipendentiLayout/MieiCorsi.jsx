import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";

import { useEffect, useState } from "react";

import { getDatiToken } from "../../../utils/token";
import DettaglioAssegnazione from "./DettaglioAssegnazione";
import { API_URL } from "../../../utils/api";

const coloreStato = {
  Assegnato: "warning",
  Completato: "success",
  Scaduto: "error",
  Annullato: "default",
};

function MieiCorsi() {
  const [assegnazioni, setAssegnazioni] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [filtroStato, setFiltroStato] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroScadenza, setFiltroScadenza] = useState("");

  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [successo, setSuccesso] = useState("");
  const [dettaglioId, setDettaglioId] = useState(null);

  const datiToken = getDatiToken();

  const caricaCategorie = async () => {
    try {
      const resp = await fetch(`${API_URL}/api/categorie`, {
        headers: { Authorization: `Bearer ${datiToken.token}` },
      });
      if (resp.ok) setCategorie(await resp.json());
    } catch {
      // Gestito dal caricamento principale
    }
  };

  const caricaAssegnazioni = async () => {
    setCaricamento(true);
    setErrore("");
    try {
      const params = new URLSearchParams();
      if (filtroStato) params.append("stato", filtroStato);
      if (filtroCategoria) params.append("categoria", filtroCategoria);

      const query = params.toString() ? `?${params.toString()}` : "";
      const resp = await fetch(`${API_URL}/api/assegnazioni-corsi${query}`, {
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

  useEffect(() => {
    caricaCategorie();
  }, []);

  useEffect(() => {
    caricaAssegnazioni();
  }, [filtroStato, filtroCategoria]);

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
      caricaAssegnazioni();
    } catch {
      setErrore("Impossibile contattare il server.");
    }
  };

  const oggi = new Date();
  const tra7Giorni = new Date();
  tra7Giorni.setDate(oggi.getDate() + 7);

  const assegnazioniFiltrate = assegnazioni.filter((a) => {
    if (!filtroScadenza) return true;
    const scadenza = new Date(a.data_scadenza);
    if (filtroScadenza === "aperti") {
      return a.stato === "Assegnato" || a.stato === "Scaduto";
    }
    if (filtroScadenza === "entro7") {
      return a.stato === "Assegnato" && scadenza <= tra7Giorni;
    }
    if (filtroScadenza === "scaduti") {
      return a.stato === "Scaduto";
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-3xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
        I MIEI CORSI
      </h2>
      <Divider />

      {errore && <Alert severity="error">{errore}</Alert>}
      {successo && <Alert severity="success">{successo}</Alert>}

      {/* Filtri */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormControl size="small" fullWidth>
          <InputLabel>Stato</InputLabel>
          <Select
            value={filtroStato}
            label="Stato"
            onChange={(e) => setFiltroStato(e.target.value)}
          >
            <MenuItem value="">Tutti</MenuItem>
            <MenuItem value="Assegnato">Assegnato</MenuItem>
            <MenuItem value="Completato">Completato</MenuItem>
            <MenuItem value="Scaduto">Scaduto</MenuItem>
            <MenuItem value="Annullato">Annullato</MenuItem>
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Categoria</InputLabel>
          <Select
            value={filtroCategoria}
            label="Categoria"
            onChange={(e) => setFiltroCategoria(e.target.value)}
          >
            <MenuItem value="">Tutte</MenuItem>
            {categorie.map((cat) => (
              <MenuItem key={cat.categoria_id} value={cat.categoria_id}>
                {cat.descrizione}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Scadenza</InputLabel>
          <Select
            value={filtroScadenza}
            label="Scadenza"
            onChange={(e) => setFiltroScadenza(e.target.value)}
          >
            <MenuItem value="">Tutte</MenuItem>
            <MenuItem value="aperti">Non completati / Scaduti</MenuItem>
            <MenuItem value="entro7">In scadenza (entro 7 gg)</MenuItem>
            <MenuItem value="scaduti">Solo scaduti</MenuItem>
          </Select>
        </FormControl>
      </div>

      {/* Tabella */}
      {caricamento ? (
        <div className="flex justify-center py-12">
          <CircularProgress />
        </div>
      ) : assegnazioniFiltrate.length === 0 ? (
        <p className="text-[#121615]/60 dark:text-[#F6F4F3]/60 py-6">
          Nessun corso trovato con i filtri selezionati.
        </p>
      ) : (
        <TableContainer
          component={Paper}
          className="bg-white dark:bg-[#141918] border border-black/10 dark:border-white/10 rounded-2xl"
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Corso</TableCell>
                <TableCell>Categoria</TableCell>
                <TableCell>Durata</TableCell>
                <TableCell>Assegnato il</TableCell>
                <TableCell>Scadenza</TableCell>
                <TableCell>Stato</TableCell>
                <TableCell>Completato il</TableCell>
                <TableCell align="right">Azioni</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {assegnazioniFiltrate.map((a) => (
                <TableRow key={a.assegnazione_id} hover>
                  <TableCell className="font-medium">{a.titolo}</TableCell>
                  <TableCell>{a.categoria}</TableCell>
                  <TableCell>{a.durata_ore} h</TableCell>
                  <TableCell>
                    {new Date(a.data_assegnazione).toLocaleDateString("it-IT")}
                  </TableCell>
                  <TableCell>
                    {new Date(a.data_scadenza).toLocaleDateString("it-IT")}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={a.stato}
                      size="small"
                      color={coloreStato[a.stato] || "default"}
                    />
                  </TableCell>
                  <TableCell>
                    {a.data_completamento
                      ? new Date(a.data_completamento).toLocaleDateString(
                          "it-IT",
                        )
                      : "—"}
                  </TableCell>
                  <TableCell align="right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => setDettaglioId(a.assegnazione_id)}
                      >
                        Dettaglio
                      </Button>
                      {(a.stato === "Assegnato" || a.stato === "Scaduto") && (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => handleCompleta(a.assegnazione_id)}
                          className="bg-[#23967F] hover:bg-[#1c7c69]"
                        >
                          Completa
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Modale dettaglio */}
      <DettaglioAssegnazione
        assegnazioneId={dettaglioId}
        onClose={() => setDettaglioId(null)}
        onCompletata={caricaAssegnazioni}
      />
    </div>
  );
}

export default MieiCorsi;
