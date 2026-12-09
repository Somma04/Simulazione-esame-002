import LoginForm from "./components/auth/LoginForm";

import { Routes, Route, Navigate } from "react-router-dom";
import RegisterForm from "./components/auth/RegisterForm";
import RottaProtetta from "./utils/RottaProtetta";
import MainLayout from "./components/layout/MainLayout";
import HomeLayout from "./components/layout/HomeLayout";
import MieiCorsi from "./components/layout/dipendentiLayout/MieiCorsi";
import ScadenzeDipendente from "./components/layout/dipendentiLayout/ScadenzeDipendente";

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
        <Route
          path="/miei-corsi"
          element={
            <RottaProtetta ruoloRichiesto={"Dipendente"}>
              <MieiCorsi />
            </RottaProtetta>
          }
        />
        <Route path="/scadenze" element={<ScadenzeDipendente />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
