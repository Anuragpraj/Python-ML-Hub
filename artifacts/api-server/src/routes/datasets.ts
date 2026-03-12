import { Router, type IRouter } from "express";
import { listDatasets, getDataset, getDatasetStats, getDatasetCorrelations } from "../lib/ml.js";
import {
  GetDatasetParams,
  GetDatasetStatsParams,
  GetDatasetCorrelationsParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/datasets", async (_req, res): Promise<void> => {
  const datasets = await listDatasets();
  res.json(datasets);
});

router.get("/datasets/:id", async (req, res): Promise<void> => {
  const params = GetDatasetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const dataset = await getDataset(params.data.id);
  if (!dataset) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }
  res.json(dataset);
});

router.get("/datasets/:id/stats", async (req, res): Promise<void> => {
  const params = GetDatasetStatsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const stats = await getDatasetStats(params.data.id);
  if (!stats) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }
  res.json(stats);
});

router.get("/datasets/:id/correlations", async (req, res): Promise<void> => {
  const params = GetDatasetCorrelationsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const corr = await getDatasetCorrelations(params.data.id);
  if (!corr) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }
  res.json(corr);
});

export default router;
