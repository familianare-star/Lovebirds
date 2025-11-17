import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeDatabaseSchema } from "./migrations/init-schema";
import { runStartupMigrations } from "./migrations/startup";

const app = express();

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    console.log('[SERVER STARTUP] Starting Lovebirds server...');
    console.log('[SERVER STARTUP] Environment:', process.env.NODE_ENV || 'production');
    
    // Initialize database schema if needed (creates tables on first run)
    console.log('[SERVER STARTUP] Step 1: Initializing database schema...');
    const schemaInitSuccess = await initializeDatabaseSchema();
    if (!schemaInitSuccess) {
      console.error('[SERVER STARTUP] ⚠️  Schema initialization failed, but continuing...');
    }
    
    // Run database migrations before starting server
    console.log('[SERVER STARTUP] Step 2: Running startup migrations...');
    await runStartupMigrations();
    
    console.log('[SERVER STARTUP] Step 3: Registering routes...');
    const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error('[ERROR HANDLER] Caught error:', err);
    console.error('[ERROR HANDLER] Stack trace:', err.stack);
    res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Retrying in 1 second...`);
      setTimeout(() => {
        server.close();
        server.listen({ port, host: "0.0.0.0", reusePort: true });
      }, 1000);
    } else {
      console.error('Server error:', error);
      process.exit(1);
    }
  });
  
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
    console.log('[SERVER STARTUP] ✅ Server started successfully!');
  });
  } catch (error) {
    console.error('[SERVER STARTUP] ❌ Fatal error during startup:', error);
    console.error('[SERVER STARTUP] Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    process.exit(1);
  }
})();
