// src/Componentes/componentesLogueado/Psicologos/psicologos.jsx

import { useState, useEffect } from "react";
import { obtenerPsicologos } from "../../../services/usuariosServices.js";
import { barrios, especialidades } from "../../../utils/psicologos.js";
import "./psicologos.css";
import { useNavigate } from "react-router";
import preview from "../../../images/preview.png";
import BotonChatear from "../chat/botonChatear.jsx";
import formatearNombre from "../../../utils/formatearNombre.js";

// Formatea el nombre completo abreviando nombres del medio si es muy largo
function formatearNombreAdaptativo(nombre, apellido) {
  const capitalize = (str) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

  const nombreParts = (nombre || "").trim().split(/\s+/);
  const apellidoParts = (apellido || "").trim().split(/\s+/);

  const fullName = [...nombreParts, ...apellidoParts].map(capitalize).join(" ");

  // Si entra en ~22 caracteres, mostramos todo
  if (fullName.length <= 22) return fullName;

  // Abreviamos los nombres del medio (todo menos el primero)
  const nombreCorto = nombreParts
    .map((p, i) => (i === 0 ? capitalize(p) : capitalize(p)[0] + "."))
    .join(" ");

  const medium = [nombreCorto, ...apellidoParts.map(capitalize)].join(" ");
  if (medium.length <= 22) return medium;

  // Si sigue siendo largo, abreviamos también apellidos del medio
  const apellidoCorto = apellidoParts
    .map((p, i) => (i === 0 ? capitalize(p) : capitalize(p)[0] + "."))
    .join(" ");

  return [nombreCorto, apellidoCorto].join(" ");
}

function Psicologos({ abrirChat }) {
  const [psicologos, setPsicologos] = useState([]);
  const [filtroUbicacion, setFiltroUbicacion] = useState("");
  const [filtroEspecialidad, setFiltroEspecialidad] = useState("");
  const [filtroBusqueda, setFiltroBusqueda] = useState("");

  const navigate = useNavigate();

  const API_URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";

  useEffect(() => {
    async function fetchPsicologos() {
      try {
        const data = await obtenerPsicologos();
        setPsicologos(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error al cargar psicólogos:", error);
      }
    }
    fetchPsicologos();
  }, []);

  // filtrado
  const psicologosFiltrados = psicologos.filter((p) => {
    const busqueda = filtroBusqueda.toLowerCase();
    const nombreCompleto = `${p.nombre} ${p.apellido}`.toLowerCase();
    const coincideBusqueda =
      !filtroBusqueda ||
      nombreCompleto.includes(busqueda) ||
      (p.especialidad && p.especialidad.toLowerCase().includes(busqueda)) ||
      (p.ubicacion && p.ubicacion.toLowerCase().includes(busqueda)) ||
      (p.descripcion && p.descripcion.toLowerCase().includes(busqueda));

    return (
      coincideBusqueda &&
      (!filtroUbicacion || p.ubicacion === filtroUbicacion) &&
      (!filtroEspecialidad || p.especialidad === filtroEspecialidad)
    );
  });

  const renderAvatar = (p) => {
    if (!p.avatar) return preview;
    if (p.avatar.startsWith("http")) return p.avatar;
    const cleanBase = API_URL.endsWith("/") ? API_URL.slice(0, -1) : API_URL;
    const cleanPath = p.avatar.startsWith("/") ? p.avatar : `/${p.avatar}`;
    return `${cleanBase}${cleanPath}`;
  };

  return (
    <div className="container">
      <h3 style={{ marginTop: '0px', marginBottom: '20px' }}>
        Psicólogos
      </h3>

      {/* Filtros + Buscador */}
      <div className="filtros-wrapper">
        {/* Fila 1: los dos selects lado a lado */}
        <div className="filtros-selects">
          <select
            className="form-select"
            value={filtroUbicacion}
            onChange={(e) => setFiltroUbicacion(e.target.value)}
          >
            <option value="">Todas las ubicaciones</option>
            {barrios.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select
            className="form-select"
            value={filtroEspecialidad}
            onChange={(e) => setFiltroEspecialidad(e.target.value)}
          >
            <option value="">Todas las especialidades</option>
            {especialidades.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
        </div>

        {/* Fila 2: buscador del mismo ancho total */}
        <input
          type="text"
          className="form-control buscador-input"
          placeholder="🔍 Buscar por nombre, especialidad, ubicación..."
          value={filtroBusqueda}
          onChange={(e) => setFiltroBusqueda(e.target.value)}
        />
      </div>

      {/* Listado */}
      {psicologosFiltrados.length === 0 ? (
        <p className="text-muted">No se encontraron psicólogos con esos filtros.</p>
      ) : (
        <div className="psicologos-grid">
          {psicologosFiltrados.map((p) => (
            <div
              key={p.id || p._id}
              onClick={() => navigate(`/usuarios/${p.id || p._id}`)}
              style={{ cursor: "pointer" }}
            >
              <div className="psicologo-card">
                <div className="psicologo-header-info">
                  <img
                    src={renderAvatar(p)}
                    alt={p.nombre}
                    className="psicologo-avatar"
                    onError={(e) => { e.target.src = preview; }}
                  />
                  <div className="psicologo-nombre-especialidad">
                    <div className="psicologo-nombre-texto">
                      {formatearNombreAdaptativo(p.nombre, p.apellido)}
                    </div>
                    <span className="psicologo-badge-main">
                      {p.especialidad}
                    </span>
                  </div>
                </div>

                <div className="card-body">
                  <p className="card-text mb-1">
                    <strong className="text-muted">Ubicación:</strong> {p.ubicacion}
                  </p>

                  <p className="descripcion-text">
                    {p.descripcion || 'Sin descripción disponible.'}
                  </p>

                  <div className="met-btn-submit-container">
                    <BotonChatear
                      usuarioDestino={p}
                      abrirChat={abrirChat}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Psicologos;