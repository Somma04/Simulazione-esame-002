import LoginForm from "./components/auth/LoginForm";
import RegisterForm from "./components/auth/RegisterForm";
import { Routes, Route, Navigate } from "react-router-dom";
import RottaProtetta from "./utils/RottaProtetta";
import MainLayout from "./components/layout/MainLayout";
import HomeLayout from "./components/layout/HomeLayout";
import MieiCorsi from "./components/layout/dipendentiLayout/MieiCorsi";
import ScadenzeDipendente from "./components/layout/dipendentiLayout/ScadenzeDipendente";
import CatalogoCorsi from "./components/layout/referentiLayout/CatalogoCorsi";
import GestioneAssegnazioni from "./components/layout/referentiLayout/GestioneAssegnazioni";
import ElencoDipendenti from "./components/layout/referentiLayout/ElencoDipendenti";
import Statistiche from "./components/layout/referentiLayout/Statistiche";
import Impostazioni from "./components/layout/referentiLayout/Impostazioni";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginForm />} />
      <Route path="/register" element={<RegisterForm />} />

      <Route
        element={
          <RottaProtetta>
            <MainLayout />
          </RottaProtetta>
        }
      >
        <Route path="/home" element={<HomeLayout />} />

        {/* Area Dipendente */}
        <Route
          path="/miei-corsi"
          element={
            <RottaProtetta ruoloRichiesto="Dipendente">
              <MieiCorsi />
            </RottaProtetta>
          }
        />
        <Route
          path="/scadenze"
          element={
            <RottaProtetta ruoloRichiesto="Dipendente">
              <ScadenzeDipendente />
            </RottaProtetta>
          }
        />

        {/* Area Referente Academy */}
        <Route
          path="/corsi"
          element={
            <RottaProtetta ruoloRichiesto="Referente">
              <CatalogoCorsi />
            </RottaProtetta>
          }
        />
        <Route
          path="/assegnazioni"
          element={
            <RottaProtetta ruoloRichiesto="Referente">
              <GestioneAssegnazioni />
            </RottaProtetta>
          }
        />
        <Route
          path="/dipendenti"
          element={
            <RottaProtetta ruoloRichiesto="Referente">
              <ElencoDipendenti />
            </RottaProtetta>
          }
        />
        <Route
          path="/statistiche"
          element={
            <RottaProtetta ruoloRichiesto="Referente">
              <Statistiche />
            </RottaProtetta>
          }
        />
        <Route path="/impostazioni" element={<Impostazioni />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
