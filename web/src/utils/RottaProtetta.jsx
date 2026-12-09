import { Navigate } from "react-router-dom";
import { getDatiToken } from "./token";

function RottaProtetta({ ruoloRichiesto, children }) {
  const utenteToken = getDatiToken();

  if (!utenteToken) return <Navigate to="/login" />;
  if (ruoloRichiesto && utenteToken.ruolo !== ruoloRichiesto) {
    return <Navigate to="/home" />;
  }
  return children;
}

export default RottaProtetta;
