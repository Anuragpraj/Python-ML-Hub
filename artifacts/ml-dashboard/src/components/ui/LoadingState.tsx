import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export function LoadingState({ message = "Loading data..." }: { message?: string }) {
  return (
    <div className="w-full h-[400px] flex flex-col items-center justify-center text-muted-foreground">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      >
        <Loader2 className="w-8 h-8 text-primary mb-4" />
      </motion.div>
      <p className="text-sm font-medium animate-pulse">{message}</p>
    </div>
  );
}
