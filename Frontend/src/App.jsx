import { BrowserRouter, Route, Routes } from "react-router";
import { useAuth } from "./context/useAuth.js";
import "./App.css";
import { useState, useEffect } from "react";
import { useEmociones } from "./context/emocionesContext";

import Inicio from "./Componentes/Inicio/inicio.jsx";
import RegistroUsuarios from "./Componentes/registroUsuarios/registroUsuarios.jsx";
import RegistroPsicologos from "./Componentes/registroPsicologos/registroPsicologos.jsx";
import Principal from "./Componentes/componentesLogueado/principal/principal.jsx";
import RutaProtegida from "./Componentes/componentesLogueado/rutaProtegida.jsx";
import RutaPublica from "./Componentes/rutaPublica.jsx";
import VerificarCorreoPendiente from "./Componentes/componentesLogueado/verificarCorreoPendiente.jsx";
import VerificarCorreo from "./Componentes/componentesLogueado/principal/verificarCorreo.jsx";
import Navbar from "./Componentes/componentesLogueado/Navbar/navbar.jsx";
import Presentacion from "./Componentes/Presentacion/presentacion.jsx";
import Registro from "./Componentes/registro/registro.jsx";
import Post from "./Componentes/componentesLogueado/Foro/post/post.jsx";
import PerfilPublico from "./Componentes/componentesLogueado/PerfilPublico/perfilPublico.jsx";
import Chat from "./Componentes/componentesLogueado/chat/chat.jsx";
import VentanaChat from "./Componentes/componentesLogueado/chat/ventanaChat.jsx";
import OlvideContrasena from "./Componentes/login/OlvideContrasena.jsx";
import RestablecerContrasena from "./Componentes/login/RecuperarContrasena.jsx";
import FraseDelDia, { BotonFraseFlotante } from "./Componentes/FraseDelDia.jsx";

import PanelAdmin from "./Componentes/admin/panelAdmin.jsx";
import PanelAlertas from "./Componentes/admin/panelAlertas.jsx";

function App() {
  const { usuario } = useAuth();
  const { emocionSeleccionada } = useEmociones();

  useEffect(() => {
    const handleScroll = () => {
      const header = document.querySelector(".header");
      if (header) {
        if (window.scrollY > 50) {
          header.classList.add("shrink");
        } else {
          header.classList.remove("shrink");
        }
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const [chatAbierto, setChatAbierto] = useState(null);
  const abrirChat = (usuarioDestino) => {
    setChatAbierto(usuarioDestino);
  };

  const cerrarChat = () => {
    setChatAbierto(null);
  };

  const [fraseAbierta, setFraseAbierta] = useState(false);
  const toggleFrase = () => {
    setFraseAbierta((v) => !v);
  };

  return (
    <>
      {usuario ? <Navbar /> : ""}

      {usuario ? <Chat abrirChatDesdeApp={abrirChat} /> : ""}

      {usuario && (
        <BotonFraseFlotante
          toggleFrase={toggleFrase}
          isOpen={fraseAbierta}
          emocionSeleccionada={emocionSeleccionada}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
            <RutaPublica>
              <Presentacion />
            </RutaPublica>
          }
        />
        <Route
          path="/inicio"
          element={
            <RutaPublica>
              <Inicio />
            </RutaPublica>
          }
        />
        <Route
          path="/registro"
          element={
            <RutaPublica>
              <Registro />
            </RutaPublica>
          }
        />
        <Route
          path="/registro-usuarios"
          element={
            <RutaPublica>
              <RegistroUsuarios />
            </RutaPublica>
          }
        />
        <Route
          path="/registro-psicologos"
          element={
            <RutaPublica>
              <RegistroPsicologos />
            </RutaPublica>
          }
        />
        <Route
          path="/principal"
          element={
            <RutaProtegida>
              <Principal abrirChat={abrirChat} />
            </RutaProtegida>
          }
        />
        <Route
          path="/verificar-correo-pendiente"
          element={<VerificarCorreoPendiente />}
        />
        <Route path="/verificar-correo/:token" element={<VerificarCorreo />} />
        <Route
          path="/post/:id"
          element={
            <RutaProtegida>
              <Post />
            </RutaProtegida>
          }
        />
        <Route
          path="/usuarios/:id"
          element={
            <RutaProtegida>
              <PerfilPublico abrirChat={abrirChat} />
            </RutaProtegida>
          }
        />
       
        <Route
          path="/admin"
          element={
            <RutaProtegida>
              <PanelAdmin />
            </RutaProtegida>
          }
        />
        <Route
          path="/alertas"
          element={
            <RutaProtegida>
              <PanelAlertas />
            </RutaProtegida>
          }
        />
        <Route path="/olvide-contrasena" element={<OlvideContrasena />} />
        <Route
          path="/reset-password/:token"
          element={<RestablecerContrasena />}
        />
      </Routes>

      {usuario && chatAbierto && (
        <VentanaChat
          usuario={usuario}
          receptor={chatAbierto}
          cerrarChat={cerrarChat}
        />
      )}

      {usuario && fraseAbierta && (
        <FraseDelDia cerrarFrase={() => setFraseAbierta(false)} />
      )}
    </>
  );
}

export default App;