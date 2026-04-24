import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/useAuth.js";

function RutaPublica({ children }) {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (usuario) {
      // Si hay usuario, redirige a principal
      navigate("/principal");
    } else {
      setCargando(false); // usuario no logueado, dejamos mostrar la página
    }
  }, [usuario, navigate]);

  // Mientras se valida el usuario, mostramos un spinner
  if (cargando) {
    return (
      <div
        style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}
      >
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  return children;
}

export default RutaPublica;
