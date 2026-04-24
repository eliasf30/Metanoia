import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import {
  obtenerPublicacion,
  eliminarComentario,
  editarComentario,
  cambiarVisibilidadComentario,
  crearRespuestaPrivada,
  eliminarRespuestaPrivada,
} from "../../../../services/publicacionesServices.js";
import { crearReporte } from "../../../../services/reportesServices.js";
import { obtenerAlertas, marcarAlertaComoRevisada } from "../../../../services/alertaServices.js";
import { useAuth } from "../../../../context/useAuth";
import ComentarPost from "./comentarPost.jsx";
import preview from "../../../../images/preview.png";
import logoMetanoia from "../../../../assets/LOGO.png";
import Swal from "sweetalert2";
import BotonLike from "./botonLike/botonLike";
import BotonOpciones from "./BotonOpcionesPost/botonOpciones.jsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEllipsisV,
  faTrash,
  faFlag,
  faReply,
  faLock,
  faPencil,
  faEyeSlash,
  faEye,
} from "@fortawesome/free-solid-svg-icons";
import "./post.css";

function Post() {
  const { id } = useParams();
  const [post, setPost]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuAbierto, setMenuAbierto] = useState(null);

  const [mostrarModalReporte, setMostrarModalReporte] = useState(false);
  const [razon, setRazon]                             = useState("");
  const [comentarioSeleccionado, setComentarioSeleccionado] = useState(null);

  const [editandoComentario, setEditandoComentario]   = useState(null);
  const [textoEdicion, setTextoEdicion]               = useState("");
  const [guardandoEdicion, setGuardandoEdicion]       = useState(false);

  const [respondiendo, setRespondiendo]               = useState(null);
  const [textoRespuesta, setTextoRespuesta]           = useState("");
  const [cargandoRespuesta, setCargandoRespuesta]     = useState(false);

  const menuRef            = useRef(null);
  const menuComentariosRef = useRef(null);

  const location    = useLocation();
  const { usuario } = useAuth();
  const API_URL     = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
  const navigate    = useNavigate();

  const esProfesional = ["ADMIN", "PSICOLOGO"].includes(usuario?.rol);

  // ── Carga ─────────────────────────────────────────────────────────────────
  const fetchPost = async () => {
    try {
      const data = await obtenerPublicacion(id);
      setPost(data);
    } catch (error) {
      console.error("Error al cargar publicación:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPost(); }, [id]);

  useEffect(() => {
    const handleClickFuera = (e) => {
      const clickEnPostPrincipal = menuRef.current?.contains(e.target);
      const clickEnComentarios   = menuComentariosRef.current?.contains(e.target);
      if (!clickEnPostPrincipal && !clickEnComentarios) setMenuAbierto(null);
    };
    document.addEventListener("mousedown", handleClickFuera);
    return () => document.removeEventListener("mousedown", handleClickFuera);
  }, []);

  // ── Scroll + highlight al comentario desde el panel de alertas ────────────
  useEffect(() => {
    if (!post) return;
    const comentarioId = new URLSearchParams(location.search).get("comentario");
    if (comentarioId) {
      setTimeout(() => {
        const el = document.getElementById(`comentario-${comentarioId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("comentario-destacado");
          // Mantener la clase 6 segundos para que la animación sea visible
          setTimeout(() => el.classList.remove("comentario-destacado"), 6000);
        }
      }, 300);
    }
  }, [location, post]);

  // ── Eliminar comentario ────────────────────────────────────────────────────
  const handleEliminarComentario = async (comentarioId) => {
    const result = await Swal.fire({
      title: "¿Estás seguro?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });
    if (result.isConfirmed) {
      try {
        await eliminarComentario(comentarioId);
        await fetchPost();
        Swal.fire("Eliminado", "El comentario ha sido eliminado.", "success");
      } catch (error) {
        console.error("Error al eliminar comentario:", error);
        Swal.fire("Error", "No se pudo eliminar el comentario.", "error");
      }
    }
  };

  // ── Editar comentario ──────────────────────────────────────────────────────
  const abrirEdicionComentario = (comentario) => {
    setMenuAbierto(null);
    setEditandoComentario(comentario.id);
    setTextoEdicion(comentario.contenido);
  };

  const handleGuardarEdicion = async (comentarioId) => {
    if (!textoEdicion.trim()) return;
    setGuardandoEdicion(true);
    try {
      await editarComentario(comentarioId, textoEdicion.trim());
      setEditandoComentario(null);
      setTextoEdicion("");
      await fetchPost();
    } catch (error) {
      console.error("Error al editar comentario:", error);
      Swal.fire({ icon: "error", title: "Error", text: "No se pudo guardar el comentario.", timer: 2000, showConfirmButton: false });
    } finally {
      setGuardandoEdicion(false);
    }
  };

  // ── Cambiar visibilidad ────────────────────────────────────────────────────
  // Cuando se hace VISIBLE → marca como revisadas todas las alertas activas
  // vinculadas a ese comentario (las saca del panel)
  const handleCambiarVisibilidad = async (comentario) => {
    const nuevoEstado = !comentario.oculto;
    const accion      = nuevoEstado ? "ocultar" : "hacer visible";
    const result = await Swal.fire({
      title: `¿Querés ${accion} este comentario?`,
      text: nuevoEstado
        ? "El comentario quedará oculto para los usuarios normales."
        : "El comentario volverá a ser visible para todos.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: nuevoEstado ? "Sí, ocultar" : "Sí, hacer visible",
      cancelButtonText: "Cancelar",
      confirmButtonColor: nuevoEstado ? "#d97706" : "#16a34a",
    });
    if (result.isConfirmed) {
      try {
        await cambiarVisibilidadComentario(comentario.id, nuevoEstado);
        await fetchPost();
        // Si se OCULTA manualmente por un profesional → crear reporte en panel de alertas
        if (nuevoEstado) {
          try {
            // Omitimos idReportante: el backend puede rechazar el reporte si detecta
            // que el profesional es "autor" de algo. Al no enviarlo, queda como acción
            // de sistema/moderación y no dispara validaciones de auto-reporte.
            await crearReporte({
              ambito:     "COMENTARIO",
              idObjetivo: comentario.id,
              razon:      "Ocultado manualmente por profesional",
            });
          } catch (reportErr) {
            // Logueamos el error real para facilitar debug en backend
            console.warn(
              "No se pudo crear reporte al ocultar comentario:",
              reportErr?.response?.status,
              reportErr?.response?.data
            );
          }
        }
        // Si se hace VISIBLE → resolver alertas activas vinculadas (las saca del panel)
        if (!nuevoEstado) {
          try {
            // obtenerAlertas() sin parámetros devuelve solo PENDIENTE/ANALIZANDO
            const alertasActivas = await obtenerAlertas();
            const vinculadas = alertasActivas.filter((a) => a.comentarioId === comentario.id);
            if (vinculadas.length > 0) {
              await Promise.all(
                vinculadas.map((a) => marcarAlertaComoRevisada(a.id, { accionTomada: "VISIBLE" }))
              );
            }
          } catch (e) {
            console.warn("No se pudieron resolver alertas vinculadas:", e);
          }
        }
      } catch (error) {
        console.error("Error al cambiar visibilidad:", error);
        Swal.fire({ icon: "error", title: "Error", text: "No se pudo cambiar la visibilidad.", timer: 2000, showConfirmButton: false });
      }
    }
  };

  // ── Reporte ────────────────────────────────────────────────────────────────
  const handleAbrirModalReporte = async (comentarioId) => {
    setMenuAbierto(null);
    const confirmacion = await Swal.fire({
      title: "¿Estás seguro de reportar?",
      text: "Se abrirá un formulario para que selecciones el motivo.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, reportar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6c757d",
    });
    if (confirmacion.isConfirmed) {
      setComentarioSeleccionado(comentarioId);
      setMostrarModalReporte(true);
    }
  };

  const handleEnviarReporte = async () => {
    if (!razon) { Swal.fire("Seleccioná un motivo antes de enviar.", "", "warning"); return; }
    try {
      await crearReporte({ ambito: "COMENTARIO", idObjetivo: comentarioSeleccionado, idReportante: usuario?.id, razon });
      Swal.fire({ icon: "success", title: "Reporte enviado", text: "Tu reporte fue enviado correctamente.", timer: 2000, showConfirmButton: false });
      setMostrarModalReporte(false);
      setRazon("");
      setComentarioSeleccionado(null);
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Ya reportaste esto o ocurrió un problema.", timer: 2000, showConfirmButton: false });
      setMostrarModalReporte(false);
      setRazon("");
      setComentarioSeleccionado(null);
    }
  };

  // ── Respuesta privada ──────────────────────────────────────────────────────
  const toggleResponder = (comentarioId) => {
    if (respondiendo === comentarioId) {
      setRespondiendo(null);
      setTextoRespuesta("");
    } else {
      setRespondiendo(comentarioId);
      setTextoRespuesta("");
    }
  };

  const handleEnviarRespuesta = async (comentarioId) => {
    if (!textoRespuesta.trim()) return;
    setCargandoRespuesta(true);
    try {
      await crearRespuestaPrivada(comentarioId, textoRespuesta.trim());
      setTextoRespuesta("");
      setRespondiendo(null);
      await fetchPost();
    } catch (error) {
      console.error("Error al enviar respuesta privada:", error);
      Swal.fire({ icon: "error", title: "Error", text: "No se pudo enviar la respuesta.", timer: 2000, showConfirmButton: false });
    } finally {
      setCargandoRespuesta(false);
    }
  };

  // ── Eliminar respuesta privada ─────────────────────────────────────────────
  const handleEliminarRespuesta = async (respuestaId) => {
    const result = await Swal.fire({
      title: "¿Eliminar este mensaje?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });
    if (result.isConfirmed) {
      try {
        await eliminarRespuestaPrivada(respuestaId);
        await fetchPost();
      } catch {
        Swal.fire("Error", "No se pudo eliminar el mensaje.", "error");
      }
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) return <p className="mt-4">Cargando publicación...</p>;
  if (!post)   return <p className="mt-4">Publicación no encontrada</p>;

  const fechaPost    = new Date(post.createdAt).toLocaleString();
  const esAdminAutor = post.autor?.rol === "ADMIN";
  const esViewer     = usuario?.rol !== "ADMIN";

  const nombreAutorPost = esAdminAutor && esViewer
    ? "Equipo Metanoia"
    : `${post.autor.nombre} ${post.autor.apellido}`;
  const avatarAutorPost = esAdminAutor && esViewer
    ? logoMetanoia
    : post.autor.avatar ? (post.autor.avatar.startsWith("http") ? post.autor.avatar : `${API_URL}/${post.autor.avatar}`) : preview;
  const clickAutorPost  = esAdminAutor && esViewer
    ? undefined
    : () => navigate(`/usuarios/${post.autor.id}`);

  return (
    <>
      <div className="post-back-align-wrap">
        <button
          type="button"
          className="btn btn-outline-secondary post-back-button"
          onClick={() => navigate(-1)}
        >
          ← Volver
        </button>
      </div>

      {/* ── Detalle del post ── */}
      <div className="detalle-post">
        <div className="post-header-detail">
          <div
            className="post-header-left"
            onClick={clickAutorPost}
            style={clickAutorPost ? { cursor: "pointer" } : { cursor: "default" }}
          >
            <img
              className="avatar"
              src={avatarAutorPost}
              alt={nombreAutorPost}
              style={esAdminAutor && esViewer ? { objectFit: "cover" } : {}}
            />
            <div className="autor-info">
              <span className="autor-nombre">{nombreAutorPost}</span>
              <span className="fecha">{fechaPost}</span>
            </div>
          </div>

          <div className="post-header-right" ref={menuRef}>
            <BotonOpciones
              id={post.id}
              autorId={post.autor.id}
              onEliminar={() => navigate("/principal")}
              onEditar={fetchPost}
              tituloActual={post.titulo}
              contenidoActual={post.contenido}
              imagenUrlActual={post.imagenUrl ? (post.imagenUrl.startsWith("http") ? post.imagenUrl : `${API_URL}/${post.imagenUrl}`) : null}
              ambito="PUBLICACION"
            />
          </div>
        </div>

        <h2 className="post-titulo">{post.titulo}</h2>
        <p className="post-contenido">{post.contenido}</p>

        {post.imagenUrl && (
          <img
            className="post-img"
            src={
              post.imagenUrl.startsWith("http")
                ? post.imagenUrl
                : `${API_URL.replace(/\/$/, "")}/${post.imagenUrl.replace(/^\//, "")}`
            }
            alt="post"
            onError={(e) => {
              e.target.onerror = null;
              e.target.style.display = "none";
            }}
          />
        )}

        <div className="acciones-post">
          <BotonLike postId={id} />
        </div>
      </div>

      {/* ── Comentarios ── */}
      <div className="comentarios-div">
        {!esProfesional && <ComentarPost postId={id} onComentar={fetchPost} />}

        <div className="comentarios" ref={menuComentariosRef}>
          <h3 className="mt-3 fw-light">
            Comentarios ({post.Comentario.length})
          </h3>

          {post.Comentario.slice().reverse().map((c) => {
            const fechaComentario = new Date(c.createdAt).toLocaleDateString("es-AR", {
              year: "numeric", month: "2-digit", day: "2-digit",
              hour: "2-digit", minute: "2-digit", hour12: false,
            });

            const puedeEliminar     = usuario?.rol === "ADMIN" || usuario?.id === c.autor.id;
            const puedeEditar       = usuario?.id === c.autor.id || usuario?.rol === "ADMIN";
            // No se puede reportar el propio comentario
            const puedeReportar     = usuario?.id !== c.autor.id;
            const estaEditando      = editandoComentario === c.id;
            const respuestasVisible = c.RespuestaPrivada || [];

            return (
              <div
                key={c.id}
                id={`comentario-${c.id}`}
                className={`comentario position-relative${(c.oculto && esProfesional) ? " comentario-oculto-wrap" : ""}`}
                style={{ flexDirection: "column", gap: 0 }}
              >
                {/* Banner "comentario oculto" — solo para profesionales */}
                {c.oculto && esProfesional && (
                  <div className="badge-oculto-banner">
                    <FontAwesomeIcon icon={faEyeSlash} />
                    <span>
                      Este comentario está <strong>oculto</strong> para los usuarios normales
                      (fue detectado como contenido de riesgo).
                    </span>
                    <button
                      className="btn-hacer-visible"
                      onClick={() => handleCambiarVisibilidad(c)}
                    >
                      <FontAwesomeIcon icon={faEye} /> Hacer visible
                    </button>
                  </div>
                )}

                {/* Fila principal */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", width: "100%" }}>
                  {(() => {
                    const esMiComentarioAnonimo = c.anonimo && usuario?.id === c.autor.id;
                    return (
                      <img
                        src={c.anonimo ? preview : (c.autor.avatar ? (c.autor.avatar.startsWith("http") ? c.autor.avatar : `${API_URL}/${c.autor.avatar}`) : preview)}
                        onClick={() => !c.anonimo && navigate(`/usuarios/${c.autor.id}`)}
                        alt={c.anonimo ? "Anónimo" : c.autor.nombre}
                        onError={(e) => { e.target.src = preview; }}
                        style={{
                          width: "40px", height: "40px", minWidth: "40px",
                          objectFit: "cover", borderRadius: "50%", flexShrink: 0,
                          ...(c.anonimo
                            ? { cursor: "default", filter: "grayscale(100%) opacity(0.55)" }
                            : { cursor: "pointer" }),
                        }}
                      />
                    );
                  })()}

                  <div className="comentario-contenido">
                    <div
                      className="comentario-header"
                      onClick={() => !c.anonimo && navigate(`/usuarios/${c.autor.id}`)}
                      style={c.anonimo ? { cursor: "default" } : {}}
                    >
                      <span className="autor-nombre" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        {c.anonimo ? "Anónimo" : `${c.autor.nombre} ${c.autor.apellido}`}
                        {c.anonimo && usuario?.id === c.autor.id && (
                          <span className="badge-es-tuyo" title="Este comentario es tuyo">vos</span>
                        )}
                      </span>
                      <span className="fecha-comentario">{fechaComentario}</span>
                    </div>

                    {estaEditando ? (
                      <div className="form-edicion-comentario">
                        <textarea
                          className="edicion-textarea"
                          value={textoEdicion}
                          onChange={(e) => setTextoEdicion(e.target.value)}
                          maxLength={300}
                          rows={3}
                          autoFocus
                        />
                        <div className="edicion-footer">
                          <span className="edicion-contador">{textoEdicion.length}/300</span>
                          <div className="edicion-botones">
                            <button
                              className="btn-edicion-cancelar"
                              onClick={() => { setEditandoComentario(null); setTextoEdicion(""); }}
                            >
                              Cancelar
                            </button>
                            <button
                              className="btn-edicion-guardar"
                              onClick={() => handleGuardarEdicion(c.id)}
                              disabled={guardandoEdicion || !textoEdicion.trim()}
                            >
                              {guardandoEdicion ? "Guardando..." : "Guardar"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="comentario-texto">{c.contenido}</p>
                    )}
                  </div>

                  {/* Menú tres puntos */}
                  <div className="comentario-opciones">
                    <button
                      className="btn-opciones"
                      onClick={() => setMenuAbierto(menuAbierto === c.id ? null : c.id)}
                    >
                      <FontAwesomeIcon icon={faEllipsisV} />
                    </button>

                    {menuAbierto === c.id && (
                      <div className="menu-opciones">
                        {puedeReportar && (
                          <button className="opcion reportar" onClick={() => handleAbrirModalReporte(c.id)}>
                            <FontAwesomeIcon icon={faFlag} />
                            <span>Reportar</span>
                          </button>
                        )}

                        {puedeEditar && (
                          <button className="opcion editar" onClick={() => abrirEdicionComentario(c)}>
                            <FontAwesomeIcon icon={faPencil} />
                            <span>Editar</span>
                          </button>
                        )}

                        {esProfesional && (
                          <button
                            className={`opcion ${c.oculto ? "visibilizar" : "ocultar"}`}
                            onClick={() => { setMenuAbierto(null); handleCambiarVisibilidad(c); }}
                          >
                            <FontAwesomeIcon icon={c.oculto ? faEye : faEyeSlash} />
                            <span>{c.oculto ? "Hacer visible" : "Ocultar"}</span>
                          </button>
                        )}

                        {puedeEliminar && (
                          <button className="opcion eliminar" onClick={() => handleEliminarComentario(c.id)}>
                            <FontAwesomeIcon icon={faTrash} />
                            <span>Eliminar</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Formulario respuesta privada inline */}
                {respondiendo === c.id && (
                  <div className="form-respuesta-privada">
                    <div className="respuesta-privada-aviso">
                      <FontAwesomeIcon icon={faLock} />
                      <span>
                        Este mensaje será <strong>privado</strong>. Solo psicólogos y admins podrán verlo.
                      </span>
                    </div>
                    <textarea
                      className="respuesta-textarea"
                      placeholder="Escribí tu respuesta privada..."
                      value={textoRespuesta}
                      onChange={(e) => setTextoRespuesta(e.target.value)}
                      maxLength={500}
                      rows={3}
                    />
                    <div className="respuesta-footer">
                      <span className="respuesta-contador">{textoRespuesta.length}/500</span>
                      <div className="respuesta-botones">
                        <button
                          className="btn-resp-cancelar"
                          onClick={() => { setRespondiendo(null); setTextoRespuesta(""); }}
                        >
                          Cancelar
                        </button>
                        <button
                          className="btn-resp-enviar"
                          onClick={() => handleEnviarRespuesta(c.id)}
                          disabled={cargandoRespuesta || !textoRespuesta.trim()}
                        >
                          <FontAwesomeIcon icon={faLock} />
                          {cargandoRespuesta ? "Enviando..." : "Enviar en privado"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Respuestas privadas existentes */}
                {respuestasVisible.length > 0 && (
                  <div className="respuestas-privadas-wrap">
                    {respuestasVisible.map((r) => {
                      const fechaResp = new Date(r.createdAt).toLocaleDateString("es-AR", {
                        year: "numeric", month: "2-digit", day: "2-digit",
                        hour: "2-digit", minute: "2-digit", hour12: false,
                      });
                      const puedeEliminarResp = usuario?.rol === "ADMIN" || usuario?.id === r.autorId;

                      return (
                        <div key={r.id} className="respuesta-privada-item">
                          <div className="respuesta-privada-badge">
                            <FontAwesomeIcon icon={faLock} />
                            <span>
                              Mensaje privado ·{" "}
                              {esProfesional
                                ? "Solo visible para psicólogos y admins"
                                : "Solo visible para vos y los psicólogos"}
                            </span>
                          </div>
                          <div className="respuesta-privada-contenido">
                            <img
                              src={r.autor.avatar ? (r.autor.avatar.startsWith("http") ? r.autor.avatar : `${API_URL}/${r.autor.avatar}`) : preview}
                              alt={r.autor.nombre}
                              className="respuesta-avatar"
                              onError={(e) => { e.target.src = preview; }}
                            />
                            <div className="respuesta-info">
                              <div className="respuesta-header">
                                <span className="respuesta-autor-nombre">
                                  {r.autor.nombre} {r.autor.apellido}
                                </span>
                                <span className="respuesta-rol-badge">
                                  {r.autor.rol === "ADMIN" ? "Admin" : "Psicólogo/a"}
                                </span>
                                <span className="respuesta-fecha">{fechaResp}</span>
                              </div>
                              <p className="respuesta-texto">{r.contenido}</p>
                            </div>
                            {puedeEliminarResp && (
                              <button
                                className="btn-respuesta-eliminar"
                                onClick={() => handleEliminarRespuesta(r.id)}
                                title="Eliminar respuesta"
                              >
                                <FontAwesomeIcon icon={faTrash} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal reporte */}
      {mostrarModalReporte && (
        <div className="modal-reporte-overlay">
          <div className="modal-reporte">
            <h3>Reportar comentario</h3>
            <p>Seleccioná el motivo del reporte:</p>
            <select value={razon} onChange={(e) => setRazon(e.target.value)} className="select-razon">
              <option value="">-- Seleccionar motivo --</option>
              <option value="Contenido inapropiado">Contenido inapropiado</option>
              <option value="Acoso o bullying">Acoso o bullying</option>
              <option value="Discurso de odio">Discurso de odio</option>
              <option value="Spam o publicidad">Spam o publicidad</option>
            </select>
            <div className="modal-botones">
              <button className="btn-cancelar" onClick={() => setMostrarModalReporte(false)}>Cancelar</button>
              <button className="btn-enviar" onClick={handleEnviarReporte}>Enviar reporte</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Post;