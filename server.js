import "./src/config/loadEnv.config.js"; // This must be first
import connectDB from "./src/db/index.js";
import { app } from "./app.js";
import { createServer } from "http";
import { initializeSocketIO } from "./src/socket/index.js";

// --- 🚀 NEW IMPORTS FOR BACKGROUND JOB ---
import cron from 'node-cron';
import { knowledgeBaseService } from './src/services/knowledgebase.service.js';
// ----------------------------------------

// Create an HTTP server from the Express app
const httpServer = createServer(app);

// Initialize Socket.IO and attach it to the HTTP server
initializeSocketIO(httpServer);

// Add error handling for the HTTP server
httpServer.on('error', (error) => {
    console.error('❌ HTTP Server Error:', error);
});

// --- 🚀 NEW: SCHEDULED KNOWLEDGE BASE BUILD ---
// This runs the heavy calculations every day at 3:00 AM.
// '0 3 * * *' = "At minute 0, hour 3, every day, every month, every day of the week."
cron.schedule('0 3 * * *', () => {
  console.log('🔄 Running scheduled job: buildKnowledgeBase');
  knowledgeBaseService.buildKnowledgeBase().catch(err => {
    console.error('❌ Scheduled knowledge base build FAILED:', err);
  });
}, {
  scheduled: true,
  timezone: "Asia/Kathmandu" // Set to your server's timezone
});
// ---------------------------------------------

connectDB()
.then(() => {
    // --- 🚀 NEW: RUN ONCE ON STARTUP (for development) ---
    // This builds the knowledge base the first time you start the server.
    // You can comment this out in production if you want.
    console.log("🔄 Running initial knowledge base build on server start...");
    knowledgeBaseService.buildKnowledgeBase()
      .then(() => console.log("✅ Initial knowledge base build complete."))
      .catch(err => console.error("❌ Initial build failed:", err));
    // ----------------------------------------------------

    const port = process.env.PORT || 8000;
    httpServer.listen(port, () => {
        console.log(`✅ Server is running at port: ${port}`);
        console.log(`✅ Socket.IO server initialized`);
        console.log(`✅ CORS origin: ${process.env.CORS_ORIGIN || 'http://localhost:5173'}`);
    });
})
.catch((err) => {
    console.log("❌ MONGO db connection failed !!! ", err);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('🔄 SIGTERM received, shutting down gracefully');
    httpServer.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
    });
});