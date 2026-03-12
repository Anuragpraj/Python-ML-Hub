import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Database, BrainCircuit, Activity, Clock, History } from "lucide-react";
import { 
  useListDatasets, 
  useListModels, 
  useGetPredictionHistory 
} from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";
import { LoadingState } from "@/components/ui/LoadingState";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { data: datasets, isLoading: loadingDatasets } = useListDatasets();
  const { data: models, isLoading: loadingModels } = useListModels();
  const { data: history, isLoading: loadingHistory } = useGetPredictionHistory();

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
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight mb-2 text-white">
          Welcome back to <span className="text-gradient">Nexus</span>
        </h1>
        <p className="text-muted-foreground">Here's what's happening with your machine learning models today.</p>
      </div>

      {/* Hero Banner */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-2xl border border-white/10 bg-card p-8 md:p-12 shadow-2xl"
      >
        <div className="absolute right-0 top-0 w-1/2 h-full bg-gradient-to-l from-primary/20 to-transparent pointer-events-none" />
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-abstract.png`} 
          alt="Abstract ML visualization" 
          className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-screen pointer-events-none"
        />
        
        <div className="relative z-10 max-w-2xl">
          <Badge variant="outline" className="mb-4 border-primary/50 text-primary bg-primary/10 backdrop-blur-md">
            New Feature
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 leading-tight">
            Train powerful predictive models in seconds.
          </h2>
          <p className="text-lg text-white/70 mb-8 max-w-xl">
            Our optimized engine allows you to iterate faster on regression and classification tasks using state-of-the-art algorithms.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/models/new" className="inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-primary to-accent text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 hover:-translate-y-0.5 transition-all duration-200">
              Train New Model
            </Link>
            <Link href="/datasets" className="inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all duration-200">
              Explore Datasets
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Metrics */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {[
          { label: "Available Datasets", value: datasets?.length || 0, icon: Database, color: "text-blue-400", bg: "bg-blue-400/10" },
          { label: "Trained Models", value: models?.length || 0, icon: BrainCircuit, color: "text-primary", bg: "bg-primary/10" },
          { label: "Predictions Made", value: history?.length || 0, icon: Activity, color: "text-accent", bg: "bg-accent/10" },
        ].map((stat, i) => (
          <motion.div key={i} variants={item} className="glass-panel p-6 rounded-2xl hover-glow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">{stat.label}</p>
                <h3 className="text-4xl font-bold text-white tracking-tight">{stat.value}</h3>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-primary" />
              Recent Models
            </h3>
            <Link href="/models" className="text-sm font-medium text-primary hover:text-primary/80 flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="space-y-3">
            {models?.slice(0, 4).map((model) => (
              <Link key={model.id} href={`/models/${model.id}`} className="block">
                <div className="glass-panel p-4 rounded-xl flex items-center justify-between hover:bg-white/5 transition-colors">
                  <div>
                    <h4 className="font-semibold text-white">{model.name}</h4>
                    <p className="text-xs text-muted-foreground mt-1">{model.algorithmType.replace('_', ' ').toUpperCase()}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className={
                      model.status === 'ready' ? 'border-primary text-primary bg-primary/10' :
                      model.status === 'failed' ? 'border-destructive text-destructive bg-destructive/10' :
                      'border-yellow-500 text-yellow-500 bg-yellow-500/10'
                    }>
                      {model.status}
                    </Badge>
                  </div>
                </div>
              </Link>
            ))}
            {(!models || models.length === 0) && (
              <div className="p-8 text-center border border-dashed border-white/10 rounded-xl bg-white/5">
                <p className="text-muted-foreground text-sm">No models trained yet.</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <History className="w-5 h-5 text-accent" />
              Latest Predictions
            </h3>
            <Link href="/history" className="text-sm font-medium text-accent hover:text-accent/80 flex items-center gap-1">
              View History <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-3">
            {history?.slice(0, 4).map((pred) => (
              <div key={pred.id} className="glass-panel p-4 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-white">{pred.modelName}</h4>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(pred.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 truncate max-w-[200px]">
                    {Object.entries(pred.features || {}).map(([k, v]) => `${k}: ${v}`).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-lg font-bold text-white">
                    {pred.predictionLabel || (typeof pred.prediction === 'number' ? pred.prediction.toFixed(4) : pred.prediction)}
                  </span>
                  {pred.confidence && (
                    <span className="text-xs text-primary">
                      {(pred.confidence * 100).toFixed(1)}% conf
                    </span>
                  )}
                </div>
              </div>
            ))}
            {(!history || history.length === 0) && (
              <div className="p-8 text-center border border-dashed border-white/10 rounded-xl bg-white/5">
                <p className="text-muted-foreground text-sm">No predictions made yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

