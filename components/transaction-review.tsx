import { formatChainName, formatEthValue, shortenAddress } from "@/lib/constants";
import type { ParsedPayment } from "@/lib/types";

type TransactionReviewProps = {
  draft: {
    parsed: ParsedPayment;
    parser: "ai" | "fallback";
    warning?: string;
  } | null;
  chainId: number | null;
  feeEstimate: string | null;
  isBusy: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
};

export function TransactionReview({
  draft,
  chainId,
  feeEstimate,
  isBusy,
  onConfirm,
  onDismiss,
}: TransactionReviewProps) {
  if (!draft) {
    return (
      <aside className="glass-card rounded-xl p-8 border border-[rgba(59,73,75,0.2)] shadow-2xl relative overflow-hidden">
        {/* Asymmetric Glow Effect */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-[var(--primary-container)]/5 blur-[100px] rounded-full" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-[var(--tertiary)]">
            <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
              shutter_speed
            </span>
            <span className="font-[family-name:var(--font-label)] text-xs uppercase tracking-[0.2em]">
              Live Network Verification
            </span>
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-headline)] text-5xl font-bold leading-none tracking-tighter text-[var(--primary)]">
            Confirm
            <br />
            Transfer
          </h2>
          <div className="mt-6 rounded-xl border border-[rgba(59,73,75,0.1)] bg-[var(--surface-container-lowest)]/50 p-6 text-sm text-[var(--outline)]">
            Parse a payment request in chat to open the confirmation module here.
          </div>
        </div>
      </aside>
    );
  }

  const totalEstimate = feeEstimate
    ? Number(draft.parsed.amount) + Number(feeEstimate)
    : Number(draft.parsed.amount);

  return (
    <aside className="glass-card rounded-xl p-8 border border-[rgba(59,73,75,0.2)] shadow-2xl relative overflow-hidden">
      {/* Asymmetric Glow Effect */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-[var(--primary-container)]/5 blur-[100px] rounded-full" />
      
      <div className="relative z-10 flex flex-col gap-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[var(--tertiary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--tertiary)] animate-pulse" />
              <span className="font-[family-name:var(--font-label)] text-xs uppercase tracking-[0.2em]">
                Live Network Verification
              </span>
            </div>
            <h2 className="mt-3 font-[family-name:var(--font-headline)] text-5xl font-bold leading-none tracking-tighter text-[var(--primary)]">
              Confirm Transfer
            </h2>
            <p className="mt-2 text-xs uppercase tracking-[0.22em] text-[var(--outline)]">
              {formatChainName(chainId)}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg border border-[rgba(59,73,75,0.3)] px-4 py-1.5 text-sm tracking-widest bg-[var(--surface-container-high)]/50 text-[var(--on-surface-variant)] transition hover:border-[var(--error)]/30 hover:text-[var(--error)]"
          >
            Clear
          </button>
        </div>

        {/* Amount Display */}
        <div className="flex flex-col">
          <span className="text-[var(--on-surface-variant)] font-[family-name:var(--font-label)] text-xs uppercase tracking-widest mb-1">
            Sending Amount
          </span>
          <div className="flex items-baseline gap-3">
            <span className="text-6xl font-[family-name:var(--font-headline)] font-bold text-[var(--on-surface)] tracking-tight">
              {draft.parsed.amount}
            </span>
            <span className="text-2xl font-[family-name:var(--font-headline)] text-[var(--primary-container)] font-semibold">
              {draft.parsed.currency}
            </span>
          </div>
        </div>

        {/* Destination Address */}
        <div className="bg-[var(--surface-container-lowest)]/50 rounded-xl p-6 border border-[rgba(59,73,75,0.1)]">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[var(--surface-container)] flex items-center justify-center">
                <span className="material-symbols-outlined text-[var(--primary-container)]">arrow_outward</span>
              </div>
              <div>
                <span className="block text-[10px] text-[var(--tertiary)] font-[family-name:var(--font-label)] uppercase tracking-widest">
                  Recipient
                </span>
                <span className="text-[var(--on-surface)] font-mono text-lg">
                  {shortenAddress(draft.parsed.address)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-[var(--tertiary)]/10 px-3 py-1 rounded-full">
              <span className="material-symbols-outlined text-[var(--tertiary)] text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                verified_user
              </span>
              <span className="text-[10px] font-bold text-[var(--tertiary)] uppercase tracking-tighter">
                {draft.parser === "ai" ? "AI Verified" : "Verified"}
              </span>
            </div>
          </div>
        </div>

        {/* Breakdown Table */}
        <div className="space-y-3">
          <div className="flex justify-between items-center py-3 border-b border-[rgba(59,73,75,0.1)]">
            <span className="text-[var(--on-surface-variant)] text-sm font-medium">Network Gas Fee</span>
            <div className="text-right">
              <span className="block text-[var(--on-surface)] font-semibold">
                {feeEstimate ? `${formatEthValue(feeEstimate)} ETH` : "MetaMask estimate"}
              </span>
            </div>
          </div>
          <div className="flex justify-between items-center py-3 border-b border-[rgba(59,73,75,0.1)]">
            <span className="text-[var(--on-surface-variant)] text-sm font-medium">Estimated Time</span>
            <span className="text-[var(--tertiary)] font-semibold">~12 Seconds</span>
          </div>
          <div className="flex justify-between items-center pt-3">
            <span className="text-[var(--on-surface)] text-base font-bold">Total Deduction</span>
            <span className="text-[var(--primary-container)] text-xl font-[family-name:var(--font-headline)] font-bold">
              {formatEthValue(totalEstimate)} ETH
            </span>
          </div>
        </div>

        {/* Warning */}
        {draft.warning && (
          <div className="rounded-xl border border-[var(--error)]/20 bg-[var(--error-container)]/20 p-4 text-sm text-[var(--error)]">
            {draft.warning}
          </div>
        )}

        {/* CTA Button */}
        <button
          type="button"
          onClick={onConfirm}
          disabled={isBusy}
          className="group relative w-full py-5 bg-gradient-to-r from-[var(--primary)] to-[var(--primary-container)] rounded-lg overflow-hidden transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(0,240,255,0.3)] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
        >
          <span className="relative z-10 text-[var(--on-primary)] font-[family-name:var(--font-headline)] font-extrabold uppercase tracking-[0.2em] text-lg flex items-center justify-center gap-3">
            {isBusy ? "Processing" : "Send Crypto"}
            {!isBusy && <span className="material-symbols-outlined">send</span>}
          </span>
          {!isBusy && (
            <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 skew-x-12" />
          )}
        </button>

        {/* Neural Analysis Panel */}
        <div className="rounded-xl border border-[rgba(59,73,75,0.2)] bg-[var(--surface-container-lowest)]/70 p-6">
          <h3 className="font-[family-name:var(--font-headline)] text-[var(--on-surface-variant)] text-xs uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--tertiary)] animate-pulse" />
            Neural Analysis
          </h3>
          <div className="space-y-4 text-sm">
            <div>
              <div className="font-semibold text-[var(--on-surface)]">Address Authenticity</div>
              <div className="mt-1 text-[var(--outline)]">
                Review the full address before confirming. The app validates Ethereum checksum compatibility.
              </div>
            </div>
            <div>
              <div className="font-semibold text-[var(--on-surface)]">Liquidity Check</div>
              <div className="mt-1 text-[var(--outline)]">
                Ensure your wallet has enough Sepolia ETH for both the transfer amount and gas.
              </div>
            </div>
            <div>
              <div className="font-semibold text-[var(--on-surface)]">Protocol Scan</div>
              <div className="mt-1 text-[var(--outline)]">
                This MVP only supports native ETH transfers and does not sign arbitrary contract calls.
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
