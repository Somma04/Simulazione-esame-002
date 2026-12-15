import {
  Alert,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";

import { useEffect, useState } from "react";

import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

function Statistiche() {
  const [riepilogo, setRiepilogo] = useState([]);
  const [categorie, setCategorie] = useState([]);
  const [dipendenti, setDipendenti] = useState([]);

  const [meseSelezionato, setMeseSelezionato] = useState("");
  const [catSelezionata, setCatSelezionata] = useState("");
  const [dipSelezionato, setDipSelezionato] = useState("");

  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  const authInfo = getDatiToken();

  useEffect(() => {
    const caricaFiltri = async () => {
      if (!authInfo) return;
      const headers = { Authorization: `Bearer ${authInfo.token}` };
      try {
        const [rCat, rDip] = await Promise.all([
          fetch(`${API_URL}/api/categorie`, { headers }),
          fetch(`${API_URL}/api/utenti/dipendenti`, { headers }),
        ]);
        if (rCat.ok) setCategorie(await rCat.json());
        if (rDip.ok) setDipendenti(await rDip.json());
      } catch {
        // gestito nel caricamento statistiche
      }
    };

    caricaFiltri();
  }, []);

  useEffect(() => {
    const caricaStatistiche = async () => {
      if (!authInfo) return;
      setCaricamento(true);
      setErrore("");
      try {
        const qs = new URLSearchParams();
        if (meseSelezionato) qs.append("mese", meseSelezionato);
        if (catSelezionata) qs.append("categoria", catSelezionata);
        if (dipSelezionato) qs.append("dipendente", dipSelezionato);
        const query = qs.toString() ? `?${qs.toString()}` : "";

        const r = await fetch(`${API_URL}/api/statistiche/academy${query}`, {
          headers: { Authorization: `Bearer ${authInfo.token}` },
        });
        const payload = await r.json();
        if (!r.ok) {
          setErrore(
            payload.errore || "Errore nel caricamento delle statistiche.",
          );
          return;
        }
        setRiepilogo(payload);
      } catch {
        setErrore("Connessione al backend non disponibile.");
      } finally {
        setCaricamento(false);
      }
    };

    caricaStatistiche();
  }, [meseSelezionato, catSelezionata, dipSelezionato]);

  const totAssegnati = riepilogo.reduce(
    (acc, r) => acc + Number(r.numeroAssegnazioni || 0),
    0,
  );
  const totCompletati = riepilogo.reduce(
    (acc, r) => acc + Number(r.numeroCompletamenti || 0),
    0,
  );
  const percMedia =
    totAssegnati > 0
      ? ((totCompletati / totAssegnati) * 100).toFixed(2)
      : "0.00";

  const azzeraFiltri = () => {
    setMeseSelezionato("");
    setCatSelezionata("");
    setDipSelezionato("");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
          RIEPILOGO E STATISTICHE
        </h2>
        {(meseSelezionato || catSelezionata || dipSelezionato) && (
          <Button size="small" variant="outlined" onClick={azzeraFiltri}>
            Azzera filtri
          </Button>
        )}
      </div>
      <Divider />

      {errore && <Alert severity="error">{errore}</Alert>}

      {/* Filtri: mese, categoria, dipendente */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <TextField
          size="small"
          fullWidth
          type="month"
          label="Mese (YYYY-MM)"
          value={meseSelezionato}
          onChange={(e) => setMeseSelezionato(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />

        <FormControl size="small" fullWidth>
          <InputLabel>Categoria</InputLabel>
          <Select
            value={catSelezionata}
            label="Categoria"
            onChange={(e) => setCatSelezionata(e.target.value)}
          >
            <MenuItem value="">Tutte le categorie</MenuItem>
            {categorie.map((c) => (
              <MenuItem key={c.categoria_id} value={c.categoria_id}>
                {c.descrizione}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Dipendente</InputLabel>
          <Select
            value={dipSelezionato}
            label="Dipendente"
            onChange={(e) => setDipSelezionato(e.target.value)}
          >
            <MenuItem value="">Tutti i dipendenti</MenuItem>
            {dipendenti.map((d) => (
              <MenuItem key={d.utente_id} value={d.utente_id}>
                {d.cognome} {d.nome}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </div>

      {/* Sintesi complessiva sul periodo filtrato */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-white dark:bg-[#141918] border border-black/10 dark:border-white/10 rounded-2xl">
          <CardContent>
            <p className="text-xs uppercase tracking-wider text-[#121615]/60 dark:text-[#F6F4F3]/60">
              Corsi assegnati
            </p>
            <p className="text-3xl font-bold mt-2 text-[#121615] dark:text-[#F6F4F3]">
              {totAssegnati}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-[#141918] border border-black/10 dark:border-white/10 rounded-2xl">
          <CardContent>
            <p className="text-xs uppercase tracking-wider text-[#121615]/60 dark:text-[#F6F4F3]/60">
              Corsi completati
            </p>
            <p className="text-3xl font-bold mt-2 text-[#23967F]">
              {totCompletati}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-[#141918] border border-black/10 dark:border-white/10 rounded-2xl">
          <CardContent>
            <p className="text-xs uppercase tracking-wider text-[#121615]/60 dark:text-[#F6F4F3]/60">
              Tasso completamento
            </p>
            <p className="text-3xl font-bold mt-2 text-[#23967F]">
              {percMedia}%
            </p>
          </CardContent>
        </Card>
      </div>

      {caricamento ? (
        <div className="flex justify-center py-12">
          <CircularProgress />
        </div>
      ) : riepilogo.length === 0 ? (
        <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60 py-6">
          Nessun dato statistico disponibile per i filtri selezionati.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#141918]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 dark:border-white/10 text-xs uppercase text-[#121615]/60 dark:text-[#F6F4F3]/60">
              <tr>
                <th className="px-4 py-3">Mese</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Assegnati</th>
                <th className="px-4 py-3">Completati</th>
                <th className="px-4 py-3 w-56">% Completamento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5">
              {riepilogo.map((riga) => (
                <tr
                  key={`${riga.mese}-${riga.categoria}`}
                  className="hover:bg-black/[0.03] dark:hover:bg-white/5"
                >
                  <td className="px-4 py-3 font-medium">{riga.mese}</td>
                  <td className="px-4 py-3">{riga.categoria}</td>
                  <td className="px-4 py-3">{riga.numeroAssegnazioni}</td>
                  <td className="px-4 py-3 text-[#23967F] font-medium">
                    {riga.numeroCompletamenti}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <LinearProgress
                          variant="determinate"
                          value={Number(riga.percentualeCompletamento || 0)}
                          className="h-2 rounded-full"
                        />
                      </div>
                      <span className="text-xs font-semibold w-14 text-right">
                        {riga.percentualeCompletamento}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Statistiche;
