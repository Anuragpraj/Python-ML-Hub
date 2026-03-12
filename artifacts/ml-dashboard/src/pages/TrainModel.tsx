import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { BrainCircuit, ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { 
  useListDatasets, 
  useGetDataset, 
  useTrainModel, 
  getListModelsQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const formSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  datasetId: z.coerce.number().min(1, "Please select a dataset"),
  targetColumn: z.string().min(1, "Please select a target column"),
  algorithmType: z.enum([
    "linear_regression", "random_forest", "gradient_boosting", 
    "logistic_regression", "svm", "knn"
  ]),
  featureColumns: z.array(z.string()).min(1, "Select at least one feature"),
});

export default function TrainModel() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: datasets } = useListDatasets();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      datasetId: 0,
      targetColumn: "",
      algorithmType: "random_forest",
      featureColumns: [],
    }
  });

  const selectedDatasetId = form.watch("datasetId");
  const { data: datasetDetails } = useGetDataset(selectedDatasetId, {
    query: { enabled: !!selectedDatasetId && selectedDatasetId > 0 }
  });

  const trainMutation = useTrainModel({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListModelsQueryKey() });
        toast({ title: "Training Started", description: "Your model is now training." });
        setLocation("/models");
      },
      onError: (err: any) => {
        toast({ title: "Training Failed", description: err.message || "An error occurred", variant: "destructive" });
      }
    }
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    trainMutation.mutate({ data: values });
  };

  const isClassification = datasetDetails?.taskType === 'classification';
  const validAlgorithms = isClassification 
    ? ["logistic_regression", "random_forest", "svm", "knn"] 
    : ["linear_regression", "random_forest", "gradient_boosting"];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Link href="/models" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-white mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Models
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-accent" />
          Train New Model
        </h1>
        <p className="text-muted-foreground mt-2">Configure and initialize a new machine learning training run.</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="glass-panel p-8 rounded-2xl border border-white/10 space-y-8 relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-white uppercase tracking-wider">Model Name</label>
              <input 
                {...form.register("name")}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                placeholder="e.g., House Price Predictor v1"
              />
              {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-white uppercase tracking-wider">Source Dataset</label>
              <select 
                {...form.register("datasetId")}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
              >
                <option value={0} disabled>Select a dataset...</option>
                {datasets?.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.taskType})</option>
                ))}
              </select>
              {form.formState.errors.datasetId && <p className="text-xs text-destructive">{form.formState.errors.datasetId.message}</p>}
            </div>

            {datasetDetails && (
              <div className="space-y-2">
                <label className="text-sm font-bold text-white uppercase tracking-wider">Algorithm</label>
                <select 
                  {...form.register("algorithmType")}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
                >
                  {validAlgorithms.map(algo => (
                    <option key={algo} value={algo}>{algo.replace('_', ' ').toUpperCase()}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-6">
            {datasetDetails ? (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
                    Target Column
                    <span className="text-xs font-normal text-muted-foreground normal-case bg-white/5 px-2 py-0.5 rounded">
                      What to predict
                    </span>
                  </label>
                  <select 
                    {...form.register("targetColumn")}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
                  >
                    <option value="" disabled>Select target...</option>
                    {datasetDetails.features.map(f => (
                      <option key={f.name} value={f.name}>{f.name} ({f.type})</option>
                    ))}
                  </select>
                  {form.formState.errors.targetColumn && <p className="text-xs text-destructive">{form.formState.errors.targetColumn.message}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
                    Input Features
                    <span className="text-xs font-normal text-muted-foreground normal-case">
                      {form.watch("featureColumns").length} selected
                    </span>
                  </label>
                  <div className="bg-black/40 border border-white/10 rounded-xl p-4 max-h-[240px] overflow-y-auto space-y-2 custom-scrollbar">
                    {datasetDetails.features.map(f => {
                      if (f.name === form.watch("targetColumn")) return null; // Don't allow selecting target as feature
                      return (
                        <label key={f.name} className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-lg cursor-pointer transition-colors">
                          <input 
                            type="checkbox" 
                            value={f.name}
                            {...form.register("featureColumns")}
                            className="w-4 h-4 rounded border-white/20 text-primary focus:ring-primary/50 bg-transparent"
                          />
                          <span className="text-sm font-medium text-white/90">{f.name}</span>
                          <span className="ml-auto text-[10px] text-muted-foreground uppercase">{f.type}</span>
                        </label>
                      );
                    })}
                  </div>
                  {form.formState.errors.featureColumns && <p className="text-xs text-destructive">{form.formState.errors.featureColumns.message}</p>}
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center border-2 border-dashed border-white/10 rounded-2xl bg-white/5 p-8 text-center text-muted-foreground">
                Select a dataset first to configure features and target.
              </div>
            )}
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex justify-end">
          <button
            type="submit"
            disabled={trainMutation.isPending || !datasetDetails}
            className="flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-primary to-accent text-white shadow-[0_0_20px_rgba(var(--color-primary),0.3)] hover:shadow-[0_0_40px_rgba(var(--color-primary),0.5)] transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-1"
          >
            {trainMutation.isPending ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Training Engine Started...</>
            ) : (
              <><BrainCircuit className="w-5 h-5" /> Initialize Training</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
