import { createContext, useContext } from "react";

export const TemaContext = createContext(null);

export function useTema() {
  return useContext(TemaContext);
}
