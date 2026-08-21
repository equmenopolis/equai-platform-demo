"use client";

import { motion } from "framer-motion";
import { Wrench } from "lucide-react";
import { memo, useEffect, useRef } from "react";

type Props = {
  message: string;
};

const Maintenance = ({ message }: Props) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  return (
    <motion.div
      ref={panelRef}
      tabIndex={-1}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      role="status"
      aria-live="polite"
      aria-label="Platform under maintenance"
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-muted/40 p-8 outline-none"
    >
      <Wrench className="h-8 w-8 text-muted-foreground" />
      <p className="text-lg font-medium">EQU AI Platform is under maintenance</p>
      <p className="max-w-prose text-center text-sm text-muted-foreground">
        {message}
      </p>
      <p aria-hidden className="font-mono text-xs text-muted-foreground">
        HTTP 503 · {'{ "status": "SERVICE_UNAVAILABLE" }'}
      </p>
    </motion.div>
  );
};

export default memo(Maintenance);
