import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/useAuth";

function RutaProtegida({ children }) {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!usuario) {
      navigate("/");
    } else if (usuario.emailVerificado === false) {
      navigate("/verificar-correo-pendiente");
    } else {
      setCargando(false); // usuario ok
    }
  }, [usuario, navigate]);

  // Mientras se valida el usuario, mostramos un spinner
  if (!usuario || cargando) {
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

export default RutaProtegida;
