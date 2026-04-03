import { NextResponse } from "next/server";
import { parsePaymentRequest } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { message?: string };
    const message = body.message?.trim();

    if (!message) {
      return NextResponse.json(
        { success: false, error: "Please enter a payment request to parse." },
        { status: 400 },
      );
    }

    const result = await parsePaymentRequest(message);

    return NextResponse.json({
      success: true,
      data: result.parsed,
      parser: result.parser,
      warning: "warning" in result ? result.warning : undefined,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unable to parse the payment request.";

    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
