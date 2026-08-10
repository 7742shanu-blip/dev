import { recoverAddress, Signature } from "ethers";
import { TronWeb } from "tronweb";
import { getProvider } from "./multiChainWc";
import { tronWeb } from "./tron";

type SignedTron = { signature: string[]; [key: string]: unknown };

function hasSignature(value: unknown): value is SignedTron {
  return (
    !!value &&
    typeof value === "object" &&
    Array.isArray((value as Record<string, unknown>).signature)
  );
}

/**
 * TronWeb's own signing (utils/crypto.js) produces an unprefixed hex string
 * and pushes it into `transaction.signature`, never returns it standalone —
 * broadcasting expects that same unprefixed-hex-in-array shape.
 */
function normalizeSignature(sig: unknown): string[] {
  if (typeof sig === "string") return [sig.replace(/^0x/, "")];
  if (Array.isArray(sig)) return sig.map((s) => String(s).replace(/^0x/, ""));
  return [];
}

/**
 * Wallets differ on what `tron_signTransaction` actually returns. Confirmed
 * against Trust Wallet: it sends back *only* `{ signature: "0x..." }` — no
 * transaction data at all — unlike the convention @tronweb3/walletconnect-tron
 * assumes (a full signed transaction echoed back, optionally nested under
 * `.result` or `.transaction`). This checks the full-transaction shapes first,
 * then falls back to reattaching a bare signature onto the transaction we
 * originally built and sent for signing. If neither matches, the error carries
 * the raw response so the actual shape is visible instead of another guess.
 */
function extractSignedTransaction(raw: unknown, originalTransaction: object): SignedTron {
  const record = raw as Record<string, unknown> | undefined;
  const fullTxCandidates: unknown[] = [
    raw,
    record?.result,
    record?.transaction,
    (record?.result as Record<string, unknown> | undefined)?.transaction,
  ];

  for (const candidate of fullTxCandidates) {
    if (hasSignature(candidate)) return candidate;
  }

  const bareSignature =
    record?.signature ?? (record?.result as Record<string, unknown> | undefined)?.signature;
  const normalized = normalizeSignature(bareSignature);
  if (normalized.length > 0) {
    return { ...originalTransaction, signature: normalized };
  }

  throw new Error(
    `Wallet response has no recognizable signature. Raw: ${JSON.stringify(raw).slice(0, 400)}`
  );
}

function hexToUtf8(hex: string): string {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) return hex;
  try {
    const bytes = hex.match(/.{1,2}/g)!.map((b) => parseInt(b, 16));
    return new TextDecoder().decode(new Uint8Array(bytes));
  } catch {
    return hex;
  }
}

type SignerCheck = { expected: string; recovered: string; matches: boolean };

/**
 * Recovers the address a Tron signature actually belongs to and compares it
 * against the transaction's owner_address, *before* spending a node round
 * trip (and, on mainnet, real fees) finding out via a rejection. Tron reuses
 * Ethereum's secp256k1 recovery scheme over the transaction's txID — same
 * math TronWeb's own `ecRecover` uses (utils/crypto.js) — just with the "41"
 * Tron address prefix instead of Ethereum's "0x".
 *
 * Returns null (skip the check) if the transaction is missing the fields
 * needed to verify, rather than failing a broadcast we can't actually assess.
 */
function verifyTronSigner(signedTx: SignedTron): SignerCheck | null {
  try {
    const txID = signedTx.txID as string | undefined;
    const rawData = signedTx.raw_data as
      | { contract?: Array<{ parameter?: { value?: { owner_address?: string } } }> }
      | undefined;
    const ownerHex = rawData?.contract?.[0]?.parameter?.value?.owner_address;
    const sigHex = signedTx.signature[0];
    if (!txID || !ownerHex || !sigHex) return null;

    const r = `0x${sigHex.slice(0, 64)}`;
    const s = `0x${sigHex.slice(64, 128)}`;
    const v = parseInt(sigHex.slice(128, 130), 16);
    const recoveredEth = recoverAddress(`0x${txID}`, Signature.from({ r, s, v }));
    const recoveredTron = TronWeb.address.fromHex(`41${recoveredEth.slice(2).toLowerCase()}`);
    const expectedTron = TronWeb.address.fromHex(ownerHex);

    return {
      expected: expectedTron,
      recovered: recoveredTron,
      matches: expectedTron === recoveredTron,
    };
  } catch {
    return null;
  }
}

/**
 * Broadcasts an already-signed Tron transaction and returns its txid.
 *
 * `wallet/broadcasttransaction` (what `sendRawTransaction` calls) returns
 * HTTP 200 even when the node *rejects* the transaction — the failure only
 * shows up as `{ result: false, code, message }` in the body, with `message`
 * hex-encoded. `sendRawTransaction` also unconditionally echoes back
 * `{ ...result, transaction: signedTransaction }`, and `signedTransaction`
 * already has a locally pre-computed `txID` — so a naive
 * `result.txid ?? result.transaction.txID` fallback finds a "successful"
 * txid on every call, rejected or not. Runs server-side (see
 * app/api/tron/broadcast) so the full request and response land in the
 * terminal instead of a phone screen no one can read a stack trace on.
 */
export async function broadcastTronTransaction(
  transaction: object,
  signed: unknown
): Promise<{ txid: string }> {
  const signedTx = extractSignedTransaction(signed, transaction);

  const signerCheck = verifyTronSigner(signedTx);
  if (signerCheck) console.log("[tron] signature check", signerCheck);
  if (signerCheck && !signerCheck.matches) {
    throw new Error(
      `Signature does not match the transaction's owner_address — the wallet ` +
        `signed different data than what was sent. Expected ${signerCheck.expected}, ` +
        `signature recovers to ${signerCheck.recovered}.`
    );
  }

  console.log("[tron] broadcasting", JSON.stringify(signedTx).slice(0, 800));

  const result = await tronWeb.trx.sendRawTransaction(
    signedTx as unknown as Parameters<typeof tronWeb.trx.sendRawTransaction>[0]
  );
  console.log("[tron] node response", JSON.stringify(result).slice(0, 800));

  if (result?.result !== true) {
    const reason = typeof result?.message === "string" ? hexToUtf8(result.message) : undefined;
    throw new Error(
      `Tron node rejected the transaction${result?.code ? ` (${result.code})` : ""}${
        reason ? `: ${reason}` : ""
      }`
    );
  }

  const txid = result.txid ?? (signedTx as { txID?: string }).txID;
  if (!txid) {
    throw new Error(
      `Broadcast accepted but no txid in response: ${JSON.stringify(result).slice(0, 200)}`
    );
  }
  return { txid };
}

export type TronCallParam = { type: string; value: unknown };

/**
 * Builds, signs, and broadcasts a call to a Tron contract method — the full
 * pipeline every Tron write in this app goes through, so the Trust Wallet
 * request-shape fix and the broadcast/signature-verification logic
 * (above) only need to exist once.
 *
 * `grantedChain` must be the CAIP-2 id the wallet actually approved for Tron
 * (MultiChainSession.tronChain) — the WalletConnect SDK rejects `request()`
 * calls whose chain isn't in the session's approved list, even if the app
 * originally asked for that chain as one of several optional candidates.
 */
export async function signAndBroadcastTron(
  contractAddress: string,
  functionSelector: string,
  parameters: TronCallParam[],
  from: string,
  grantedChain: string
): Promise<string> {
  const provider = await getProvider();

  const { transaction, result } = await tronWeb.transactionBuilder.triggerSmartContract(
    contractAddress,
    functionSelector,
    { feeLimit: 100_000_000 },
    parameters,
    from
  );

  if (!result?.result || !transaction) {
    throw new Error(`Failed to build the Tron transaction for ${functionSelector}.`);
  }

  // Nested per the community-standard @tronweb3/walletconnect-tron client's
  // default request shape. A flatter { address, transaction } shape is also
  // seen in the wild (its "v1" mode) but produced a signature that recovered
  // to an unrelated address when tested against Trust Wallet — consistent
  // with the wallet reading a different field than intended.
  const signed = await provider.request<Record<string, unknown>>(
    { method: "tron_signTransaction", params: { address: from, transaction: { transaction } } },
    grantedChain
  );

  const response = await fetch("/api/tron/broadcast", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transaction, signed }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error ?? `Broadcast request failed (${response.status}).`);
  }
  return data.txid as string;
}
