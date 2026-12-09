export function getDatiToken() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const payloadBase64 = token
      .split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const dati = JSON.parse(atob(payloadBase64));
    if (dati.exp && dati.exp * 1000 < Date.now()) {
      localStorage.removeItem("token");
      localStorage.removeItem("utente");
      return null;
    }
    return { token, ...dati };
  } catch {
    localStorage.removeItem("token");
    localStorage.removeItem("utente");
    return null;
  }
}
