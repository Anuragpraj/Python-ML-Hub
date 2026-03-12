import { useParams, Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, Activity, Target, Network } from "lucide-react";
import { useGetModel } from "@workspace/api-client-react";
import { LoadingState } from "@/components/ui/LoadingState";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { cn } from "@/lib/utils";

export default function ModelDetail() {
  const { id } = useParams();
  const modelId = parseInt(id || "0", 10);

  const { data: model, isLoading } = useGetModel(modelId);

  if (isLoading) return <LoadingState message="Retrieving model intelligence..." />;
  if (!model) return <div className="text-center p-12 text-white">Model not found</div>;

  const isClassification = model.taskType === 'classification';

  return (
    <div className="space-y-8">
      <div>
        <Link href="/models" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-white mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Models
        </Link>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-extrabold tracking-tight text-white">
                {model.name}
              </h1>
              <span className={cn(
                "px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider border",
                model.status === 'ready' ? 'border-primary/50 text-primary bg-primary/10' :
                model.status === 'failed' ? 'border-destructive/50 text-destructive bg-destructive/10' :
                'border-yellow-500/50 text-yellow-500 bg-yellow-500/10'
              )}>
                {model.status}
              </span>
            </div>
            <p className="text-lg text-muted-foreground flex items-center gap-2">
              <Network className="w-5 h-5 text-accent" />
              {model.algorithmType.replace('_', ' ').toUpperCase()} algorithm trained on 
              <span className="text-white font-semibold">{model.datasetName}</span>
            </p>
          </div>
          
          <Link 
            href={`/predict?modelId=${model.id}`}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold bg-white text-black hover:bg-white/90 transition-all shadow-lg hover:-translate-y-0.5"
          >
            <Activity className="w-5 h-5" /> Run Predictions
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Metrics Panel */}
        <div className="glass-panel p-8 rounded-2xl border border-white/10 lg:col-span-1 space-y-6">
          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Performance Metrics
          </h3>
          
          {isClassification ? (
            <div className="bg-primary/5 border border-primary/20 p-6 rounded-xl text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent" />
              <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-2">Accuracy Score</p>
              <p className="text-6xl font-black text-white">
                {model.accuracy ? (model.accuracy * 100).toFixed(1) : '-'}%
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-accent/5 border border-accent/20 p-6 rounded-xl text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent to-pink-500" />
                <p className="text-sm font-semibold text-accent uppercase tracking-widest mb-2">R² Score (Explained Variance)</p>
                <p className="text-5xl font-black text-white">
                  {model.r2Score?.toFixed(4) || '-'}
                </p>
              </div>
              <div className="bg-white/5 border border-white/10 p-6 rounded-xl text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-white/20" />
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-2">Root Mean Squared Error</p>
                <p className="text-4xl font-bold text-white">
                  {model.rmse?.toFixed(4) || '-'}
                </p>
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-white/10 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Target Column</span>
              <span className="font-mono text-white font-medium bg-white/5 px-2 py-1 rounded">{model.targetColumn}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Input Features</span>
              <span className="font-mono text-white font-medium">{model.inputFeatures.length} attributes</span>
            </div>
          </div>
        </div>

        {/* Feature Importance */}
        <div className="glass-panel p-8 rounded-2xl border border-white/10 lg:col-span-2">
          <h3 className="text-xl font-bold text-white mb-6">Feature Importance</h3>
          {model.featureImportances && model.featureImportances.length > 0 ? (
            <div className="w-full h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={model.featureImportances.sort((a, b) => b.importance - a.importance)} 
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" horizontal={false} />
                  <XAxis type="number" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="feature" stroke="#fff" fontSize={12} tickLine={false} axisLine={false} width={90} />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#333', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--color-primary)' }}
                    formatter={(value: number) => value.toFixed(4)}
                  />
                  <Bar 
                    dataKey="importance" 
                    fill="var(--color-primary)" 
                    radius={[0, 4, 4, 0]}
                    barSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="w-full h-[400px] flex items-center justify-center border border-dashed border-white/10 rounded-xl">
              <p className="text-muted-foreground">Feature importance not available for this model type.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
