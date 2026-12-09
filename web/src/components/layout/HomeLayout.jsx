import Divider from "@mui/material/Divider";
import HomeDipendente from "./dipendentiLayout/HomeDipendente";

import { getDatiToken } from "../../utils/token";

function getUtenteSalvato() {
  try {
    const raw = localStorage.getItem("utente");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function HomeLayout() {
  const utenteToken = getDatiToken();
  const utente = getUtenteSalvato();

  return (
    <>
      <h2 className="text-3xl font-serif text-[#F6F4F3] font-bold mb-3">
        CIAO{" "}
        <span className="text-[#23967F]">
          {utente?.nome} {utente?.cognome}
        </span>
      </h2>
      <Divider />
      <div className="mt-4">
        {utenteToken?.ruolo === "Dipendente" && <HomeDipendente />}
        {utenteToken?.ruolo === "Referente" && (
          <p className="text-[#F6F4F3]/80">
            Benvenuto nell&apos;area Referente Academy. Usa il menu a sinistra
            per gestire catalogo corsi, assegnazioni, dipendenti e statistiche.
          </p>
        )}
      </div>
    </>
  );
}

export default HomeLayout;
