import { NextResponse } from "next/server";
import { broadcastTronTransaction } from "@/lib/tronBroadcast";

/**
 * Broadcasting runs here instead of in the browser so failures land in the
 * terminal running `pnpm run dev` — useful when testing from a phone over
 * ngrok, where there's no console to read a stack trace from.
 */
export async function POST(request: Request) {
  let body: { transaction?: object; signed?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { transaction, signed } = body;
  console.log("[api/tron/broadcast] request", {
    transaction: transaction ? JSON.stringify(transaction).slice(0, 500) : transaction,
    signed: signed !== undefined ? JSON.stringify(signed).slice(0, 500) : signed,
  });

  if (!transaction) {
    return NextResponse.json({ error: "Missing transaction." }, { status: 400 });
  }

  try {
    const { txid } = await broadcastTronTransaction(transaction, signed);
    console.log("[api/tron/broadcast] success", txid);
    return NextResponse.json({ txid });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Broadcast failed.";
    console.error("[api/tron/broadcast] error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
