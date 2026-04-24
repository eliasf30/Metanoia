import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBrain,
  faUser,
  faArrowLeft,
} from "@fortawesome/free-solid-svg-icons";
import "./registro.css";
import { useNavigate } from "react-router";
import PublicNavbar from "../PublicNavbar/PublicNavbar"; // 🟢 IMPORTADO

function Registro() {
  const navigate = useNavigate();
  
  // Estilo para compensar el padding del #root (-13vh) y añadir el padding para el Navbar (12vh)
  const compensationStyle = {
    marginTop: '-13vh', // Sube el contenido para anular el padding: 13vh del #root
    paddingTop: 'calc(12vh + 2rem)' // 12vh (Navbar) + 2rem (margen extra)
  };


  return (
    <div className="inicio-landing">
      {/* 🟢 BARRA DE NAVEGACIÓN PÚBLICA (SIN BOTÓN) */}
      <PublicNavbar /> 

      {/* 🟢 CONTENEDOR PRINCIPAL: Ahora tiene el espaciado compensatorio */}
      <div 
        className="container d-flex justify-content-center"
        style={compensationStyle}
      >
        {/* CONTENEDOR PRINCIPAL QUE DEFINE EL ANCHO MÁXIMO (400px) */}
        <div
          className="text-start"
          style={{ maxWidth: "400px", width: "100%" }}
        >
          {/* 🟢 AÑADIDO: Botón Volver a Presentacion */}
          <div className="mb-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => navigate("/")} /* Vuelve a la presentación */
              >
                ← Volver
              </button>
            </div>
          {/* Recuadro principal - Usamos met-card */}
          <div className="met-card p-4 shadow text-center">
            <h5 className="mb-4">Elige el tipo de cuenta</h5>

            <div className="d-flex justify-content-center gap-3 mt-3">
              {/* Botón Psicólogo - Usamos met-registro-btn */}
              <button
                className="met-registro-btn"
                onClick={() => navigate("/registro-psicologos")}
              >
                <FontAwesomeIcon icon={faBrain} size="2x" />
                <span className="btn-text">Psicólogo</span>
              </button>

              {/* Botón Usuario - Usamos met-registro-btn */}
              <button
                className="met-registro-btn"
                onClick={() => navigate("/registro-usuarios")}
              >
                <FontAwesomeIcon icon={faUser} size="2x" />
                <span className="btn-text">Consultante</span>
              </button>
            </div>
            <div className="text-center mt-4">
              <p className="small mb-0 text-secondary">
                ¿Ya tienes una cuenta?{" "}
                <button
                  onClick={() => navigate("/inicio")}
                  className="btn btn-link p-0 align-baseline"
                  // Usamos el color primario de METANOIA para el enlace (depende de Bootstrap o CSS custom)
                  style={{
                    color: "var(--color-met-primary-dark)",
                    textDecoration: "underline",
                    fontWeight: 500,
                  }}
                >
                  Inicia sesión
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Registro;