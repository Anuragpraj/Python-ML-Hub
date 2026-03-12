import { Link } from "wouter";
import { motion } from "framer-motion";
import { Database, TableProperties, ArrowRight, LayoutGrid } from "lucide-react";
import { useListDatasets } from "@workspace/api-client-react";
import { LoadingState } from "@/components/ui/LoadingState";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export default function Datasets() {
  const { data: datasets, isLoading } = useListDatasets();

  if (isLoading) return <LoadingState message="Loading datasets catalog..." />;

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Database className="w-5 h-5 text-blue-400" />
            </div>
            Data Catalog
          </h1>
          <p className="text-muted-foreground mt-2">Explore available datasets for training and analysis.</p>
        </div>
      </div>

      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {datasets?.map((dataset) => (
          <motion.div key={dataset.id} variants={item}>
            <Link href={`/datasets/${dataset.id}`} className="block h-full">
              <div className="h-full glass-panel rounded-2xl p-6 hover-glow group relative overflow-hidden flex flex-col">
                <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-30 transition-opacity">
                  <Database className="w-24 h-24" />
                </div>
                
                <div className="relative z-10 flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border",
                      dataset.taskType === 'classification' 
                        ? "bg-accent/10 text-accent border-accent/20"
                        : "bg-primary/10 text-primary border-primary/20"
                    )}>
                      {dataset.taskType}
                    </span>
                  </div>
                  
                  <h3 className="text-xl font-bold text-white mb-2 group-hover:text-primary transition-colors">
                    {dataset.name}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-6">
                    {dataset.description}
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                        <TableProperties className="w-3 h-3" /> Rows
                      </p>
                      <p className="font-mono text-lg font-bold text-white">{dataset.rowCount.toLocaleString()}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                        <LayoutGrid className="w-3 h-3" /> Features
                      </p>
                      <p className="font-mono text-lg font-bold text-white">{dataset.featureCount}</p>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    Added {formatDistanceToNow(new Date(dataset.createdAt), { addSuffix: true })}
                  </span>
                  <span className="text-primary text-sm font-medium flex items-center gap-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                    Explore <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
