"use client";

type ChatComposerProps = {
  input: string;
  isBusy: boolean;
  isListening: boolean;
  voiceSupported: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onToggleVoice: () => void;
};

export function ChatComposer({
  input,
  isBusy,
  isListening,
  voiceSupported,
  onChange,
  onSend,
  onToggleVoice,
}: ChatComposerProps) {
  return (
    <div className="rounded-[26px] border border-[rgba(0,240,255,0.18)] bg-[rgba(30,32,36,0.88)] p-2 shadow-[0_18px_55px_rgba(0,0,0,0.5)] backdrop-blur-[30px]">
      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={onToggleVoice}
          disabled={!voiceSupported || isBusy}
          className="flex h-12 w-12 items-center justify-center rounded-[18px] border border-[rgba(132,148,149,0.18)] bg-[rgba(51,53,57,0.72)] text-[11px] font-semibold uppercase tracking-[0.18em] text-[#dbfcff] transition hover:border-[rgba(0,240,255,0.34)] hover:text-[#00f0ff] disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={isListening ? "Stop voice input" : "Start voice input"}
          title={voiceSupported ? "Voice input" : "Voice input not supported"}
        >
          {isListening ? "Stop" : "Mic"}
        </button>

        <div className="flex-1">
          <label htmlFor="wallet-prompt" className="sr-only">
            Describe the payment you want to send
          </label>
          <input
            id="wallet-prompt"
            value={input}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSend();
              }
            }}
            disabled={isBusy}
            className="h-12 w-full rounded-[18px] border border-transparent bg-transparent px-4 text-sm text-[#e2e2e8] outline-none placeholder:text-[#849495]"
            placeholder="Prompt the ledger..."
          />
        </div>

        <button
          type="button"
          onClick={onSend}
          disabled={isBusy || !input.trim()}
          className="h-12 rounded-[18px] bg-[linear-gradient(135deg,#cf5cff,#00f0ff)] px-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#00363a] shadow-[0_0_24px_rgba(0,240,255,0.28)] transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
        >
          {isBusy ? "Working" : "Send"}
        </button>
      </div>
    </div>
  );
}
