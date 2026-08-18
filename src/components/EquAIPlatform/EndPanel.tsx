// Terminal state shown once the iframe reports the conversation is over.
// This harness doesn't fetch or render assessment results — see README
// "Architecture" — so the panel only conveys *how* the session ended.
import { motion } from "framer-motion";
import { memo } from "react";

export type EndReason = "completed" | "ended-early";

const COPY: Record<EndReason, { heading: string; body: string }> = {
  completed: {
    heading: "Conversation complete",
    body: "The session finished normally. Start a new one to run another.",
  },
  "ended-early": {
    heading: "Conversation ended early",
    body: "The session was stopped before it completed. Start a new session to try again.",
  },
};

type Props = {
  endReason: EndReason;
};

const EndPanel = ({ endReason }: Props) => {
  const { heading, body } = COPY[endReason];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-muted/30 p-6 text-center"
      aria-live="polite"
    >
      <h2 className="text-lg font-semibold">{heading}</h2>
      <p className="max-w-prose text-sm text-muted-foreground">{body}</p>
    </motion.div>
  );
};

export default memo(EndPanel);
