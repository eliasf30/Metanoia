import express from "express";
import usuariosRoutes from "./routes/usuarios.routes.js";
import publicacionesRoutes from "./routes/publicaciones.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import validarMatriculaRouter from "./routes/validacionMatricula.routes.js";
import cors from "cors";
import path from "path";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import prisma from "./datos/prisma.js";
import reportesRoutes from "./routes/reporte.routes.js";
import alertasRoutes from "./routes/alerta.routes.js";
import recursosRoutes from "./routes/recursos.routes.js";
import noticiasRouter from "./routes/noticias_routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 10000;

// ✅ CONFIGURACIÓN DE CORS SIMPLIFICADA Y SEGURA
const allowedOrigins = [
  "https://metanoia-utn.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:10000"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || origin.includes("vercel.app")) {
      callback(null, true);
    } else {
      console.error(`❌ CORS bloqueado para: ${origin}`);
      callback(new Error("No permitido por CORS"));
    }
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// Logger para depurar en Render
app.use((req, res, next) => {
  console.log(`📡 ${req.method} ${req.url} - Origin: ${req.headers.origin || 'N/A'}`);
  next();
});

// Rutas
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/publicaciones", publicacionesRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/validar-matricula", validarMatriculaRouter);
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use("/api/reportes", reportesRoutes);
app.use("/api/alertas", alertasRoutes);
app.use("/api/recursos", recursosRoutes);
app.use("/api/noticias", noticiasRouter);

const server = http.createServer(app);

// ✅ SOCKET.IO - Configuración igual a la de Express
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.includes("vercel.app")) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST"],
    credentials: true
  },
});

io.on("connection", (socket) => {
  console.log("👤 Usuario conectado:", socket.id);
  
  socket.on("join", (usuarioId) => {
    if (usuarioId) socket.join(usuarioId.toString());
  });

  socket.on("joinChat", ({ emisorId, receptorId }) => {
    if (emisorId && receptorId) {
      const room = [emisorId.toString(), receptorId.toString()].sort().join("-");
      socket.join(room);
      console.log(`💬 Usuario unido a sala: ${room}`);
    }
  });

  socket.on("enviarMensaje", async ({ emisorId, receptorId, contenido }) => {
    try {
      if (!emisorId || !receptorId || !contenido) return;
      
      let chat = await prisma.chat.findFirst({
        where: {
          OR: [
            { usuario1Id: emisorId, usuario2Id: receptorId },
            { usuario1Id: receptorId, usuario2Id: emisorId },
          ],
        },
      });

      if (!chat) {
        chat = await prisma.chat.create({
          data: { usuario1Id: emisorId, usuario2Id: receptorId },
        });
      }

      const nuevoMensaje = await prisma.mensaje.create({
        data: { emisorId, receptorId, chatId: chat.id, contenido },
        include: {
          emisor: { select: { id: true, nombre: true, apellido: true } },
          receptor: { select: { id: true, nombre: true, apellido: true } },
        },
      });

      const room = [emisorId.toString(), receptorId.toString()].sort().join("-");
      io.to(room).emit("mensaje", nuevoMensaje);
      io.to(receptorId.toString()).emit("notificacionMensaje", nuevoMensaje);

    } catch (error) {
      console.error("❌ Error en Socket.io:", error);
    }
  });

  socket.on("disconnect", () => console.log("🔌 Usuario desconectado"));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
});