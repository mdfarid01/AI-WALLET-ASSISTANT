import { GoogleGenAI } from "@google/genai";
import { parsePaymentRequestFallback, validateParsedPayment } from "@/lib/parser";
import type { ParsedPayment } from "@/lib/types";

const paymentSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    amount: { type: "string" },
    currency: { type: "string" },
    address: { type: "string" },
  },
  required: ["amount", "currency", "address"],
} as const;

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return cachedClient;
}

function extractJsonOutput(outputText: string): ParsedPayment {
  const parsed = JSON.parse(outputText) as ParsedPayment;
  return validateParsedPayment(parsed);
}

export async function parsePaymentRequest(message: string) {
  const fallback = () => ({
    parsed: parsePaymentRequestFallback(message),
    parser: "fallback" as const,
    warning: "Fallback parser used because Gemini parsing was unavailable.",
  });

  const client = getGeminiClient();

  if (!client) {
    return fallback();
  }

  try {
    const response = await client.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: [
        "Extract crypto payment instructions.",
        "Respond only with JSON matching the schema.",
        "Support only native ETH transfers.",
        "If the request is missing amount, currency, or address, do not invent values.",
        `User request: ${message}`,
      ].join("\n"),
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: paymentSchema,
      },
    });

    const outputText = response.text?.trim();

    if (!outputText) {
      return fallback();
    }

    return {
      parsed: extractJsonOutput(outputText),
      parser: "ai" as const,
    };
  } catch {
    return fallback();
  }
}
