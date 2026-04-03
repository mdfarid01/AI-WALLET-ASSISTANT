import type { TransactionResponse } from "ethers";

export type ParsedPayment = {
  amount: string;
  currency: string;
  address: string;
};

export type Message = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  label?: string;
};

export type ParseResponse =
  | {
      success: true;
      data: ParsedPayment;
      parser: "ai" | "fallback";
      warning?: string;
    }
  | {
      success: false;
      error: string;
    };

export type TransactionHistoryItem = {
  id: string;
  amount: string;
  currency: string;
  address: string;
  status: "pending" | "confirmed" | "failed";
  hash?: string;
  explorerUrl?: string;
  error?: string;
};

export type SendEthResult = TransactionResponse;
