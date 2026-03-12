import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import datasetsRouter from "./datasets.js";
import modelsRouter from "./models.js";
import predictionsRouter from "./predictions.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(datasetsRouter);
router.use(modelsRouter);
router.use(predictionsRouter);

export default router;
