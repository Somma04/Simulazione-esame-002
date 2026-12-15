import Divider from "@mui/material/Divider";
import HomeDipendente from "./dipendentiLayout/HomeDipendente";
import HomeReferente from "./referentiLayout/HomeReferente";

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
      <h2 className="text-3xl font-serif text-[#121615] dark:text-[#F6F4F3] font-bold mb-3">
        Benvenuto,{" "}
        <span className="text-[#23967F]">
          {utente?.nome} {utente?.cognome}
        </span>
      </h2>
      <Divider />
      <div className="mt-4">
        {utenteToken?.ruolo === "Dipendente" && <HomeDipendente />}
        {utenteToken?.ruolo === "Referente" && <HomeReferente />}
      </div>
    </>
  );
}

export default HomeLayout;
