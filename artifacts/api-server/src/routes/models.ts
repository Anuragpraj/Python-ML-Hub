import { Router, type IRouter } from "express";
import { db, modelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { trainModelPython } from "../lib/ml.js";
import {
  TrainModelBody,
  GetModelParams,
  DeleteModelParams,
  ListModelsResponse,
  GetModelResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/models", async (_req, res): Promise<void> => {
  const models = await db.select().from(modelsTable).orderBy(modelsTable.createdAt);
  const result = models.map((m) => ({
    id: m.id,
    name: m.name,
    algorithmType: m.algorithmType,
    datasetId: m.datasetId,
    datasetName: m.datasetName,
    targetColumn: m.targetColumn,
    taskType: m.taskType as "regression" | "classification",
    accuracy: m.accuracy ?? null,
    rmse: m.rmse ?? null,
    r2Score: m.r2Score ?? null,
    status: m.status as "training" | "ready" | "failed",
    createdAt: m.createdAt.toISOString(),
  }));
  res.json(ListModelsResponse.parse(result));
});

router.post("/models", async (req, res): Promise<void> => {
  const parsed = TrainModelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, datasetId, algorithmType, targetColumn, featureColumns, hyperparameters } = parsed.data;

  try {
    const mlResult = await trainModelPython({
      datasetId,
      algorithmType,
      targetColumn,
      featureColumns,
      hyperparameters: hyperparameters as Record<string, unknown> | undefined,
    });

    const [model] = await db
      .insert(modelsTable)
      .values({
        name,
        algorithmType,
        datasetId,
        datasetName: `Dataset ${datasetId}`,
        targetColumn,
        taskType: mlResult.taskType,
        featureColumns,
        accuracy: mlResult.metrics.accuracy ?? undefined,
        rmse: mlResult.metrics.rmse ?? undefined,
        r2Score: mlResult.metrics.r2Score ?? undefined,
        status: "ready",
        featureImportances: mlResult.featureImportances,
        inputFeatures: mlResult.inputFeatures,
        confusionMatrix: mlResult.confusionMatrix as Record<string, unknown> | undefined,
        modelData: { data: mlResult.modelData },
      })
      .returning();

    // Get dataset names to fill in properly
    const DATASET_NAMES: Record<number, string> = {
      1: "House Prices",
      2: "Iris Flower Classification",
      3: "Wine Quality Classification",
    };

    await db
      .update(modelsTable)
      .set({ datasetName: DATASET_NAMES[datasetId] ?? `Dataset ${datasetId}` })
      .where(eq(modelsTable.id, model.id));

    const updatedModel = { ...model, datasetName: DATASET_NAMES[datasetId] ?? `Dataset ${datasetId}` };

    res.status(201).json({
      id: updatedModel.id,
      name: updatedModel.name,
      algorithmType: updatedModel.algorithmType,
      datasetId: updatedModel.datasetId,
      datasetName: updatedModel.datasetName,
      targetColumn: updatedModel.targetColumn,
      taskType: updatedModel.taskType as "regression" | "classification",
      accuracy: updatedModel.accuracy ?? null,
      rmse: updatedModel.rmse ?? null,
      r2Score: updatedModel.r2Score ?? null,
      status: updatedModel.status as "training" | "ready" | "failed",
      createdAt: updatedModel.createdAt.toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Training failed";
    res.status(500).json({ error: message });
  }
});

router.get("/models/:id", async (req, res): Promise<void> => {
  const params = GetModelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [model] = await db.select().from(modelsTable).where(eq(modelsTable.id, params.data.id));
  if (!model) {
    res.status(404).json({ error: "Model not found" });
    return;
  }

  res.json(
    GetModelResponse.parse({
      id: model.id,
      name: model.name,
      algorithmType: model.algorithmType,
      datasetId: model.datasetId,
      datasetName: model.datasetName,
      targetColumn: model.targetColumn,
      taskType: model.taskType,
      accuracy: model.accuracy ?? null,
      rmse: model.rmse ?? null,
      r2Score: model.r2Score ?? null,
      status: model.status,
      featureImportances: model.featureImportances as Array<{ feature: string; importance: number }>,
      inputFeatures: model.inputFeatures as Array<{ name: string; type: string }>,
      confusionMatrix: model.confusionMatrix ?? null,
      createdAt: model.createdAt.toISOString(),
    })
  );
});

router.delete("/models/:id", async (req, res): Promise<void> => {
  const params = DeleteModelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(modelsTable).where(eq(modelsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Model not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
