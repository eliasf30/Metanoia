// src/Componentes/componentesLogueado/Configuracion/configuracion.jsx

import { useState, useEffect } from "react";
import { useAuth } from "../../../context/useAuth";
import Swal from "sweetalert2";
import {
  obtenerEstadoAnonimo,
  actualizarEstadoAnonimo,
} from "../../../services/usuariosServices";
import "./configuracion.css";
import { useNavigate } from "react-router"; 

export default function Configuracion() {
  const { usuario } = useAuth();
  const [anonimo, setAnonimo] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // ✅ Obtener el estado actual del modo anónimo al cargar
  useEffect(() => {
    // Si no hay usuario aún, no intentamos la petición
    if (!usuario?.id) return;

    const fetchEstadoAnonimo = async () => {
      try {
        const data = await obtenerEstadoAnonimo(usuario.id);
        setAnonimo(data.usuarioAnonimo);
      } catch (error) {
        console.error("Error al cargar estado anónimo:", error);
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "No se pudo obtener la configuración del usuario.",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchEstadoAnonimo();
  }, [usuario?.id]);

  // ✅ Cambiar el estado anónimo
  const handleToggleAnonimo = async () => {
    // Guardamos el estado anterior por si la petición falla (Optimistic UI)
    const estadoAnterior = anonimo;
    const nuevoEstado = !anonimo;

    try {
      setAnonimo(nuevoEstado);

      await actualizarEstadoAnonimo(usuario.id, nuevoEstado);

      Swal.fire({
        icon: "success",
        title: "Configuración actualizada",
        text: `Modo anónimo ${nuevoEstado ? "activado" : "desactivado"}.`,
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Error al actualizar modo anónimo:", error);
      // Revertimos el cambio visual si hubo un error en el servidor
      setAnonimo(estadoAnterior);
      
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudo actualizar la configuración en el servidor.",
      });
    }
  };

  if (loading) {
    return (
      <div className="text-center mt-5">
        <div className="spinner-border text-primary" role="status"></div>
        <p className="mt-2">Cargando configuración...</p>
      </div>
    );
  }

  return (
    <div className="config-container">
      <div className="config-card">
        {/* 🟢 NUEVO: Botón de Cerrar/Volver */}
        <button 
          className="btn-close-config" 
          onClick={() => navigate(-1)}
          aria-label="Cerrar configuración"
        >
          <i className="bi bi-x-lg"></i>
        </button>
        
        <h2 className="config-title">Configuración de la cuenta</h2>

        <div className="config-item">
          <div className="config-info">
            <h5>Modo anónimo</h5>
            <p className="text-muted">
              Al activar esta opción, tu nombre no se mostrará de forma pública en nuevas publicaciones.
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={anonimo}
              onChange={handleToggleAnonimo}
            />
            <span className="slider round"></span>
          </label>
        </div>
      </div>
    </div>
  );
}