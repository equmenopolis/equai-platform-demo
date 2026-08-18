import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useLoading } from "@/hooks/useLoading";
import useSession from "@/hooks/useSession";
import { readRunParams } from "@/lib/runParams";
import { findScenario, type DemoScenario } from "@/lib/scenarios";
import EndPanel, { type EndReason } from "./EndPanel";
import IntellaFrame from "./IntellaFrame";
import Scenario from "./Scenario";

type Props = {
  scenarios: readonly DemoScenario[];
};

// Read once at module scope: the URL is the run's configuration and never
// changes mid-session (no router here).
const RUN = readRunParams();

export const EquAIPlatform = ({ scenarios }: Props) => {
  const [chosenScenario, setChosenScenario] = useState<DemoScenario>(
    () => findScenario(scenarios, RUN.scenarioId) ?? scenarios[0],
  );
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const [src, setSrc] = useState<string | null>(null);

  const { create: createSession } = useSession();
  const { isLoading: isSessionLoading, withLoading: withSessionLoading } =
    useLoading();

  const onClickStartConversation = useCallback(() => {
    setEndReason(null);
    withSessionLoading(
      async () => {
        const response = await createSession({
          scenarioId: chosenScenario.id,
          userId: RUN.userId,
        });
        setSrc(response.conversation_url);
      },
      (error) => {
        toast.error(error instanceof Error ? error.message : String(error));
      },
    );
  }, [chosenScenario, withSessionLoading, createSession]);

  // ?autostart=1 — a fleet of VMs can't click a button. Fires once on mount.
  const autostarted = useRef(false);
  useEffect(() => {
    if (!RUN.autostart || autostarted.current) return;
    autostarted.current = true;
    onClickStartConversation();
  }, [onClickStartConversation]);

  // The iframe's postMessage events are the only session signal this harness
  // has — there is no webhook receiver. Every terminal event closes the frame.
  const endWith = useCallback((reason: EndReason) => {
    startTransition(() => {
      setSrc(null);
      setEndReason(reason);
    });
  }, []);

  const onConversationEnded = useCallback(
    () => endWith("completed"),
    [endWith],
  );
  const onConversationEndedEarly = useCallback(
    () => endWith("ended-early"),
    [endWith],
  );

  const onChangeScenario = useCallback((scenario: DemoScenario) => {
    setChosenScenario(scenario);
  }, []);

  const busy = isSessionLoading || !!src;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      <Scenario
        scenarios={scenarios}
        chosenScenario={chosenScenario}
        onChangeScenario={onChangeScenario}
        disabled={busy}
      />

      <p className="text-xs text-muted-foreground">
        Session user:{" "}
        <span className="font-mono">{RUN.userId}</span>
      </p>

      <Button disabled={busy} onClick={onClickStartConversation}>
        {isSessionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Start Conversation
      </Button>

      <AnimatePresence>
        {src && (
          <IntellaFrame
            src={src}
            onEnded={onConversationEnded}
            onError={onConversationEndedEarly}
            // SESSION_REPORTED is terminal: the learner finished the in-call
            // problem report, which cancelled the dialog.
            onReported={onConversationEndedEarly}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!src && endReason && <EndPanel endReason={endReason} />}
      </AnimatePresence>
    </motion.div>
  );
};

export default EquAIPlatform;
