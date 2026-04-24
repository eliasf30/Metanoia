// src/Componentes/componentesLogueado/Noticias/noticias.jsx
import { useNavigate } from "react-router";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../../context/useAuth";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import formatearNombre from "../../../utils/formatearNombre.js";
import preview from "../../../images/preview.png";
import * as svc from "../../../services/noticiasServices.js";
import logoMetanoia from "../../../assets/LOGO.png";

const STYLES = `
  .not-card {
    background: #fff;
    border-radius: 14px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.07);
    margin-bottom: 16px;
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: row;
    transition: box-shadow 0.2s;
    min-height: 230px;
  }
  .not-card:hover { box-shadow: 0 4px 18px rgba(0,0,0,0.11); }
  .not-card.drag-over { outline: 2px dashed var(--color-met-primary); outline-offset: 2px; background: #f0f4ff; }
  .not-card.dragging { opacity: 0.4; transform: scale(0.98); }

  /* Imagen: columna izquierda, full height de la card */
  .not-img-col {
    flex-shrink: 0;
    width: 300px;
    position: relative;
  }
  .not-img-col img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    cursor: pointer;
    display: block;
    user-select: none;
    -webkit-user-drag: none;
  }

  /* Columna de contenido */
  .not-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 14px 14px 0 18px;
  }

  /* Texto: ocupa espacio pero no empuja — el bottom se posiciona con margin-top auto */
  .not-text {
    font-size: 0.88rem;
    color: #555;
    margin: 0;
    line-height: 1.65;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* Zona inferior: siempre pegada al fondo */
  .not-bottom {
    margin-top: auto;
    padding-top: 4px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .not-bottom-row {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 100%;
  }

  .not-btns {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    padding: 17px 0 0px;
  }

  .not-footer {
    display: flex;
    align-items: center;
    align-self: flex-end;
    padding: 0 0 8px;
  }

  .not-sep { display: none; }

  /* Buscador */
  .not-search-wrap {
    position: relative;
    max-width: 460px;
    margin: 0 auto 22px;
  }
  .not-search-wrap input {
    width: 100%;
    padding: 9px 16px 9px 38px;
    border: 1.5px solid #d4cbe8;
    border-radius: 25px;
    font-size: 0.88rem;
    outline: none;
    background: #fff;
    color: #444;
    transition: border-color 0.18s, box-shadow 0.18s;
  }
  .not-search-wrap input:focus {
    border-color: var(--color-met-primary-dark);
    box-shadow: 0 0 0 3px rgba(74,103,163,0.12);
  }
  .not-search-wrap .not-search-icon {
    position: absolute;
    left: 13px;
    top: 50%;
    transform: translateY(-50%);
    color: #a090c8;
    font-size: 0.9rem;
    pointer-events: none;
  }

  /* Paginación */
  .not-pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 6px;
    margin-top: 18px;
    flex-wrap: wrap;
  }
  .not-pag-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 34px;
    height: 34px;
    padding: 0 10px;
    border-radius: 50px;
    border: 1.5px solid #d4cbe8;
    background: #fff;
    color: var(--color-met-primary-dark);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.18s;
  }
  .not-pag-btn:hover:not(:disabled) { background: var(--color-met-primary-dark); color: #fff; border-color: var(--color-met-primary-dark); }
  .not-pag-btn.active { background: var(--color-met-primary-dark); color: #fff; border-color: var(--color-met-primary-dark); }
  .not-pag-btn:disabled { opacity: 0.35; cursor: default; }

  /* Botones admin */
  .not-admin-col {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
    padding: 14px 12px 0 0;
  }

  .not-title {
    font-size: 1.28rem;
    font-weight: 800;
    color: var(--color-met-primary-dark);
    margin: 0 0 7px;
    line-height: 1.35;
  }

  /* Responsive */
  @media (max-width: 640px) {
    .not-card { flex-direction: column; min-height: unset; }
    .not-img-col { width: 100%; height: 180px; position: relative; flex-shrink: 0; }
    .not-body { padding: 12px 14px 0; }
    .not-sep { margin-left: -14px; }
    .not-admin-col {
      flex-direction: row;
      flex-wrap: wrap;
      padding: 10px 14px 14px;
      gap: 10px;
      justify-content: flex-start;
      align-items: center;
      border-top: 1px solid #f0f0f0;
    }
  }
  @media (max-width: 420px) {
    .not-btns { flex-direction: column; align-items: center; gap: 8px; }
    .not-title { font-size: 0.95rem; }
    .not-text  { font-size: 0.83rem; }
  }
`;

// ══════════════════════════════════════════════════
// MODAL
// ══════════════════════════════════════════════════
function NoticiaModal({ noticia, onClose, API_URL, esAdmin, usuario }) {
  const navigate = useNavigate();
  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", fn);
    return () => document.removeEventListener("keydown", fn);
  }, [onClose]);
  if (!noticia) return null;

  const esAdminAutor = noticia.autor?.rol === "ADMIN";


const esUsuarioViewer = usuario?.rol === "USUARIO" || usuario?.rol === "PSICOLOGO";
if (!usuario) return null;

const avatarUrl =
  esAdminAutor && esUsuarioViewer
    ? logoMetanoia
    : noticia.autor?.avatar
      ? (noticia.autor.avatar.startsWith("http")
          ? noticia.autor.avatar
          : `${API_URL}/${noticia.autor.avatar}`)
      : preview;

  const nombreAutor =
  esAdminAutor && esUsuarioViewer
    ? "Equipo Metanoia"
    : `${formatearNombre(noticia.autor?.nombre)} ${formatearNombre(noticia.autor?.apellido)}`;

    
  const fecha = new Date(noticia.created_at).toLocaleDateString("es-AR", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const rolTexto = noticia.autor?.rol === "PSICOLOGO" ? "Profesional" : "Admin";

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}>
      <div style={{ background: "#fff", borderRadius: 20, boxShadow: "0 20px 60px rgba(0,0,0,0.18)", maxWidth: 620, width: "100%", maxHeight: "88vh", overflowY: "auto", padding: "28px 28px 24px", position: "relative", animation: "notIn 0.18s ease" }} onClick={e => e.stopPropagation()}>
        <style>{`@keyframes notIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}`}</style>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 16, width: 32, height: 32, borderRadius: "50%", border: "none", background: "#f0f0f0", cursor: "pointer", fontSize: 16, color: "#555", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        {(esAdmin || noticia.autor?.rol === "PSICOLOGO") && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18, cursor: "pointer" }} onClick={() => { navigate(`/usuarios/${noticia.autor?.id}`); onClose(); }}>
            <img src={avatarUrl} alt="" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} onError={e => { e.target.src = preview; }} />
            <strong style={{ fontSize: "0.95rem", color: "var(--color-met-primary-dark)" }}>
              {nombreAutor}
              {esAdmin && <span style={{ fontWeight: 400, color: "var(--color-met-text-light)", marginLeft: 6, fontSize: "0.85rem" }}>({rolTexto})</span>}
            </strong>
          </div>
        )}
        <h2 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--color-met-primary-dark)", textAlign: "center", marginBottom: 16 }}>{noticia.titulo}</h2>
        {noticia.imagen_url && <img src={noticia.imagen_url} alt="" style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 12, marginBottom: 18 }} />}
        <p style={{ fontSize: "0.95rem", lineHeight: 1.75, color: "#444", textAlign: "justify", whiteSpace: "pre-wrap" }}>{noticia.contenido}</p>
        {noticia.url_externa && (
          <div style={{ marginTop: 22, textAlign: "center" }}>
            <a href={noticia.url_externa} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 22px", background: "linear-gradient(135deg,#9284b8,#4b78a3)", color: "#fff", borderRadius: 20, fontWeight: 600, fontSize: "0.88rem", textDecoration: "none" }}>
              <i className="bi bi-box-arrow-up-right" /> Ir a la página web
            </a>
          </div>
        )}
        <div style={{ textAlign: "right", marginTop: 16, paddingTop: 10, borderTop: "1px solid #f0f0f0" }}>
          <span style={{ fontSize: "0.78rem", color: "#bbb" }}>{fecha}</span>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ══════════════════════════════════════════════════
function Noticias({ mostrarCreacion, cerrarCreacion }) {
  const { usuario } = useAuth();
  const [noticias, setNoticias] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [loadingForm, setLoadingForm] = useState(false);
  const [noticiaEditando, setNoticiaEditando] = useState(null);
  const [textoEditTitulo, setTextoEditTitulo] = useState("");
  const [textoEditContenido, setTextoEditContenido] = useState("");
  const [textoEditUrl, setTextoEditUrl] = useState("");
  const [editImgPreview, setEditImgPreview] = useState(null);
  const [editImgFile, setEditImgFile] = useState(null);
  const editImgInputRef = useRef(null);
  const [noticiaModal, setNoticiaModal] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [imgFile, setImgFile] = useState(null);
  const imgInputRef = useRef(null);

  // Búsqueda y paginación
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const ITEMS_POR_PAGINA = 5;

  // Fijar noticias — persiste en localStorage
  const [fijadasMap, setFijadasMap] = useState(() => {
    try { return JSON.parse(localStorage.getItem("noticiasFijadas") || "{}"); }
    catch { return {}; }
  });

  const handleFijarNoticia = (noticiaId, posicion) => {
    setFijadasMap(prev => {
      const nuevo = { ...prev };
      // Liberar el slot si ya está ocupado por otra
      Object.keys(nuevo).forEach(k => { if (nuevo[k] === posicion) delete nuevo[k]; });
      if (posicion === 0) delete nuevo[noticiaId];
      else nuevo[noticiaId] = posicion;
      localStorage.setItem("noticiasFijadas", JSON.stringify(nuevo));
      return nuevo;
    });
  };

  const [menuFijarAbierto, setMenuFijarAbierto] = useState(null);
  useEffect(() => {
    const handler = () => setMenuFijarAbierto(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  // Drag & Drop — índices de qué se mueve y a dónde
  const dragItem = useRef(null);
  const dragOverItem = useRef(null);
  const [draggingIdx, setDraggingIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  const { register, handleSubmit, reset } = useForm();
  const navigate = useNavigate();
  const puedeCrear = usuario?.rol === "ADMIN" || usuario?.rol === "PSICOLOGO";
  const esAdmin = usuario?.rol === "ADMIN";
  const API_URL = import.meta.env.VITE_API_URL;
  const MAX_TITULO = 100;
  const MAX_CONTENIDO = 1500;
  const PREVIEW_CHARS = 380;
  const necesitaModal = (n) => (n.contenido?.length > PREVIEW_CHARS) || !!n.imagen_url;

  const cargarNoticias = async () => {
    setCargando(true);
    try {
      const data = await svc.obtenerNoticias();
      setNoticias(data);
    } catch (e) {
      console.error("Error cargando noticias:", e);
      toast.error("Error al cargar las noticias.");
    } finally { setCargando(false); }
  };

  useEffect(() => { cargarNoticias(); }, [mostrarCreacion]);

  const onSubmit = async (data) => {
    if (!data.titulo?.trim() || !data.contenido?.trim()) { toast.error("El título y contenido son obligatorios."); return; }
    if (!puedeCrear) { toast.error("Sin permiso."); return; }
    setLoadingForm(true);
    try {
      let imagen_url = null;
      if (imgFile) imagen_url = await svc.subirImagenNoticia(imgFile);
      await svc.crearNoticia({ titulo: data.titulo.trim(), contenido: data.contenido.trim(), imagen_url, url_externa: data.url_externa?.trim() || null });
      toast.success("Noticia creada 📢");
      reset(); setImgPreview(null); setImgFile(null);
      if (cerrarCreacion) cerrarCreacion();
      await cargarNoticias();
    } catch (e) { console.error(e); toast.error("Error al crear la noticia."); }
    finally { setLoadingForm(false); }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Eliminás esta noticia?")) return;
    try { await svc.eliminarNoticia(id); toast.success("Noticia eliminada."); setNoticias(p => p.filter(n => n.id !== id)); }
    catch { toast.error("Error al eliminar."); }
  };

  const iniciarEdicion = (n) => { setNoticiaEditando(n.id); setTextoEditTitulo(n.titulo); setTextoEditContenido(n.contenido); setTextoEditUrl(n.url_externa || ""); setEditImgPreview(n.imagen_url || null); setEditImgFile(null); };
  const cancelarEdicion = () => setNoticiaEditando(null);

  const guardarEdicion = async (id) => {
    if (!textoEditTitulo.trim() || !textoEditContenido.trim()) { toast.error("Título y contenido requeridos."); return; }
    try {
      let imagen_url;
      if (editImgFile) imagen_url = await svc.subirImagenNoticia(editImgFile);
      else imagen_url = editImgPreview || null;
      const act = await svc.actualizarNoticia(id, { titulo: textoEditTitulo.trim(), contenido: textoEditContenido.trim(), url_externa: textoEditUrl.trim() || null, imagen_url });
      setNoticias(p => p.map(n => n.id === id ? { ...n, ...act } : n));
      setNoticiaEditando(null);
      toast.success("Noticia actualizada.");
    } catch { toast.error("Error al guardar."); }
  };

  // ── DRAG & DROP ──
  const handleDragStart = (e, index) => {
    dragItem.current = index;
    setDraggingIdx(index);
    // Necesario para que Firefox funcione
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index);
  };

  const handleDragEnter = (e, index) => {
    e.preventDefault();
    if (dragItem.current === index) return;
    dragOverItem.current = index;
    setDragOverIdx(index);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e, index) => {
    e.preventDefault();
    if (dragItem.current === null || dragItem.current === index) return;
    setNoticias(prev => {
      const arr = [...prev];
      const [moved] = arr.splice(dragItem.current, 1);
      arr.splice(index, 0, moved);
      return arr;
    });
    dragItem.current = null;
    dragOverItem.current = null;
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  const handleDragEnd = () => {
    dragItem.current = null;
    dragOverItem.current = null;
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  // ── VISTA CREACIÓN ──
  if (mostrarCreacion && puedeCrear) {
    return (
      <div className="mb-4">
        <div className="d-flex justify-content-center mb-3">
          <button className="btn btn-sm btn-outline-secondary" onClick={cerrarCreacion}>← Volver a Noticias</button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} style={{ backgroundColor: "rgba(240,240,240,0.5)", borderRadius: 16, border: "1px solid rgba(168,146,227,0.3)", padding: 16, margin: "0 0 20px" }}>
          <div className="mb-3"><input type="text" placeholder="Título (máx. 100)" className="form-control" maxLength={MAX_TITULO} {...register("titulo", { required: true })} /></div>
          <div className="mb-3"><textarea placeholder="Detalle del aviso, fecha, link, etc." className="form-control" rows={5} maxLength={MAX_CONTENIDO} {...register("contenido", { required: true })} /></div>
          <div className="mb-3"><input type="url" placeholder="🔗 URL externa (opcional)" className="form-control" {...register("url_externa")} /></div>
          <div className="mb-3">
            <p style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--color-met-primary-dark)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>Imagen (opcional)</p>
            {imgPreview ? (
              <div style={{ position: "relative", display: "inline-block" }}>
                <img src={imgPreview} alt="preview" style={{ height: 80, borderRadius: 8, objectFit: "cover", border: "2px solid #e0d9f5" }} />
                <button type="button" onClick={() => { setImgPreview(null); setImgFile(null); if (imgInputRef.current) imgInputRef.current.value = ""; }} style={{ position: "absolute", top: -8, right: -8, width: 22, height: 22, borderRadius: "50%", border: "none", background: "#e05a5a", color: "#fff", fontSize: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
              </div>
            ) : (
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", border: "1.5px dashed #c4b8e8", borderRadius: 8, fontSize: "0.82rem", color: "#7a6baf", cursor: "pointer" }}>
                <i className="bi bi-image" /> Agregar imagen
                <input ref={imgInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => { const f = e.target.files[0]; if (!f) return; setImgFile(f); setImgPreview(URL.createObjectURL(f)); }} />
              </label>
            )}
          </div>
          <div className="d-flex justify-content-end mt-2">
            <button type="submit" className="btn btn-primary px-4 py-2 met-btn-submit" disabled={loadingForm}>{loadingForm ? "Publicando..." : "Publicar"}</button>
          </div>
        </form>
      </div>
    );
  }

  if (cargando) return <div className="text-center my-5"><div className="spinner-border text-primary" /></div>;

  if (noticias.length === 0) return (
    <div style={{ textAlign: "center", padding: "40px 20px" }}>
      <h3 style={{ marginBottom: 12 }}>Noticias</h3>
      <p style={{ color: "#aaa" }}>No hay avisos ni noticias disponibles.</p>
    </div>
  );

  return (
    <>
      <style>{STYLES}</style>
      {noticiaModal && <NoticiaModal noticia={noticiaModal} onClose={() => setNoticiaModal(null)} API_URL={API_URL} esAdmin={esAdmin}  usuario={usuario} />}

      <div style={{ padding: "0 clamp(0px, 2vw, 20px) 24px" }}>
        <h3 style={{ textAlign: "center", margin: "10px 0 12px" }}>Noticias</h3>

        {/* Barra de búsqueda */}
        <div className="not-search-wrap">
          <i className="bi bi-search not-search-icon" />
          <input
            type="text"
            placeholder="Buscar noticias..."
            value={busqueda}
            onChange={e => { setBusqueda(e.target.value); setPagina(1); }}
          />
        </div>

        {esAdmin && <p className="rec-drag-hint" style={{ marginBottom: 16 }}>✥ Arrastrá las noticias para reordenarlas</p>}

        {(() => {
          const noticiasFiltradas = noticias
            .filter(n =>
              n.titulo?.toLowerCase().includes(busqueda.toLowerCase()) ||
              n.contenido?.toLowerCase().includes(busqueda.toLowerCase())
            )
            .map(n => ({ ...n, _fijado: fijadasMap[n.id] || 0 }))
            .sort((a, b) => {
              const fa = a._fijado, fb = b._fijado;
              if (fa > 0 && fb === 0) return -1;
              if (fa === 0 && fb > 0) return 1;
              if (fa > 0 && fb > 0)   return fa - fb;
              return 0;
            });
          const totalPaginas = Math.ceil(noticiasFiltradas.length / ITEMS_POR_PAGINA);
          const noticiasPagina = noticiasFiltradas.slice((pagina - 1) * ITEMS_POR_PAGINA, pagina * ITEMS_POR_PAGINA);

          return (
            <>
              {noticiasFiltradas.length === 0 && (
                <p style={{ textAlign: "center", color: "#aaa", margin: "30px 0" }}>No se encontraron noticias.</p>
              )}
              <div>
                {noticiasPagina.map((noticia, index) => {
            const fecha = new Date(noticia.created_at).toLocaleDateString("es-AR", {
              year: "numeric", month: "2-digit", day: "2-digit",
              hour: "2-digit", minute: "2-digit", hour12: false,
            });
            const esAdminAutor = noticia.autor?.rol === "ADMIN";
            const esUsuarioViewer = usuario?.rol === "USUARIO" || usuario?.rol === "PSICOLOGO";
              if (!usuario) return null;

            const avatarUrl =
              esAdminAutor && esUsuarioViewer
                ? logoMetanoia
                : noticia.autor?.avatar
                  ? (noticia.autor.avatar.startsWith("http")
                      ? noticia.autor.avatar
                      : `${API_URL}/${noticia.autor.avatar}`)
                  : preview;

const nombreAutor =
  esAdminAutor && esUsuarioViewer
    ? "Equipo Metanoia"
    : `${formatearNombre(noticia.autor?.nombre)} ${formatearNombre(noticia.autor?.apellido)}`;



              
            const rolTexto = noticia.autor?.rol === "PSICOLOGO" ? "Profesional" : "Admin";
            const esPsicologoAutor = noticia.autor?.id === usuario?.id && usuario?.rol === "PSICOLOGO";
           const mostrarAutor = esAdmin || noticia.autor?.rol === "PSICOLOGO" || (esAdminAutor && esUsuarioViewer);
            const puedeEditarEsta = esAdmin || esPsicologoAutor;
            const estaEditando = noticiaEditando === noticia.id;
            const conModal = necesitaModal(noticia);
            const textoCard = noticia.contenido?.length > PREVIEW_CHARS
              ? noticia.contenido.substring(0, PREVIEW_CHARS) + "..."
              : noticia.contenido;
            const realIndex = (pagina - 1) * ITEMS_POR_PAGINA + index;
            const isDragging = draggingIdx === realIndex;
            const isDragOver = dragOverIdx === realIndex;

            return (
              <div
                key={noticia.id}
                className={`not-card${isDragging ? " dragging" : ""}${isDragOver ? " drag-over" : ""}`}
                draggable={esAdmin && !estaEditando}
                onDragStart={(e) => esAdmin && !estaEditando && handleDragStart(e, realIndex)}
                onDragEnter={(e) => esAdmin && handleDragEnter(e, realIndex)}
                onDragOver={esAdmin ? handleDragOver : undefined}
                onDrop={(e) => esAdmin && handleDrop(e, realIndex)}
                onDragEnd={esAdmin ? handleDragEnd : undefined}
              >
                {/* Badge de fijado */}
                {noticia._fijado > 0 && (
                  <div style={{
                    position: "absolute", top: 0, left: 0,
                    background: noticia._fijado === 1 ? "linear-gradient(135deg,#f7b731,#f0932b)" : "linear-gradient(135deg,#a29bfe,#6c5ce7)",
                    color: "#fff", fontSize: "0.7rem", fontWeight: 700,
                    padding: "3px 10px", borderRadius: "14px 0 8px 0",
                    zIndex: 5, display: "flex", alignItems: "center", gap: 4,
                  }}>
                    📌 {noticia._fijado === 1 ? "Fijado #1" : "Fijado #2"}
                  </div>
                )}
                {estaEditando ? (
                  /* ── MODO EDICIÓN ── */
                  <div style={{ flex: 1, padding: 16 }}>
                    <input type="text" value={textoEditTitulo} onChange={e => setTextoEditTitulo(e.target.value)} maxLength={MAX_TITULO} className="form-control mb-2" placeholder="Título" />
                    <textarea value={textoEditContenido} onChange={e => setTextoEditContenido(e.target.value)} maxLength={MAX_CONTENIDO} className="form-control mb-2" rows={4} placeholder="Contenido" />
                    <input type="url" value={textoEditUrl} onChange={e => setTextoEditUrl(e.target.value)} className="form-control mb-2" placeholder="🔗 URL externa (opcional)" />
                    <div style={{ marginBottom: 12 }}>
                      <small style={{ color: "#888" }}>Imagen (opcional):</small>
                      <div style={{ marginTop: 6 }}>
                        {editImgPreview ? (
                          <div style={{ position: "relative", display: "inline-block" }}>
                            <img src={editImgPreview} alt="preview" style={{ height: 70, borderRadius: 8, objectFit: "cover", border: "2px solid #e0d9f5" }} draggable={false} />
                            <button type="button" onClick={() => { setEditImgPreview(null); setEditImgFile(null); if (editImgInputRef.current) editImgInputRef.current.value = ""; }} style={{ position: "absolute", top: -8, right: -8, width: 20, height: 20, borderRadius: "50%", border: "none", background: "#e05a5a", color: "#fff", fontSize: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
                          </div>
                        ) : (
                          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", border: "1.5px dashed #c4b8e8", borderRadius: 8, fontSize: "0.8rem", color: "#7a6baf", cursor: "pointer" }}>
                            <i className="bi bi-image" /> Agregar imagen
                            <input ref={editImgInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => { const f = e.target.files[0]; if (!f) return; setEditImgFile(f); setEditImgPreview(URL.createObjectURL(f)); }} />
                          </label>
                        )}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <button className="btn btn-sm btn-outline-secondary" onClick={cancelarEdicion}>Cancelar</button>
                      <button className="btn btn-sm btn-primary met-btn-submit" onClick={() => guardarEdicion(noticia.id)}>Guardar</button>
                    </div>
                  </div>
                ) : (
                  /* ── MODO NORMAL ── */
                  <>
                    {/* Imagen — columna izquierda full height */}
                    {noticia.imagen_url && (
                      <div className="not-img-col">
                        <img
                          src={noticia.imagen_url}
                          alt=""
                          draggable={false}
                          onClick={() => setNoticiaModal(noticia)}
                        />
                      </div>
                    )}

                    {/* Contenido — flex-col, texto crece, fondo con botones+fecha */}
                    <div className="not-body">
                      {/* Autor — visible para admin siempre, y para todos si es noticia de psicólogo */}
                      {mostrarAutor && (
                        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 7, cursor: "pointer" }} onClick={() => navigate(`/usuarios/${noticia.autor?.id}`)}>
                          <img src={avatarUrl} alt="" draggable={false} style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} onError={e => { e.target.src = preview; }} />
                          <span style={{ fontSize: "0.8rem", color: "var(--color-met-text-light)", fontWeight: 600 }}>
                            {nombreAutor}
                            {esAdmin && <span style={{ fontWeight: 400, marginLeft: 4 }}>({rolTexto})</span>}
                          </span>
                        </div>
                      )}

                      {/* Título */}
                      <h4
                        className="not-title"
                        style={{ cursor: conModal ? "pointer" : "default" }}
                        onClick={() => conModal && setNoticiaModal(noticia)}
                      >
                        {noticia.titulo}
                      </h4>

                      {/* Texto — flex:1 empuja el bloque inferior al fondo */}
                      <p className="not-text">{textoCard}</p>

                      {/* Bloque inferior: botones + fecha en la misma fila, pegados al borde */}
                      <div className="not-bottom">
                        <div className="not-sep" />
                        <div className="not-bottom-row">
                          <div className="not-btns">
                            {conModal && (
                              <button
                                onClick={() => setNoticiaModal(noticia)}
                                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 16px", background: "transparent", border: "1.5px solid var(--color-met-primary-dark)", color: "var(--color-met-primary-dark)", borderRadius: 20, fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", transition: "background 0.18s,color 0.18s" }}
                                onMouseOver={e => { e.currentTarget.style.background = "var(--color-met-primary-dark)"; e.currentTarget.style.color = "#fff"; }}
                                onMouseOut={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--color-met-primary-dark)"; }}
                              >
                                <i className="bi bi-eye" /> Ver más
                              </button>
                            )}
                            {noticia.url_externa && (
                              <a href={noticia.url_externa} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 16px", background: "linear-gradient(135deg,#9284b8,#4b78a3)", color: "#fff", borderRadius: 20, fontWeight: 600, fontSize: "0.82rem", textDecoration: "none" }}>
                                <i className="bi bi-box-arrow-up-right" /> Ir a la página web
                              </a>
                            )}
                          </div>
                          <div className="not-footer">
                            <span style={{ fontSize: "0.74rem", color: "#ccc" }}>{fecha}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Botones editar/eliminar — admin siempre, psicólogo solo en sus propias noticias */}
                    {puedeEditarEsta && (
                      <div className="not-admin-col">
                        <button onClick={() => iniciarEdicion(noticia)} title="Editar" className="rec-action-btn" onMouseOver={e => e.currentTarget.style.background = "#d8e6ff"} onMouseOut={e => e.currentTarget.style.background = "#eef3fc"}>
                          <i className="bi bi-pencil-fill" />
                        </button>
                        <button onClick={() => handleEliminar(noticia.id)} title="Eliminar" className="rec-action-btn danger">
                          <i className="bi bi-trash-fill" />
                        </button>
                        {esAdmin && (
                          <>
                            <div style={{ position: "relative" }} onClick={e => e.stopPropagation()}>
                              <button
                                title="Fijar noticia"
                                onClick={(e) => { e.stopPropagation(); setMenuFijarAbierto(menuFijarAbierto === noticia.id ? null : noticia.id); }}
                                className="rec-action-btn"
                                style={{ color: noticia._fijado > 0 ? "#f0932b" : undefined }}
                                onMouseOver={e => e.currentTarget.style.background = "#fff3e0"}
                                onMouseOut={e => e.currentTarget.style.background = "#eef3fc"}
                              >
                                📌
                              </button>
                              {menuFijarAbierto === noticia.id && (
                                <div style={{
                                  position: "absolute", right: "110%", top: 0,
                                  background: "#fff", border: "1px solid #e0d9f5",
                                  borderRadius: 10, boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                                  padding: "6px 0", minWidth: 170, zIndex: 100,
                                }}>
                                  {[
                                    { label: "📌 Fijar en 1° lugar", pos: 1, disabled: noticia._fijado === 1 },
                                    { label: "📌 Fijar en 2° lugar", pos: 2, disabled: noticia._fijado === 2 },
                                    { label: "🗂️ Desfijar",          pos: 0, disabled: noticia._fijado === 0 },
                                  ].map(({ label, pos, disabled }) => (
                                    <button
                                      key={pos}
                                      disabled={disabled}
                                      onClick={() => { handleFijarNoticia(noticia.id, pos); setMenuFijarAbierto(null); }}
                                      style={{
                                        display: "block", width: "100%", textAlign: "left",
                                        padding: "8px 14px", background: "none", border: "none",
                                        fontSize: "0.83rem", cursor: disabled ? "default" : "pointer",
                                        color: disabled ? "#ccc" : "#333", fontWeight: disabled ? 400 : 500,
                                      }}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="rec-drag-handle" title="Arrastrar para reordenar" style={{ cursor: "grab" }}>
                              <i className="bi bi-grip-vertical" />
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Paginación */}
        {totalPaginas > 1 && (
          <div className="not-pagination">
            <button className="not-pag-btn" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>
              <i className="bi bi-chevron-left" />
            </button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`not-pag-btn${p === pagina ? " active" : ""}`}
                onClick={() => setPagina(p)}
              >
                {p}
              </button>
            ))}
            <button className="not-pag-btn" disabled={pagina === totalPaginas} onClick={() => setPagina(p => p + 1)}>
              <i className="bi bi-chevron-right" />
            </button>
          </div>
        )}
      </>
          );
        })()}
      </div>
    </>
  );
}

export default Noticias;