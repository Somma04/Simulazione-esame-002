import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import CardHeader from "@mui/material/CardHeader";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import EmailIcon from "@mui/icons-material/Email";
import TextField from "@mui/material/TextField";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";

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
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card
        component={"form"}
        onSubmit={validaCampiForm}
        method="POST"
        className="flex flex-col items-center w-sm p-7 bg-[#1B201E] text-[#F6F4F3] border border-white/10 rounded-2xl shadow-xl"
      >
        <CardHeader
          title={
            <h2 className="text-2xl font-serif font-bold text-[#F6F4F3]">
              LOGIN
            </h2>
          }
        />
        <CardContent className="flex flex-col gap-4 w-full">
          {testoErrore && <Alert severity="error">{testoErrore}</Alert>}
          <TextField
            fullWidth
            id="email"
            name="email"
            label="Email"
            variant="outlined"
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
            value={datiForm.password}
            onChange={controlloCampi}
            error={
              errore &&
              (datiForm.password.trim() === "" || datiForm.password.length < 8)
            }
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      type="button"
                      onClick={() => {
                        setMostraPassword(!mostraPassword);
                      }}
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
        </CardContent>
        <CardActions className="flex flex-col gap-2 w-full">
          <Button
            type="submit"
            variant="contained"
            disabled={caricamento}
            className="w-full bg-[#23967F] text-white rounded-xl py-2.5 font-semibold"
          >
            {caricamento ? "ACCESSO..." : "ACCEDI"}
          </Button>
          <Button
            type="button"
            component={Link}
            to="/register"
            size="small"
            className="text-[#23967F] font-medium hover:bg-transparent hover:underline"
          >
            Non hai un account? Registrati
          </Button>
        </CardActions>
      </Card>
    </div>
  );
}

export default LoginForm;
