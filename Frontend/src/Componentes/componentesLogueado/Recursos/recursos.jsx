// src/Componentes/componentesLogueado/Recursos/recursos.jsx
import { useState, useEffect, useRef } from "react";
import { useEmociones } from "../../../context/emocionesContext.jsx";
import { useAuth } from "../../../context/useAuth.js";
import { toast } from "react-toastify";
import * as svc from "../../../services/recursosService.js";
import "./recursos.css";

const EMOCIONES_LISTA = ["Felicidad", "Tristeza", "Miedo", "Ira", "Disgusto", "Sorpresa"];

// ══════════════════════════════════════════════════
// COMPONENTES AUXILIARES DE NAVEGACIÓN
// ══════════════════════════════════════════════════

function NavInterna({ titulo, onVolver }) {
  return (
    <div className="rec-nav">
      <button className="rec-nav-btn" onClick={onVolver}>
        <i className="bi bi-chevron-left" /> Volver
      </button>
      <span className="rec-nav-titulo">{titulo}</span>
    </div>
  );
}

// ── Colapsable solo en móvil ──
function MobileCollapsible({ children }) {
  const [expandido, setExpandido] = useState(false);
  const [necesitaColapso, setNecesitaColapso] = useState(false);
  const innerRef = useRef(null);

  useEffect(() => {
    const checkHeight = () => {
      if (innerRef.current) {
        const esMobile = window.innerWidth <= 600;
        setNecesitaColapso(esMobile && innerRef.current.scrollHeight > 320);
      }
    };
    // Pequeño delay para que el DOM esté pintado
    const timer = setTimeout(checkHeight, 100);
    window.addEventListener("resize", checkHeight);
    return () => { clearTimeout(timer); window.removeEventListener("resize", checkHeight); };
  }, [children]);

  return (
    <div className={`mobile-collapsible ${necesitaColapso && !expandido ? "colapsado" : ""}`}>
      <div ref={innerRef} className="mobile-collapsible-inner">
        {children}
      </div>
      {necesitaColapso && (
        <button
          className="mobile-collapsible-btn"
          onClick={() => setExpandido((p) => !p)}
        >
          {expandido
            ? <><i className="bi bi-chevron-up" /> Ver menos</>
            : <><i className="bi bi-chevron-down" /> Ver todo</>
          }
        </button>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════
// VISTAS DE CONTENIDO
// ══════════════════════════════════════════════════

/** Tipo 1: filas que alternan imagen+texto / texto+imagen */
function VistaTipo1({ seccion, esAdmin, onReordenar }) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const filas = seccion.recursos_filas || [];

  const handleDragStart = (e, i) => { setDragIdx(i); e.dataTransfer.effectAllowed = "move"; };
  const handleDragOver = (e, i) => { e.preventDefault(); setOverIdx(i); };
  const handleDrop = (e, i) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === i) { setDragIdx(null); setOverIdx(null); return; }
    const arr = [...filas];
    const [moved] = arr.splice(dragIdx, 1);
    arr.splice(i, 0, moved);
    onReordenar(arr);
    setDragIdx(null);
    setOverIdx(null);
  };
  const handleDragEnd = () => { setDragIdx(null); setOverIdx(null); };

  return (
    <div className="tipo1-wrap">
      {filas.map((fila, i) => (
        <div
          key={fila.id}
          className={`tipo1-fila ${i % 2 !== 0 ? "invertida" : ""}`}
          draggable={esAdmin}
          onDragStart={esAdmin ? (e) => handleDragStart(e, i) : undefined}
          onDragOver={esAdmin ? (e) => handleDragOver(e, i) : undefined}
          onDrop={esAdmin ? (e) => handleDrop(e, i) : undefined}
          onDragEnd={esAdmin ? handleDragEnd : undefined}
          style={{
            opacity: dragIdx === i ? 0.4 : 1,
            outline: overIdx === i && dragIdx !== i ? "2px dashed var(--color-met-primary)" : "none",
            outlineOffset: 2,
            cursor: esAdmin ? "grab" : "default",
          }}
        >
          {esAdmin && (
            <i className="bi bi-grip-vertical" style={{ color: "#ccc", fontSize: "1.1rem", flexShrink: 0, alignSelf: "center" }} />
          )}
          {fila.imagen_url && (
            <div className="tipo1-img-wrap">
              <img src={fila.imagen_url} alt="" className="tipo1-img" />
            </div>
          )}
          <div className="tipo1-texto">
            {fila.subtitulo && <h5 style={{ fontWeight: 700, color: "var(--color-met-primary-dark)", marginBottom: 8, fontSize: "1.05rem" }}>{fila.subtitulo}</h5>}
            <p>{fila.texto}</p>
          </div>
        </div>
      ))}
      {filas.length === 0 && (
        <p className="rec-vacio">Esta sección aún no tiene contenido.</p>
      )}
    </div>
  );
}

/** Tipo 2: lista clickeable → detalle con drag & drop */
function VistaTipo2({ seccion, onClickItem, esAdmin, onReordenar }) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const items = seccion.recursos_items || [];

  const handleDragStart = (e, i) => { setDragIdx(i); e.dataTransfer.effectAllowed = "move"; };
  const handleDragOver = (e, i) => { e.preventDefault(); setOverIdx(i); };
  const handleDrop = (e, i) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === i) { setDragIdx(null); setOverIdx(null); return; }
    const arr = [...items];
    const [moved] = arr.splice(dragIdx, 1);
    arr.splice(i, 0, moved);
    onReordenar(arr);
    setDragIdx(null);
    setOverIdx(null);
  };
  const handleDragEnd = () => { setDragIdx(null); setOverIdx(null); };

  return (
    <div className="tipo2-lista">
      {items.length === 0 && <p className="rec-vacio">Esta sección aún no tiene items.</p>}
      {items.map((item, i) => (
        <div
          key={item.id}
          draggable={esAdmin}
          onDragStart={esAdmin ? (e) => handleDragStart(e, i) : undefined}
          onDragOver={esAdmin ? (e) => handleDragOver(e, i) : undefined}
          onDrop={esAdmin ? (e) => handleDrop(e, i) : undefined}
          onDragEnd={esAdmin ? handleDragEnd : undefined}
          style={{
            opacity: dragIdx === i ? 0.4 : 1,
            outline: overIdx === i && dragIdx !== i ? "2px dashed var(--color-met-primary)" : "none",
            borderRadius: 12,
            cursor: esAdmin ? "grab" : "default",
          }}
        >
          <button className="tipo2-item" style={{ width: "100%" }} onClick={() => onClickItem(item)}>
            <div className="tipo2-item-info">
              <strong className="tipo2-item-titulo">{item.titulo}</strong>
              <span className="tipo2-item-preview">
                {item.texto.length > 90 ? item.texto.substring(0, 90) + "..." : item.texto}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              {esAdmin && <i className="bi bi-grip-vertical" style={{ color: "#ccc", fontSize: "1rem" }} />}
              <i className="bi bi-chevron-right tipo2-arrow" />
            </div>
          </button>
        </div>
      ))}
    </div>
  );
}

/** Detalle de item tipo 2 */
function VistaItemDetalle({ item }) {
  const imgs = item.recursos_item_imagenes || [];
  return (
    <div className="item-det">
      <h3 className="item-det-titulo">{item.titulo}</h3>
      <p className="item-det-texto">{item.texto}</p>
      {imgs.length > 0 && (
        <div className={`item-det-imgs count-${imgs.length}`}>
          {imgs.map((img) => (
            <img key={img.id} src={img.imagen_url} alt="" className="item-det-img" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Tipo 3: filas con subtítulo + texto + imagen posicionable */
function VistaTipo3({ seccion, esAdmin, onReordenar }) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const filas = seccion.recursos_filas || [];

  const handleDragStart = (e, i) => { setDragIdx(i); e.dataTransfer.effectAllowed = "move"; };
  const handleDragOver = (e, i) => { e.preventDefault(); setOverIdx(i); };
  const handleDrop = (e, i) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === i) { setDragIdx(null); setOverIdx(null); return; }
    const arr = [...filas];
    const [moved] = arr.splice(dragIdx, 1);
    arr.splice(i, 0, moved);
    onReordenar(arr);
    setDragIdx(null);
    setOverIdx(null);
  };
  const handleDragEnd = () => { setDragIdx(null); setOverIdx(null); };

  const dragStyle = (i) => ({
    opacity: dragIdx === i ? 0.4 : 1,
    outline: overIdx === i && dragIdx !== i ? "2px dashed var(--color-met-primary)" : "none",
    outlineOffset: 2,
    cursor: esAdmin ? "grab" : "default",
  });

  return (
    <div className="tipo3-wrap">
      {filas.map((fila, i) => {
        const pos = fila.posicion_imagen || "derecha";
        const tieneImg = !!fila.imagen_url;
        const gripIcon = esAdmin && (
          <i className="bi bi-grip-vertical" style={{ color: "#ccc", fontSize: "1.1rem", flexShrink: 0, alignSelf: "flex-start", marginRight: 6 }} />
        );

        if (!tieneImg) {
          return (
            <div key={fila.id} className="tipo3-fila"
              draggable={esAdmin}
              onDragStart={esAdmin ? (e) => handleDragStart(e, i) : undefined}
              onDragOver={esAdmin ? (e) => handleDragOver(e, i) : undefined}
              onDrop={esAdmin ? (e) => handleDrop(e, i) : undefined}
              onDragEnd={esAdmin ? handleDragEnd : undefined}
              style={{ display: "flex", alignItems: "flex-start", ...dragStyle(i) }}
            >
              {gripIcon}
              <div className="tipo3-contenido">
                {fila.subtitulo && <h5 className="tipo3-subtitulo">{fila.subtitulo}</h5>}
                <p className="tipo3-texto">{fila.texto}</p>
              </div>
            </div>
          );
        }
        if (pos === "arriba") {
          return (
            <div key={fila.id} className="tipo3-fila tipo3-col"
              draggable={esAdmin}
              onDragStart={esAdmin ? (e) => handleDragStart(e, i) : undefined}
              onDragOver={esAdmin ? (e) => handleDragOver(e, i) : undefined}
              onDrop={esAdmin ? (e) => handleDrop(e, i) : undefined}
              onDragEnd={esAdmin ? handleDragEnd : undefined}
              style={dragStyle(i)}
            >
              {esAdmin && <i className="bi bi-grip-vertical" style={{ color: "#ccc", fontSize: "1.1rem", alignSelf: "flex-start" }} />}
              <div className="tipo3-contenido">
                {fila.subtitulo && <h5 className="tipo3-subtitulo">{fila.subtitulo}</h5>}
                <img src={fila.imagen_url} alt="" className="tipo3-img-top" style={{ marginBottom: 12, marginTop: 8 }} />
                <p className="tipo3-texto">{fila.texto}</p>
              </div>
            </div>
          );
        }
        if (pos === "abajo") {
          return (
            <div key={fila.id} className="tipo3-fila tipo3-col"
              draggable={esAdmin}
              onDragStart={esAdmin ? (e) => handleDragStart(e, i) : undefined}
              onDragOver={esAdmin ? (e) => handleDragOver(e, i) : undefined}
              onDrop={esAdmin ? (e) => handleDrop(e, i) : undefined}
              onDragEnd={esAdmin ? handleDragEnd : undefined}
              style={dragStyle(i)}
            >
              {esAdmin && <i className="bi bi-grip-vertical" style={{ color: "#ccc", fontSize: "1.1rem", alignSelf: "flex-start" }} />}
              <div className="tipo3-contenido">
                {fila.subtitulo && <h5 className="tipo3-subtitulo">{fila.subtitulo}</h5>}
                <p className="tipo3-texto">{fila.texto}</p>
              </div>
              <img src={fila.imagen_url} alt="" className="tipo3-img-top" />
            </div>
          );
        }
        return (
          <div key={fila.id} className={`tipo3-fila con-img ${pos === "izquierda" ? "tipo3-invertida" : ""}`}
            draggable={esAdmin}
            onDragStart={esAdmin ? (e) => handleDragStart(e, i) : undefined}
            onDragOver={esAdmin ? (e) => handleDragOver(e, i) : undefined}
            onDrop={esAdmin ? (e) => handleDrop(e, i) : undefined}
            onDragEnd={esAdmin ? handleDragEnd : undefined}
            style={dragStyle(i)}
          >
            {gripIcon}
            <div className="tipo3-contenido">
              {fila.subtitulo && <h5 className="tipo3-subtitulo">{fila.subtitulo}</h5>}
              <p className="tipo3-texto">{fila.texto}</p>
            </div>
            <div className="tipo3-img-wrap-lateral">
              <img src={fila.imagen_url} alt="" className="tipo3-img-lateral" />
            </div>
          </div>
        );
      })}
      {filas.length === 0 && (
        <p className="rec-vacio">Esta sección aún no tiene contenido.</p>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════
// FORMULARIO CREAR / EDITAR
// ══════════════════════════════════════════════════

function FilaForm({ fila, index, tipo, onChange, onEliminar }) {
  // Estado LOCAL para posicion_imagen para evitar que re-renders del padre
  // pierdan el valor seleccionado antes de guardar
  const [posicion, setPosicion] = useState(fila.posicion_imagen || "derecha");

  // Si el fila prop trae un valor distinto (p.ej. al editar), sincronizamos
  useEffect(() => {
    if (fila.posicion_imagen && fila.posicion_imagen !== posicion) {
      setPosicion(fila.posicion_imagen);
    }
  }, [fila.posicion_imagen]); // eslint-disable-line

  const handlePosicion = (v) => {
    setPosicion(v);
    onChange("posicion_imagen", v);   // también actualiza el estado del padre
  };

  return (
    <div className="rec-fila-form">
      <div className="rec-fila-header">
        <span className="rec-fila-num">Fila {index + 1}</span>
        <button type="button" onClick={onEliminar} className="rec-btn-del">✕</button>
      </div>

      {(tipo === "tipo1" || tipo === "tipo3") && (
        <input
          type="text"
          className="form-control mb-2"
          placeholder="Título de la fila (opcional)"
          value={fila.subtitulo || ""}
          onChange={(e) => onChange("subtitulo", e.target.value)}
        />
      )}

      <textarea
        className="form-control mb-2"
        rows={3}
        placeholder="Texto *"
        value={fila.texto}
        onChange={(e) => onChange("texto", e.target.value)}
      />

      <div className="rec-img-upload">
        {(fila._preview || fila.imagen_url) && (
          <div className="rec-img-preview-wrap">
            <img src={fila._preview || fila.imagen_url} alt="preview" className="rec-img-preview" />
            <button
              type="button"
              className="rec-img-remove"
              onClick={() => { onChange("_preview", null); onChange("imagen_url", null); onChange("_file", null); }}
            >✕</button>
          </div>
        )}
        {!fila._preview && !fila.imagen_url && (
          <label className="rec-img-label">
            <i className="bi bi-image" /> Agregar imagen
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  onChange("_file", file);
                  onChange("_preview", URL.createObjectURL(file));
                }
              }}
            />
          </label>
        )}
      </div>

      {/* Selector de posición — solo tipo3 y solo si hay imagen */}
      {tipo === "tipo3" && (fila._preview || fila.imagen_url) && (
        <div style={{ marginTop: 10 }}>
          <small style={{ fontWeight: 600, color: "#7a6baf", display: "block", marginBottom: 6 }}>
            Posición de la imagen
          </small>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { v: "arriba",    icon: "bi-arrow-up",    label: "Arriba" },
              { v: "izquierda", icon: "bi-arrow-left",  label: "Izquierda" },
              { v: "derecha",   icon: "bi-arrow-right", label: "Derecha" },
              { v: "abajo",     icon: "bi-arrow-down",  label: "Abajo" },
            ].map((op) => {
              const activo = posicion === op.v;
              return (
                <button
                  key={op.v}
                  type="button"
                  onClick={() => handlePosicion(op.v)}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    padding: "5px 12px", borderRadius: 20, fontSize: "0.8rem", fontWeight: 600,
                    border: `1.5px solid ${activo ? "var(--color-met-primary)" : "#d4cbe8"}`,
                    background: activo ? "#f0f4ff" : "#fff",
                    color: activo ? "var(--color-met-primary-dark)" : "#888",
                    cursor: "pointer",
                  }}
                >
                  <i className={`bi ${op.icon}`} /> {op.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ItemForm({ item, index, onChange, onEliminar }) {
  const totalImgs = (item.recursos_item_imagenes?.length || 0) + (item._archivos?.length || 0);

  return (
    <div className="rec-fila-form">
      <div className="rec-fila-header">
        <span className="rec-fila-num">Item {index + 1}</span>
        <button type="button" onClick={onEliminar} className="rec-btn-del">✕</button>
      </div>

      <input
        type="text"
        className="form-control mb-2"
        placeholder="Título del item *"
        value={item.titulo}
        onChange={(e) => onChange("titulo", e.target.value)}
      />

      <textarea
        className="form-control mb-2"
        rows={4}
        placeholder="Texto completo *"
        value={item.texto}
        onChange={(e) => onChange("texto", e.target.value)}
      />

      <div className="rec-item-imgs">
        <small className="text-muted">Imágenes (máx. 3)</small>
        <div className="rec-item-imgs-grid">
          {(item.recursos_item_imagenes || []).map((img) => (
            <div key={img.id} className="rec-img-preview-wrap">
              <img src={img.imagen_url} alt="" className="rec-img-preview" />
              <button
                type="button"
                className="rec-img-remove"
                onClick={() => onChange("recursos_item_imagenes",
                  item.recursos_item_imagenes.filter((x) => x.id !== img.id),
                  true
                )}
              >✕</button>
            </div>
          ))}
          {(item._archivos || []).map((arch, i) => (
            <div key={i} className="rec-img-preview-wrap">
              <img src={arch._preview} alt="" className="rec-img-preview" />
              <button
                type="button"
                className="rec-img-remove"
                onClick={() => onChange("_archivos", item._archivos.filter((_, j) => j !== i))}
              >✕</button>
            </div>
          ))}
        </div>
        {totalImgs < 3 && (
          <label className="rec-img-label mt-1">
            <i className="bi bi-image" /> Agregar imagen
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files[0];
                if (!file) return;
                const nuevo = { _file: file, _preview: URL.createObjectURL(file) };
                onChange("_archivos", [...(item._archivos || []), nuevo]);
              }}
            />
          </label>
        )}
      </div>
    </div>
  );
}

function FormSeccion({ seccionInicial, emocionActual, onGuardar, onCancelar, guardando }) {
  const [titulo, setTitulo] = useState(seccionInicial?.titulo || "");
  const [subtitulo, setSubtitulo] = useState(seccionInicial?.subtitulo || "");
  const [iconoUrl, setIconoUrl] = useState(seccionInicial?.icono_url || "");
  const [tipo, setTipo] = useState(seccionInicial?.tipo || "");
  const [emocion, setEmocion] = useState(
    seccionInicial?.emocion || emocionActual?.toLowerCase() || ""
  );
  const [filas, setFilas] = useState(
    (seccionInicial?.recursos_filas || []).map((f) => ({ ...f, _file: null, _preview: null }))
  );
  const [items, setItems] = useState(
    (seccionInicial?.recursos_items || []).map((it) => ({
      ...it,
      _archivos: [],
      _eliminarImagenes: [],
    }))
  );

  const esEdicion = !!seccionInicial;

  const agregarFila = () =>
    setFilas((prev) => [...prev, { texto: "", subtitulo: "", imagen_url: null, posicion_imagen: "derecha", _file: null, _preview: null, _nuevo: true, orden: prev.length }]);

  const actualizarFila = (i, campo, valor) =>
    setFilas((prev) => prev.map((f, idx) => (idx === i ? { ...f, [campo]: valor } : f)));

  const eliminarFila = (i) => {
    const fila = filas[i];
    if (fila.id) {
      setFilas((prev) => prev.map((f, idx) => idx === i ? { ...f, _eliminar: true } : f));
    } else {
      setFilas((prev) => prev.filter((_, idx) => idx !== i));
    }
  };

  const agregarItem = () =>
    setItems((prev) => [...prev, { titulo: "", texto: "", recursos_item_imagenes: [], _archivos: [], _eliminarImagenes: [], _nuevo: true, orden: prev.length }]);

  const actualizarItem = (i, campo, valor, markImgDeletion = false) => {
    setItems((prev) =>
      prev.map((it, idx) => {
        if (idx !== i) return it;
        if (markImgDeletion && campo === "recursos_item_imagenes") {
          const eliminadas = it.recursos_item_imagenes.filter((x) => !valor.find((v) => v.id === x.id));
          return { ...it, recursos_item_imagenes: valor, _eliminarImagenes: [...(it._eliminarImagenes || []), ...eliminadas] };
        }
        return { ...it, [campo]: valor };
      })
    );
  };

  const eliminarItem = (i) => {
    const item = items[i];
    if (item.id) {
      setItems((prev) => prev.map((it, idx) => idx === i ? { ...it, _eliminar: true } : it));
    } else {
      setItems((prev) => prev.filter((_, idx) => idx !== i));
    }
  };

  const handleSubmit = () => {
    if (!titulo.trim() || !tipo) {
      toast.error("Completá el título y seleccioná un tipo.");
      return;
    }
    const filasVisibles = filas.filter((f) => !f._eliminar);
    const itemsVisibles = items.filter((it) => !it._eliminar);

    if ((tipo === "tipo1" || tipo === "tipo3") && filasVisibles.length === 0) {
      toast.error("Agregá al menos una fila de contenido.");
      return;
    }
    if (tipo === "tipo2" && itemsVisibles.length === 0) {
      toast.error("Agregá al menos un item a la lista.");
      return;
    }

    const iconoFinal = iconoUrl.trim() || null;
    // Garantizar que posicion_imagen esté siempre presente en cada fila
    const filasConPosicion = filas.map((f) => ({
      ...f,
      posicion_imagen: f.posicion_imagen || "derecha",
    }));
    onGuardar({ titulo: titulo.trim(), subtitulo: subtitulo.trim(), icono_url: iconoFinal, tipo, emocion: emocion || null, filas: filasConPosicion, items });
  };

  const tiposOpciones = [
    { v: "tipo1", emoji: "🖼️", label: "Filas alternadas", desc: "Imagen y texto que se alternan fila a fila" },
    { v: "tipo2", emoji: "📋", label: "Lista con detalle", desc: "Lista de items clickeables, cada uno con texto e imágenes" },
    { v: "tipo3", emoji: "📑", label: "Subtítulos + texto", desc: "Filas con subtítulo, texto e imagen opcional al costado" },
  ];

  return (
    <div className="rec-form">
      {/* Tipo */}
      {!esEdicion && (
        <div className="rec-form-grupo">
          <label className="rec-label">Tipo de contenido *</label>
          <div className="rec-tipo-selector">
            {tiposOpciones.map((t) => (
              <button
                key={t.v}
                type="button"
                className={`rec-tipo-opcion ${tipo === t.v ? "activo" : ""}`}
                onClick={() => setTipo(t.v)}
              >
                <span className="rec-tipo-emoji">{t.emoji}</span>
                <strong>{t.label}</strong>
                <small>{t.desc}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Emoción */}
      <div className="rec-form-grupo">
        <label className="rec-label">Emoción asociada</label>
        <select className="form-select" value={emocion} onChange={(e) => setEmocion(e.target.value)}>
          <option value="">Todas las emociones</option>
          {EMOCIONES_LISTA.map((e) => (
            <option key={e} value={e.toLowerCase()}>{e}</option>
          ))}
        </select>
      </div>

      {/* Título */}
      <div className="rec-form-grupo">
        <label className="rec-label">Título *</label>
        <input
          type="text"
          className="form-control"
          placeholder="Título de la sección"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={100}
        />
      </div>

      {/* Subtítulo */}
      <div className="rec-form-grupo">
        <label className="rec-label">Subtítulo (opcional)</label>
        <input
          type="text"
          className="form-control"
          placeholder="Descripción breve visible en la card"
          value={subtitulo}
          onChange={(e) => setSubtitulo(e.target.value)}
          maxLength={200}
        />
      </div>

      {/* Ícono URL */}
      <div className="rec-form-grupo">
        <label className="rec-label">Ícono — URL de imagen (opcional)</label>
        <input
          type="text"
          className="form-control"
          placeholder="https://... (si no ponés nada, no se mostrará ícono)"
          value={iconoUrl}
          onChange={(e) => setIconoUrl(e.target.value)}
        />
        {iconoUrl && (
          <div className="rec-icono-preview-wrap">
            <img src={iconoUrl} alt="preview ícono" className="rec-icono-preview" onError={(e) => e.target.style.display = 'none'} />
          </div>
        )}
      </div>

      {/* Contenido según tipo */}
      {(tipo === "tipo1" || tipo === "tipo3") && (
        <div className="rec-form-grupo">
          <label className="rec-label">
            {tipo === "tipo1" ? "Filas (imagen + texto, alternadas)" : "Filas (subtítulo + texto + imagen opcional)"}
          </label>
          {filas
            .map((fila, i) => ({ fila, i }))
            .filter(({ fila }) => !fila._eliminar)
            .map(({ fila, i }) => (
              <FilaForm
                key={i}
                fila={fila}
                index={i}
                tipo={tipo}
                onChange={(campo, valor) => actualizarFila(i, campo, valor)}
                onEliminar={() => eliminarFila(i)}
              />
            ))}
          <button type="button" className="rec-btn-add" onClick={agregarFila}>
            + Agregar fila
          </button>
        </div>
      )}

      {tipo === "tipo2" && (
        <div className="rec-form-grupo">
          <label className="rec-label">Items de la lista</label>
          {items
            .map((item, i) => ({ item, i }))
            .filter(({ item }) => !item._eliminar)
            .map(({ item, i }) => (
              <ItemForm
                key={i}
                item={item}
                index={i}
                onChange={(campo, valor, markDel) => actualizarItem(i, campo, valor, markDel)}
                onEliminar={() => eliminarItem(i)}
              />
            ))}
          <button type="button" className="rec-btn-add" onClick={agregarItem}>
            + Agregar item
          </button>
        </div>
      )}

      {/* Acciones */}
      <div className="rec-form-acciones">
        <button type="button" onClick={onCancelar} className="btn btn-outline-secondary" disabled={guardando}>
          Cancelar
        </button>
        <button type="button" onClick={handleSubmit} className="btn btn-primary met-btn-submit" disabled={guardando}>
          {guardando ? (
            <><span className="spinner-border spinner-border-sm me-2" />Guardando...</>
          ) : (
            esEdicion ? "Guardar cambios" : "Crear sección"
          )}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ══════════════════════════════════════════════════

function Recursos() {
  const { emocionSeleccionada } = useEmociones();
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === "ADMIN";
  const esPsicologo = usuario?.rol === "PSICOLOGO";
  const puedeCrear = esAdmin || esPsicologo;
  // Un psicólogo puede editar/eliminar solo sus propias secciones; el admin puede todo
  const puedeEditar = (sec) => {
    console.log("🔍 puedeEditar:", {
      esAdmin,
      esPsicologo,
      "sec.creador_id": sec.creador_id,
      "typeof sec.creador_id": typeof sec.creador_id,
      "usuario?.id": usuario?.id,
      "typeof usuario?.id": typeof usuario?.id,
      coincide: Number(sec.creador_id) === Number(usuario?.id),
    });
    return esAdmin || (esPsicologo && Number(sec.creador_id) === Number(usuario?.id));
  };

  // Navegación interna
  const [pagina, setPagina] = useState("lista");
  const [seccionActiva, setSeccionActiva] = useState(null);
  const [itemActivo, setItemActivo] = useState(null);

  // Datos DB
  const [seccionesDB, setSeccionesDB] = useState([]);
  const [cargandoDB, setCargandoDB] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Drag & Drop
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  // Reset navegación al cambiar emoción
  useEffect(() => {
    setPagina("lista");
    setSeccionActiva(null);
    setItemActivo(null);
  }, [emocionSeleccionada]);

  // Cargar secciones de DB
  useEffect(() => {
    if (!emocionSeleccionada) return;
    cargarSecciones();
  }, [emocionSeleccionada]);

  const cargarSecciones = async () => {
    setCargandoDB(true);
    setSeccionesDB([]); // limpia las cards de la emoción anterior
    try {
      const data = await svc.obtenerSecciones(emocionSeleccionada);
      setSeccionesDB(data);
    } catch (e) {
      console.error("Error cargando secciones DB:", e);
    } finally {
      setCargandoDB(false);
    }
  };

  // ── Drag & Drop handlers (solo admin) ──
  const handleDragStart = (e, i) => {
    setDragIndex(i);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, i) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(i);
  };

  const handleDrop = async (e, i) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === i) {
      setDragIndex(null);
      setDragOver(null);
      return;
    }
    const newSecciones = [...seccionesDB];
    const [removed] = newSecciones.splice(dragIndex, 1);
    newSecciones.splice(i, 0, removed);
    setSeccionesDB(newSecciones);
    setDragIndex(null);
    setDragOver(null);
    try {
      await Promise.all(newSecciones.map((sec, idx) => svc.actualizarSeccion(sec.id, { orden: idx })));
    } catch {
      toast.error("Error al guardar el orden.");
    }
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOver(null);
  };

  // ── Navegación ──
  const irADetalle = (seccion) => { setSeccionActiva(seccion); setPagina("detalle"); };
  const irAItem = (item) => { setItemActivo(item); setPagina("item"); };

  const volver = () => {
    if (pagina === "item") { setPagina("detalle"); setItemActivo(null); }
    else { setPagina("lista"); setSeccionActiva(null); }
  };

  // ── CRUD ──
  const guardarSeccion = async ({ titulo, subtitulo, icono_url, tipo, emocion, filas, items }) => {
    setGuardando(true);
    try {
      if (pagina === "editar") {
        await svc.actualizarSeccion(seccionActiva.id, { titulo, subtitulo: subtitulo || null, icono_url: icono_url || null });

        for (const fila of filas) {
          if (!fila.id) continue;
          if (fila._eliminar) {
            if (fila.imagen_url) await svc.eliminarImagenStorage(fila.imagen_url);
            await svc.eliminarFila(fila.id);
          } else {
            let imagen_url = fila.imagen_url;
            if (fila._file) imagen_url = await svc.subirImagen(fila._file, seccionActiva.id);
            await svc.actualizarFila(fila.id, { subtitulo: fila.subtitulo || null, texto: fila.texto, imagen_url, posicion_imagen: fila.posicion_imagen || 'derecha' });
          }
        }
        const filasNuevas = filas.filter((f) => !f.id && !f._eliminar);
        for (let i = 0; i < filasNuevas.length; i++) {
          const f = filasNuevas[i];
          let imagen_url = null;
          if (f._file) imagen_url = await svc.subirImagen(f._file, seccionActiva.id);
          await svc.crearFila({ seccion_id: seccionActiva.id, subtitulo: f.subtitulo || null, texto: f.texto, imagen_url, posicion_imagen: f.posicion_imagen || 'derecha', orden: (seccionActiva.recursos_filas?.length || 0) + i });
        }

        for (const item of items) {
          if (!item.id) continue;
          if (item._eliminar) {
            await svc.eliminarItem(item.id);
          } else {
            await svc.actualizarItem(item.id, { titulo: item.titulo, texto: item.texto });
            for (const img of item._eliminarImagenes || []) {
              await svc.eliminarImagenItem(img.id);
              await svc.eliminarImagenStorage(img.imagen_url);
            }
            const totalExistentes = item.recursos_item_imagenes?.length || 0;
            for (let j = 0; j < (item._archivos || []).length && totalExistentes + j < 3; j++) {
              const url = await svc.subirImagen(item._archivos[j]._file, `${seccionActiva.id}/${item.id}`);
              await svc.crearImagenItem({ item_id: item.id, imagen_url: url, orden: totalExistentes + j });
            }
          }
        }
        const itemsNuevos = items.filter((it) => !it.id && !it._eliminar);
        for (let i = 0; i < itemsNuevos.length; i++) {
          const it = itemsNuevos[i];
          const itemDB = await svc.crearItem({ seccion_id: seccionActiva.id, titulo: it.titulo, texto: it.texto, orden: (seccionActiva.recursos_items?.length || 0) + i });
          for (let j = 0; j < (it._archivos || []).length && j < 3; j++) {
            const url = await svc.subirImagen(it._archivos[j]._file, `${seccionActiva.id}/${itemDB.id}`);
            await svc.crearImagenItem({ item_id: itemDB.id, imagen_url: url, orden: j });
          }
        }

        toast.success("Sección actualizada ✓");
      } else {
        // CREAR
        const seccion = await svc.crearSeccion({ titulo, subtitulo: subtitulo || null, icono_url: icono_url || null, tipo, emocion, orden: seccionesDB.length });

        if (tipo === "tipo1" || tipo === "tipo3") {
          const filasOk = filas.filter((f) => !f._eliminar);
          for (let i = 0; i < filasOk.length; i++) {
            const f = filasOk[i];
            let imagen_url = null;
            if (f._file) imagen_url = await svc.subirImagen(f._file, seccion.id);
            await svc.crearFila({ seccion_id: seccion.id, subtitulo: f.subtitulo || null, texto: f.texto, imagen_url, posicion_imagen: f.posicion_imagen || 'derecha', orden: i });
          }
        }

        if (tipo === "tipo2") {
          const itemsOk = items.filter((it) => !it._eliminar);
          for (let i = 0; i < itemsOk.length; i++) {
            const it = itemsOk[i];
            const itemDB = await svc.crearItem({ seccion_id: seccion.id, titulo: it.titulo, texto: it.texto, orden: i });
            for (let j = 0; j < (it._archivos || []).length && j < 3; j++) {
              const url = await svc.subirImagen(it._archivos[j]._file, `${seccion.id}/${itemDB.id}`);
              await svc.crearImagenItem({ item_id: itemDB.id, imagen_url: url, orden: j });
            }
          }
        }

        toast.success("Sección creada ✓");
      }

      await cargarSecciones();
      setPagina("lista");
      setSeccionActiva(null);
    } catch (e) {
      console.error("Error guardando sección:", e);
      toast.error("Error al guardar. Revisá los datos e intentá de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  const eliminarSeccion = async (id) => {
    if (!window.confirm("¿Eliminás esta sección? Esta acción no se puede deshacer.")) return;
    try {
      await svc.eliminarSeccion(id);
      toast.success("Sección eliminada.");
      await cargarSecciones();
    } catch {
      toast.error("Error al eliminar.");
    }
  };

  // ══════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════

  if (!emocionSeleccionada) {
    return (
      <div className="recursos-container" style={{ textAlign: "center" }}>
        <h3 className="recursos-titulo">Recursos por emoción</h3>
        <p className="recursos-intro">Seleccioná una emoción arriba para ver los recursos asociados.</p>
      </div>
    );
  }

  // ── LISTA ──
  if (pagina === "lista") {
    return (
      <div className="recursos-container">
        <div className="rec-header">
          <div style={{ flex: 1, textAlign: "center" }}>
            <h3 className="recursos-titulo" style={{ margin: 0 }}>{emocionSeleccionada}</h3>
          </div>
          {puedeCrear && (
            <button className="rec-btn-crear" onClick={() => { setSeccionActiva(null); setPagina("crear"); }}>
              <i className="bi bi-plus-lg me-1"></i> Nuevo Recurso
            </button>
          )}
        </div>

        {esAdmin && seccionesDB.length > 1 && (          <p className="rec-drag-hint">
            <i className="bi bi-grip-vertical" /> Arrastrá las cards para cambiar el orden
          </p>
        )}

        {cargandoDB ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
            <div className="chat-spinner" />
          </div>
        ) : (
        <div className="tarjetas-grid">
          {!cargandoDB && seccionesDB.length === 0 && (
            <div className="rec-vacio-grid">
              {puedeCrear
                ? "Todavía no hay secciones. ¡Creá la primera con el botón de arriba!"
                : "Todavía no hay recursos para esta emoción."}
            </div>
          )}

          {seccionesDB.map((sec, i) => {
            const isDragging = dragIndex === i;
            const isOver = dragOver === i;
            return (
              <div
                key={sec.id}
                className={`tarjeta rec-card-db ${isDragging ? "dragging" : ""} ${isOver ? "drag-over" : ""}`}
                draggable={esAdmin}
                onDragStart={esAdmin ? (e) => handleDragStart(e, i) : undefined}
                onDragOver={esAdmin ? (e) => handleDragOver(e, i) : undefined}
                onDrop={esAdmin ? (e) => handleDrop(e, i) : undefined}
                onDragEnd={esAdmin ? handleDragEnd : undefined}
              >
                {puedeEditar(sec) && (
                  <div className="rec-card-actions" onClick={(e) => e.stopPropagation()}>
                    {esAdmin && (
                      <span className="rec-drag-handle" title="Arrastrá para reordenar">
                        <i className="bi bi-grip-vertical" />
                      </span>
                    )}
                    <button
                      className="rec-action-btn"
                      title="Editar"
                      onClick={() => { setSeccionActiva(sec); setPagina("editar"); }}
                    >
                      <i className="bi bi-pencil-fill" />
                    </button>
                    <button
                      className="rec-action-btn danger"
                      title="Eliminar"
                      onClick={() => eliminarSeccion(sec.id)}
                    >
                      <i className="bi bi-trash-fill" />
                    </button>
                  </div>
                )}

                <div className="rec-card-body" onClick={() => irADetalle(sec)} style={{ cursor: "pointer" }}>
                  {/* Ícono: solo se muestra si tiene URL */}
                  {sec.icono_url && (
                    <div className="rec-card-icono">
                      <img src={sec.icono_url} alt="" className="rec-card-icono-img" onError={(e) => e.target.style.display = 'none'} />
                    </div>
                  )}
                  <h5 className="rec-card-titulo">{sec.titulo}</h5>
                  {sec.subtitulo && <p className="rec-card-subtitulo">{sec.subtitulo}</p>}
                  <span className="rec-ver-mas">Ver más →</span>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    );
  }

  // ── DETALLE SECCIÓN DB ──
  if (pagina === "detalle" && seccionActiva) {
    return (
      <div className="recursos-container">
        <NavInterna titulo={seccionActiva.titulo} onVolver={volver} />
        {seccionActiva.subtitulo && <p className="recursos-intro">{seccionActiva.subtitulo}</p>}
        <MobileCollapsible>
          {seccionActiva.tipo === "tipo1" && <VistaTipo1 seccion={seccionActiva} esAdmin={esAdmin} onReordenar={async (arr) => { const actualizada = { ...seccionActiva, recursos_filas: arr }; setSeccionActiva(actualizada); try { await Promise.all(arr.map((f, idx) => svc.actualizarFila(f.id, { orden: idx }))); } catch { toast.error("Error al guardar el orden."); } }} />}
          {seccionActiva.tipo === "tipo2" && <VistaTipo2 seccion={seccionActiva} onClickItem={irAItem} esAdmin={esAdmin} onReordenar={async (arr) => { const actualizada = { ...seccionActiva, recursos_items: arr }; setSeccionActiva(actualizada); try { await Promise.all(arr.map((it, idx) => svc.actualizarItem(it.id, { titulo: it.titulo, texto: it.texto, orden: idx }))); } catch { toast.error("Error al guardar el orden."); } }} />}
          {seccionActiva.tipo === "tipo3" && <VistaTipo3 seccion={seccionActiva} esAdmin={esAdmin} onReordenar={async (arr) => { const actualizada = { ...seccionActiva, recursos_filas: arr }; setSeccionActiva(actualizada); try { await Promise.all(arr.map((f, idx) => svc.actualizarFila(f.id, { orden: idx }))); } catch { toast.error("Error al guardar el orden."); } }} />}
        </MobileCollapsible>
      </div>
    );
  }

  // ── DETALLE ITEM TIPO 2 ──
  if (pagina === "item" && itemActivo) {
    return (
      <div className="recursos-container">
        <NavInterna titulo={seccionActiva?.titulo || "Detalle"} onVolver={volver} />
        <MobileCollapsible>
          <VistaItemDetalle item={itemActivo} />
        </MobileCollapsible>
      </div>
    );
  }

  // ── CREAR ──
  if (pagina === "crear") {
    return (
      <div className="recursos-container">
        <NavInterna titulo="Nueva sección" onVolver={() => setPagina("lista")} />
        <FormSeccion
          emocionActual={emocionSeleccionada}
          onGuardar={guardarSeccion}
          onCancelar={() => setPagina("lista")}
          guardando={guardando}
        />
      </div>
    );
  }

  // ── EDITAR ──
  if (pagina === "editar" && seccionActiva) {
    return (
      <div className="recursos-container">
        <NavInterna titulo={`Editar: ${seccionActiva.titulo}`} onVolver={() => { setPagina("lista"); setSeccionActiva(null); }} />
        <FormSeccion
          seccionInicial={seccionActiva}
          emocionActual={emocionSeleccionada}
          onGuardar={guardarSeccion}
          onCancelar={() => { setPagina("lista"); setSeccionActiva(null); }}
          guardando={guardando}
        />
      </div>
    );
  }

  return null;
}

export default Recursos;