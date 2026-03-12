import { pgTable, text, serial, timestamp, integer, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const datasetsTable = pgTable("datasets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  rowCount: integer("row_count").notNull(),
  featureCount: integer("feature_count").notNull(),
  targetColumn: text("target_column").notNull(),
  taskType: text("task_type").notNull(),
  featuresJson: jsonb("features_json").notNull().default("[]"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const modelsTable = pgTable("models", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  algorithmType: text("algorithm_type").notNull(),
  datasetId: integer("dataset_id").notNull(),
  datasetName: text("dataset_name").notNull(),
  targetColumn: text("target_column").notNull(),
  taskType: text("task_type").notNull(),
  featureColumns: jsonb("feature_columns").notNull().default("[]"),
  accuracy: real("accuracy"),
  rmse: real("rmse"),
  r2Score: real("r2_score"),
  status: text("status").notNull().default("training"),
  featureImportances: jsonb("feature_importances").notNull().default("[]"),
  inputFeatures: jsonb("input_features").notNull().default("[]"),
  confusionMatrix: jsonb("confusion_matrix"),
  modelData: jsonb("model_data"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const predictionsTable = pgTable("predictions", {
  id: serial("id").primaryKey(),
  modelId: integer("model_id").notNull(),
  modelName: text("model_name").notNull(),
  featuresJson: jsonb("features_json").notNull().default("{}"),
  prediction: real("prediction").notNull(),
  predictionLabel: text("prediction_label"),
  confidence: real("confidence"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDatasetSchema = createInsertSchema(datasetsTable).omit({ id: true, createdAt: true });
export type InsertDataset = z.infer<typeof insertDatasetSchema>;
export type Dataset = typeof datasetsTable.$inferSelect;

export const insertModelSchema = createInsertSchema(modelsTable).omit({ id: true, createdAt: true });
export type InsertModel = z.infer<typeof insertModelSchema>;
export type MLModel = typeof modelsTable.$inferSelect;

export const insertPredictionSchema = createInsertSchema(predictionsTable).omit({ id: true, createdAt: true });
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type Prediction = typeof predictionsTable.$inferSelect;
