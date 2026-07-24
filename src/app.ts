import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { config } from './config/config';
import { pool } from './config/database';
import { MySqlUnitOfWork } from './repositories/implementations/mysql.unit-of-work';
import { UserService } from './services/user.service';
import { UserController } from './controllers/user.controller';
import { createUserRouter } from './routes/user.routes';
import { errorHandler } from './middleware/errors';

export const app = express();

app.use(cors());
app.use(express.json());

// Initialize core components
const uow = new MySqlUnitOfWork(pool);
const userService = new UserService(uow);
const userController = new UserController(userService);
const userRouter = createUserRouter(userController);

// API Routes
app.use('/api/users', userRouter);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Check database connection health
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    
    res.status(200).json({
      status: 'UP',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'DOWN',
      database: 'error',
      details: error.message || error,
      timestamp: new Date().toISOString(),
    });
  }
});

// Serve raw OpenAPI YAML spec
app.get('/openapi.yaml', (req, res) => {
  const filePath = path.resolve(__dirname, '../openapi.yaml');
  const fallbackPath = path.resolve(__dirname, 'openapi.yaml');
  
  if (fs.existsSync(filePath)) {
    res.setHeader('Content-Type', 'text/yaml');
    return res.sendFile(filePath);
  } else if (fs.existsSync(fallbackPath)) {
    res.setHeader('Content-Type', 'text/yaml');
    return res.sendFile(fallbackPath);
  }
  
  res.status(404).send('openapi.yaml documentation file not found');
});

// Interactive Swagger UI documentation page
app.get('/docs', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8" />
      <title>User Profile Management API Docs</title>
      <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui.css" />
      <style>
        body { margin: 0; padding: 0; background-color: #f7f7f7; }
        .topbar { background-color: #1b1b1b; padding: 10px 20px; color: #fff; font-family: sans-serif; font-weight: bold; }
      </style>
    </head>
    <body>
      <div class="topbar">Resilient User Profile API Documentation</div>
      <div id="swagger-ui"></div>
      <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-bundle.js"></script>
      <script>
        window.onload = () => {
          window.ui = SwaggerUIBundle({
            url: '/openapi.yaml',
            dom_id: '#swagger-ui',
            deepLinking: true,
            presets: [
              SwaggerUIBundle.presets.apis
            ],
            layout: "BaseLayout"
          });
        };
      </script>
    </body>
    </html>
  `);
});

// Global Error Handler Middleware (MUST be registered last)
app.use(errorHandler);

// Start server listening if not in test environment
if (config.NODE_ENV !== 'test') {
  app.listen(config.PORT, () => {
    console.log(`[API Service] Running in ${config.NODE_ENV} mode on port ${config.PORT}`);
    console.log(`[API Service] Interactive API Documentation available at http://localhost:${config.PORT}/docs`);
  });
}
