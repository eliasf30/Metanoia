import { createContext, useContext, useState } from "react";

const EmocionesContext = createContext();

export function EmocionesProvider({ children }) {
  // Emociones base
  const emociones = [
    /* 🟢 Colores actualizados según la Rueda de Emociones (image_e60fd8.jpg) */
    { nombre: "Felicidad", color: "#F9D81A" }, // Amarillo (Felicidad)
    { nombre: "Tristeza", color: "#44B04C" }, // Verde (Tristeza)
    { nombre: "Miedo", color: "#791D94" }, // Púrpura (Miedo)
    { nombre: "Ira", color: "#E0000B" }, // Rojo (Ira)
    { nombre: "Disgusto", color: "#F49419" }, // Naranja (Disgusto)
    { nombre: "Sorpresa", color: "#1E90FF" }, // Azul (Sorpresa)
  ];
  // Filtro actual (null = sin filtro)
  const [emocionSeleccionada, setEmocionSeleccionada] = useState(null);

  return (
    <EmocionesContext.Provider
      value={{ emociones, emocionSeleccionada, setEmocionSeleccionada }}
    >
      {children}
    </EmocionesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useEmociones() {
  return useContext(EmocionesContext);
}
