import { useState } from "react";
import "./AyudaInmediata.css";

const NUMEROS_EMERGENCIA = [
  { id: 1, label: "Asistencia al suicida", numero: "0800-345-1435" },
  { id: 2, label: "Emergencias",           numero: "911"            },
  { id: 3, label: "Emergencias médicas",   numero: "107"            },
];

export default function AyudaInmediata() {
  const [abierto, setAbierto]   = useState(false);
  const [copiadoId, setCopiadoId] = useState(null);

  const cerrarModal = () => setAbierto(false);

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) cerrarModal();
  };

  const copiarNumero = (id, numero) => {
    navigator.clipboard.writeText(numero).then(() => {
      setCopiadoId(id);
      setTimeout(() => setCopiadoId(null), 2000);
    });
  };

  return (
    <>
      <button
        className="btn-ayuda-inmediata"
        onClick={() => setAbierto(true)}
        title="Ayuda inmediata – Números de emergencia"
      >
        <span className="sirena-icon">🚨</span>
      </button>

      {abierto && (
        <div className="ayuda-overlay" onClick={handleOverlayClick}>
          <div className="ayuda-modal" role="dialog" aria-modal="true">

            {/* ── Header ── */}
            <div className="ayuda-modal-header">
              <button className="ayuda-btn-cerrar" onClick={cerrarModal} aria-label="Cerrar">✕</button>
              <div className="ayuda-sirena-grande">🚨</div>
              <h2>Ayuda inmediata</h2>
              <p>No estás solo/a. Estos servicios atienden las 24 hs, todos los días.</p>
            </div>

            {/* ── Números ── */}
            <div className="ayuda-modal-body">
              {NUMEROS_EMERGENCIA.map((item) => (
                <div className="ayuda-numero-card" key={item.id}>
                  <span className="ayuda-numero-label">{item.label}</span>
                  <span className="ayuda-numero-valor">{item.numero}</span>

                  {/* Ícono copiar flotante, aparece al hover */}
                  <button
                    className={`btn-copiar ${copiadoId === item.id ? "copiado" : ""}`}
                    onClick={() => copiarNumero(item.id, item.numero)}
                    title="Copiar número"
                  >
                    {copiadoId === item.id ? "✓" : "⧉"}
                  </button>
                </div>
              ))}
            </div>

            {/* ── Footer ── */}
            <p className="ayuda-modal-footer">
              Si estás en peligro inmediato, llamá al <strong>911</strong> o al <strong>107</strong>.
            </p>
          </div>
        </div>
      )}
    </>
  );
}