import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import { fileURLToPath } from "url";

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ML_SCRIPT = path.resolve(__dirname, "ml_service.py");

async function runPython(command: string, payload: unknown): Promise<unknown> {
  const { stdout, stderr } = await execFileAsync(
    "python3",
    [ML_SCRIPT, command, JSON.stringify(payload)],
    { maxBuffer: 50 * 1024 * 1024, timeout: 120000 }
  );
  if (stderr && stderr.trim()) {
    console.error("Python stderr:", stderr);
  }
  const result = JSON.parse(stdout);
  if (result && typeof result === "object" && "error" in result) {
    throw new Error(String((result as { error: string }).error));
  }
  return result;
}

export async function listDatasets() {
  return runPython("list_datasets", {});
}

export async function getDataset(id: number) {
  return runPython("get_dataset", { id });
}

export async function getDatasetStats(id: number) {
  return runPython("get_dataset_stats", { id });
}

export async function getDatasetCorrelations(id: number) {
  return runPython("get_dataset_correlations", { id });
}

export async function trainModelPython(params: {
  datasetId: number;
  algorithmType: string;
  targetColumn: string;
  featureColumns: string[];
  hyperparameters?: Record<string, unknown>;
}) {
  return runPython("train_model", params) as Promise<{
    metrics: { accuracy: number | null; rmse: number | null; r2Score: number | null };
    featureImportances: Array<{ feature: string; importance: number }>;
    inputFeatures: Array<{ name: string; type: string; min?: number | null; max?: number | null; mean?: number | null; uniqueValues?: number | null }>;
    confusionMatrix: unknown;
    modelData: string;
    taskType: string;
  }>;
}

export async function predictPython(modelDataB64: string, features: Record<string, unknown>) {
  return runPython("predict", { modelData: modelDataB64, features }) as Promise<{
    prediction: number;
    predictionLabel: string | null;
    confidence: number | null;
    probabilities: Record<string, number> | null;
  }>;
}
