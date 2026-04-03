import type { TransactionHistoryItem } from "@/lib/types";

type HistoryPanelProps = {
  items: TransactionHistoryItem[];
};

export function HistoryPanel({ items }: HistoryPanelProps) {
  return (
    <aside className="rounded-[28px] border border-[rgba(59,73,75,0.25)] bg-[rgba(26,28,32,0.84)] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.35)] backdrop-blur-[30px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#b9cacb]">
            Ledger History
          </p>
          <h2 className="mt-2 font-['Space_Grotesk'] text-2xl font-bold tracking-tight text-[#dbfcff]">
            Last 5 transactions
          </h2>
        </div>
        <div className="rounded-full border border-[rgba(233,255,168,0.16)] px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#e9ffa8]">
          Local only
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {items.length ? (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-[20px] border border-[rgba(59,73,75,0.24)] bg-[rgba(17,19,24,0.88)] p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="font-['Space_Grotesk'] text-sm font-semibold text-[#e2e2e8]">
                  {item.amount} {item.currency}
                </div>
                <div
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                    item.status === "confirmed"
                      ? "bg-[rgba(233,255,168,0.1)] text-[#e9ffa8]"
                      : item.status === "pending"
                        ? "bg-[rgba(0,240,255,0.1)] text-[#00f0ff]"
                        : "bg-[rgba(255,180,171,0.1)] text-[#ffb4ab]"
                  }`}
                >
                  {item.status}
                </div>
              </div>
              <p className="mt-2 truncate text-sm text-[#b9cacb]">{item.address}</p>
              {item.hash ? (
                <a
                  href={item.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00f0ff] transition hover:text-[#dbfcff]"
                >
                  View tx
                </a>
              ) : (
                <p className="mt-3 text-xs text-[#849495]">{item.error ?? "No hash available"}</p>
              )}
            </div>
          ))
        ) : (
          <div className="rounded-[20px] border border-dashed border-[rgba(59,73,75,0.34)] p-5 text-sm text-[#849495]">
            Your latest payments will appear here after you send a Sepolia transaction.
          </div>
        )}
      </div>
    </aside>
  );
}
