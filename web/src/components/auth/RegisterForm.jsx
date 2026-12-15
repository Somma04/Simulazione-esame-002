import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { API_URL } from "../../utils/api";

function RegisterForm() {
  const [caricamento, setCaricamento] = useState(false);
  const [errore, setErrore] = useState(false);
  const [testoErrore, setTestoErrore] = useState("");
  const [mostraPassword, setMostraPassword] = useState(false);

  const navigate = useNavigate();

  const [datiForm, setDatiForm] = useState({
    nome: "",
    cognome: "",
    email: "",
    password: "",
  });

  const controlloCampi = (e) => {
    const { name, value } = e.target;
    setDatiForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validaCampiForm = async (e) => {
    e.preventDefault();
    setErrore(true);
    setCaricamento(true);
    setTestoErrore("");

    const nome = datiForm.nome;
    const cognome = datiForm.cognome;
    const email = datiForm.email;
    const password = datiForm.password;

    const nomeValido = nome.trim();
    const cognomeValido = cognome.trim();
    const emailValida = email.trim();
    const passwordValida = password.trim();

    if (!nomeValido || !cognomeValido || !emailValida || !passwordValida) {
      setTestoErrore("Tutti i campi sono obbligatori.");
      setCaricamento(false);
      return;
    }
    if (nomeValido.length > 50 || cognomeValido.length > 50) {
      setTestoErrore("Nome o cognome troppo lunghi.");
      setCaricamento(false);
      return;
    }
    if (emailValida.length > 100) {
      setTestoErrore("Email troppo lunga.");
      setCaricamento(false);
      return;
    }
    if (!emailValida.includes("@")) {
      setTestoErrore("Email inserita non valida.");
      setCaricamento(false);
      return;
    }
    if (passwordValida.length < 8) {
      setTestoErrore("Password troppo corta (almeno 8 caratteri).");
      setCaricamento(false);
      return;
    }

    try {
      const resp = await fetch(`${API_URL}/api/utenti/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datiForm),
      });

      const data = await resp.json();
      if (!resp.ok) {
        setTestoErrore(data.errore || "Errore durante la registrazione.");
        return;
      }
      navigate("/login");
    } catch {
      setTestoErrore("Il server non risponde.");
    } finally {
      setCaricamento(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F5F4] dark:bg-[#040404] text-[#121615] dark:text-[#F6F4F3] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md flex flex-col">
        {/* Intestazione Brand */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#23967F]/15 border border-[#23967F]/30 text-[#23967F] flex items-center justify-center shrink-0">
            <SchoolOutlinedIcon fontSize="small" />
          </div>
          <div>
            <p className="font-serif font-bold tracking-wide text-lg text-[#121615] dark:text-[#F6F4F3] leading-tight">
              ACADEMY AZIENDALE
            </p>
            <p className="text-xs text-[#121615]/55 dark:text-[#F6F4F3]/55">
              Portale formazione interna
            </p>
          </div>
        </div>

        {/* Card form */}
        <Paper
          elevation={0}
          className="bg-white dark:bg-[#121615] text-[#121615] dark:text-[#F6F4F3] border border-black/10 dark:border-white/10 rounded-2xl p-7 sm:p-8 shadow-2xl"
        >
          <div>
            <h1 className="text-2xl font-serif font-bold text-[#121615] dark:text-[#F6F4F3]">
              Crea un account
            </h1>
            <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60 mt-1">
              Compila i tuoi dati per accedere al gestionale
            </p>
          </div>

          <form
            onSubmit={validaCampiForm}
            method="POST"
            className="flex flex-col gap-4 mt-6"
          >
            {testoErrore && <Alert severity="error">{testoErrore}</Alert>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                fullWidth
                id="nome"
                name="nome"
                label="Nome"
                variant="outlined"
                autoComplete="given-name"
                value={datiForm.nome}
                onChange={controlloCampi}
                error={
                  errore &&
                  (datiForm.nome.trim() === "" || datiForm.nome.length > 50)
                }
              />
              <TextField
                fullWidth
                id="cognome"
                name="cognome"
                label="Cognome"
                variant="outlined"
                autoComplete="family-name"
                value={datiForm.cognome}
                onChange={controlloCampi}
                error={
                  errore &&
                  (datiForm.cognome.trim() === "" ||
                    datiForm.cognome.length > 50)
                }
              />
            </div>

            <TextField
              fullWidth
              id="email"
              name="email"
              type="email"
              label="Email aziendale"
              variant="outlined"
              autoComplete="email"
              value={datiForm.email}
              onChange={controlloCampi}
              error={
                errore &&
                (datiForm.email.trim() === "" ||
                  !datiForm.email.includes("@") ||
                  datiForm.email.length > 100)
              }
            />

            <TextField
              fullWidth
              type={mostraPassword ? "text" : "password"}
              id="password"
              name="password"
              label="Password"
              variant="outlined"
              autoComplete="new-password"
              helperText="Almeno 8 caratteri"
              value={datiForm.password}
              onChange={controlloCampi}
              error={
                errore &&
                (datiForm.password.trim() === "" ||
                  datiForm.password.length < 8)
              }
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        onClick={() => setMostraPassword(!mostraPassword)}
                        edge="end"
                      >
                        {mostraPassword ? (
                          <VisibilityOffOutlinedIcon />
                        ) : (
                          <VisibilityOutlinedIcon />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={caricamento}
              className="w-full mt-2 bg-[#23967F] hover:bg-[#1c7c69] text-white rounded-xl py-3 font-semibold tracking-wide"
            >
              {caricamento ? "REGISTRAZIONE IN CORSO..." : "REGISTRATI"}
            </Button>
          </form>

          <Divider className="my-6 border-black/10 dark:border-white/10" />

          <div className="flex items-center justify-center gap-2 text-sm">
            <span className="text-[#121615]/60 dark:text-[#F6F4F3]/60">
              Hai già un account?
            </span>
            <Link
              to="/login"
              className="text-[#23967F] font-medium hover:underline"
            >
              Accedi
            </Link>
          </div>
        </Paper>
      </div>
    </div>
  );
}

export default RegisterForm;
