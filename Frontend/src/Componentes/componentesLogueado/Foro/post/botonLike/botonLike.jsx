import { useEffect, useState } from "react";
import {
  toggleLike,
  obtenerLikes,
} from "../../../../../services/publicacionesServices";

import "./botonLike.css";

function BotonLike({ postId }) {
  const [liked, setLiked] = useState(false);
  const [totalLikes, setTotalLikes] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Definimos una variable para evitar actualizaciones en componentes desmontados
    let isMounted = true;

    const cargarLikes = async () => {
      try {
        const data = await obtenerLikes(postId);
        if (isMounted) {
          setLiked(data.likedByUser);
          setTotalLikes(data.totalLikes);
        }
      } catch (error) {
        console.error("Error cargando likes:", error);
      } finally {
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    };

    cargarLikes();

    return () => {
      isMounted = false;
    };
  }, [postId]);

  const handleLike = async (e) => {
    // Evita que el click se propague a contenedores (como el post completo)
    e.stopPropagation();
    e.preventDefault();

    if (isLoading) return;

    setIsLoading(true);
    try {
      const res = await toggleLike(postId);
      // Actualizamos basándonos en la respuesta del servidor para mayor precisión
      setLiked(res.liked);
      setTotalLikes((prev) => (res.liked ? prev + 1 : Math.max(0, prev - 1)));
    } catch (error) {
      console.error("Error al dar like:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ Mientras no se cargaron los likes, renderiza un espacio reservado
  if (!isLoaded) {
    return <div className="like-placeholder" style={{ minWidth: "50px", height: "30px" }}></div>;
  }

  return (
    <button
      type="button"
      onClick={handleLike}
      className={`boton-like ${liked ? "likeado" : ""} ${isLoading ? "loading" : ""}`}
      disabled={isLoading}
      aria-label={liked ? "Quitar me gusta" : "Dar me gusta"}
    >
      <i
        className={`bi ${liked ? "bi-heart-fill" : "bi-heart"} icono-like`}
      ></i>
      {totalLikes > 0 && (
        <span className="contador-likes">{totalLikes}</span>
      )}
    </button>
  );
}

export default BotonLike;