import express from "express";
import cors from "cors";
import usersRouter from "./routes/users.router.js";
import storesRouter from "./routes/stores.router.js";
import ordersRouter from "./routes/orders.router.js";
import deliveryRouter from "./routes/delivery.router.js";
import mocksRouter from "./routes/mocks.router.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { notFoundHandler } from "./middlewares/notFoundHandler.js";
import loggerRouter from "./routes/logger.router.js";
import { requestLogger } from "./middlewares/requestLogger.js";
import swaggerUi from "swagger-ui-express";
import { getSwaggerSpecs } from "./docs/swagger.config.js";
import { config } from "./config/index.js";
import { NODE_ENVIRONMENTS, MAX_JSON_SIZE } from "./constants/index.js";

export const createApp = ({ nodeEnv, clientUrl }) => {
  const isProduction = nodeEnv === NODE_ENVIRONMENTS.PRODUCTION;
  const app = express();

  app.use(cors({ origin: clientUrl || "*" }));
  app.use(requestLogger);
  app.use(express.json({ limit: MAX_JSON_SIZE }));

  app.get("/health", (req, res) => {
    res.json({
      status: "success",
      message: "API funcionando",
      environment: nodeEnv,
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  app.use("/api/users", usersRouter);
  app.use("/api/stores", storesRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/deliveries", deliveryRouter);

  if (!isProduction) {
    app.use("/api/mocks", mocksRouter);
    app.use("/", loggerRouter);
  }

  const swaggerSpecs = getSwaggerSpecs(nodeEnv);
  app.use("/api/docs", swaggerUi.serveFiles(swaggerSpecs), swaggerUi.setup(swaggerSpecs));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export default createApp(config);
