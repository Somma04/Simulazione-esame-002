import { Alert, CircularProgress, Divider } from "@mui/material";

import { useEffect, useState } from "react";

import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

function ElencoDipendenti() {
  const [dipendenti, setDipendenti] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");

  useEffect(() => {
    const carica = async () => {
      const authInfo = getDatiToken();
      if (!authInfo) return;

      try {
        const r = await fetch(`${API_URL}/api/utenti/dipendenti`, {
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

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
          ELENCO DIPENDENTI
        </h2>
        <span className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60">
          Totale: {dipendenti.length}
        </span>
      </div>
      <Divider />

      {errore && <Alert severity="error">{errore}</Alert>}

      {caricamento ? (
        <div className="flex justify-center py-12">
          <CircularProgress />
        </div>
      ) : dipendenti.length === 0 ? (
        <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60 py-6">
          Nessun dipendente trovato.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#141918]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 dark:border-white/10 text-xs uppercase text-[#121615]/60 dark:text-[#F6F4F3]/60">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Cognome e Nome</th>
                <th className="px-4 py-3">Email aziendale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5">
              {dipendenti.map((d) => (
                <tr
                  key={d.utente_id}
                  className="hover:bg-black/[0.03] dark:hover:bg-white/5"
                >
                  <td className="px-4 py-3 text-[#121615]/60 dark:text-[#F6F4F3]/60">
                    #{d.utente_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#121615] dark:text-[#F6F4F3]">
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
