import React, { useState } from "react";
import Login from "../login/login.jsx";
import Registro from "../registro/registro.jsx";
import Logo from "../../assets/LOGO.png";
import logoSinFondo from "../../assets/sin fondo.png";
import "./inicio.css";
import { useNavigate } from "react-router";
import PublicNavbar from "../PublicNavbar/PublicNavbar"; // 🟢 IMPORTADO

export default function Inicio() {
  // Aunque 'componente' y 'Registro' están importados, no se usan en este layout
  // donde solo se muestra Login. Los mantengo por si la lógica evoluciona.
  const [componente, setComponente] = useState("login");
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
        {/* CONTENEDOR PRINCIPAL QUE DEFINE EL ANCHO MÁXIMO Y ALINEACIÓN */}
        <div
          className="text-start"
          style={{ maxWidth: "400px", width: "100%" }}
        >{/* 🟢 AÑADIDO: Botón Volver a Presentacion */}
          <div className="mb-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => navigate("/")} /* Vuelve a la presentación */
              >
                ← Volver
              </button>
            </div>
          {/* Recuadro Blanco (Card) para el contenido - Usamos la clase unificada met-card */}
          <div className="met-card p-4 shadow">
            {/* Título */}
            <h4 className="text-center mb-4">Iniciar sesión en Metanoia</h4>

            {/* Componente de Login (El formulario real) */}
            <Login />

            {/* Enlace para Registrarse debajo del formulario de Login */}
            <div className="mt-3 text-center">
              <p className="text-muted mb-2">¿Aún no tienes cuenta?</p>
              <button
                className="btn btn-outline-secondary w-75"
                onClick={() => navigate("/registro")}
              >
                Registrarse
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}