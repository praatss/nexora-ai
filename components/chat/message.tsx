"use client";

import { code } from "@streamdown/code";
import { math } from "@streamdown/math";
import type { UIMessage } from "ai";
import { Check, Copy, Pencil, RefreshCw } from "lucide-react";
import { memo, useState } from "react";
import { Streamdown } from "streamdown";
import { LogoTile } from "@/components/brand/logo";
import { messageText } from "@/lib/storage/conversations";
import { cn, copyToClipboard } from "@/lib/utils";

const plugins = { code, math };

interface MessageProps {
  message: UIMessage;
  isStreaming: boolean;
  isLastAssistant: boolean;
  canAct: boolean;
  onRegenerate: () => void;
  onEdit: (messageId: string, text: string) => void;
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:p-1.5"
    >
      {children}
    </button>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <IconButton
      label={copied ? "Copied" : "Copy"}
      onClick={async () => {
        if (await copyToClipboard(text)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }
      }}
    >
      {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
    </IconButton>
  );
}

function UserMessage({ message, canAct, onEdit }: Pick<MessageProps, "message" | "canAct" | "onEdit">) {
  const text = messageText(message);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);

  if (editing) {
    return (
      <form
        className="ml-auto w-full max-w-[85%] rounded-2xl border border-border bg-surface p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          setEditing(false);
          onEdit(message.id, draft.trim());
        }}
      >
        <label className="sr-only" htmlFor={`edit-${message.id}`}>
          Edit message
        </label>
        <textarea
          id={`edit-${message.id}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={Math.min(8, Math.max(2, draft.split("\n").length))}
          className="w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none focus-visible:outline-none"
          autoFocus
        />
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(text);
              setEditing(false);
            }}
            className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button type="submit" className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90">
            Save &amp; resend
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="group flex flex-col items-end gap-1" data-testid="user-message">
      <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md border border-border/60 bg-surface-raised px-4 py-2.5 text-[15px] leading-relaxed [overflow-wrap:anywhere]">
        {text}
      </div>
      <div className="flex opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
        <CopyButton text={text} />
        {canAct && (
          <IconButton
            label="Edit and resend"
            onClick={() => {
              setDraft(text);
              setEditing(true);
            }}
          >
            <Pencil className="size-4" />
          </IconButton>
        )}
      </div>
    </div>
  );
}

function AssistantMessage({
  message,
  isStreaming,
  isLastAssistant,
  canAct,
  onRegenerate,
}: Pick<MessageProps, "message" | "isStreaming" | "isLastAssistant" | "canAct" | "onRegenerate">) {
  const text = messageText(message);
  const finishReason = (message.metadata as { finishReason?: string } | undefined)?.finishReason;
  const notice = isStreaming
    ? undefined
    : !text.trim()
      ? finishReason === "length"
        ? "The model used its whole length limit while thinking and produced no answer. Try regenerating, asking for something shorter, or raising AI_MAX_OUTPUT_TOKENS."
        : finishReason
          ? "The model returned an empty response. Try regenerating."
          : "Stopped before any answer was produced."
      : finishReason === "length"
        ? "This response was cut off because it reached the length limit."
        : undefined;

  return (
    <div className="group flex gap-3" data-testid="assistant-message">
      <LogoTile className="mt-0.5 size-7" />
      <div className="min-w-0 flex-1">
        {text && (
          <div className="prose-nexora text-[15px] leading-relaxed">
            <Streamdown
              plugins={plugins}
              isAnimating={isStreaming}
              shikiTheme={["github-light", "github-dark"]}
              // No nested scroll boxes: tall tables and code flow with the conversation.
              tableMaxHeight={0}
              codeBlockMaxHeight={0}
            >
              {text}
            </Streamdown>
          </div>
        )}
        {notice && (
          <p
            data-testid="response-notice"
            className="mt-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-muted-foreground"
          >
            {notice}
          </p>
        )}
        {!isStreaming && (
          <div
            className={cn(
              "mt-1 flex transition-opacity",
              isLastAssistant ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100",
            )}
          >
            {text && <CopyButton text={text} />}
            {isLastAssistant && canAct && (
              <IconButton label="Regenerate response" onClick={onRegenerate}>
                <RefreshCw className="size-4" />
              </IconButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export const Message = memo(function Message(props: MessageProps) {
  return props.message.role === "user" ? <UserMessage {...props} /> : <AssistantMessage {...props} />;
});
