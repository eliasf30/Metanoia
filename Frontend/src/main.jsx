import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { EmocionesProvider } from "./context/emocionesContext.jsx";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <EmocionesProvider>
          <App />
          <ToastContainer position="top-center" autoClose={2500} />
        </EmocionesProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
