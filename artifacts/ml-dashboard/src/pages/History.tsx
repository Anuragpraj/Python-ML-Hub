import { motion } from "framer-motion";
import { History as HistoryIcon, Clock, Database, BrainCircuit } from "lucide-react";
import { useGetPredictionHistory } from "@workspace/api-client-react";
import { LoadingState } from "@/components/ui/LoadingState";
import { format } from "date-fns";

export default function History() {
  const { data: history, isLoading } = useGetPredictionHistory();

  if (isLoading) return <LoadingState message="Fetching prediction logs..." />;

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
            <HistoryIcon className="w-5 h-5 text-accent" />
          </div>
          Prediction History
        </h1>
        <p className="text-muted-foreground mt-2">Audit log of all inferences run across your models.</p>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase tracking-wider bg-white/5 border-b border-white/10">
              <tr>
                <th className="px-6 py-5 font-semibold">Timestamp</th>
                <th className="px-6 py-5 font-semibold">Model Used</th>
                <th className="px-6 py-5 font-semibold w-1/2">Input Features</th>
                <th className="px-6 py-5 font-semibold text-right">Prediction Output</th>
              </tr>
            </thead>
            <motion.tbody variants={container} initial="hidden" animate="show" className="divide-y divide-white/5">
              {history?.map((record) => (
                <motion.tr variants={item} key={record.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-white">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      {format(new Date(record.createdAt), "MMM d, yyyy HH:mm:ss")}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <BrainCircuit className="w-4 h-4 text-primary" />
                      <span className="font-semibold text-white">{record.modelName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(record.features || {}).slice(0, 4).map(([k, v]) => (
                        <div key={k} className="text-[10px] bg-black/40 border border-white/10 rounded px-2 py-1 font-mono text-muted-foreground">
                          <span className="text-white/70">{k}:</span> {String(v)}
                        </div>
                      ))}
                      {Object.keys(record.features || {}).length > 4 && (
                        <div className="text-[10px] bg-white/5 rounded px-2 py-1 text-muted-foreground">
                          +{Object.keys(record.features || {}).length - 4} more
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex flex-col items-end">
                      <span className="text-lg font-bold text-accent">
                        {record.predictionLabel || (typeof record.prediction === 'number' ? record.prediction.toFixed(4) : record.prediction)}
                      </span>
                      {record.confidence && (
                        <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
                          Conf: {(record.confidence * 100).toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
              {(!history || history.length === 0) && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                    No prediction history available.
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
