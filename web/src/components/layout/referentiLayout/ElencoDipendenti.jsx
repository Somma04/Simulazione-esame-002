import { useEffect, useState } from "react";
import {
  Alert,
  CircularProgress,
  Divider,
  TextField,
} from "@mui/material";
import { getDatiToken } from "../../../utils/token";

function ElencoDipendenti() {
  const [dipendenti, setDipendenti] = useState([]);
  const [ricerca, setRicerca] = useState("");
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  useEffect(() => {
    const carica = async () => {
      const authInfo = getDatiToken();
      if (!authInfo) return;

      try {
        const r = await fetch("http://localhost:3000/api/utenti/dipendenti", {
          headers: { Authorization: `Bearer ${authInfo.token}` },
        });
        const payload = await r.json();
        if (!r.ok) {
          setErrore(payload.errore || "Impossibile recuperare i dipendenti.");
          return;
        }
        setDipendenti(payload);
      } catch {
        setErrore("Connessione al backend non disponibile.");
      } finally {
        setCaricamento(false);
      }
    };

    carica();
  }, []);

  const termine = ricerca.trim().toLowerCase();
  const filtrati = dipendenti.filter((d) => {
    if (!termine) return true;
    return (
      d.nome.toLowerCase().includes(termine) ||
      d.cognome.toLowerCase().includes(termine) ||
      d.email.toLowerCase().includes(termine)
    );
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-serif font-bold text-[#F6F4F3]">
          ELENCO DIPENDENTI
        </h2>
        <span className="text-sm text-[#F6F4F3]/60">
          Totale: {filtrati.length}
        </span>
      </div>
      <Divider />

      {errore && <Alert severity="error">{errore}</Alert>}

      <TextField
        size="small"
        fullWidth
        label="Cerca per nome, cognome o email"
        value={ricerca}
        onChange={(e) => setRicerca(e.target.value)}
      />

      {caricamento ? (
        <div className="flex justify-center py-12">
          <CircularProgress />
        </div>
      ) : filtrati.length === 0 ? (
        <p className="text-sm text-[#F6F4F3]/60 py-6">
          Nessun dipendente corrisponde alla ricerca.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0e0d]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-[#F6F4F3]/60">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Cognome e Nome</th>
                <th className="px-4 py-3">Email aziendale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtrati.map((d) => (
                <tr key={d.utente_id} className="hover:bg-white/5">
                  <td className="px-4 py-3 text-[#F6F4F3]/60">
                    #{d.utente_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#F6F4F3]">
                    {d.cognome} {d.nome}
                  </td>
                  <td className="px-4 py-3 text-[#23967F]">{d.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ElencoDipendenti;
