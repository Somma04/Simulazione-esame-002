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

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { API_URL } from "../../utils/api";

function LoginForm() {
  const [caricamento, setCaricamento] = useState(false);
  const [errore, setErrore] = useState(false);
  const [testoErrore, setTestoErrore] = useState("");
  const [mostraPassword, setMostraPassword] = useState(false);

  const navigate = useNavigate();

  const [datiForm, setDatiForm] = useState({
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

    const email = datiForm.email;
    const password = datiForm.password;

    const emailValida =
      email.trim() !== "" && email.includes("@") && email.length <= 100;
    const passwordValida = password.trim() !== "" && password.length >= 8;

    if (!emailValida || !passwordValida) {
      setTestoErrore("Email e password sono obbligatorie.");
      setCaricamento(false);
      return;
    }

    try {
      const resp = await fetch(`${API_URL}/api/utenti/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datiForm),
      });

      const data = await resp.json();
      if (!resp.ok) {
        setTestoErrore(data.errore || "Errore durante il login.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("utente", JSON.stringify(data.utente));
      navigate("/home");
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
              Accedi
            </h1>
            <p className="text-sm text-[#121615]/60 dark:text-[#F6F4F3]/60 mt-1">
              Inserisci le tue credenziali per accedere
            </p>
          </div>

          <form
            onSubmit={validaCampiForm}
            method="POST"
            className="flex flex-col gap-4 mt-6"
          >
            {testoErrore && <Alert severity="error">{testoErrore}</Alert>}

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
              autoComplete="current-password"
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
              {caricamento ? "ACCESSO IN CORSO..." : "ACCEDI"}
            </Button>
          </form>

          <Divider className="my-6 border-black/10 dark:border-white/10" />

          <div className="flex items-center justify-center gap-2 text-sm">
            <span className="text-[#121615]/60 dark:text-[#F6F4F3]/60">
              Non hai ancora un account?
            </span>
            <Link
              to="/register"
              className="text-[#23967F] font-medium hover:underline"
            >
              Registrati
            </Link>
          </div>
        </Paper>
      </div>
    </div>
  );
}

export default LoginForm;
