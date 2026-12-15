import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import { TemaContext } from "./useTema";
import { useEffect, useMemo, useState } from "react";

export function TemaProvider({ children }) {
  const [temaScuro, setTemaScuro] = useState(
    () => localStorage.getItem("tema") !== "light",
  );

  useEffect(() => {
    localStorage.setItem("tema", temaScuro ? "dark" : "light");
    document.documentElement.classList.toggle("dark", temaScuro);
  }, [temaScuro]);

  const tema = useMemo(
    () =>
      createTheme({
        palette: {
          mode: temaScuro ? "dark" : "light",
          primary: {
            main: "#23967F",
          },
          background: temaScuro
            ? { default: "#121514", paper: "#1B201E" }
            : { default: "#F3F5F4", paper: "#FFFFFF" },
          text: temaScuro ? { primary: "#F6F4F3" } : { primary: "#121615" },
        },
      }),
    [temaScuro],
  );

  return (
    <TemaContext.Provider value={{ temaScuro, setTemaScuro }}>
      <ThemeProvider theme={tema}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </TemaContext.Provider>
  );
}
