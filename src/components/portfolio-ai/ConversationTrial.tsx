"use client";

import { useEffect, useId, useRef, useState } from "react";
import { maxQuestionLength, questionIssue, type ChatTransport } from "@/contracts/bff/portfolio-ai-chat";
import { integrationErrorMessage } from "@/lib/integration-messages";
import { publicChatTransport } from "@/lib/public-chat-transport";
import messages from "@/utils/pt-BR.json";
import { AssistantBubble } from "./AssistantBubble";
import { AssistantIcon } from "./AssistantIcon";
import { AssistantProcessing } from "./AssistantProcessing";
import { CareerMotion } from "./CareerMotion";
import { CopyResponseButton } from "./CopyResponseButton";
import { MessageComposer } from "./MessageComposer";
import { UserMessage } from "./UserMessage";

type Turn = { id: string; question: string; reply?: string; correlationId?: string };
type Feedback = { text: string; invalid?: boolean; correlationId?: string };

export function ConversationTrial({ transport = publicChatTransport, connected = false }: { transport?: ChatTransport; connected?: boolean }) {
  const id = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const focusAfterReset = useRef(false);
  const allowNewVisitor = useRef(false);
  const conversation = useRef<string | undefined>(undefined);
  const active = useRef<AbortController | null>(null);
  const retired = useRef<Promise<void> | undefined>(undefined);
  const sequence = useRef(0);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [feedback, setFeedback] = useState<Feedback>();
  const [pending, setPending] = useState(false);
  const [mustReset, setMustReset] = useState(false);

  function closeConversation() {
    const current = conversation.current;
    conversation.current = undefined;
    if (current) retired.current = transport.close(current).catch(() => {});
  }

  useEffect(() => {
    function release() {
      active.current?.abort();
      active.current = null;
      allowNewVisitor.current = false;
      const current = conversation.current;
      conversation.current = undefined;
      if (current) retired.current = transport.close(current).catch(() => {});
    }
    function onHide() {
      release();
      setTurns([]);
      setDraft("");
      setPending(false);
      setMustReset(false);
      setFeedback(undefined);
    }
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      release();
    };
  }, [transport]);

  useEffect(() => {
    if (focusAfterReset.current && !pending && !mustReset) {
      focusAfterReset.current = false;
      input.current?.focus();
    }
  }, [pending, mustReset, turns]);

  function reset() {
    focusAfterReset.current = true;
    allowNewVisitor.current = connected;
    active.current?.abort();
    active.current = null;
    closeConversation();
    setDraft("");
    setTurns([]);
    setMustReset(false);
    setPending(false);
    setFeedback({ text: messages.AI_NEW_CONVERSATION_SUCCESS_TITLE });
  }

  function stop() {
    active.current?.abort();
    active.current = null;
    closeConversation();
    setPending(false);
    setMustReset(true);
    setFeedback({ text: messages.AI_TRIAL_STOPPED });
    resetButton.current?.focus();
  }

  async function send(question: string) {
    if (active.current || mustReset) return;
    const issue = questionIssue(question);
    if (issue) {
      const text = issue === "empty" ? messages.AI_INPUT_EMPTY_MESSAGE : issue === "too-long" ?
        messages.AI_TRIAL_LIMIT.replace("{max}", String(maxQuestionLength)) : integrationErrorMessage("REQUEST_INVALID");
      setFeedback({ text, invalid: true });
      input.current?.focus();
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setFeedback(undefined);
    const turnId = `${id}-turn-${++sequence.current}`;

    try {
      if (!conversation.current) {
        await retired.current;
        if (controller.signal.aborted) return;
        const mayReplace = allowNewVisitor.current;
        allowNewVisitor.current = false;
        let opened = await transport.open(controller.signal);
        // An explicitly reset visitor may open a fresh session after the BFF clears an expired cookie.
        if (!controller.signal.aborted && mayReplace && "code" in opened &&
            opened.code === "CONVERSATION_UNAVAILABLE" && opened.outcome === "not-started") {
          opened = await transport.open(controller.signal);
        }
        if (controller.signal.aborted) {
          if ("conversationId" in opened) retired.current = transport.close(opened.conversationId).catch(() => {});
          return;
        }
        if ("code" in opened) {
          setFeedback({ text: integrationErrorMessage(opened.code), correlationId: opened.correlationId });
          return;
        }
        conversation.current = opened.conversationId;
      }
      setTurns(previous => [...previous, { id: turnId, question }]);
      setDraft("");
      const reply = await transport.send(conversation.current, question, controller.signal);
      if (controller.signal.aborted) return;
      if ("code" in reply) {
        if (reply.outcome === "unknown" || reply.code === "CONVERSATION_UNAVAILABLE") {
          closeConversation();
          setMustReset(true);
        }
        setFeedback({ text: integrationErrorMessage(reply.code), correlationId: reply.correlationId });
      } else {
        setTurns(previous => previous.map(turn => turn.id === turnId ?
          { ...turn, reply: reply.text, correlationId: reply.correlationId } : turn));
        setFeedback({ text: messages.AI_RESPONSE_SUCCESS_TITLE });
      }
    } catch {
      if (!controller.signal.aborted) {
        if (conversation.current) {
          closeConversation();
          setMustReset(true);
        }
        setFeedback({ text: integrationErrorMessage("UPSTREAM_UNAVAILABLE") });
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        focusAfterReset.current = true;
        setPending(false);
      }
    }
  }

  return <div data-chat-shell className="ds-chat-shell flex min-w-0 flex-col gap-ds-xl rounded-overlay border-border p-ds-lg shadow-raised [border-width:var(--ds-border-width)] sm:p-ds-xl">
    <header data-intro-block className="flex flex-wrap items-center justify-between gap-ds-sm border-border pb-ds-lg [border-block-end-width:var(--ds-border-width)]">
      <h2 id={`${id}-title`} className="rounded-pill bg-background px-ds-md py-ds-sm font-mono text-metadata text-muted-foreground">{messages.AI_TRIAL_TITLE}</h2>
      <button ref={resetButton} type="button" onClick={reset} className="ds-press ms-auto inline-flex min-h-(--ds-target-min) items-center gap-ds-sm rounded-card px-ds-md text-caption text-primary hover:bg-muted">
        <AssistantIcon name="reset" />{messages.AI_NEW_CONVERSATION}
      </button>
    </header>

    {turns.length > 0 && <section aria-labelledby={`${id}-title`}>
      <CareerMotion kind="conversation" className="min-w-0">
        <ol role="list" className="flex list-none flex-col gap-ds-xl">
          {turns.map(turn => <li key={turn.id} className="space-y-ds-lg">
            <UserMessage message={{ id: turn.id, author: messages.AI_TRIAL_VISITOR, text: turn.question }} />
            {turn.reply !== undefined && <AssistantBubble aria-label={messages.AI_NAME}>
              <div className="flex items-center justify-between gap-ds-md">
                <h3 className="text-body font-medium text-primary">{messages.AI_NAME}</h3>
                <CopyResponseButton text={turn.reply} />
              </div>
              <p className="whitespace-pre-wrap break-words text-body">{turn.reply}</p>
              <p className="break-all text-caption text-muted-foreground">{messages.AI_TRIAL_CORRELATION} · <code>{turn.correlationId}</code></p>
            </AssistantBubble>}
          </li>)}
        </ol>
      </CareerMotion>
    </section>}
    {pending && <div className="space-y-ds-sm">
      <AssistantProcessing />
      <button type="button" onClick={stop} className="ds-press min-h-(--ds-target-min) rounded-card px-ds-md text-caption text-primary hover:bg-muted">{messages.AI_TRIAL_STOP}</button>
    </div>}
    {mustReset && <p className="text-caption text-muted-foreground">{messages.AI_TRIAL_FRESH_REQUIRED}</p>}
    {feedback?.correlationId && <p className="break-all text-caption text-muted-foreground">{messages.AI_TRIAL_CORRELATION} · <code>{feedback.correlationId}</code></p>}
    <MessageComposer value={draft} description={connected ? messages.AI_PUBLIC_TEST_DESCRIPTION : messages.AI_TRIAL_DESCRIPTION} inputRef={input}
      disabled={pending || mustReset} invalid={feedback?.invalid} feedback={feedback?.text}
      onValueChange={value => { setDraft(value); setFeedback(undefined); }} onSend={send} />
  </div>;
}
