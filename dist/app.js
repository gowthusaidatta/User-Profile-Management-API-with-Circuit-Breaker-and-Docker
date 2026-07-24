"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const config_1 = require("./config/config");
const database_1 = require("./config/database");
const mysql_unit_of_work_1 = require("./repositories/implementations/mysql.unit-of-work");
const user_service_1 = require("./services/user.service");
const user_controller_1 = require("./controllers/user.controller");
const user_routes_1 = require("./routes/user.routes");
const errors_1 = require("./middleware/errors");
exports.app = (0, express_1.default)();
exports.app.use((0, cors_1.default)());
exports.app.use(express_1.default.json());
// Initialize core components
const uow = new mysql_unit_of_work_1.MySqlUnitOfWork(database_1.pool);
const userService = new user_service_1.UserService(uow);
const userController = new user_controller_1.UserController(userService);
const userRouter = (0, user_routes_1.createUserRouter)(userController);
// API Routes
exports.app.use('/api/users', userRouter);
// Health check endpoint
exports.app.get('/health', async (req, res) => {
    try {
        // Check database connection health
        const connection = await database_1.pool.getConnection();
        await connection.ping();
        connection.release();
        res.status(200).json({
            status: 'UP',
            database: 'connected',
            timestamp: new Date().toISOString(),
        });
    }
    catch (error) {
        res.status(500).json({
            status: 'DOWN',
            database: 'error',
            details: error.message || error,
            timestamp: new Date().toISOString(),
        });
    }
});
// Serve raw OpenAPI YAML spec
exports.app.get('/openapi.yaml', (req, res) => {
    const filePath = path_1.default.resolve(__dirname, '../openapi.yaml');
    const fallbackPath = path_1.default.resolve(__dirname, 'openapi.yaml');
    if (fs_1.default.existsSync(filePath)) {
        res.setHeader('Content-Type', 'text/yaml');
        return res.sendFile(filePath);
    }
    else if (fs_1.default.existsSync(fallbackPath)) {
        res.setHeader('Content-Type', 'text/yaml');
        return res.sendFile(fallbackPath);
    }
    res.status(404).send('openapi.yaml documentation file not found');
});
// Interactive Swagger UI documentation page
exports.app.get('/docs', (req, res) => {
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
exports.app.use(errors_1.errorHandler);
// Start server listening if not in test environment
if (config_1.config.NODE_ENV !== 'test') {
    exports.app.listen(config_1.config.PORT, () => {
        console.log(`[API Service] Running in ${config_1.config.NODE_ENV} mode on port ${config_1.config.PORT}`);
        console.log(`[API Service] Interactive API Documentation available at http://localhost:${config_1.config.PORT}/docs`);
    });
}
