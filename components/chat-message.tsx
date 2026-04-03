import { type Message } from "@/lib/types";

type ChatMessageProps = {
  message: Message;
};

const roleStyles: Record<Message["role"], string> = {
  user: "ml-auto justify-end",
  assistant: "mr-auto justify-start",
  system: "mr-auto justify-start",
};

const badgeStyles: Record<Message["role"], string> = {
  user: "border-[rgba(132,148,149,0.24)] bg-[rgba(51,53,57,0.78)] text-[#b9cacb]",
  assistant: "border-[rgba(0,240,255,0.22)] bg-[rgba(30,32,36,0.88)] text-[#00f0ff]",
  system: "border-[rgba(233,255,168,0.22)] bg-[rgba(40,42,46,0.88)] text-[#e9ffa8]",
};

const bubbleStyles: Record<Message["role"], string> = {
  user: "max-w-[82%] rounded-tl-[22px] rounded-bl-[22px] rounded-br-[22px] bg-[rgba(51,53,57,0.92)] text-[#e2e2e8]",
  assistant:
    "max-w-[88%] rounded-tr-[22px] rounded-br-[22px] rounded-bl-[22px] border border-[rgba(60,73,75,0.35)] bg-[rgba(30,32,36,0.75)] text-[#e2e2e8] shadow-[0_0_18px_rgba(0,240,255,0.08)]",
  system:
    "max-w-[88%] rounded-tr-[22px] rounded-br-[22px] rounded-bl-[22px] border border-[rgba(233,255,168,0.15)] bg-[rgba(30,32,36,0.72)] text-[#dff5b8]",
};

const roleTitles: Record<Message["role"], string> = {
  user: "You",
  assistant: "Ledger",
  system: "System",
};

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex items-start gap-3 ${roleStyles[message.role]}`}>
      {!isUser ? (
        <div
          className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border text-[10px] font-bold uppercase tracking-[0.16em] ${badgeStyles[message.role]}`}
        >
          {message.role === "assistant" ? "AI" : "TX"}
        </div>
      ) : null}

      <div className={`px-4 py-3 shadow-[0_16px_32px_rgba(0,0,0,0.18)] ${bubbleStyles[message.role]}`}>
        <div className="mb-1 flex items-center gap-2">
          <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#849495]">
            {message.label ?? roleTitles[message.role]}
          </div>
          <div className="text-[10px] text-[#667477]">{message.timestamp}</div>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
      </div>

      {isUser ? (
        <div
          className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border text-[10px] font-bold uppercase tracking-[0.16em] ${badgeStyles.user}`}
        >
          You
        </div>
      ) : null}
    </div>
  );
}
