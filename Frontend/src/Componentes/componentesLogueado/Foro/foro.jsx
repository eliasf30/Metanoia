// src/Componentes/componentesLogueado/Foro/foro.jsx

import { useState, useEffect } from "react";
import { useAuth } from "../../../context/useAuth";
import CrearPublicacion from "./crearPost.jsx";
import {
  obtenerFeed,
  eliminarPublicacion,
  fijarPublicacion,
} from "../../../services/publicacionesServices";
import "./foro.css";
import { useNavigate } from "react-router";
import preview from "../../../images/preview.png";
import logoMetanoia from "../../../assets/LOGO.png";
import BotonOpciones from "./post/BotonOpcionesPost/botonOpciones.jsx";
import formatearNombre from "../../../utils/formatearNombre.js";
import BotonLike from "./post/botonLike/botonLike.jsx";
import { useEmociones } from "../../../context/emocionesContext.jsx";

const LIMITE_MOVIL = 220;

function useMobile() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.innerWidth <= 768
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
}

function Foro({ mostrarCreacion, cerrarCreacion }) {
  const { usuario } = useAuth();
  const { emociones, emocionSeleccionada } = useEmociones();
  const isMobile = useMobile();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandidos, setExpandidos] = useState({});
  const [menuFijarAbierto, setMenuFijarAbierto] = useState(null);
  const [fijando, setFijando] = useState(null);
  const [busqueda, setBusqueda] = useState("");

  const API_URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
  const navigate = useNavigate();

  const esAdmin    = usuario?.rol === "ADMIN";
  const puedeCrear = usuario?.rol === "ADMIN" || usuario?.rol === "PSICOLOGO";

  const recargarPosts = async () => {
    setLoading(true);
    try {
      const data = await obtenerFeed();
      setPosts(data);
    } catch (error) {
      console.error("Error al cargar posts:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { recargarPosts(); }, [emocionSeleccionada]);

  useEffect(() => {
    const handler = () => setMenuFijarAbierto(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  const handleFijar = async (postId, posicion) => {
    setFijando(postId);
    setMenuFijarAbierto(null);
    setPosts(prev => prev.map(p => {
      if (p.id === postId) return { ...p, fijado: posicion };
      if (p.fijado === posicion && posicion > 0) return { ...p, fijado: 0 };
      return p;
    }));
    try {
      await fijarPublicacion(postId, posicion);
    } catch (err) {
      console.error("Error al fijar:", err);
      await recargarPosts();
    } finally {
      setFijando(null);
    }
  };

  const postsFiltrados = posts.filter((post) => {
    const matchEmocion = emocionSeleccionada
      ? post.emocionPrincipal === emocionSeleccionada ||
        post.emocionesSecundarias?.includes(emocionSeleccionada)
      : true;

    const q = busqueda.toLowerCase().trim();
    const matchBusqueda = q
      ? post.titulo?.toLowerCase().includes(q) ||
        post.contenido?.toLowerCase().includes(q)
      : true;

    return matchEmocion && matchBusqueda;
  });

  const postsOrdenados = [...postsFiltrados].sort((a, b) => {
    const fa = a.fijado || 0;
    const fb = b.fijado || 0;
    if (fa > 0 && fb === 0) return -1;
    if (fa === 0 && fb > 0) return 1;
    if (fa > 0 && fb > 0)   return fa - fb;
    return 0;
  });

  const handlePublicacionExitosa = () => {
    recargarPosts();
    if (cerrarCreacion) cerrarCreacion();
  };

  const toggleExpandir = (postId, e) => {
    e.stopPropagation();
    setExpandidos((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  return (
    <div className="foro">
      {!mostrarCreacion && (
        <h3 className="text-center" style={{ margin: "10px 0 16px 0" }}>
          Foro
        </h3>
      )}

      {/* ── Barra de búsqueda ── */}
      {!mostrarCreacion && (
        <div className="foro-busqueda-wrap">
          <div style={{ position: "relative" }}>
            <input
              type="text"
              className="form-control buscador-input"
              placeholder="🔍 Buscar publicación por título o contenido..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            {busqueda && (
              <button
                className="foro-busqueda-clear"
                onClick={() => setBusqueda("")}
                title="Limpiar búsqueda"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {puedeCrear && mostrarCreacion && (
        <div className="mb-4">
          <button
            className="btn btn-sm btn-outline-secondary mb-3"
            onClick={cerrarCreacion}
          >
            ← Volver al Foro
          </button>
          <CrearPublicacion onPublicar={handlePublicacionExitosa} />
        </div>
      )}

      {!mostrarCreacion && (
        <div className="lista-posts">
          {loading ? (
            <div className="text-center my-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Cargando...</span>
              </div>
              <p className="mt-2">Cargando publicaciones...</p>
            </div>
          ) : (
            <>
              {postsOrdenados.length === 0 ? (
                <p className="text-center text-muted my-5">
                  {busqueda
                    ? `No se encontraron publicaciones para "${busqueda}".`
                    : "No hay publicaciones para mostrar en este momento."}
                </p>
              ) : (
                postsOrdenados.map((post) => {
                  const fechaCreacion = new Date(post.createdAt).toLocaleDateString(
                    "es-AR",
                    {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    }
                  );

                  const contenidoLargo =
                    isMobile &&
                    post.contenido &&
                    post.contenido.length > LIMITE_MOVIL;
                  const estaExpandido = expandidos[post.id];
                  const contenidoMostrado =
                    contenidoLargo && !estaExpandido
                      ? post.contenido.slice(0, LIMITE_MOVIL).trimEnd() + "…"
                      : post.contenido;

                  const esAdminAutor = post.autor?.rol === "ADMIN";
                  const esViewer = usuario?.rol === "USUARIO" || usuario?.rol === "PSICOLOGO";
                  const nombreMostrado = esAdminAutor && esViewer
                    ? "Equipo Metanoia"
                    : formatearNombre(post.autor?.nombre, post.autor?.apellido);
                  const avatarMostrado = esAdminAutor && esViewer
                    ? logoMetanoia
                    : post.autor?.avatar
                      ? (post.autor.avatar.startsWith("http") ? post.autor.avatar : `${API_URL}/${post.autor.avatar}`)
                      : preview;
                  const clickAutor = (!esAdminAutor || !esViewer)
                    ? () => navigate(`/perfil/${post.autor.id}`)
                    : null;

                  return (
                    <div key={post.id} className="post" style={{ position: "relative" }}>

                      {post.fijado > 0 && (
                        <div style={{
                          position: "absolute", top: 10, left: 14,
                          fontSize: "0.72rem", color: post.fijado === 1 ? "#f0932b" : "#6c5ce7",
                          fontWeight: 700, display: "flex", alignItems: "center", gap: 3,
                          background: post.fijado === 1 ? "#fff8f0" : "#f5f3ff",
                          borderRadius: 6, padding: "2px 7px",
                        }}>
                          📌 {post.fijado === 1 ? "Fijado 1°" : "Fijado 2°"}
                        </div>
                      )}

                      {esAdmin && (
                        <div
                          style={{ position: "absolute", top: "15px", right: "52px", zIndex: 10 }}
                          onClick={e => e.stopPropagation()}
                        >
                          <button
                            onClick={(e) => { e.stopPropagation(); if (fijando !== post.id) setMenuFijarAbierto(menuFijarAbierto === post.id ? null : post.id); }}
                            title="Fijar publicación"
                            disabled={fijando === post.id}
                            style={{
                              background: "none", border: "none",
                              cursor: fijando === post.id ? "wait" : "pointer",
                              fontSize: "1.1rem", padding: "4px 6px", borderRadius: 6,
                              color: post.fijado > 0 ? "#f0932b" : "#aaa",
                              transition: "color 0.2s, transform 0.15s, opacity 0.15s",
                              transform: fijando === post.id ? "scale(0.85)" : "scale(1)",
                              opacity: fijando === post.id ? 0.5 : 1,
                            }}
                          >
                            {fijando === post.id ? "⏳" : "📌"}
                          </button>
                          {menuFijarAbierto === post.id && (
                            <div style={{
                              position: "absolute", top: "100%", right: 0,
                              background: "#fff", border: "1px solid #e0d9f5",
                              borderRadius: 10, boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                              padding: "6px 0", minWidth: 185, zIndex: 100,
                            }}>
                              {[
                                { label: "📌 Fijar en 1° lugar", pos: 1, disabled: post.fijado === 1, color: "#f0932b", bg: "#fff8f0" },
                                { label: "📌 Fijar en 2° lugar", pos: 2, disabled: post.fijado === 2, color: "#6c5ce7", bg: "#f5f3ff" },
                                { label: "🗂️ Desfijar",          pos: 0, disabled: post.fijado === 0, color: "#e17055", bg: "#fff2f0" },
                              ].map(({ label, pos, disabled, color, bg }) => (
                                <button
                                  key={pos}
                                  disabled={disabled}
                                  onClick={() => handleFijar(post.id, pos)}
                                  onMouseEnter={e => { if (!disabled) { e.currentTarget.style.background = bg; e.currentTarget.style.color = color; }}}
                                  onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = disabled ? "#ccc" : "#333"; }}
                                  style={{
                                    display: "block", width: "100%", textAlign: "left",
                                    padding: "9px 14px", background: "none", border: "none",
                                    fontSize: "0.83rem", cursor: disabled ? "default" : "pointer",
                                    color: disabled ? "#ccc" : "#333",
                                    fontWeight: disabled ? 400 : 500,
                                    transition: "background 0.15s, color 0.15s",
                                  }}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div
                        className="position-absolute"
                        style={{ top: "15px", right: "15px", zIndex: 10 }}
                      >
                        <BotonOpciones
                          id={post.id}
                          autorId={post.autor.id}
                          ambito="PUBLICACION"
                          tituloActual={post.titulo}
                          contenidoActual={post.contenido}
                          imagenUrlActual={
                            post.imagenUrl ? (post.imagenUrl.startsWith("http") ? post.imagenUrl : `${API_URL}/${post.imagenUrl}`) : null
                          }
                          onEditar={recargarPosts}
                          onEliminar={async (id) => {
                            try {
                              await eliminarPublicacion(id);
                              await recargarPosts();
                            } catch (err) {
                              console.error("Error al eliminar:", err);
                              throw err;
                            }
                          }}
                        />
                      </div>

                      <div
                        className="post-header"
                        onClick={clickAutor}
                        style={clickAutor ? { cursor: "pointer" } : { cursor: "default" }}
                      >
                        <img
                          src={avatarMostrado}
                          alt={nombreMostrado}
                          className="avatar"
                          style={esAdminAutor && esViewer ? { objectFit: "cover" } : {}}
                          onError={(e) => { e.target.src = preview; }}
                        />
                        <div className="post-author-info-columna">
                          <h4>{nombreMostrado}</h4>
                          <span className="fecha">{fechaCreacion}</span>
                        </div>
                      </div>

                      <div className="post-body">
                        <h3 className="post-titulo">{post.titulo}</h3>
                        <p className="post-contenido">{contenidoMostrado}</p>

                        {contenidoLargo && (
                          <button
                            className="btn-ver-mas"
                            onClick={(e) => toggleExpandir(post.id, e)}
                          >
                            {estaExpandido ? "Ver menos ▲" : "Ver más ▼"}
                          </button>
                        )}

                        {post.imagenUrl && (
                          <img
                            src={
                              post.imagenUrl.startsWith("http")
                                ? post.imagenUrl
                                : `${API_URL.replace(/\/$/, "")}/${post.imagenUrl.replace(/^\//, "")}`
                            }
                            alt="Contenido del post"
                            className="post-img"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.style.display = "none";
                            }}
                          />
                        )}

                        <div className="post-footer-row">
                          <div className="post-emociones" style={{ margin: 0 }}>
                            {post.emocionPrincipal && (
                              <span
                                className="emocion-principal badge me-2"
                                style={{
                                  backgroundColor:
                                    emociones.find(
                                      (e) => e.nombre === post.emocionPrincipal
                                    )?.color || "var(--color-met-primary-dark)",
                                }}
                              >
                                {post.emocionPrincipal}
                              </span>
                            )}
                            {post.emocionesSecundarias?.map((e, i) => (
                              <span key={i} className="emocion-secundaria badge bg-secondary me-1">
                                {e}
                              </span>
                            ))}
                          </div>

                          <div
                            style={{ display: "flex", alignItems: "center", gap: "12px" }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              className="btn-ver-post"
                              onClick={() => navigate(`/post/${post.id}`)}
                            >
                              Ver publicación <i className="bi bi-arrow-right"></i>
                            </button>
                            <span className="btn-like-sep" />
                            <BotonLike postId={post.id} />
                          </div>
                        </div>
                      </div>

                    </div>
                  );
                })
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default Foro;