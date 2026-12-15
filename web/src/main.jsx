import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import GlobalStyles from "@mui/material/GlobalStyles";
import { StyledEngineProvider } from "@mui/material/styles";
import { BrowserRouter } from "react-router-dom";

import { TemaProvider } from "./utils/TemaContext.jsx";

import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <StyledEngineProvider enableCssLayer>
      <GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
      <TemaProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </TemaProvider>
    </StyledEngineProvider>
  </StrictMode>,
);
