// src/Componentes/admin/panelAdmin.jsx
import { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import {
  obtenerReportes,
  marcarReporteComoAtendido,
  eliminarReporte,
  actualizarReporte,
} from "../../services/reportesServices";
import { obtenerPublicacionDeComentario } from "../../services/publicacionesServices";
import { useAuth } from "../../context/useAuth";
import "./panelAdmin.css";
import { toast } from "react-toastify";

// ── Constantes ────────────────────────────────────────────────────────────────
const AMBITO_LABEL = { PUBLICACION: "Publicación", COMENTARIO: "Comentario", PERFIL: "Perfil" };
const AMBITO_ICON  = { PUBLICACION: "📝", COMENTARIO: "💬", PERFIL: "👤" };

const ESTADOS_GESTION = [
  { value: "SIN_ACCION",  label: "Solo dejar una nota",  icon: "📝" },
  { value: "EN_ANALISIS", label: "Tomar para análisis",  icon: "🔍" },
  { value: "FINALIZADO",  label: "Finalizar directamente", icon: "✅" },
];

// ── Utilidades ────────────────────────────────────────────────────────────────
function formatFecha(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function nombreCorto(nombreCompleto) {
  if (!nombreCompleto) return "";
  const partes = nombreCompleto.trim().split(/\s+/);
  return partes.length <= 2 ? nombreCompleto : `${partes[0]} ${partes[1]}`;
}

function formatFechaCorta(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  const dia = String(d.getDate()).padStart(2, "0");
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const h   = String(d.getHours()).padStart(2, "0");
  const m   = String(d.getMinutes()).padStart(2, "0");
  return { fecha: `${dia}/${mes}`, hora: `${h}:${m}` };
}

/** Traduce el rol a una etiqueta amigable */
function rolLabel(rol) {
  if (!rol) return null;
  if (rol === "ADMIN") return "Equipo Metanoia";
  if (rol === "PSICOLOGO" || rol === "PSICÓLOGO") return "Psicólogo/a";
  return "Consultante";
}

function parsearLog(nota) {
  if (!nota) return [];
  try {
    const parsed = JSON.parse(nota);
    return Array.isArray(parsed) ? parsed : [{ texto: nota, autor: "Sistema", fecha: null }];
  } catch {
    return [{ texto: nota, autor: "Sistema", fecha: null }];
  }
}

// ── TrazabilidadCaso — historial completo de tomó/liberó el caso ─────────────
function TrazabilidadCaso({ reporte, logEntradas }) {
  const endRef = useRef(null);

  const eventos = [];

  if (logEntradas && logEntradas.length > 0) {
    logEntradas.forEach((e) => {
      const txt = e.texto || "";
      if (e.tipo === "TOMO" || txt.startsWith("🔍")) {
        eventos.push({ tipo: "tomo",    label: `${e.autor} tomó el caso`,    fecha: e.fecha });
      } else if (e.tipo === "ABANDONADO" || txt.startsWith("🚪")) {
        eventos.push({ tipo: "libero",  label: `${e.autor} liberó el caso`,  fecha: e.fecha });
      } else if (e.tipo === "REABIERTO" || txt.startsWith("↩️")) {
        eventos.push({ tipo: "reabrio", label: `${e.autor} reabrio el caso`, fecha: e.fecha });
      }
    });
  }

  if (reporte.analizandoPorNombre && reporte.analizandoDesde) {
    const yaEsta = eventos.some(ev => ev.tipo === "tomo" && ev.fecha === reporte.analizandoDesde);
    if (!yaEsta) {
      eventos.push({ tipo: "tomo", label: `${reporte.analizandoPorNombre} tomó el caso`, fecha: reporte.analizandoDesde });
    }
  }

  if (reporte.atendidoPorNombre && reporte.atendidaEn) {
    const yaEsta = eventos.some(ev => ev.tipo === "cerro" && ev.fecha === reporte.atendidaEn);
    if (!yaEsta) {
      eventos.push({ tipo: "cerro", label: `${reporte.atendidoPorNombre} cerró el caso`, fecha: reporte.atendidaEn });
    }
  }

  eventos.sort((a, b) => (a.fecha && b.fecha ? new Date(a.fecha) - new Date(b.fecha) : 0));

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ block: "end" });
  }, [eventos.length]);

  if (eventos.length === 0) return null;

  return (
    <div className="trazabilidad-caso">
      {eventos.map((ev, i) => (
        <span key={i} className={`traz-evento traz-${ev.tipo}`}>
          {ev.label}
          {ev.fecha && <span className="traz-fecha"> · {formatFecha(ev.fecha)}</span>}
        </span>
      ))}
      <div ref={endRef} style={{ height: 0 }} />
    </div>
  );
}

// ── BtnIrEliminado — botón deshabilitado con tooltip cuando el contenido fue borrado ──
function BtnIrEliminado({ ambito }) {
  const [activo, setActivo] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);

  const textoTooltip = {
    PUBLICACION: "Publicación eliminada",
    COMENTARIO:  "Comentario eliminado",
    PERFIL:      "Perfil eliminado",
  }[ambito] || "Contenido eliminado";

  const handleClick = () => {
    if (activo) return;
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setCoords({ top: rect.top - 36, left: rect.left + rect.width / 2 });
    }
    setActivo(true);
    setTimeout(() => setActivo(false), 1800);
  };

  return (
    <div className="btn-ir-eliminado-wrap">
      {activo && (
        <div className="btn-ir-tooltip" style={{ top: coords.top, left: coords.left }}>
          {textoTooltip}
        </div>
      )}
      <button
        ref={btnRef}
        className={`btn-accion btn-accion-ir btn-accion-eliminado${activo ? " btn-ir-shake" : ""}`}
        onClick={handleClick}
        title={textoTooltip}
      >
        <i className={activo ? "bi bi-trash3-fill" : "bi bi-box-arrow-up-right"} />
      </button>
    </div>
  );
}

// ── ReporteInfoCard — datos del reporte en estilo trazabilidad ───────────────
function ReporteInfoCard({ reporte }) {
  const ambitoColor = { PUBLICACION: "#1d4ed8", COMENTARIO: "#15803d", PERFIL: "#7e22ce" };
  return (
    <div className="mr-info-card">
      <div className="mr-info-row">
        <div className="mr-info-label">Reportante</div>
        <div className="mr-info-val">
          {reporte.reportanteNombre || "Anónimo"}
          {reporte.reportanteRol && <span className="mr-info-rol">{rolLabel(reporte.reportanteRol)}</span>}
        </div>
      </div>
      <div className="mr-info-row">
        <div className="mr-info-label">Ámbito</div>
        <div className="mr-info-val" style={{ color: ambitoColor[reporte.ambito] || "#1e293b" }}>
          {AMBITO_LABEL[reporte.ambito] || reporte.ambito}
        </div>
      </div>
      <div className="mr-info-row">
        <div className="mr-info-label">Motivo</div>
        <div className="mr-info-val">{reporte.razon || "Sin especificar"}</div>
      </div>
      <div className="mr-info-row">
        <div className="mr-info-label">Recibido</div>
        <div className="mr-info-val">{formatFecha(reporte.creadoEn)}</div>
      </div>
    </div>
  );
}

// ── Modal: Gestionar reporte (Pendiente → nuevo estado) ──────────────────────
function ModalGestionar({ reporte, onConfirmar, onCerrar, adminNombre }) {
  const [accion, setAccion] = useState(null); // null | "EN_ANALISIS" | "FINALIZADO"
  const [nota, setNota]     = useState("");
  const logPrevio           = parsearLog(reporte.nota);

  const esAnalisis   = accion === "EN_ANALISIS";
  const esFinalizado = accion === "FINALIZADO";

  // Puede guardar siempre que escriba algo, o eligió una acción especial
  const puedeGuardar = nota.trim().length > 0 || esAnalisis || esFinalizado;

  const handleConfirmar = () => {
    if (!puedeGuardar) return;
    onConfirmar({ estadoGestion: accion || "SIN_ACCION", nota, adminNombre });
  };

  return (
    <div className="mr-overlay" onClick={onCerrar}>
      <div className="mr-box" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="mr-head">
          <div className="mr-head-meta">
            <h3>📋 Gestionar reporte</h3>
          </div>
          <button className="mr-cerrar" onClick={onCerrar}>✕</button>
        </div>

        {/* Body */}
        <div className="mr-body">

          {/* Info del reporte */}
          <ReporteInfoCard reporte={reporte} />

          {/* Trazabilidad de quién tomó/liberó el caso */}
          <TrazabilidadCaso reporte={reporte} logEntradas={logPrevio} />

          {/* Textarea de nota — siempre visible */}
          <div className="mr-campo">
            <label className="mr-section-label d-block mb-1">
              Nota <span className="text-muted fw-normal" style={{ fontSize: "0.75rem" }}>(opcional)</span>
            </label>
            <textarea
              className="mr-textarea" rows={3}
              placeholder={
                esFinalizado ? "Ej: Se eliminó el contenido, se advirtió al usuario..."
                : esAnalisis  ? "Ej: Se abre caso para investigar el perfil reportado..."
                : "Ej: Se verificó el reporte, queda pendiente revisión adicional."
              }
              value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500}
            />
            <small className="mr-char-count">{nota.length}/500</small>
          </div>

          {/* Chip analista si tomó análisis */}
          {esAnalisis && (
            <div className="mr-chip">
              <span className="mr-chip-label">Analista asignado</span>
              <strong style={{ color: "#5b21b6" }}>{adminNombre}</strong>
              <span className="mr-chip-now">ahora</span>
            </div>
          )}
        </div>

        {/* Footer — todos en una línea, mismo tamaño */}
        <div className="mrf" style={{ display: "flex", flexDirection: "row", flexWrap: "nowrap", alignItems: "stretch", gap: "7px" }}>
          <button className="bma btn-modal-cancelar" onClick={onCerrar}>Cancelar</button>
          <button
            className={`bma bma-secondary${accion === "EN_ANALISIS" ? " activo" : ""}`}
            onClick={() => setAccion(accion === "EN_ANALISIS" ? null : "EN_ANALISIS")}
          >
            🔍 Tomar
          </button>
          <button
            className={`bma bma-secondary btn-accion-finalizar${accion === "FINALIZADO" ? " activo" : ""}`}
            onClick={() => setAccion(accion === "FINALIZADO" ? null : "FINALIZADO")}
          >
            ✅ Finalizar
          </button>
          <button
            className="bma btn-modal-principal"
            data-color={esFinalizado ? "verde" : esAnalisis ? "violeta" : "gris"}
            disabled={!puedeGuardar}
            onClick={handleConfirmar}
          >
            💾 Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── EntradaLog — timeline con editar y eliminar propios ─────────────────────
function EntradaLog({ entrada, index, adminNombre, logCompleto, onActualizar }) {
  const [editando, setEditando] = useState(false);
  const [textoEdit, setTextoEdit] = useState(entrada.texto);
  const esMia    = onActualizar && entrada.autor === adminNombre;
  const esEvento = entrada.tipo === "ABANDONADO" || (entrada.texto || "").startsWith("🚪");

  const textoMostrar = typeof entrada.texto === "string" && entrada.texto.startsWith("[")
    ? (JSON.parse(entrada.texto)[0]?.texto || "")
    : entrada.texto;

  const guardar = () => {
    if (!textoEdit.trim()) return;
    const nuevo = logCompleto.map((e, i) => i === index ? { ...e, texto: textoEdit.trim() } : e);
    onActualizar(nuevo);
    setEditando(false);
  };

  const eliminar = () => {
    const nuevo = logCompleto.filter((_, i) => i !== index);
    onActualizar(nuevo);
  };

  return (
    <div className="tl-entrada">
      <div className="tl-dot-col">
        <div className={`tl-dot${esEvento ? " tl-dot-evento" : ""}`} />
        <div className="tl-line" />
      </div>
      <div className="tl-cuerpo">
        <div className="tl-meta">
          <span className="tl-autor">{entrada.autor}</span>
          {entrada.fecha && <span className="tl-fecha">{formatFecha(entrada.fecha)}</span>}
          {esMia && !editando && (
            <>
              <button className="tl-edit-btn" onClick={() => { setTextoEdit(textoMostrar); setEditando(true); }} title="Editar">✏️</button>
              <button className="tl-edit-btn tl-del-btn" onClick={eliminar} title="Eliminar">🗑️</button>
            </>
          )}
        </div>
        {editando ? (
          <div className="tl-edit-area">
            <textarea className="mr-textarea" rows={2}
              value={textoEdit} onChange={(e) => setTextoEdit(e.target.value)} maxLength={500} autoFocus
            />
            <div className="tl-edit-btns">
              <button className="bma btn-modal-cancelar" style={{ fontSize: "0.73rem", padding: "4px 10px", flex: "0 0 auto" }} onClick={() => setEditando(false)}>Cancelar</button>
              <button className="bma btn-modal-principal" data-color="violeta" style={{ fontSize: "0.73rem", padding: "4px 10px", flex: "0 0 auto" }} onClick={guardar}>Guardar</button>
            </div>
          </div>
        ) : (
          <p className={`tl-texto${esEvento ? " tl-texto-evento" : ""}`}>{textoMostrar}</p>
        )}
      </div>
    </div>
  );
}

// ── Modal: Agregar nota a reporte EN ANÁLISIS ─────────────────────────────────
function ModalAgregarNota({ reporte, onConfirmar, onCerrar, adminNombre, onEditarLog, usuarioId }) {
  const [nota, setNota]               = useState("");
  const [cerrar, setCerrar]           = useState(false);
  const [abandonar, setAbandonar]     = useState(false);
  const [msgAbandono, setMsgAbandono] = useState("");
  const [logLocal, setLogLocal]       = useState(() => parsearLog(reporte.nota));

  const puedeGuardar   = abandonar ? true : nota.trim().length > 0 || cerrar;
  const analistaNombre = reporte.analizandoPorNombre || adminNombre;
  const esAnalista     = !reporte.analizandoPor || reporte.analizandoPor === usuarioId;

  return (
    <div className="mr-overlay" onClick={onCerrar}>
      <div className="mr-box" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="mr-head">
          <div className="mr-head-meta">
            <h3>🔍 Análisis en curso</h3>
            <span className="mr-head-sub">
              <strong style={{ color: "#5b21b6" }}>{analistaNombre}</strong>
              {reporte.analizandoDesde && <> · desde {formatFecha(reporte.analizandoDesde)}</>}
            </span>
          </div>
          <button className="mr-cerrar" onClick={onCerrar}>✕</button>
        </div>

        {/* Body */}
        <div className="mr-body">

          {/* Info del reporte */}
          <ReporteInfoCard reporte={reporte} />

          {/* Trazabilidad de quién tomó/liberó el caso */}
          <TrazabilidadCaso reporte={reporte} logEntradas={logLocal} />

          {/* Registro de actividad — card scrollable, sin eventos de trazabilidad */}
          <div>
            <p className="mr-section-label mb-1">Registro de actividad</p>
            <div className="analisis-log-card">
              {(() => {
                const mensajes = logLocal.filter(e => e.tipo !== "TOMO" && e.tipo !== "ABANDONADO" && e.tipo !== "REABIERTO" && !(e.texto||"").startsWith("🔍") && !(e.texto||"").startsWith("🚪") && !(e.texto||"").startsWith("↩️"));
                return mensajes.length > 0 ? mensajes.map((entrada, i) => {
                  const realIndex = logLocal.indexOf(entrada);
                  return (
                    <EntradaLog key={i} entrada={entrada} index={realIndex}
                      adminNombre={adminNombre} logCompleto={logLocal}
                      onActualizar={(nuevoLog) => { setLogLocal(nuevoLog); if (onEditarLog) onEditarLog(JSON.stringify(nuevoLog)); }}
                    />
                  );
                }) : <p className="analisis-log-vacio">No hay notas registradas todavía.</p>;
              })()}
            </div>
          </div>

          {/* Textarea nota — siempre visible salvo en modo abandonar */}
          {!abandonar && (
            <div className="mr-campo">
              <label className="mr-section-label d-block mb-1">
                Nueva nota <span className="text-muted fw-normal" style={{ fontSize: "0.75rem" }}>(opcional)</span>
              </label>
              <textarea
                className="mr-textarea" rows={3}
                placeholder="Ej: Se contactó al usuario, se verificó el contenido..."
                value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500}
              />
              <small className="mr-char-count">{nota.length}/500</small>
            </div>
          )}

          {/* Abandono box */}
          {abandonar && (
            <div className="mr-abandono">
              <p className="mr-section-label mb-1">Mensaje de traspaso <span className="text-muted fw-normal">(opcional)</span></p>
              <textarea
                className="mr-textarea" rows={2}
                placeholder="Ej: Queda disponible para otro analista..."
                value={msgAbandono} onChange={(e) => setMsgAbandono(e.target.value)} maxLength={200}
              />
              <small className="mr-char-count">{msgAbandono.length}/200</small>
            </div>
          )}

          {/* Aviso si no es el analista asignado */}
          {!esAnalista && !abandonar && (
            <div className="mr-aviso">
              🔒 Solo <strong>{analistaNombre}</strong> puede finalizar este caso
            </div>
          )}
        </div>

        {/* Footer — todos en una línea, mismo tamaño */}
        <div className="mrf" style={{ display: "flex", flexDirection: "row", flexWrap: "nowrap", alignItems: "stretch", gap: "7px" }}>
          <button className="bma btn-modal-cancelar" onClick={onCerrar}>Cancelar</button>
          <button
            className={`bma bma-secondary btn-accion-abandonar${abandonar ? " activo" : ""}`}
            onClick={() => { setAbandonar(!abandonar); setCerrar(false); }}
          >
            🚪 Abandonar
          </button>
          {esAnalista && !abandonar && (
            <button
              className={`bma bma-secondary btn-accion-finalizar${cerrar ? " activo" : ""}`}
              onClick={() => setCerrar(!cerrar)}
            >
              ✅ Finalizar
            </button>
          )}
          <button
            className="bma btn-modal-principal"
            data-color={abandonar ? "rojo" : cerrar ? "verde" : "violeta"}
            disabled={!puedeGuardar}
            onClick={() => puedeGuardar && onConfirmar({ nota, cerrar, abandonar, msgAbandono, adminNombre })}
          >
            💾 Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modal: Ver detalle de reporte finalizado ──────────────────────────────────
function ModalDetalle({ reporte, onCerrar, adminNombre, onEditarLog, onAgregarNota, onReabrir }) {
  const [logEntradas, setLogEntradas] = useState(() => parsearLog(reporte.nota));
  const [nota, setNota]               = useState("");
  const esFinalizado = reporte.estado === "ATENDIDO" || reporte.estadoGestion === "FINALIZADO";

  const guardarNota = () => {
    if (!nota.trim()) return;
    const ahora    = new Date().toISOString();
    const nuevoLog = [...logEntradas, { autor: adminNombre, fecha: ahora, texto: nota.trim() }];
    setLogEntradas(nuevoLog);
    setNota("");
    if (onAgregarNota) onAgregarNota(nuevoLog);
  };

  const reabrirCaso = () => {
    const ahora    = new Date().toISOString();
    const entrada  = { autor: adminNombre, fecha: ahora, texto: `↩️ ${adminNombre} reabrio el caso`, tipo: "REABIERTO" };
    const nuevoLog = [...logEntradas, entrada];
    setLogEntradas(nuevoLog);
    if (onReabrir) onReabrir(nuevoLog);
  };

  return (
    <div className="mr-overlay" onClick={onCerrar}>
      <div className="mr-box" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="mr-head">
          <div className="mr-head-meta">
            <h3>📋 Detalle del reporte</h3>
            {esFinalizado && reporte.atendidoPorNombre && (
              <span className="mr-head-sub">
                Finalizado por: <strong style={{ color: "#15803d" }}>{reporte.atendidoPorNombre}</strong>
                {reporte.atendidaEn && <> · {formatFecha(reporte.atendidaEn)}</>}
              </span>
            )}
          </div>
          <button className="mr-cerrar" onClick={onCerrar}>✕</button>
        </div>

        {/* Body */}
        <div className="mr-body">

          {/* Info del reporte */}
          <ReporteInfoCard reporte={reporte} />

          {/* Trazabilidad */}
          <TrazabilidadCaso reporte={reporte} logEntradas={logEntradas} />

          {/* Registro de actividad — card scrollable, sin eventos de trazabilidad */}
          <div>
            <p className="mr-section-label mb-1">Registro de actividad</p>
            <div className="analisis-log-card">
              {(() => {
                const mensajes = logEntradas.filter(e => e.tipo !== "TOMO" && e.tipo !== "ABANDONADO" && e.tipo !== "REABIERTO" && !(e.texto||"").startsWith("🔍") && !(e.texto||"").startsWith("🚪") && !(e.texto||"").startsWith("↩️"));
                return mensajes.length > 0 ? mensajes.map((entrada, i) => {
                  const realIndex = logEntradas.indexOf(entrada);
                  return (
                    <EntradaLog key={i} entrada={entrada} index={realIndex}
                      adminNombre={adminNombre} logCompleto={logEntradas}
                      onActualizar={(nuevoLog) => {
                        setLogEntradas(nuevoLog);
                        if (onEditarLog) onEditarLog(nuevoLog);
                      }}
                    />
                  );
                }) : <p className="analisis-log-vacio">No se registraron notas.</p>;
              })()}
            </div>
          </div>

          {/* Nueva nota */}
          <div className="mr-campo">
            <label className="mr-section-label d-block mb-1">
              Nueva nota <span className="text-muted fw-normal" style={{ fontSize: "0.75rem" }}>(opcional)</span>
            </label>
            <textarea
              className="mr-textarea" rows={2}
              placeholder="Agregar una nota al caso..."
              value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500}
            />
            <small className="mr-char-count">{nota.length}/500</small>
          </div>
        </div>

        {/* Footer */}
        <div className="mrf" style={{ display: "flex", flexDirection: "row", flexWrap: "nowrap", alignItems: "stretch", gap: "7px" }}>
          <button className="bma btn-modal-cancelar" onClick={onCerrar}>Cerrar</button>
          {esFinalizado && (
            <button
              className="bma bma-secondary btn-accion-reabrir"
              onClick={reabrirCaso}
              title="Reabrir el caso para seguir analizando"
            >
              ↩️ Reabrir
            </button>
          )}
          <button
            className="bma btn-modal-principal" data-color="violeta"
            disabled={!nota.trim()}
            onClick={guardarNota}
          >
            💾 Guardar nota
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modal: Confirmar eliminación ──────────────────────────────────────────────
function ModalEliminarReporte({ reporte, onConfirmar, onCerrar }) {
  return (
    <div className="mr-overlay" onClick={onCerrar}>
      <div className="mr-box mr-eliminar" onClick={(e) => e.stopPropagation()}>
        <div className="mr-head mr-elim-header">
          <div className="mr-head-meta">
            <h3>🗑️ Eliminar reporte</h3>
          </div>
          <button className="mr-cerrar" onClick={onCerrar}>✕</button>
        </div>

        <div className="mr-body">
          <div className="mr-elim-aviso">
            <span className="mr-elim-icono">⚠️</span>
            <p>
              Estás por eliminar permanentemente el reporte sobre{" "}
              <strong>{AMBITO_LABEL[reporte.ambito] || reporte.ambito}</strong>.
            </p>
          </div>

          <div className="mr-elim-motivos">
            <p className="mr-label mb-2">Esta acción corresponde cuando:</p>
            <ul>
              <li>🔍 El reporte no aplica o es infundado</li>
              <li>✏️ El contenido fue eliminado rápidamente por el usuario</li>
              <li>✅ El caso fue resuelto externamente y no requiere registro</li>
              <li>🔁 Es un reporte duplicado de otro ya gestionado</li>
            </ul>
          </div>

          <p className="mr-elim-advertencia">
            Esta acción <strong>no se puede deshacer</strong>.
          </p>
        </div>

        <div className="mrf" style={{ display: "flex", flexDirection: "row", flexWrap: "nowrap", alignItems: "stretch", gap: "7px" }}>
          <button className="bma btn-modal-cancelar" onClick={onCerrar}>Cancelar</button>
          <button className="bma btn-modal-principal" data-color="rojo" onClick={() => onConfirmar(reporte)}>
            🗑️ Eliminar reporte
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function PanelAdmin() {
  const { usuario } = useAuth();
  const navigate    = useNavigate();

  const [tipoSeleccionado,   setTipoSeleccionado]   = useState(null);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState(null);
  const [reportes,           setReportes]           = useState([]);
  const [cargando,           setCargando]           = useState(true);
  const [busqueda,           setBusqueda]           = useState("");
  const [orden,              setOrden]              = useState({ col: "fecha", dir: "desc" });
  const [modalGestionar,     setModalGestionar]     = useState(null);
  const [modalNota,          setModalNota]          = useState(null);
  const [modalDetalle,       setModalDetalle]       = useState(null);
  const [modalEliminar,      setModalEliminar]      = useState(null);

  const adminNombre = `${usuario?.nombre || ""} ${usuario?.apellido || ""}`.trim();

  // ── Carga ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const cargar = async () => {
      if (usuario?.rol !== "ADMIN") return;
      try {
        setCargando(true);
        const data = await obtenerReportes();
        setReportes(data);
      } catch (err) {
        console.error("Error cargando reportes:", err);
        toast.error("No se pudieron cargar los reportes.");
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [usuario?.rol]);

  // ── Navegar al contenido ──────────────────────────────────────────────────
  const handleRevisar = async (reporte) => {
    try {
      if (reporte.ambito === "PUBLICACION") {
        navigate(`/post/${reporte.idObjetivo}`);
      } else if (reporte.ambito === "PERFIL") {
        navigate(`/usuarios/${reporte.idObjetivo}`);
      } else if (reporte.ambito === "COMENTARIO") {
        const postId = await obtenerPublicacionDeComentario(reporte.idObjetivo);
        navigate(`/post/${postId}?comentario=${reporte.idObjetivo}`);
      }
    } catch {
      toast.error("No se pudo navegar al contenido (puede haber sido eliminado).");
    }
  };

  // ── Confirmar gestión ─────────────────────────────────────────────────────
  const confirmarGestionar = async ({ estadoGestion, nota, adminNombre: nombre }) => {
    const reporte = modalGestionar;
    setModalGestionar(null);
    try {
      const ahora    = new Date().toISOString();
      const logPrevio = parsearLog(reporte.nota);
      // Siempre preservar el log previo
      const logActualizado = nota.trim()
        ? JSON.stringify([...logPrevio, { autor: nombre, fecha: ahora, texto: nota.trim() }])
        : (reporte.nota || null);

      if (estadoGestion === "FINALIZADO") {
        // Usar PATCH en lugar de PUT para que funcione también con casos reabiertos
        await actualizarReporte(reporte.id, {
          estadoGestion: "FINALIZADO",
          nota: logActualizado,
        });
        setReportes((prev) =>
          prev.map((r) =>
            r.id === reporte.id
              ? { ...r, estado: "ATENDIDO", estadoGestion: "FINALIZADO", nota: logActualizado, atendidaEn: ahora, atendidoPor: usuario.id, atendidoPorNombre: nombre }
              : r
          )
        );
        toast.success("✅ Reporte finalizado correctamente.");

      } else if (estadoGestion === "EN_ANALISIS") {
        const ahora        = new Date().toISOString();
        const logPrevio    = parsearLog(reporte.nota);
        // Guardar evento TOMO en el log para que quede en el historial
        const entradaTomo  = { autor: nombre, fecha: ahora, texto: `🔍 ${nombre} tomó el caso`, tipo: "TOMO" };
        const logConTomo   = JSON.stringify([...logPrevio, entradaTomo]);
        // Si además escribió una nota, agregarla también
        const logFinal     = nota.trim()
          ? JSON.stringify([...logPrevio, entradaTomo, { autor: nombre, fecha: ahora, texto: nota.trim() }])
          : logConTomo;

        await actualizarReporte(reporte.id, {
          estadoGestion: "EN_ANALISIS", nota: logFinal,
          analizandoPor: usuario.id, analizandoPorNombre: nombre, analizandoDesde: ahora,
        });
        setReportes((prev) =>
          prev.map((r) =>
            r.id === reporte.id
              ? { ...r, estadoGestion: "EN_ANALISIS", nota: logFinal, analizandoPor: usuario.id, analizandoPorNombre: nombre, analizandoDesde: ahora }
              : r
          )
        );
        toast.success("🔍 Reporte tomado para análisis.");

      } else {
        // SIN_ACCION: solo guardar nota, queda PENDIENTE
        if (nota.trim()) {
          await actualizarReporte(reporte.id, { nota: logActualizado });
          setReportes((prev) =>
            prev.map((r) => r.id === reporte.id ? { ...r, nota: logActualizado } : r)
          );
          toast.success("📝 Nota guardada. El reporte sigue pendiente.");
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Error al gestionar el reporte.");
    }
  };

  // ── Agregar nota EN ANÁLISIS ──────────────────────────────────────────────
  const confirmarAgregarNota = async ({ nota, cerrar, abandonar, msgAbandono, adminNombre: nombre }) => {
    const reporte = modalNota;
    setModalNota(null);
    try {
      const ahora     = new Date().toISOString();
      const logPrevio = parsearLog(reporte.nota);

      if (abandonar) {
        const fechaStr = formatFecha(ahora);
        const textoAbandono = msgAbandono?.trim()
          ? `🚪 Abandonado por ${nombre} · ${fechaStr} — ${msgAbandono.trim()}`
          : `🚪 Abandonado por ${nombre} · ${fechaStr}`;
        const logActualizado = JSON.stringify([
          ...logPrevio,
          { autor: nombre, fecha: ahora, texto: textoAbandono, tipo: "ABANDONADO" },
        ]);
        await actualizarReporte(reporte.id, {
          abandonar: true,
          nota: logActualizado,
        });
        setReportes((prev) =>
          prev.map((r) =>
            r.id === reporte.id
              ? { ...r, estadoGestion: null, nota: logActualizado, analizandoPor: null, analizandoPorNombre: null, analizandoDesde: null }
              : r
          )
        );
        toast.info("🚪 Análisis abandonado. El reporte queda disponible.");
        return;
      }

      const logActualizado = nota.trim()
        ? JSON.stringify([...logPrevio, { autor: nombre, fecha: ahora, texto: nota.trim() }])
        : reporte.nota;

      if (cerrar) {
        await marcarReporteComoAtendido(reporte.ambito, reporte.idObjetivo, {
          nota: logActualizado, accionTomada: "FINALIZADO",
        });
        setReportes((prev) =>
          prev.map((r) =>
            r.id === reporte.id
              ? { ...r, estado: "ATENDIDO", estadoGestion: "FINALIZADO", nota: logActualizado, atendidaEn: ahora, atendidoPor: usuario.id, atendidoPorNombre: nombre }
              : r
          )
        );
        toast.success("✅ Reporte finalizado correctamente.");
      } else {
        await actualizarReporte(reporte.id, { nota: logActualizado, estadoGestion: "EN_ANALISIS" });
        setReportes((prev) =>
          prev.map((r) => r.id === reporte.id ? { ...r, nota: logActualizado } : r)
        );
        toast.success("💾 Nota guardada.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error al guardar la nota.");
    }
  };

  const confirmarEditarLog = async (reporte, nuevoLogArr) => {
    try {
      const nuevoLogStr = JSON.stringify(nuevoLogArr);
      await actualizarReporte(reporte.id, { nota: nuevoLogStr });
      setReportes((prev) =>
        prev.map((r) => r.id === reporte.id ? { ...r, nota: nuevoLogStr } : r)
      );
      toast.success("✏️ Nota actualizada.");
    } catch (err) {
      console.error(err);
      toast.error("Error al guardar la edición.");
    }
  };

  const confirmarReabrir = async (reporte, nuevoLogArr) => {
    setModalDetalle(null);
    try {
      const nuevoLogStr = JSON.stringify(nuevoLogArr);
      // Reabrir: volver estado a PENDIENTE, limpiar finalización
      await actualizarReporte(reporte.id, {
        nota: nuevoLogStr,
        estadoGestion: null,
        // El backend necesita saber que se reabre — le mandamos estado pendiente
      });
      // Fallback: marcar manualmente en el frontend
      setReportes((prev) =>
        prev.map((r) =>
          r.id === reporte.id
            ? { ...r, estado: "PENDIENTE", estadoGestion: null, nota: nuevoLogStr, atendidoPor: null, atendidoPorNombre: null, atendidaEn: null }
            : r
        )
      );
      toast.success("↩️ Caso reabierto. El reporte vuelve a estar pendiente.");
    } catch (err) {
      console.error(err);
      toast.error("Error al reabrir el caso.");
    }
  };

  const handleEliminarReporte = async (reporte) => {
    setModalEliminar(null);
    try {
      await eliminarReporte(reporte.id);
      toast.success("🗑️ Reporte eliminado correctamente.");
      setReportes((prev) => prev.filter((r) => r.id !== reporte.id));
    } catch (err) {
      console.error(err);
      toast.error("Error al eliminar el reporte.");
    }
  };

  // ── Filtros ───────────────────────────────────────────────────────────────
  const handleTipoChange   = (tipo)   => setTipoSeleccionado((p)  => p === tipo   ? null : tipo);
  const handleEstadoChange = (estado) => setEstadoSeleccionado((p) => p === estado ? null : estado);

  const reportesFiltrados = useMemo(() => {
    const filtrados = reportes.filter((r) => {
      if (tipoSeleccionado && r.ambito !== tipoSeleccionado) return false;

      if (estadoSeleccionado) {
        if (estadoSeleccionado === "MIS_ANALISIS") {
          const esMiAnalisis   = r.estadoGestion === "EN_ANALISIS" && r.analizandoPor === usuario?.id;
          const esMiFinalizado = (r.estado === "ATENDIDO" || r.estadoGestion === "FINALIZADO") && r.atendidoPor === usuario?.id;
          if (!esMiAnalisis && !esMiFinalizado) return false;
        } else if (estadoSeleccionado === "EN_ANALISIS") {
          if (r.estadoGestion !== "EN_ANALISIS") return false;
        } else if (estadoSeleccionado === "PENDIENTE") {
          if (r.estado !== "PENDIENTE" || r.estadoGestion === "EN_ANALISIS") return false;
        } else {
          if (r.estado !== estadoSeleccionado) return false;
        }
      }

      if (busqueda) {
        const q = busqueda.toLowerCase();
        const ok =
          (r.reportanteNombre || "").toLowerCase().includes(q) ||
          (r.razon || "").toLowerCase().includes(q) ||
          (r.ambito || "").toLowerCase().includes(q) ||
          (r.estado || "").toLowerCase().includes(q);
        if (!ok) return false;
      }
      return true;
    });

    const mult = orden.dir === "asc" ? 1 : -1;
    return [...filtrados].sort((a, b) => {
      if (orden.col === "reportante") {
        return mult * (a.reportanteNombre || "").localeCompare(b.reportanteNombre || "", "es");
      }
      if (orden.col === "responsable") {
        const ra = a.analizandoPorNombre || a.atendidoPorNombre || "";
        const rb = b.analizandoPorNombre || b.atendidoPorNombre || "";
        return mult * ra.localeCompare(rb, "es");
      }
      if (orden.col === "estado") {
        const ea = a.estado === "ATENDIDO" ? 2 : a.estadoGestion === "EN_ANALISIS" ? 1 : 0;
        const eb = b.estado === "ATENDIDO" ? 2 : b.estadoGestion === "EN_ANALISIS" ? 1 : 0;
        return mult * (ea - eb);
      }
      // fecha (default)
      return mult * (new Date(a.creadoEn) - new Date(b.creadoEn));
    });
  }, [reportes, tipoSeleccionado, estadoSeleccionado, busqueda, orden]);

  // ── Stats ─────────────────────────────────────────────────────────────────
  const totalPendiente = reportes.filter((r) => r.estado === "PENDIENTE" && r.estadoGestion !== "EN_ANALISIS").length;
  const totalAnalisis  = reportes.filter((r) => r.estadoGestion === "EN_ANALISIS").length;
  const totalAtendido  = reportes.filter((r) => r.estado === "ATENDIDO").length;

  if (usuario?.rol !== "ADMIN") {
    return <div className="p-5 text-center">Acceso restringido. Solo para administradores.</div>;
  }

  const hayFiltros = busqueda || tipoSeleccionado || estadoSeleccionado;

  const toggleOrden = (col) =>
    setOrden((prev) => prev.col === col ? { col, dir: prev.dir === "asc" ? "desc" : "asc" } : { col, dir: "asc" });

  const SortIcon = ({ col }) => {
    if (orden.col !== col) return <span className="sort-icon sort-icon-inactivo">⇅</span>;
    return <span className="sort-icon sort-icon-activo">{orden.dir === "asc" ? "↑" : "↓"}</span>;
  };

  function BadgeEstado({ r }) {
    const eg = r.estadoGestion;
    if (eg === "EN_ANALISIS") {
      return (
        <span className="badge-estado badge-analisis" title={`Analiza: ${r.analizandoPorNombre || "—"}`}>
          🔍 En análisis
        </span>
      );
    }
    if (eg === "FINALIZADO" || r.estado === "ATENDIDO") {
      return <span className="badge-estado badge-finalizado">✅ Finalizado</span>;
    }
    if (eg === "SIN_ACCION") {
      return <span className="badge-estado badge-finalizado" style={{ background: "#f1f5f9", color: "#475569", border: "1px solid #e2e8f0" }}>📝 Sin acción</span>;
    }
    return <span className="badge-estado badge-pendiente">🟡 Pendiente</span>;
  }

  return (
    <>
      {modalGestionar && (
        <ModalGestionar
          reporte={modalGestionar} adminNombre={adminNombre}
          onConfirmar={confirmarGestionar} onCerrar={() => setModalGestionar(null)}
        />
      )}
      {modalNota && (
        <ModalAgregarNota
          reporte={modalNota} adminNombre={adminNombre}
          usuarioId={usuario?.id}
          onConfirmar={confirmarAgregarNota} onCerrar={() => setModalNota(null)}
          onEditarLog={(nuevoLogArr) => confirmarEditarLog(modalNota, nuevoLogArr)}
        />
      )}
      {modalDetalle && (
        <ModalDetalle
          reporte={modalDetalle} adminNombre={adminNombre}
          onEditarLog={(nuevoLogArr) => confirmarEditarLog(modalDetalle, nuevoLogArr)}
          onAgregarNota={(nuevoLogArr) => confirmarEditarLog(modalDetalle, nuevoLogArr)}
          onReabrir={(nuevoLogArr) => confirmarReabrir(modalDetalle, nuevoLogArr)}
          onCerrar={() => setModalDetalle(null)}
        />
      )}
      {modalEliminar && (
        <ModalEliminarReporte
          reporte={modalEliminar}
          onConfirmar={handleEliminarReporte} onCerrar={() => setModalEliminar(null)}
        />
      )}

      <button
        className="btn-volver-panel"
        onClick={() => navigate("/principal")}
        style={{ display: "block", marginBottom: "8px", width: "fit-content", marginLeft: "calc((100% - min(1400px, 100%)) / 2)" }}
      >
        <i className="bi bi-arrow-left" /> Volver
      </button>

      <div className="panel-admin" style={{ paddingTop: "20px", paddingBottom: "24px" }}>

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="panel-admin-header">
          <h1 className="titulo-panel"><span className="titulo-icon">📋</span> Reportes</h1>
          <p className="subtitulo-panel">Reportes manuales enviados por usuarios sobre publicaciones, comentarios y perfiles.</p>
        </div>

        {/* ── Stats ───────────────────────────────────────────────────── */}
        {!cargando && (
          <div className="stats-row">
            <div className="stat-card stat-total"><span className="stat-num">{reportes.length}</span><span className="stat-label">Total</span></div>
            <div className="stat-card stat-pendiente"><span className="stat-num">{totalPendiente}</span><span className="stat-label">Pendientes</span></div>
            <div className="stat-card stat-analisis"><span className="stat-num">{totalAnalisis}</span><span className="stat-label">En análisis</span></div>
            <div className="stat-card stat-atendido"><span className="stat-num">{totalAtendido}</span><span className="stat-label">Finalizados</span></div>
          </div>
        )}

        {/* ── Banner Mis análisis ──────────────────────────────────────── */}
        {!cargando && estadoSeleccionado === "MIS_ANALISIS" && (
          <div className="banner-mis-analisis mb-3">
            <span className="banner-mis-analisis-icono">📌</span>
            <div>
              <strong>Mis análisis</strong>
              <span className="ms-2 text-muted" style={{ fontSize: "0.83rem" }}>
                {reportesFiltrados.length > 0
                  ? `${reportesFiltrados.length} reporte${reportesFiltrados.length !== 1 ? "s" : ""} que estás analizando.`
                  : "No tenés reportes en análisis en este momento."}
              </span>
            </div>
          </div>
        )}

        {/* ── Filtros ───────────────────────────────────────────────────── */}
        <div className="filtros-row">
          <div className="filtros-grupo">
            <span className="filtros-grupo-label">Ámbito</span>
            <div className="tabs">
              <button onClick={() => setTipoSeleccionado(null)} className={`tab-boton ${!tipoSeleccionado ? "activo-estado" : ""}`}>🗂️ <span className="tab-txt">Ver todo</span></button>
              {[
                { id: "PUBLICACION", icon: "📝", label: "Publicaciones" },
                { id: "COMENTARIO",  icon: "💬", label: "Comentarios"   },
                { id: "PERFIL",      icon: "👤", label: "Perfiles"       },
              ].map((tab) => (
                <button key={tab.id} onClick={() => handleTipoChange(tab.id)}
                  className={`tab-boton ${tipoSeleccionado === tab.id ? "activo-estado" : ""}`}>
                  {tab.icon} <span className="tab-txt">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="filtros-grupo">
            <span className="filtros-grupo-label">Estado</span>
            <div className="tabs">
              <button onClick={() => setEstadoSeleccionado(null)} className={`tab-boton ${!estadoSeleccionado ? "activo" : ""}`}>📋 <span className="tab-txt">Ver todo</span></button>
              {[
                { id: "PENDIENTE",    icon: "🟡", label: "Pendientes"   },
                { id: "EN_ANALISIS",  icon: "🔍", label: "En análisis"  },
                { id: "MIS_ANALISIS", icon: "📌", label: "Mis análisis" },
                { id: "ATENDIDO",     icon: "✅", label: "Finalizados"  },
              ].map((e) => (
                <button key={e.id} onClick={() => handleEstadoChange(e.id)}
                  className={`tab-boton ${estadoSeleccionado === e.id ? "activo" : ""}${e.id === "MIS_ANALISIS" ? " tab-mis-analisis" : ""}`}>
                  {e.icon} <span className="tab-txt">{e.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Buscador ─────────────────────────────────────────────────── */}
        <div className="buscador-alertas mb-3">
          <div className="buscador-simple-wrap">
            <i className="bi bi-search buscador-icon" />
            <input
              type="text"
              className="form-control form-control-sm buscador-input"
              placeholder="Buscar por reportante, razón, ámbito..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            {busqueda && (
              <button className="btn-limpiar-inline" onClick={() => setBusqueda("")} title="Limpiar búsqueda">✕</button>
            )}
          </div>
          {hayFiltros && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "6px" }}>
              <small className="text-muted ms-1">
                {reportesFiltrados.length} resultado{reportesFiltrados.length !== 1 ? "s" : ""}
              </small>
              {(tipoSeleccionado || estadoSeleccionado) && (
                <button
                  className="btn-limpiar-filtros"
                  onClick={() => { setBusqueda(""); setTipoSeleccionado(null); setEstadoSeleccionado(null); }}
                >
                  ✕ Limpiar filtros
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Tabla ────────────────────────────────────────────────────── */}
        <div className="tabla-container">
          {cargando ? (
            <div className="text-center p-5">
              <div className="spinner-border text-primary" role="status" />
              <p className="mt-2 text-muted">Cargando reportes...</p>
            </div>
          ) : (
            <div className="tabla-reportes">
              <table>
                <thead>
                  <tr>
                    <th style={{ textAlign: "center" }}>Ámbito</th>
                    <th className="th-sortable" onClick={() => toggleOrden("reportante")}>
                      Reportante<SortIcon col="reportante" />
                    </th>
                    <th style={{ textAlign: "center" }}>Motivo</th>
                    <th className="th-sortable" onClick={() => toggleOrden("estado")}>
                      Estado<SortIcon col="estado" />
                    </th>
                    <th className="th-sortable" onClick={() => toggleOrden("responsable")}>
                      Responsable<SortIcon col="responsable" />
                    </th>
                    <th className="th-sortable" onClick={() => toggleOrden("fecha")}>
                      Fecha<SortIcon col="fecha" />
                    </th>
                    <th style={{ textAlign: "center" }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {reportesFiltrados.length > 0 ? (
                    reportesFiltrados.map((r, i) => {
                      const enAnalisis = r.estadoGestion === "EN_ANALISIS";
                      const finalizado = r.estado === "ATENDIDO" || r.estadoGestion === "FINALIZADO";

                      return (
                        <tr
                          key={r.id || i}
                          className={
                            enAnalisis ? "fila-en-analisis" :
                            finalizado ? "fila-atendida" :
                            "fila-pendiente"
                          }
                        >
                          {/* Ámbito */}
                          <td className="text-center" data-label="Ámbito">
                            <span className={`badge-ambito badge-ambito-${(r.ambito || "").toLowerCase()}`}>
                              {AMBITO_ICON[r.ambito]} {AMBITO_LABEL[r.ambito] || r.ambito}
                            </span>
                          </td>

                          {/* Reportante */}
                          <td className="text-center" data-label="Reportante">
                            {r.reportanteNombre ? (
                              <div className="reportante-stack">
                                <span className="reportante-nombre-txt" title={r.reportanteNombre}>
                                  {nombreCorto(r.reportanteNombre)}
                                </span>
                                {r.reportanteRol && (
                                  <span className="reportante-rol-txt">
                                    {rolLabel(r.reportanteRol)}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted" style={{ fontSize: "0.83rem" }}>Anónimo</span>
                            )}
                          </td>

                          {/* Motivo */}
                          <td className="text-center" data-label="Motivo">
                            <span title={r.razon} className="razon-texto">
                              {r.razon || <em className="text-muted">Sin especificar</em>}
                            </span>
                            {r.contenidoEliminado && (
                              <div className="reporte-contenido-eliminado">
                                {r.ambito === "PUBLICACION" ? "Publicación eliminada" : r.ambito === "COMENTARIO" ? "Comentario eliminado" : "Contenido eliminado"}
                                {r.contenidoEliminadoPorNombre && (
                                  <> por <strong>{r.contenidoEliminadoPorNombre}</strong></>
                                )}
                                {r.contenidoEliminadoEn && (
                                  <span className="reporte-eliminado-fecha">
                                    {" · "}
                                    {new Date(r.contenidoEliminadoEn).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })}
                                    {" "}
                                    {new Date(r.contenidoEliminadoEn).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Estado */}
                          <td className="text-center" data-label="Estado">
                            <BadgeEstado r={r} />
                          </td>

                          {/* Responsable */}
                          <td className="col-responsable" data-label="Responsable">
                            {enAnalisis ? (() => {
                              const fc = formatFechaCorta(r.analizandoDesde);
                              return (
                                <div className="responsable-stack analisis">
                                  <span className="responsable-nombre-txt">{nombreCorto(r.analizandoPorNombre) || "—"}</span>
                                  {fc && <span className="responsable-fecha-txt">{fc.fecha} · {fc.hora}</span>}
                                </div>
                              );
                            })() : finalizado && r.atendidoPorNombre ? (() => {
                              const fc = formatFechaCorta(r.atendidaEn);
                              return (
                                <div className="responsable-stack finalizado">
                                  <span className="responsable-nombre-txt">{nombreCorto(r.atendidoPorNombre)}</span>
                                  {fc && <span className="responsable-fecha-txt">{fc.fecha} · {fc.hora}</span>}
                                </div>
                              );
                            })() : (
                              <span className="responsable-vacio">—</span>
                            )}
                          </td>

                          {/* Fecha */}
                          <td className="text-center" data-label="Fecha" style={{ fontSize: "0.8rem", whiteSpace: "nowrap", color: "#64748b" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: "1px", alignItems: "center" }}>
                              <span style={{ fontWeight: 500, color: "#374151" }}>
                                {r.creadoEn
                                  ? new Date(r.creadoEn).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })
                                  : "—"}
                              </span>
                              <span style={{ fontSize: "0.71rem", color: "#9ca3af" }}>
                                {r.creadoEn
                                  ? new Date(r.creadoEn).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })
                                  : ""}
                              </span>
                            </div>
                          </td>

                          {/* Acciones */}
                          <td className="text-center">
                            <div className="btn-group-alertas">

                              {/* 🔗 Ir al contenido */}
                              {r.contenidoEliminado
                                ? <BtnIrEliminado ambito={r.ambito} />
                                : (
                                  <button className="btn-accion btn-accion-ir" onClick={() => handleRevisar(r)} title="Ver contenido reportado">
                                    <i className="bi bi-box-arrow-up-right" />
                                  </button>
                                )
                              }

                              {/* ⚙️ Gestionar (pendiente, no en análisis) */}
                              {!finalizado && !enAnalisis && (
                                <button className="btn-accion btn-accion-ok" onClick={() => setModalGestionar(r)} title="Gestionar reporte">
                                  <i className="bi bi-gear-fill" />
                                </button>
                              )}

                              {/* 📓 Notas de análisis */}
                              {enAnalisis && (
                                <button className="btn-accion btn-accion-analizar" onClick={() => setModalNota(r)} title="Ver notas / finalizar análisis">
                                  <i className="bi bi-journal-text" />
                                </button>
                              )}

                              {/* 📋 Detalle finalizado */}
                              {finalizado && (
                                <button className="btn-accion btn-accion-detalle" onClick={() => setModalDetalle(r)} title="Ver detalle de la resolución">
                                  <i className="bi bi-clipboard-check" />
                                </button>
                              )}

                              {/* 🗑️ Eliminar */}
                              <button className="btn-accion btn-accion-eliminar" onClick={() => setModalEliminar(r)} title="Eliminar reporte">
                                <i className="bi bi-trash" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="7" className="sin-reportes">
                        {hayFiltros
                          ? "No se encontraron reportes con esos filtros."
                          : "No hay reportes en este momento."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}