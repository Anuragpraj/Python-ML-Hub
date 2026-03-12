import { Router, type IRouter } from "express";
import { db, modelsTable, predictionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { predictPython } from "../lib/ml.js";
import {
  PredictParams,
  PredictBody,
  GetPredictionHistoryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/models/:id/predict", async (req, res): Promise<void> => {
  const params = PredictParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = PredictBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [model] = await db.select().from(modelsTable).where(eq(modelsTable.id, params.data.id));
  if (!model) {
    res.status(404).json({ error: "Model not found" });
    return;
  }

  if (model.status !== "ready" || !model.modelData) {
    res.status(400).json({ error: "Model is not ready for predictions" });
    return;
  }

  const modelDataObj = model.modelData as { data: string };
  const result = await predictPython(modelDataObj.data, body.data.features as Record<string, unknown>);

  const [prediction] = await db
    .insert(predictionsTable)
    .values({
      modelId: model.id,
      modelName: model.name,
      featuresJson: body.data.features as Record<string, unknown>,
      prediction: result.prediction,
      predictionLabel: result.predictionLabel ?? undefined,
      confidence: result.confidence ?? undefined,
    })
    .returning();

  res.json({
    modelId: model.id,
    prediction: prediction.prediction,
    predictionLabel: prediction.predictionLabel ?? null,
    confidence: prediction.confidence ?? null,
    probabilities: result.probabilities ?? null,
  });
});

router.get("/predictions/history", async (_req, res): Promise<void> => {
  const predictions = await db
    .select()
    .from(predictionsTable)
    .orderBy(desc(predictionsTable.createdAt))
    .limit(100);

  const result = predictions.map((p) => ({
    id: p.id,
    modelId: p.modelId,
    modelName: p.modelName,
    features: p.featuresJson as Record<string, unknown>,
    prediction: p.prediction,
    predictionLabel: p.predictionLabel ?? null,
    confidence: p.confidence ?? null,
    createdAt: p.createdAt.toISOString(),
  }));

  res.json(GetPredictionHistoryResponse.parse(result));
});

export default router;
