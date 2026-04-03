import type { TransactionHistoryItem } from "@/lib/types";

const HISTORY_STORAGE_KEY = "ai-wallet-assistant-history";

export function shortenAddress(address: string | null | undefined) {
  if (!address) {
    return "Not connected";
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatChainName(chainId: number | null) {
  if (!chainId) {
    return "No network";
  }

  if (chainId === 11155111) {
    return "Sepolia";
  }

  return `Chain ${chainId}`;
}

export function buildExplorerUrl(hash: string) {
  return `https://sepolia.etherscan.io/tx/${hash}`;
}

export function formatEthValue(value: string | number, digits = 6) {
  const numeric = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(numeric)) {
    return "--";
  }

  return numeric.toFixed(digits).replace(/\.?0+$/, "");
}

export function loadStoredHistory(): TransactionHistoryItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TransactionHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function persistHistory(items: TransactionHistoryItem[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
}
