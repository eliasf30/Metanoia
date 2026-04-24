// src/Componentes/Admin/PanelAlertas.jsx

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  obtenerAlertas,
  marcarAlertaComoAnalizando,
  marcarAlertaComoRevisada,
  liberarAlerta,
  eliminarAlerta,
  marcarAlertaVista,
  desmarcarAlertaVista,
} from "../../services/alertaServices";
import { obtenerUsuario } from "../../services/usuariosServices";
import "./panelAlertas.css";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/useAuth";
import { obtenerPublicacionDeComentario } from "../../services/publicacionesServices";
import { toast } from "react-toastify";

function normalizar(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function nombreCorto(nombreCompleto) {
  if (!nombreCompleto) return "";
  const partes = nombreCompleto.trim().split(/\s+/);
  if (partes.length <= 2) return nombreCompleto;
  return `${partes[0]} ${partes[1]}`;
}

function formatFechaCorta(iso) {
  if (!iso) return null;
  const d    = new Date(iso);
  const dia  = String(d.getDate()).padStart(2, "0");
  const mes  = String(d.getMonth() + 1).padStart(2, "0");
  const anio = d.getFullYear();
  const h    = String(d.getHours()).padStart(2, "0");
  const m    = String(d.getMinutes()).padStart(2, "0");
  return { fecha: `${dia}/${mes}/${anio}`, hora: `${h}:${m}` };
}

function rolLabel(rol) {
  if (!rol) return null;
  if (rol === "ADMIN") return "Equipo Metanoia";
  if (rol === "PSICOLOGO" || rol === "PSICÓLOGO") return "Psicólogo/a";
  return "Consultante";
}

function parsearLog(notasAnalisis) {
  try { return JSON.parse(notasAnalisis || "[]"); } catch { return []; }
}

function construirTimelineMensajes(alertas) {
  const items = [];
  alertas.forEach((a) => {
    items.push({ tipo: "ALERTA", fecha: a.creadaEn, data: a });
  });
  const vistos = new Set();
  alertas.forEach((a) => {
    const log = parsearLog(a.notasAnalisis);
    log.forEach((entrada) => {
      if (entrada.tipo === "LIBERADO" || entrada.tipo === "TOMADO") {
        const key = `${entrada.tipo}|${entrada.autor}|${entrada.fecha}`;
        if (!vistos.has(key)) {
          vistos.add(key);
          items.push({
            tipo: "EVENTO",
            subtipo: entrada.tipo,
            nombre: entrada.autor || "—",
            fecha: entrada.fecha,
          });
        }
      }
    });
  });
  return items.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
}

function construirEventos(alertas) {
  const evs = [];
  const vistos = new Set();
  alertas.forEach((a) => {
    const log = parsearLog(a.notasAnalisis);
    log.forEach((entrada) => {
      if (entrada.tipo === "LIBERADO" || entrada.tipo === "TOMADO") {
        const key = `${entrada.tipo}|${entrada.autor}|${entrada.fecha}`;
        if (!vistos.has(key)) {
          vistos.add(key);
          evs.push({ subtipo: entrada.tipo, nombre: entrada.autor || "—", fecha: entrada.fecha });
        }
      }
    });
  });
  return evs.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
}

const VITE_API = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";

// ── Botón visto solo lectura (candado) ────────────────────────────────────────
function BtnVistoSoloLectura({ visto }) {
  const [mostrando, setMostrando] = useState("check");

  const handleClick = () => {
    if (mostrando === "lock") return;
    setMostrando("lock");
    setTimeout(() => setMostrando("check"), 900);
  };

  const esLock = mostrando === "lock";

  return (
    <button
      className={`btn-visto${visto ? " btn-visto-activo" : ""} btn-visto-readonly${esLock ? " btn-visto-shake" : ""}`}
      onClick={handleClick}
      title="Solo el responsable del caso puede marcar como visto"
    >
      {esLock
        ? <i className="bi bi-lock-fill btn-visto-lock-icon" />
        : <i className={`bi bi-check-circle${visto ? "-fill" : ""}`} />
      }
    </button>
  );
}

// ── Botón Ir cuando el comentario fue eliminado (tooltip + shake) ─────────────
function BtnIrEliminado() {
  const [activo, setActivo]   = useState(false);
  const [coords, setCoords]   = useState({ top: 0, left: 0 });
  const btnRef                = useRef(null);

  const handleClick = () => {
    if (activo) return;
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setCoords({
        top:  rect.top - 36,
        left: rect.left + rect.width / 2,
      });
    }
    setActivo(true);
    setTimeout(() => setActivo(false), 1800);
  };

  return (
    <div className="btn-ir-eliminado-wrap">
      {activo && (
        <div
          className="btn-ir-tooltip"
          style={{ top: coords.top, left: coords.left }}
        >
          Mensaje eliminado
        </div>
      )}
      <button
        ref={btnRef}
        className={`btn-accion btn-accion-ir btn-accion-eliminado${activo ? " btn-ir-shake" : ""}`}
        onClick={handleClick}
      >
        <i className={activo ? "bi bi-trash3-fill" : "bi bi-box-arrow-up-right"} />
      </button>
    </div>
  );
}

function IconoLibroAbierto({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 6C10 4.5 7.5 4 5 4.5V20c2.5-.5 5 0 7 1.5" />
      <path d="M12 6c2-1.5 4.5-2 7-1.5V20c-2.5-.5-5 0-7 1.5" />
      <line x1="12" y1="6" x2="12" y2="21.5" />
    </svg>
  );
}

function IconoLibroCerrado({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="14" height="20" rx="2" fill="currentColor" fillOpacity="0.15" />
      <rect x="4" y="2" width="14" height="20" rx="2" />
      <line x1="8" y1="2" x2="8" y2="22" />
      <line x1="11" y1="7" x2="16" y2="7" />
      <line x1="11" y1="11" x2="16" y2="11" />
      <line x1="11" y1="15" x2="14" y2="15" />
    </svg>
  );
}

function ModalTomarCaso({ consultante, alertaRef, alertasConsultante, usuario, onTomar, onDejar, onCerrar }) {
  const nombreUsuario = `${consultante.nombre} ${consultante.apellido}`;
  const tipoUsuario   = rolLabel(consultante.usuarioRol);
  const esMiCaso      = alertaRef?.analizandoPor === usuario?.id;
  const estaTomado    = !!alertaRef?.analizandoPor;
  const eventos = useMemo(() => construirEventos(alertasConsultante), [alertasConsultante]);

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-revision modal-tomar-caso" onClick={(e) => e.stopPropagation()}>
        <div className="modal-revision-header">
          <h3>Gestionar caso</h3>
          <button className="modal-cerrar" onClick={onCerrar}>✕</button>
        </div>
        <div className="modal-revision-body">
          <div className="modal-tomar-usuario">
            <span className="modal-tomar-nombre">{nombreUsuario}</span>
            {tipoUsuario && <span className="modal-tomar-tipo">{tipoUsuario}</span>}
          </div>
          {estaTomado && (
            <div className={`modal-tomar-estado${esMiCaso ? " modal-tomar-estado-mio" : " modal-tomar-estado-otro"}`}>
              <i className={`bi ${esMiCaso ? "bi-person-fill-check" : "bi-lock-fill"}`} />
              <span>
                {esMiCaso
                  ? "Este caso es tuyo"
                  : `Tomado por ${nombreCorto(alertaRef.analizandoPorNombre)}`}
              </span>
            </div>
          )}
          {eventos.length > 0 ? (
            <div className="modal-historial-wrap">
              {eventos.map((ev, i) => {
                const fc = formatFechaCorta(ev.fecha);
                const esTomado = ev.subtipo === "TOMADO";
                return (
                  <span key={i} className={`evento-analista-linea${esTomado ? " evt-tomado" : " evt-dejado"}`} style={{ display: "block", margin: "3px 0" }}>
                    {esTomado ? `${nombreCorto(ev.nombre)} tomó el caso` : `${nombreCorto(ev.nombre)} liberó el caso`}
                    {fc && <> · {fc.fecha} {fc.hora}</>}
                  </span>
                );
              })}
            </div>
          ) : (
            <p style={{ fontSize: "0.78rem", color: "#9ca3af", textAlign: "center", margin: "12px 0 0" }}>Sin historial aún.</p>
          )}
        </div>
        <div className="modal-revision-footer">
          <div className="modal-footer-fila modal-footer-acciones">
            <button className="btn-modal btn-modal-cerrar" onClick={onCerrar}>Cerrar</button>
            {!estaTomado && (
              <button className="btn-modal btn-modal-tomar" onClick={onTomar}>
                <i className="bi bi-person-fill-check" /> Tomar caso
              </button>
            )}
            {esMiCaso && (
              <button className="btn-modal btn-modal-liberar" onClick={onDejar}>
                <i className="bi bi-unlock" /> Dejar caso
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  SECCIÓN CONSULTANTE
// ─────────────────────────────────────────────────────────────────────────────
function SeccionConsultante({
  consultante,
  onVolver,
  onToggleVisto,
  vistandoIds,
  estadosComentarios,
  onIrComentario,
  onMarcarRevisado,
  onEliminarAlerta,
  usuario,
  alertaRef,
  onAbrirModalGestionar,
}) {
  const [datosUsuario, setDatosUsuario]       = useState(null);
  const [cargandoUsuario, setCargandoUsuario] = useState(true);
  const [ordenCrono, setOrdenCrono]           = useState("desc");

  useEffect(() => {
    let cancelado = false;
    const fetchUser = async () => {
      try {
        setCargandoUsuario(true);
        const data = await obtenerUsuario(consultante.usuarioId);
        if (!cancelado) setDatosUsuario(data);
      } catch {
        if (!cancelado) setDatosUsuario(null);
      } finally {
        if (!cancelado) setCargandoUsuario(false);
      }
    };
    fetchUser();
    return () => { cancelado = true; };
  }, [consultante.usuarioId]);

  const avatarSrc = useMemo(() => {
    const av = datosUsuario?.avatar || datosUsuario?.foto || datosUsuario?.imagen;
    if (!av) return null;
    return av.startsWith("http") ? av : `${VITE_API}/${av}`;
  }, [datosUsuario]);

  const esPsicologo    = usuario?.rol === "PSICOLOGO";
  const esMiCaso       = alertaRef?.analizandoPor === usuario?.id;
  const estaTomado     = !!alertaRef?.analizandoPor;
  const puedeGestionar = !estaTomado || esMiCaso;
  const navigate       = useNavigate();

  // Solo puede marcar visto el psicólogo que tiene el caso asignado. Admin NUNCA.
  const puedeMarcarVisto = esPsicologo && esMiCaso;

  const filasCronologicas = useMemo(() => {
    const items = construirTimelineMensajes(consultante.alertas);
    return ordenCrono === "asc" ? items : [...items].reverse();
  }, [consultante.alertas, ordenCrono]);

  return (
    <div className="seccion-consultante">
      <div className="consultante-card">
        <div className="consultante-avatar-wrap">
          {avatarSrc && (
            <img
              src={avatarSrc}
              alt={consultante.nombre}
              className="consultante-avatar-img"
              onError={(e) => {
                e.target.style.display = "none";
                if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = "flex";
              }}
            />
          )}
          <div className="consultante-avatar-fallback" style={{ display: avatarSrc ? "none" : "flex" }}>
            <i className="bi bi-person-circle" />
          </div>
        </div>

        <div className="consultante-info" style={{ flex: 1 }}>
          <div className="consultante-nombre-fila">
            <h2
              className="consultante-nombre consultante-nombre-link"
              onClick={() => navigate(`/usuarios/${consultante.usuarioId}`)}
              title={`Ver perfil de ${consultante.nombre} ${consultante.apellido}`}
            >
              {consultante.nombre} {consultante.apellido}
            </h2>
            {consultante.usuarioRol && (
              <span className="consultante-rol">{rolLabel(consultante.usuarioRol)}</span>
            )}
            <span className="consultante-total">
              {consultante.alertas.length} mensaje{consultante.alertas.length !== 1 ? "s" : ""}
            </span>
          </div>

          {cargandoUsuario ? (
            <div className="consultante-datos-cargando">
              <div className="spinner-border spinner-border-sm text-secondary" role="status" />
              <span>Cargando datos...</span>
            </div>
          ) : datosUsuario ? (
            <div className="consultante-datos">
              {datosUsuario.email && (
                <div className="consultante-dato-fila">
                  <i className="bi bi-envelope" /><span>{datosUsuario.email}</span>
                </div>
              )}
              {(datosUsuario.telefono || datosUsuario.phone) && (
                <div className="consultante-dato-fila">
                  <i className="bi bi-telephone" /><span>{datosUsuario.telefono || datosUsuario.phone}</span>
                </div>
              )}
              {datosUsuario.ubicacion && (
                <div className="consultante-dato-fila">
                  <i className="bi bi-geo-alt" /><span>{datosUsuario.ubicacion}</span>
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div className="consultante-card-acciones">
          {esPsicologo && puedeGestionar && (
            <button
              className={`btn-accion btn-accion-gestionar${esMiCaso ? " btn-accion-gestionar-mio" : ""}`}
              onClick={onAbrirModalGestionar}
              title={esMiCaso ? "Mi caso — gestionar" : "Tomar caso"}
            >
              {esMiCaso ? <IconoLibroCerrado /> : <IconoLibroAbierto />}
            </button>
          )}
          <button className="btn-volver-seccion" onClick={onVolver}>
            <i className="bi bi-arrow-left" /> Volver
          </button>
        </div>
      </div>

      <div className="tabla-container bg-white shadow-sm rounded p-3" style={{ marginTop: "20px" }}>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: "6px", padding: 0 }} />
                <th>Mensaje detectado</th>
                <th
                  className="th-sortable"
                  onClick={() => setOrdenCrono((d) => d === "asc" ? "desc" : "asc")}
                  style={{ whiteSpace: "nowrap", width: "130px" }}
                >
                  Fecha{" "}
                  <span className="sort-icon sort-icon-activo">
                    {ordenCrono === "asc" ? "↑" : "↓"}
                  </span>
                </th>
                <th style={{ width: "60px", textAlign: "center" }}>Visto</th>
                <th style={{ width: "60px", textAlign: "center" }}>Ir</th>
              </tr>
            </thead>
            <tbody>
              {filasCronologicas.map((item, idx) => {

                if (item.tipo === "EVENTO") {
                  const fc = formatFechaCorta(item.fecha);
                  const esTomado = item.subtipo === "TOMADO";
                  return (
                    <tr key={`evt-${idx}`} className="fila-evento-analista">
                      <td colSpan={5} style={{ padding: "4px 8px" }}>
                        <span className={`evento-analista-linea${esTomado ? " evt-tomado" : " evt-dejado"}`}>
                          {esTomado
                            ? `${nombreCorto(item.nombre)} tomó el caso`
                            : `${nombreCorto(item.nombre)} liberó el caso`}
                          {fc && <> · {fc.fecha} {fc.hora}</>}
                        </span>
                      </td>
                    </tr>
                  );
                }

                const a          = item.data;
                // ✅ visto = cualquier profesional lo vio (compartido)
                const visto      = (a.vistoPor || []).length > 0;
                const procesando = vistandoIds?.has(a.id);
                const ec         = estadosComentarios[a.comentarioId];
                // Eliminado: priorizar el flag de la alerta, fallback al chequeo de API
                const esEliminado = a.comentarioEliminado === true || ec?.existe === false;
                const fc         = formatFechaCorta(a.creadaEn);

                // ── Info de eliminación para mostrar ──────────────────────────
                let infoEliminado = null;
                if (esEliminado && a.comentarioEliminado && a.eliminadoPorNombre) {
                  const fcEliminado = formatFechaCorta(a.eliminadoEn);
                  // ¿Quien eliminó es distinto al autor? → fue un admin/moderador
                  const eliminadoPorAdmin = a.eliminadoPorId !== a.usuarioId;
                  const nombreMostrar = eliminadoPorAdmin && usuario?.rol !== "ADMIN"
                    ? "Administrador de Metanoia"
                    : a.eliminadoPorNombre;
                  infoEliminado = { nombre: nombreMostrar, fecha: fcEliminado };
                }

                return (
                  <tr key={a.id} className={visto ? "fila-vista" : ""}>
                    <td className="p-0">
                      <div className="alerta-barra" />
                    </td>

                    <td>
                      <em className="texto-alerta">"{a.contenido}"</em>
                      {esEliminado && (
                        <div style={{ fontSize: "0.72rem", color: "#dc3545", marginTop: "5px", fontWeight: 500, lineHeight: 1.4 }}>
                          {infoEliminado ? (
                            <>
                              Mensaje eliminado por <strong>{infoEliminado.nombre}</strong>
                              {infoEliminado.fecha && (
                                <span style={{ marginLeft: "6px", color: "#e57373", fontWeight: 400 }}>
                                  · {infoEliminado.fecha.fecha} {infoEliminado.fecha.hora}
                                </span>
                              )}
                            </>
                          ) : (
                            "Mensaje eliminado"
                          )}
                        </div>
                      )}
                    </td>

                    <td style={{ whiteSpace: "nowrap" }}>
                      {fc ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
                          <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "#374151" }}>{fc.fecha}</span>
                          <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>{fc.hora}</span>
                        </div>
                      ) : "—"}
                    </td>

                    <td style={{ textAlign: "center" }}>
                      {puedeMarcarVisto ? (
                        <button
                          className={`btn-visto${visto ? " btn-visto-activo" : ""}${procesando ? " btn-visto-procesando" : ""}`}
                          onClick={() => !procesando && onToggleVisto(a.id, visto)}
                          disabled={procesando}
                          title={visto ? "Marcar como no visto" : "Marcar como visto"}
                        >
                          {procesando
                            ? <span className="spinner-border spinner-border-sm" style={{ width: "12px", height: "12px", borderWidth: "2px" }} />
                            : <i className={`bi bi-check-circle${visto ? "-fill" : ""}`} />
                          }
                        </button>
                      ) : (
                        <BtnVistoSoloLectura visto={visto} />
                      )}
                    </td>

                    <td style={{ textAlign: "center" }}>
                      {esEliminado ? (
                        <div className="btn-group-alertas" style={{ justifyContent: "center" }}>
                          <BtnIrEliminado />
                          {usuario?.rol === "ADMIN" && (
                            <button
                              className="btn-accion btn-accion-eliminar"
                              onClick={() => onEliminarAlerta(a)}
                              title="Eliminar alerta"
                            >
                              <i className="bi bi-trash" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          className="btn-accion btn-accion-ir"
                          onClick={() => onIrComentario(a)}
                          title="Ir al comentario"
                        >
                          <i className="bi bi-box-arrow-up-right" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const ROLES_PERMITIDOS = ["ADMIN", "PSICOLOGO"];

export default function PanelAlertas() {
  const [alertas, setAlertas]                       = useState([]);
  const [cargando, setCargando]                     = useState(true);
  const [estadosComentarios, setEstadosComentarios] = useState({});
  const [modalTomarCaso, setModalTomarCaso]         = useState(null);
  const [vistandoIds, setVistandoIds]               = useState(new Set());

  const [busqueda, setBusqueda]               = useState("");
  const [orden, setOrden]                     = useState({ col: "fecha", dir: "desc" });
  const [soloMisAnalisis, setSoloMisAnalisis] = useState(false);

  const [vista, setVista]                         = useState("PRINCIPAL");
  const [consultanteActivo, setConsultanteActivo] = useState(null);

  const navigate    = useNavigate();
  const { usuario } = useAuth();
  const esPsicologo = usuario?.rol === "PSICOLOGO";

  // ── Toggle visto — persiste en DB, sin toast, con bloqueo anti-dobleclick ──
  const toggleVisto = useCallback(async (alertaId, estaVisto) => {
    setVistandoIds((prev) => new Set([...prev, alertaId]));
    try {
      if (estaVisto) {
        await desmarcarAlertaVista(alertaId);
        // Quitar mi ID del array vistoPor
        setAlertas((prev) => prev.map((a) => {
          if (a.id !== alertaId) return a;
          return { ...a, vistoPor: (a.vistoPor || []).filter((id) => id !== usuario?.id) };
        }));
      } else {
        await marcarAlertaVista(alertaId);
        // Agregar mi ID al array vistoPor
        setAlertas((prev) => prev.map((a) => {
          if (a.id !== alertaId) return a;
          return { ...a, vistoPor: [...(a.vistoPor || []), usuario?.id] };
        }));
      }
      window.dispatchEvent(new CustomEvent("alerta:vista"));
    } catch {
      // Fallo silencioso
    } finally {
      setVistandoIds((prev) => {
        const n = new Set(prev);
        n.delete(alertaId);
        return n;
      });
    }
  }, [usuario?.id]);

  const verificarComentarios = useCallback(async (lista) => {
    const pendientes = lista.filter(
      (a) => a.comentarioId != null && !estadosComentarios[a.comentarioId]?.verificado
    );
    if (!pendientes.length) return;
    setEstadosComentarios((prev) => {
      const n = { ...prev };
      pendientes.forEach((a) => {
        if (!n[a.comentarioId]) n[a.comentarioId] = { existe: null, postId: null, verificado: false };
      });
      return n;
    });
    for (const alerta of pendientes) {
      try {
        const postId = await obtenerPublicacionDeComentario(alerta.comentarioId);
        setEstadosComentarios((prev) => ({ ...prev, [alerta.comentarioId]: { existe: true, postId, verificado: true } }));
      } catch {
        setEstadosComentarios((prev) => ({ ...prev, [alerta.comentarioId]: { existe: false, postId: null, verificado: true } }));
      }
    }
  }, []); // eslint-disable-line

  const cargarAlertas = useCallback(async (silencioso = false) => {
    if (!ROLES_PERMITIDOS.includes(usuario?.rol)) return;
    try {
      if (!silencioso) setCargando(true);
      const data = await obtenerAlertas();
      setAlertas(data);
      if (!silencioso) setEstadosComentarios({});
    } catch (err) {
      console.error(err);
      if (!silencioso) toast.error("No se pudieron cargar las alertas.");
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, [usuario?.rol]); // eslint-disable-line

  useEffect(() => {
    setEstadosComentarios({});
    setVista("PRINCIPAL");
    setConsultanteActivo(null);
    cargarAlertas(false);
  }, [usuario?.rol]); // eslint-disable-line

  const modalAbiertoRef = useRef(false);
  useEffect(() => { modalAbiertoRef.current = !!modalTomarCaso; }, [modalTomarCaso]);

  useEffect(() => {
    if (!ROLES_PERMITIDOS.includes(usuario?.rol)) return;
    const poll = async () => {
      if (modalAbiertoRef.current) return;
      try {
        const data = await obtenerAlertas();
        setAlertas(data);
        // Resetear verificación para que comentarios eliminados sean re-detectados
        setEstadosComentarios({});
      } catch { /* silencioso */ }
    };
    const interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, [usuario?.rol]); // eslint-disable-line

  useEffect(() => {
    if (alertas.length && !cargando) verificarComentarios(alertas);
  }, [alertas, cargando]); // eslint-disable-line

  const alertasFiltradas = useMemo(() => {
    const filtradas = alertas.filter((a) => {
      if (!busqueda) return soloMisAnalisis ? a.analizandoPor === usuario?.id : true;
      const q = normalizar(busqueda);
      const matchTexto = normalizar(`${a.nombre} ${a.apellido}`).includes(q) || normalizar(a.contenido || "").includes(q);
      if (!matchTexto) return false;
      if (soloMisAnalisis && a.analizandoPor !== usuario?.id) return false;
      return true;
    });
    const mult = orden.dir === "asc" ? 1 : -1;
    return [...filtradas].sort((a, b) => {
      if (orden.col === "usuario") return mult * `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`, "es");
      if (orden.col === "responsable") return mult * (a.analizandoPorNombre || "").localeCompare(b.analizandoPorNombre || "", "es");
      return mult * (new Date(a.creadaEn) - new Date(b.creadaEn));
    });
  }, [alertas, busqueda, orden]);

  const consultantesAgrupados = useMemo(() => {
    const mapa = new Map();
    alertasFiltradas.forEach((a) => {
      if (!mapa.has(a.usuarioId)) {
        mapa.set(a.usuarioId, { usuarioId: a.usuarioId, nombre: a.nombre, apellido: a.apellido, usuarioRol: a.usuarioRol, alertas: [] });
      }
      mapa.get(a.usuarioId).alertas.push(a);
    });
    return Array.from(mapa.values()).map((c) => {
      const ordenadas = [...c.alertas].sort((a, b) => new Date(b.creadaEn) - new Date(a.creadaEn));
      const ultima    = ordenadas[0];
      const activa    = ordenadas.find((a) => !!a.analizandoPor) || null;
      return {
        ...c,
        alertas:       ordenadas,
        ultimoMensaje: ultima.contenido,
        ultimaFecha:   ultima.creadaEn,
        responsable:   activa?.analizandoPorNombre || null,
        alertaAccion:  ordenadas.find((a) => a.estado === "PENDIENTE") || ordenadas[0],
      };
    });
  }, [alertasFiltradas]);

  // ✅ sin ver = nadie lo vio (compartido entre todos los profesionales)
  const calcularNoVistos = (alertas) =>
    alertas.filter((a) => (a.vistoPor || []).length === 0).length;

  useEffect(() => {
    if (!consultanteActivo || vista !== "CONSULTANTE") return;
    const actualizado = consultantesAgrupados.find((c) => c.usuarioId === consultanteActivo.usuarioId);
    if (actualizado) setConsultanteActivo(actualizado);
    else { setVista("PRINCIPAL"); setConsultanteActivo(null); }
  }, [alertas]); // eslint-disable-line

  const handleTomarCaso = async () => {
    const { alertaRef } = modalTomarCaso;
    if (alertaRef?.analizandoPor && alertaRef.analizandoPor !== usuario?.id) {
      toast.error("Este caso ya fue tomado por otro psicólogo.");
      setModalTomarCaso(null);
      return;
    }
    setModalTomarCaso(null);
    try {
      const ahora  = new Date().toISOString();
      const nombre = `${usuario.nombre} ${usuario.apellido || ""}`.trim();
      const updated = await marcarAlertaComoAnalizando(alertaRef.id, {
        analizandoPor: usuario.id,
        analizandoPorNombre: nombre,
        analizandoDesde: ahora,
      });
      setAlertas((prev) => prev.map((a) => a.id === alertaRef.id ? { ...a, ...updated } : a));
      toast.success("✅ Caso tomado.");
    } catch (err) {
      if (err?.response?.status === 409) {
        toast.error("Este caso ya fue tomado por otro psicólogo.");
      } else {
        toast.error(`Error: ${err?.response?.data?.mensaje || err.message}`);
      }
    }
  };

  const handleDejarCaso = async () => {
    const { alertaRef } = modalTomarCaso;
    setModalTomarCaso(null);
    try {
      const updated = await liberarAlerta(alertaRef.id);
      setAlertas((prev) => prev.map((a) => a.id === alertaRef.id ? { ...a, ...updated } : a));
      toast.success("🔓 Caso liberado.");
    } catch (err) {
      toast.error(`Error: ${err?.response?.data?.mensaje || err.message}`);
    }
  };

  const handleIrComentario = async (alerta) => {
    // Primero: si el flag de eliminado está activo, mostrar el efecto en el botón (no toast)
    if (alerta.comentarioEliminado) return;
    // Segundo: si no tiene comentario asociado (alerta manual)
    if (!alerta.comentarioId) { toast.warning("Esta alerta no tiene comentario asociado."); return; }
    const ec = estadosComentarios[alerta.comentarioId];
    if (ec?.existe === false) { toast.info("El comentario fue eliminado."); return; }
    if (ec?.existe === true && ec.postId) {
      navigate(`/post/${ec.postId}?comentario=${alerta.comentarioId}`);
      return;
    }
    try {
      const postId = await obtenerPublicacionDeComentario(alerta.comentarioId);
      setEstadosComentarios((prev) => ({ ...prev, [alerta.comentarioId]: { existe: true, postId, verificado: true } }));
      navigate(`/post/${postId}?comentario=${alerta.comentarioId}`);
    } catch {
      setEstadosComentarios((prev) => ({ ...prev, [alerta.comentarioId]: { existe: false, postId: null, verificado: true } }));
      toast.error("⚠️ El comentario fue eliminado.");
    }
  };

  const handleMarcarRevisado = async (alertaId) => {
    try {
      await marcarAlertaComoRevisada(alertaId, {});
      setAlertas((prev) => prev.filter((a) => a.id !== alertaId));
      window.dispatchEvent(new CustomEvent("alerta:resuelta"));
      toast.success("Alerta resuelta.");
    } catch (err) {
      toast.error(`Error: ${err?.response?.data?.mensaje || err.message}`);
    }
  };

  const handleEliminarAlertaGrupo = async (consultante) => {
    if (!window.confirm(`¿Eliminar todas las alertas de ${consultante.nombre} ${consultante.apellido}? Esta acción no se puede deshacer.`)) return;
    try {
      await Promise.all(consultante.alertas.map((a) => eliminarAlerta(a.id)));
      setAlertas((prev) => prev.filter((a) => a.usuarioId !== consultante.usuarioId));
      toast.success("🗑️ Alertas eliminadas.");
    } catch (err) {
      toast.error(`Error al eliminar: ${err?.response?.data?.mensaje || err.message}`);
    }
  };

  const handleEliminarAlertaIndividual = async (alerta) => {
    if (!window.confirm("¿Eliminar esta alerta? Esta acción no se puede deshacer.")) return;
    try {
      await eliminarAlerta(alerta.id);
      setAlertas((prev) => prev.filter((a) => a.id !== alerta.id));
      toast.success("🗑️ Alerta eliminada.");
    } catch (err) {
      toast.error(`Error al eliminar: ${err?.response?.data?.mensaje || err.message}`);
    }
  };

  if (!ROLES_PERMITIDOS.includes(usuario?.rol)) {
    return (
      <div className="panel-admin" style={{ padding: "40px", textAlign: "center" }}>
        <p className="text-muted">No tenés permisos para ver esta sección.</p>
      </div>
    );
  }

  const hayFiltros = !!busqueda || soloMisAnalisis;
  const toggleOrden = (col) =>
    setOrden((prev) => prev.col === col ? { col, dir: prev.dir === "asc" ? "desc" : "asc" } : { col, dir: "asc" });
  const SortIcon = ({ col }) =>
    orden.col !== col
      ? <span className="sort-icon sort-icon-inactivo">⇅</span>
      : <span className="sort-icon sort-icon-activo">{orden.dir === "asc" ? "↑" : "↓"}</span>;

  const alertaRefActiva = consultanteActivo
    ? (consultanteActivo.alertas.find((a) => !!a.analizandoPor) || consultanteActivo.alertas[0])
    : null;

  return (
    <>
      {modalTomarCaso && (
        <ModalTomarCaso
          consultante={modalTomarCaso.consultante}
          alertaRef={modalTomarCaso.alertaRef}
          alertasConsultante={modalTomarCaso.consultante.alertas}
          usuario={usuario}
          onTomar={handleTomarCaso}
          onDejar={handleDejarCaso}
          onCerrar={() => setModalTomarCaso(null)}
        />
      )}

      <button
        className="btn-volver-panel"
        onClick={() => navigate("/principal")}
        style={{ display: "block", marginBottom: "8px", width: "fit-content", marginLeft: "calc((100% - min(1400px, 100%)) / 2)" }}
      >
        <i className="bi bi-arrow-left" /> Volver
      </button>

      <div className="panel-admin panel-alertas-wide container-fluid" style={{ paddingTop: "24px", paddingBottom: "24px" }}>
        <div className="panel-admin-header">
          <h1 className="titulo-panel"><span className="titulo-icon">🚨</span> Alertas de Contenido</h1>
          <p className="subtitulo-panel">Alertas generadas automáticamente ante contenido de riesgo en comentarios.</p>
        </div>

        {vista === "CONSULTANTE" && consultanteActivo ? (
          <SeccionConsultante
            consultante={consultanteActivo}
            onVolver={() => { setVista("PRINCIPAL"); setConsultanteActivo(null); }}
            onToggleVisto={toggleVisto}
            vistandoIds={vistandoIds}
            estadosComentarios={estadosComentarios}
            onIrComentario={handleIrComentario}
            onMarcarRevisado={handleMarcarRevisado}
            onEliminarAlerta={handleEliminarAlertaIndividual}
            usuario={usuario}
            alertaRef={alertaRefActiva}
            onAbrirModalGestionar={() => setModalTomarCaso({ consultante: consultanteActivo, alertaRef: alertaRefActiva })}
          />
        ) : (
          <>
            <div className="buscador-alertas mb-3">
              <div className="buscador-fila-principal">
                <div className="buscador-simple-wrap">
                  <i className="bi bi-search buscador-icon" />
                  <input
                    type="text"
                    className="form-control form-control-sm buscador-input"
                    placeholder="Buscar por nombre o contenido..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                  {busqueda && (
                    <button className="btn-limpiar-inline" onClick={() => setBusqueda("")} title="Limpiar">✕</button>
                  )}
                </div>
                <div className="toggle-switch-wrap">
                  <span className={`toggle-switch-label${!soloMisAnalisis ? " toggle-label-activo" : ""}`}>Ver todo</span>
                  <button
                    className={`toggle-switch${soloMisAnalisis ? " toggle-switch-on" : ""}`}
                    onClick={() => setSoloMisAnalisis((p) => !p)}
                    title={soloMisAnalisis ? "Mostrando mis análisis" : "Mostrando todo"}
                    aria-pressed={soloMisAnalisis}
                  >
                    <span className="toggle-switch-thumb" />
                  </button>
                  <span className={`toggle-switch-label${soloMisAnalisis ? " toggle-label-activo" : ""}`}>Mis casos</span>
                </div>
              </div>
            </div>

            <div className="tabla-container bg-white shadow-sm rounded p-3">
              {cargando ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status" />
                  <p className="mt-2">Cargando alertas...</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: "6px", padding: 0 }} />
                        <th className="th-sortable" onClick={() => toggleOrden("usuario")}>Consultante <SortIcon col="usuario" /></th>
                        <th>Último mensaje</th>
                        <th className="th-sortable" onClick={() => toggleOrden("responsable")}>Responsable <SortIcon col="responsable" /></th>
                        <th className="th-sortable" onClick={() => toggleOrden("fecha")}>Fecha <SortIcon col="fecha" /></th>
                        <th className="text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {consultantesAgrupados.length > 0 ? (
                        consultantesAgrupados.map((c) => {
                          const alertaRef  = c.alertaAccion;
                          const estaTomado = !!alertaRef?.analizandoPor;
                          const esMiCaso   = estaTomado && alertaRef?.analizandoPor === usuario?.id;
                          const puedeGestionar = !estaTomado || esMiCaso;
                          const fc         = formatFechaCorta(c.ultimaFecha);
                          const noVistos   = calcularNoVistos(c.alertas);

                          return (
                            <tr key={c.usuarioId} className={c.alertas.length > 1 ? "fila-multiples-alertas" : ""}>
                              <td className="p-0">
                                <div className={`alerta-barra${estaTomado ? " alerta-barra-analizando" : ""}`} />
                              </td>
                              <td className="col-usuario">
                                <span
                                  className="usuario-nombre usuario-nombre-link"
                                  title={`Ver perfil de ${c.nombre} ${c.apellido}`}
                                  onClick={() => navigate(`/usuarios/${c.usuarioId}`)}
                                >
                                  {nombreCorto(`${c.nombre} ${c.apellido}`)}
                                </span>
                                {c.usuarioRol && <div className="usuario-rol-label">({rolLabel(c.usuarioRol)})</div>}
                                <div className={`alertas-count-badge${noVistos > 0 ? " alertas-count-badge-alerta" : ""}`}>
                                  {noVistos > 0 ? `${noVistos} sin ver` : "al día ✓"}
                                </div>
                              </td>
                              <td><em className="texto-alerta">"{c.ultimoMensaje}"</em></td>
                              <td className="col-responsable">
                                {c.responsable ? (
                                  <div className="responsable-stack analisis">
                                    <span className="responsable-nombre-txt">
                                      {nombreCorto(c.responsable)}
                                      {esMiCaso && <span className="yo-badge ms-1">vos</span>}
                                    </span>
                                  </div>
                                ) : <span className="responsable-vacio">—</span>}
                              </td>
                              <td style={{ whiteSpace: "nowrap" }}>
                                {fc ? (
                                  <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
                                    <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "#374151" }}>{fc.fecha}</span>
                                    <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>{fc.hora}</span>
                                  </div>
                                ) : "—"}
                              </td>
                              <td style={{ textAlign: "center", minWidth: "100px" }}>
                                <div className="btn-group-alertas" style={{ justifyContent: "center" }}>
                                  <button
                                    className="btn-accion btn-accion-ver"
                                    onClick={() => { setConsultanteActivo(c); setVista("CONSULTANTE"); }}
                                    title="Ver mensajes"
                                  >
                                    <i className="bi bi-eye" />
                                  </button>
                                  {esPsicologo && puedeGestionar && (
                                    <button
                                      className={`btn-accion btn-accion-gestionar${esMiCaso ? " btn-accion-gestionar-mio" : ""}`}
                                      onClick={() => setModalTomarCaso({ consultante: c, alertaRef })}
                                      title={esMiCaso ? "Mi caso — gestionar" : "Tomar caso"}
                                    >
                                      {esMiCaso ? <IconoLibroCerrado /> : <IconoLibroAbierto />}
                                    </button>
                                  )}
                                  {usuario?.rol === "ADMIN" && (
                                    <button
                                      className="btn-accion btn-accion-eliminar"
                                      onClick={() => handleEliminarAlertaGrupo(c)}
                                      title="Eliminar todas las alertas de este consultante"
                                    >
                                      <i className="bi bi-trash" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="text-center py-5 text-muted">
                            {hayFiltros ? "No se encontraron alertas con esos filtros." : "No hay alertas en este momento."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}