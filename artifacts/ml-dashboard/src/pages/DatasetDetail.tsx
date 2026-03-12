import { useState } from "react";
import { useParams, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Database, Table as TableIcon, BarChart3, Grid3X3, ArrowLeft, Target 
} from "lucide-react";
import { 
  useGetDataset, 
  useGetDatasetStats, 
  useGetDatasetCorrelations 
} from "@workspace/api-client-react";
import { LoadingState } from "@/components/ui/LoadingState";
import { cn } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

export default function DatasetDetail() {
  const { id } = useParams();
  const datasetId = parseInt(id || "0", 10);
  
  const [activeTab, setActiveTab] = useState<"data" | "stats" | "correlations">("data");

  const { data: dataset, isLoading: loadingInfo } = useGetDataset(datasetId);
  const { data: stats, isLoading: loadingStats } = useGetDatasetStats(datasetId);
  const { data: correlations, isLoading: loadingCorr } = useGetDatasetCorrelations(datasetId);

  if (loadingInfo) return <LoadingState message="Analyzing dataset structure..." />;
  if (!dataset) return <div className="text-center p-12 text-white">Dataset not found</div>;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <Link href="/datasets" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-white mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Datasets
        </Link>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                {dataset.name}
              </h1>
              <span className={cn(
                "px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider",
                dataset.taskType === 'classification' ? "bg-accent/20 text-accent" : "bg-primary/20 text-primary"
              )}>
                {dataset.taskType}
              </span>
            </div>
            <p className="text-lg text-muted-foreground max-w-3xl">{dataset.description}</p>
          </div>
          
          <div className="flex gap-4 p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="text-center px-4 border-r border-white/10">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Target</p>
              <p className="font-mono font-bold text-white flex items-center justify-center gap-1">
                <Target className="w-3 h-3 text-primary" /> {dataset.targetColumn}
              </p>
            </div>
            <div className="text-center px-4 border-r border-white/10">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Rows</p>
              <p className="font-mono font-bold text-white">{dataset.rowCount.toLocaleString()}</p>
            </div>
            <div className="text-center px-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Features</p>
              <p className="font-mono font-bold text-white">{dataset.featureCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 p-1 bg-white/5 rounded-xl border border-white/10 w-fit">
        {[
          { id: "data", label: "Sample Data", icon: TableIcon },
          { id: "stats", label: "Distributions", icon: BarChart3 },
          { id: "correlations", label: "Correlations", icon: Grid3X3 },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all",
              activeTab === tab.id 
                ? "bg-white text-black shadow-md" 
                : "text-muted-foreground hover:text-white hover:bg-white/5"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden min-h-[500px]">
        <AnimatePresence mode="wait">
          {activeTab === "data" && (
            <motion.div 
              key="data"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="p-0 overflow-x-auto"
            >
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground bg-white/5 border-b border-white/10">
                  <tr>
                    {dataset.features.map(f => (
                      <th key={f.name} className="px-6 py-4 font-semibold whitespace-nowrap">
                        {f.name}
                        {f.name === dataset.targetColumn && (
                          <span className="ml-2 text-primary text-[10px] uppercase border border-primary/30 px-1.5 py-0.5 rounded-full bg-primary/10">Target</span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dataset.sampleData.map((row, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                      {dataset.features.map(f => (
                        <td key={f.name} className="px-6 py-4 font-mono text-white/90">
                          {String(row[f.name] ?? "N/A")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}

          {activeTab === "stats" && (
            <motion.div 
              key="stats"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="p-8"
            >
              {loadingStats ? <LoadingState message="Calculating statistics..." /> : (
                <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6">
                  {stats?.features.map((fStat, i) => (
                    <div key={fStat.name} className="bg-background rounded-xl p-5 border border-white/5">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="font-bold text-white">{fStat.name}</h4>
                        {fStat.name === dataset.targetColumn && (
                          <span className="text-xs font-bold text-primary">TARGET</span>
                        )}
                      </div>
                      
                      <div className="h-[180px] w-full mb-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={fStat.distribution}>
                            <XAxis dataKey="label" stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                            <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false} width={30} />
                            <RechartsTooltip 
                              contentStyle={{ backgroundColor: '#18181b', borderColor: '#333' }}
                              itemStyle={{ color: '#06b6d4' }}
                            />
                            <Bar 
                              dataKey="count" 
                              fill={fStat.name === dataset.targetColumn ? "var(--color-primary)" : "var(--color-accent)"} 
                              radius={[4, 4, 0, 0]} 
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-white/5 p-2 rounded">
                          <span className="block text-muted-foreground mb-1">Mean</span>
                          <span className="font-mono text-white">{fStat.mean?.toFixed(2) || '-'}</span>
                        </div>
                        <div className="bg-white/5 p-2 rounded">
                          <span className="block text-muted-foreground mb-1">Min</span>
                          <span className="font-mono text-white">{fStat.min?.toFixed(2) || '-'}</span>
                        </div>
                        <div className="bg-white/5 p-2 rounded">
                          <span className="block text-muted-foreground mb-1">Max</span>
                          <span className="font-mono text-white">{fStat.max?.toFixed(2) || '-'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "correlations" && (
            <motion.div 
              key="correlations"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="p-8 flex flex-col items-center justify-center min-h-[500px]"
            >
              {loadingCorr ? <LoadingState message="Computing correlation matrix..." /> : (
                <div className="max-w-full overflow-auto p-4">
                  <div className="inline-flex flex-col border border-white/10 rounded-xl overflow-hidden bg-background">
                    {/* Header Row */}
                    <div className="flex">
                      <div className="w-32 h-10 border-r border-b border-white/10 bg-white/5"></div>
                      {correlations?.features.map(f => (
                        <div key={f} className="w-16 h-10 border-b border-white/10 bg-white/5 flex items-center justify-center text-[10px] font-semibold text-muted-foreground overflow-hidden px-1 whitespace-nowrap text-ellipsis" title={f}>
                          {f.substring(0,6)}
                        </div>
                      ))}
                    </div>
                    {/* Matrix Rows */}
                    {correlations?.matrix.map((row, i) => (
                      <div key={i} className="flex">
                        <div className="w-32 h-16 border-r border-white/10 bg-white/5 flex items-center px-3 text-[11px] font-semibold text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis" title={correlations.features[i]}>
                          {correlations.features[i]}
                        </div>
                        {row.map((val, j) => {
                          // Map -1 to 1 into a Teal to Pink color scale
                          // -1: Purple (270 100% 65%)
                          // 0: Dark (240 10% 12%)
                          // 1: Teal (175 100% 45%)
                          let bg = "hsl(240 10% 12%)";
                          if (val > 0) {
                            bg = `hsla(175, 100%, 45%, ${val})`;
                          } else if (val < 0) {
                            bg = `hsla(270, 100%, 65%, ${-val})`;
                          }
                          
                          return (
                            <div 
                              key={j} 
                              className="w-16 h-16 border-r border-b border-white/5 flex items-center justify-center text-xs font-mono transition-transform hover:scale-110 hover:z-10 relative cursor-pointer shadow-xl"
                              style={{ backgroundColor: bg }}
                              title={`${correlations.features[i]} vs ${correlations.features[j]}: ${val.toFixed(2)}`}
                            >
                              <span className={Math.abs(val) > 0.5 ? "text-white font-bold" : "text-white/60"}>
                                {val.toFixed(2)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  
                  {/* Legend */}
                  <div className="flex items-center justify-center gap-4 mt-8 text-xs font-medium text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-accent"></div> Negative (-1.0)
                    </span>
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-secondary"></div> Zero (0.0)
                    </span>
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-primary"></div> Positive (1.0)
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
