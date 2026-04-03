import { ethers } from "ethers";
import type { ParsedPayment } from "@/lib/types";

const paymentPattern =
  /(?:send|transfer)\s+([0-9]*\.?[0-9]+)\s*(eth|ether)?(?:\s+(?:to|for))?\s*(0x[a-fA-F0-9]{40})/i;

export function validateParsedPayment(parsed: ParsedPayment) {
  const amount = parsed.amount?.trim();
  const currency = parsed.currency?.trim().toUpperCase();
  const address = parsed.address?.trim();

  if (!amount || Number.isNaN(Number(amount)) || Number(amount) <= 0) {
    throw new Error("A valid ETH amount is required.");
  }

  if (!currency || !["ETH", "ETHER"].includes(currency)) {
    throw new Error("Only ETH transfers are supported in this MVP.");
  }

  if (!address || !ethers.isAddress(address)) {
    throw new Error("Invalid address supplied.");
  }

  return {
    amount,
    currency: "ETH",
    address,
  };
}

export function parsePaymentRequestFallback(message: string) {
  const match = message.match(paymentPattern);

  if (!match) {
    throw new Error("I couldn't parse that payment request.");
  }

  return validateParsedPayment({
    amount: match[1] ?? "",
    currency: match[2] ?? "ETH",
    address: match[3] ?? "",
  });
}
