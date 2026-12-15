import { Alert, Button, Divider, Switch, TextField } from "@mui/material";
import { useTema } from "../../../utils/useTema";
import { useState } from "react";
import { getDatiToken } from "../../../utils/token";
import { API_URL } from "../../../utils/api";

function getUtenteSalvato() {
  try {
    const raw = localStorage.getItem("utente");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function Impostazioni() {
  const utenteCorrente = getUtenteSalvato();

  const { temaScuro, setTemaScuro } = useTema();

  const [inModifica, setInModifica] = useState(false);
  const [datiUtente, setDatiUtente] = useState({
    nome: utenteCorrente?.nome ?? "",
    cognome: utenteCorrente?.cognome ?? "",
    email: utenteCorrente?.email ?? "",
    password: "",
  });

  const [errore, setErrore] = useState("");
  const [successo, setSuccesso] = useState("");
  const [salvataggio, setSalvataggio] = useState(false);

  const aggiornaCampo = (e) => {
    const { name, value } = e.target;
    setDatiUtente((prev) => ({ ...prev, [name]: value }));
  };

  // Al click del bottone 'Annulla' in modifica
  const annullaModifica = () => {
    setInModifica(false);
    setErrore("");
    setSuccesso("");
    setDatiUtente({
      nome: utenteCorrente?.nome ?? "",
      cognome: utenteCorrente?.cognome ?? "",
      email: utenteCorrente?.email ?? "",
      password: "",
    });
  };

  // Al click del bottone 'Salva' in modifica
  const salvaModifica = async (e) => {
    e.preventDefault();
    const datiToken = getDatiToken();
    if (!datiToken) return;
    setErrore("");
    setSuccesso("");
    setSalvataggio(true);

    const body = {
      nome: datiUtente.nome,
      cognome: datiUtente.cognome,
      email: datiUtente.email,
    };
    if (datiUtente.password) {
      body.password = datiUtente.password;
    }

    try {
      const resp = await fetch(`${API_URL}/api/utenti/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${datiToken.token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrore(data.errore || "Errore durante l'aggiornamento");
        return;
      }
      localStorage.setItem("utente", JSON.stringify(data.utente));
      setDatiUtente({
        nome: data.utente.nome,
        cognome: data.utente.cognome,
        email: data.utente.email,
        password: "",
      });
      setInModifica(false);
      setSuccesso(data.successo || "Profilo aggiornato");
    } catch {
      setErrore("Impossibile contattare il server");
    } finally {
      setSalvataggio(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
          IMPOSTAZIONI
        </h2>
      </div>
      <Divider />
      <form onSubmit={salvaModifica} className="flex flex-col gap-4 max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm uppercase tracking-widest text-[#121615]/70 dark:text-[#F6F4F3]/70 font-semibold">
            ACCOUNT
          </h3>
          {!inModifica ? (
            <Button
              type="button"
              size="small"
              variant="outlined"
              onClick={() => {
                setErrore("");
                setSuccesso("");
                setInModifica(true);
              }}
            >
              Modifica
            </Button>
          ) : (
            <div className="flex gap-3">
              <Button
                type="button"
                size="small"
                variant="outlined"
                onClick={annullaModifica}
              >
                Annulla
              </Button>
              <Button
                type="submit"
                size="small"
                variant="contained"
                disabled={salvataggio}
                className="bg-[#23967F] hover:bg-[#1c7c69]"
              >
                {salvataggio ? "Salvataggio" : "Salva"}
              </Button>
            </div>
          )}
        </div>
        {errore && <Alert severity="error">{errore}</Alert>}
        {successo && <Alert severity="success">{successo}</Alert>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextField
            fullWidth
            size="small"
            label="Nome"
            name="nome"
            onChange={aggiornaCampo}
            value={datiUtente.nome}
            slotProps={{ input: { readOnly: !inModifica } }}
          />
          <TextField
            fullWidth
            size="small"
            label="Cognome"
            name="cognome"
            onChange={aggiornaCampo}
            value={datiUtente.cognome}
            slotProps={{ input: { readOnly: !inModifica } }}
          />
          <TextField
            fullWidth
            size="small"
            label="Email"
            name="email"
            onChange={aggiornaCampo}
            value={datiUtente.email}
            slotProps={{ input: { readOnly: !inModifica } }}
          />
          <TextField
            fullWidth
            size="small"
            type="password"
            label="Password"
            name="password"
            onChange={aggiornaCampo}
            value={inModifica ? datiUtente.password : "••••••••••••"}
            slotProps={{ input: { readOnly: !inModifica } }}
          />
        </div>
      </form>
      <Divider className="max-w-2xl" />
      <section className="flex flex-col gap-4 max-w-2xl">
        <h3 className="text-sm tracking-widest text-[#121615]/70 dark:text-[#F6F4F3]/70 font-semibold">
          TEMA
        </h3>
        <div className="flex items-center justify-between gap-4">
          {temaScuro ? <p>Modalità Dark</p> : <p>Modalità Light</p>}
          <Switch
            checked={temaScuro}
            onChange={(e) => setTemaScuro(e.target.checked)}
          />
        </div>
      </section>
    </div>
  );
}

export default Impostazioni;
