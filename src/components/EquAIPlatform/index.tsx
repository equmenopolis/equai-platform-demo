import { AnimatePresence, motion } from "framer-motion";
import { Loader2, RefreshCw } from "lucide-react";
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLoading } from "@/hooks/useLoading";
import useSession from "@/hooks/useSession";
import {
  generateUserId,
  readRunParams,
  USER_ID_PATTERN,
} from "@/lib/runParams";
import EndPanel, { type EndReason } from "./EndPanel";
import IntellaFrame from "./IntellaFrame";

// Read once at module scope: the URL is the run's configuration and never
// changes mid-session (no router here).
const RUN = readRunParams();

export const EquAIPlatform = () => {
  const [userId, setUserId] = useState(RUN.userId);
  const [scenarioId, setScenarioId] = useState(RUN.scenarioId);
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const [src, setSrc] = useState<string | null>(null);

  const { create: createSession } = useSession();
  const { isLoading: isSessionLoading, withLoading: withSessionLoading } =
    useLoading();

  const trimmedUserId = userId.trim();
  const trimmedScenarioId = scenarioId.trim();
  const userIdError =
    trimmedUserId && !USER_ID_PATTERN.test(trimmedUserId)
      ? "Only letters, digits, . _ - and at most 100 characters."
      : null;

  const onClickStartConversation = useCallback(() => {
    // Blank userId falls back to a fresh generated one, and the field is
    // updated so the engineer can see and copy what actually ran.
    const resolvedUserId = trimmedUserId || generateUserId();
    if (resolvedUserId !== userId) setUserId(resolvedUserId);

    if (!USER_ID_PATTERN.test(resolvedUserId)) {
      toast.error(`userId must match ${USER_ID_PATTERN}`);
      return;
    }
    if (!trimmedScenarioId) {
      toast.error("Scenario id is required");
      return;
    }

    setEndReason(null);
    withSessionLoading(
      async () => {
        const response = await createSession({
          scenarioId: trimmedScenarioId,
          userId: resolvedUserId,
        });
        setSrc(response.conversation_url);
      },
      (error) => {
        toast.error(error instanceof Error ? error.message : String(error));
      },
    );
  }, [
    userId,
    trimmedUserId,
    trimmedScenarioId,
    withSessionLoading,
    createSession,
  ]);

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

  const busy = isSessionLoading || !!src;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex flex-col gap-0.5">
        <h2 className="text-2xl font-semibold">Start a session</h2>
        <p className="text-sm text-muted-foreground">
          Both fields are also settable from the URL —{" "}
          <code className="font-mono text-xs">?userId=…&amp;scenario=…</code>.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="userId" className="text-sm font-medium">
            Session user id
          </label>
          <Button
            variant="ghost"
            size="xs"
            disabled={busy}
            onClick={() => setUserId(generateUserId())}
          >
            <RefreshCw />
            Generate
          </Button>
        </div>
        <Input
          id="userId"
          value={userId}
          disabled={busy}
          spellCheck={false}
          autoComplete="off"
          placeholder="vm03-conv07"
          aria-invalid={!!userIdError}
          aria-describedby={userIdError ? "userId-error" : undefined}
          className="font-mono"
          onChange={(event) => setUserId(event.target.value)}
        />
        <p
          id="userId-error"
          className={`text-xs ${
            userIdError ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {userIdError ??
            "Give every concurrent conversation a distinct id. Leave blank to generate one."}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="scenarioId" className="text-sm font-medium">
          Scenario id
        </label>
        <Input
          id="scenarioId"
          value={scenarioId}
          disabled={busy}
          spellCheck={false}
          autoComplete="off"
          placeholder="develop/speaking-test-1"
          className="font-mono"
          onChange={(event) => setScenarioId(event.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Sent verbatim as <code className="font-mono">scenario_id</code>. Must
          exist in the environment this build points at.
        </p>
      </div>

      <Button
        disabled={busy || !!userIdError || !trimmedScenarioId}
        onClick={onClickStartConversation}
      >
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
