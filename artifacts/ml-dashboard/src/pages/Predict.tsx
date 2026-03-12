import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Cpu, CheckCircle2, RefreshCw } from "lucide-react";
import { 
  useListModels, 
  useGetModel, 
  usePredict,
  ModelDetail
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { LoadingState } from "@/components/ui/LoadingState";

export default function Predict() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const initialModelId = searchParams.get("modelId");
  
  const [selectedModelId, setSelectedModelId] = useState<number | null>(
    initialModelId ? parseInt(initialModelId, 10) : null
  );
  
  const [featureValues, setFeatureValues] = useState<Record<string, any>>({});
  const [predictionResult, setPredictionResult] = useState<any>(null);

  const { toast } = useToast();
  const { data: models, isLoading: loadingModels } = useListModels();
  
  const { data: model, isLoading: loadingModel } = useGetModel(selectedModelId || 0, {
    query: { enabled: !!selectedModelId && selectedModelId > 0 }
  });

  const predictMutation = usePredict({
    mutation: {
      onSuccess: (data) => {
        setPredictionResult(data);
        toast({ title: "Prediction Complete", description: "Successfully generated prediction." });
      },
      onError: (err: any) => {
        toast({ title: "Prediction Failed", description: err.message, variant: "destructive" });
      }
    }
  });

  // Reset form when model changes
  useEffect(() => {
    if (model) {
      const initial: Record<string, any> = {};
      model.inputFeatures.forEach(f => {
        initial[f.name] = f.type === 'numeric' ? (f.mean || 0) : "";
      });
      setFeatureValues(initial);
      setPredictionResult(null);
    }
  }, [model]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModelId) return;
    
    // Ensure numbers are properly typed
    const parsedFeatures = { ...featureValues };
    model?.inputFeatures.forEach(f => {
      if (f.type === 'numeric') {
        parsedFeatures[f.name] = Number(parsedFeatures[f.name]);
      }
    });

    predictMutation.mutate({ 
      id: selectedModelId, 
      data: { features: parsedFeatures } 
    });
  };

  if (loadingModels) return <LoadingState message="Loading available models..." />;

  const readyModels = models?.filter(m => m.status === 'ready') || [];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
          <Activity className="w-8 h-8 text-primary" />
          Live Predictions
        </h1>
        <p className="text-muted-foreground mt-2">Feed data into your trained models to generate instant predictions.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Configuration Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-white/10">
            <h3 className="text-lg font-bold text-white mb-4 uppercase tracking-wider text-sm">Select Model</h3>
            <select 
              value={selectedModelId || ""}
              onChange={(e) => setSelectedModelId(parseInt(e.target.value, 10))}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all appearance-none"
            >
              <option value="" disabled>Select a ready model...</option>
              {readyModels.map(m => (
                <option key={m.id} value={m.id}>{m.name} ({m.algorithmType})</option>
              ))}
            </select>

            {model && (
              <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Task Type</span>
                  <span className="text-primary font-bold uppercase">{model.taskType}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Predicting</span>
                  <span className="font-mono text-white bg-white/5 px-2 py-0.5 rounded">{model.targetColumn}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Input Features</span>
                  <span className="text-white">{model.inputFeatures.length} variables</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Inference Panel */}
        <div className="lg:col-span-8">
          {loadingModel ? (
            <div className="glass-panel p-12 rounded-2xl flex justify-center"><LoadingState message="Loading model schema..." /></div>
          ) : !model ? (
            <div className="glass-panel h-full min-h-[400px] p-12 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed border-white/10 text-muted-foreground text-center">
              <Cpu className="w-16 h-16 opacity-20 mb-4" />
              <p>Select a model from the left to start making predictions.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="glass-panel p-8 rounded-2xl border border-white/10 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent" />
                <h3 className="text-xl font-bold text-white mb-6">Input Variables</h3>
                
                <form id="predictForm" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {model.inputFeatures.map(f => (
                    <div key={f.name} className="space-y-2">
                      <label className="text-sm font-semibold text-white/80 flex justify-between">
                        {f.name}
                        <span className="text-[10px] text-muted-foreground uppercase">{f.type}</span>
                      </label>
                      <input
                        type={f.type === 'numeric' ? "number" : "text"}
                        step="any"
                        required
                        value={featureValues[f.name] || ""}
                        onChange={(e) => setFeatureValues(prev => ({...prev, [f.name]: e.target.value}))}
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder:text-white/20 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-mono"
                      />
                      {f.type === 'numeric' && f.min !== undefined && f.max !== undefined && (
                        <p className="text-[10px] text-muted-foreground text-right">Range: {f.min?.toFixed(1)} to {f.max?.toFixed(1)}</p>
                      )}
                    </div>
                  ))}
                </form>
                
                <div className="mt-8 pt-6 border-t border-white/10 flex justify-end">
                  <button
                    type="submit"
                    form="predictForm"
                    disabled={predictMutation.isPending}
                    className="flex items-center gap-2 px-8 py-3 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-[0_0_15px_rgba(var(--color-primary),0.4)] hover:shadow-[0_0_25px_rgba(var(--color-primary),0.6)] disabled:opacity-50 hover:-translate-y-0.5"
                  >
                    {predictMutation.isPending ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5" />}
                    Generate Prediction
                  </button>
                </div>
              </div>

              {/* Result Panel */}
              <AnimatePresence>
                {predictionResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-panel p-8 rounded-2xl border-2 border-primary/30 relative overflow-hidden bg-primary/5"
                  >
                    <div className="absolute -right-10 -top-10 text-primary/10">
                      <CheckCircle2 className="w-48 h-48" />
                    </div>
                    
                    <div className="relative z-10">
                      <p className="text-sm font-bold text-primary uppercase tracking-widest mb-1">Prediction Result</p>
                      <h4 className="text-5xl font-black text-white mb-2">
                        {predictionResult.predictionLabel || (
                          typeof predictionResult.prediction === 'number' 
                            ? predictionResult.prediction.toFixed(4) 
                            : predictionResult.prediction
                        )}
                      </h4>
                      
                      {predictionResult.confidence && (
                        <div className="flex items-center gap-2 mt-4">
                          <div className="w-full bg-black/40 rounded-full h-2 max-w-[200px] overflow-hidden">
                            <div 
                              className="bg-accent h-2 rounded-full" 
                              style={{ width: `${predictionResult.confidence * 100}%` }} 
                            />
                          </div>
                          <span className="text-sm font-semibold text-accent">
                            {(predictionResult.confidence * 100).toFixed(1)}% Confidence
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
