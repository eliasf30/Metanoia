import { useState, useRef, useEffect } from "react"; 
import { useEmociones } from "../../../context/emocionesContext.jsx";
import "./principal.css";
import Foro from "../Foro/foro.jsx";
import Psicologos from "../Psicologos/psicologos.jsx";
import Recursos from "../Recursos/recursos.jsx";
import Noticias from "../Noticias/noticias.jsx";
import { useAuth } from "../../../context/useAuth.js";

function Principal({ abrirChat }) {
  const { emociones, emocionSeleccionada, setEmocionSeleccionada } = useEmociones();
  const { usuario } = useAuth();

  const [pagina, setPagina] = useState("Foro");
  const [mostrarCreacionForo, setMostrarCreacionForo] = useState(false);
  const [mostrarCreacionNoticia, setMostrarCreacionNoticia] = useState(false);

  const contenidoRef = useRef(null);

  const puedeCrear = usuario?.rol === "ADMIN" || usuario?.rol === "PSICOLOGO";

  const toggleEmocion = (e) => {
    if (emocionSeleccionada === e.nombre) {
      setEmocionSeleccionada(null);
    } else {
      setEmocionSeleccionada(e.nombre);
    }
  };

  const paginas = [
    { nombre: "Foro" },
    { nombre: "Psicólogos" },
    { nombre: "Recursos" },
    { nombre: "Noticias" },
  ];

  const handleCrearSeleccion = () => {
    if (pagina === "Foro") {
      setMostrarCreacionForo(true);
      setMostrarCreacionNoticia(false);
    } else if (pagina === "Noticias") {
      setMostrarCreacionNoticia(true);
      setMostrarCreacionForo(false);
    }
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const cerrarCreacionNoticia = () => setMostrarCreacionNoticia(false);
  const cerrarCreacionForo = () => setMostrarCreacionForo(false);

  const handlePageChange = (nombrePagina) => {
    setPagina(nombrePagina);
    setMostrarCreacionForo(false);
    setMostrarCreacionNoticia(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="principal">
      <h5 className="text-center">¿Qué emoción predomina hoy?</h5>

      {/* EMOCIONES */}
      <div className="emotions-container">
        {emociones.map((e) => (
          <button
            key={e.nombre}
            className={`emotion-button ${emocionSeleccionada === e.nombre ? "selected" : ""}`}
            style={{
              borderColor: e.color,
              backgroundColor: emocionSeleccionada === e.nombre ? e.color : "white",
              color: emocionSeleccionada === e.nombre ? "white" : e.color,
            }}
            onClick={() => toggleEmocion(e)}
          >
            <div className="nombre">{e.nombre}</div>
          </button>
        ))}
      </div>

      {/* BARRA DE PÁGINAS */}
      <div className="pages-bar">
        <div className="pages-tabs">
          {paginas.map((p) => (
            <div
              key={p.nombre}
              className={`page-tab ${pagina === p.nombre ? "active" : ""}`}
              onClick={() => handlePageChange(p.nombre)}
            >
              <div className="page-nombre">{p.nombre}</div>
            </div>
          ))}
        </div>
      </div>

      {/* BOTÓN CREAR ABAJO DE LA BARRA */}
      {puedeCrear && (pagina === "Foro" || pagina === "Noticias") && (
        <div className="crear-wrapper">
          <button
            className="met-btn-nueva-seccion"
            onClick={handleCrearSeleccion}
          >
            <i className="bi bi-plus-lg me-1"></i>
            {pagina === "Foro" ? "Nueva Publicación" : "Nueva Noticia"}
          </button>
        </div>
      )}

      {/* CONTENIDO */}
      <div className="pagina-contenido" ref={contenidoRef}>
        {pagina === "Noticias" && (
          <Noticias
            mostrarCreacion={mostrarCreacionNoticia}
            cerrarCreacion={cerrarCreacionNoticia}
          />
        )}

        {pagina === "Foro" && (
          <Foro
            mostrarCreacion={mostrarCreacionForo}
            cerrarCreacion={cerrarCreacionForo}
          />
        )}

        {pagina === "Psicólogos" && <Psicologos abrirChat={abrirChat} />}
        {pagina === "Recursos" && <Recursos />}
      </div>
    </div>
  );
}

export default Principal;