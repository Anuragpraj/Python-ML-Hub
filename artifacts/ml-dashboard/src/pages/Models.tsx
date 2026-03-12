import { Link } from "wouter";
import { motion } from "framer-motion";
import { BrainCircuit, Trash2, Plus, BarChart2 } from "lucide-react";
import { useListModels, useDeleteModel, getListModelsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { LoadingState } from "@/components/ui/LoadingState";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function Models() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: models, isLoading } = useListModels();
  
  const deleteMutation = useDeleteModel({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListModelsQueryKey() });
        toast({ title: "Model deleted", description: "The model was successfully removed." });
      },
      onError: (err: any) => {
        toast({ title: "Failed to delete", description: err.message, variant: "destructive" });
      }
    }
  });

  if (isLoading) return <LoadingState message="Loading trained models..." />;

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const item = {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0 }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <BrainCircuit className="w-5 h-5 text-primary" />
            </div>
            Model Registry
          </h1>
          <p className="text-muted-foreground mt-2">Manage and monitor all trained machine learning models.</p>
        </div>
        <Link 
          href="/models/new" 
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(var(--color-primary),0.3)] hover:shadow-[0_0_30px_rgba(var(--color-primary),0.5)]"
        >
          <Plus className="w-5 h-5" /> Train New Model
        </Link>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase tracking-wider bg-white/5 border-b border-white/10">
              <tr>
                <th className="px-6 py-5 font-semibold">Model Name</th>
                <th className="px-6 py-5 font-semibold">Algorithm</th>
                <th className="px-6 py-5 font-semibold">Dataset & Task</th>
                <th className="px-6 py-5 font-semibold text-center">Performance</th>
                <th className="px-6 py-5 font-semibold">Status</th>
                <th className="px-6 py-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={container} initial="hidden" animate="show" className="divide-y divide-white/5">
              {models?.map((model) => (
                <motion.tr variants={item} key={model.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-4">
                    <Link href={`/models/${model.id}`} className="font-bold text-white hover:text-primary transition-colors flex items-center gap-2">
                      {model.name}
                    </Link>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(model.createdAt), { addSuffix: true })}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs bg-white/5 px-2 py-1 rounded border border-white/10">
                      {model.algorithmType}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-white/90">{model.datasetName}</div>
                    <div className="text-xs text-muted-foreground mt-1">{model.taskType}</div>
                  </td>
                  <td className="px-6 py-4 text-center font-mono">
                    {model.taskType === 'classification' ? (
                      <span className="text-primary font-bold">{model.accuracy ? (model.accuracy * 100).toFixed(1) + '%' : '-'}</span>
                    ) : (
                      <div className="flex flex-col text-xs text-accent font-bold">
                        <span>R²: {model.r2Score?.toFixed(3) || '-'}</span>
                        <span className="text-muted-foreground">RMSE: {model.rmse?.toFixed(3) || '-'}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold capitalize border",
                      model.status === 'ready' ? 'border-primary/50 text-primary bg-primary/10' :
                      model.status === 'failed' ? 'border-destructive/50 text-destructive bg-destructive/10' :
                      'border-yellow-500/50 text-yellow-500 bg-yellow-500/10'
                    )}>
                      {model.status === 'training' && <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2 animate-pulse" />}
                      {model.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`/models/${model.id}`} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-white transition-colors" title="View Details">
                        <BarChart2 className="w-4 h-4" />
                      </Link>
                      <button 
                        onClick={() => {
                          if (confirm("Are you sure you want to delete this model?")) {
                            deleteMutation.mutate({ id: model.id });
                          }
                        }}
                        disabled={deleteMutation.isPending}
                        className="p-2 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-lg transition-colors" 
                        title="Delete Model"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
              {(!models || models.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                    No models found. Create one to get started.
                  </td>
                </tr>
              )}
            </motion.tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
