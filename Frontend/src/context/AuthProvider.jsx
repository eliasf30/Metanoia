// src/context/AuthProvider.jsx

import { createContext, useState, useEffect } from "react";
import formatearNombre from "../utils/formatearNombre"; // para poner primera letra mayuscula, resto en minuscula
import { jwtDecode } from "jwt-decode"; // Asegúrate de que esto esté importado si lo usas en otros archivos

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(); 

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);

  // 1. Efecto para cargar desde localStorage al inicio
  useEffect(() => {
    const usuarioGuardado = localStorage.getItem("usuario");
    if (usuarioGuardado) {
      try {
        const parsedUser = JSON.parse(usuarioGuardado);
        setUsuario({
          ...parsedUser,
          nombre: formatearNombre(parsedUser.nombre),
          apellido: formatearNombre(parsedUser.apellido),
        });
      } catch {
        setUsuario(null);
        localStorage.removeItem("usuario");
        localStorage.removeItem("token");
      }
    }
  }, []);

  // 🟢 2. EFECTO PARA SINCRONIZAR localStorage CADA VEZ QUE 'usuario' CAMBIA
  // Esto es vital para asegurar que la foto actualizada (avatar) persista en el navegador.
  useEffect(() => {
    if (usuario) {
      // Guardar el objeto completo del usuario actualizado
      localStorage.setItem("usuario", JSON.stringify(usuario)); 
    }
  }, [usuario]); // Se ejecuta cada vez que setUsuario es llamado

  const login = (token, userData) => {
    const usuarioFormateado = {
      ...userData,
      nombre: formatearNombre(userData.nombre),
      apellido: formatearNombre(userData.apellido),
    };

    localStorage.setItem("token", token);
    // localStorage.setItem("usuario", JSON.stringify(usuarioFormateado)); // ❌ Esta línea es redundante si se usa el useEffect de sincronización
    setUsuario(usuarioFormateado); // 👈 Esto gatilla el useEffect de sincronización
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    setUsuario(null);
  };

  return (
    <AuthContext.Provider value={{ usuario, setUsuario, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}