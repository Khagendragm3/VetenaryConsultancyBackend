import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorMiddleware } from "./src/middlewares/error.middleware.js";

const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE", // Explicitly allow all methods
    allowedHeaders: "Content-Type, Authorization" // Explicitly allow necessary headers
}));

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

// Import Main Router
import mainRouter from './src/routes/index.js';

// API Routes Declaration
app.use("/api/v1", mainRouter);

// Centralized Error Handling Middleware
app.use(errorMiddleware);

export { app };