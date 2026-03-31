import type {
  PubChemAutocompleteResponse,
  PubChemCompoundResponse,
  PubChemPropertyResponse,
  PubChemPropertyRow,
  PubChemViewResponse,
} from "@/types/pubchem";

// ─── Constants ──────────────────────────────────────────────────────────────

const PUBCHEM_BASE = "https://pubchem.ncbi.nlm.nih.gov/rest/pug";
const PUBCHEM_VIEW_BASE = "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view";
const AUTOCOMPLETE_BASE = "https://pubchem.ncbi.nlm.nih.gov/rest/autocomplete";

const FETCH_TIMEOUT_MS = 10_000;
const MAX_RETRIES = 2;

// ─── Custom Error ───────────────────────────────────────────────────────────

export class PubChemApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly endpoint: string,
  ) {
    super(message);
    this.name = "PubChemApiError";
  }
}

// ─── Token Bucket Rate Limiter ──────────────────────────────────────────────

class TokenBucket {
  private tokens: number;
  private lastRefill: number;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per ms

  constructor(maxTokens: number, refillPerSecond: number) {
    this.maxTokens = maxTokens;
    this.tokens = maxTokens;
    this.lastRefill = Date.now();
    this.refillRate = refillPerSecond / 1000;
  }

  async acquire(): Promise<void> {
    this.refill();
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }
    const waitMs = Math.ceil((1 - this.tokens) / this.refillRate);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    this.refill();
    this.tokens -= 1;
  }

  private refill() {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    this.tokens = Math.min(
      this.maxTokens,
      this.tokens + elapsed * this.refillRate,
    );
    this.lastRefill = now;
  }
}

// Max 5 requests/second per PubChem policy
const rateLimiter = new TokenBucket(5, 5);

// ─── Internal Fetch Helper ──────────────────────────────────────────────────

async function pubchemFetch<T>(url: string): Promise<T> {
  await rateLimiter.acquire();

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: { Accept: "application/json" },
      });

      if (response.ok) {
        return (await response.json()) as T;
      }

      if (response.status === 404) {
        throw new PubChemApiError("Not found", 404, url);
      }

      // Retry on 503 (PubChem throttle) or 500
      if (
        (response.status === 503 || response.status === 500) &&
        attempt < MAX_RETRIES
      ) {
        const backoffMs = 1000 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        continue;
      }

      throw new PubChemApiError(
        `PubChem API error: ${response.status} ${response.statusText}`,
        response.status,
        url,
      );
    } catch (error) {
      if (error instanceof PubChemApiError) throw error;

      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < MAX_RETRIES) {
        const backoffMs = 1000 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        continue;
      }
    }
  }

  throw new PubChemApiError(
    lastError?.message ?? "PubChem request failed after retries",
    0,
    url,
  );
}

// ─── Public API ─────────────────────────────────────────────────────────────

/** Search-as-you-type compound name autocomplete */
export async function autocompleteCompound(
  query: string,
  limit = 10,
): Promise<string[]> {
  const url = `${AUTOCOMPLETE_BASE}/compound/${encodeURIComponent(query)}/json?limit=${limit}`;
  try {
    const data = await pubchemFetch<PubChemAutocompleteResponse>(url);
    return data.dictionary_terms?.compound ?? [];
  } catch (error) {
    if (error instanceof PubChemApiError && error.status === 404) {
      return [];
    }
    throw error;
  }
}

/** Fetch compound data by CAS number */
export async function getCompoundByCas(
  cas: string,
): Promise<PubChemCompoundResponse> {
  const url = `${PUBCHEM_BASE}/compound/name/${encodeURIComponent(cas)}/JSON`;
  return pubchemFetch<PubChemCompoundResponse>(url);
}

/** Fetch compound data by chemical name */
export async function getCompoundByName(
  name: string,
): Promise<PubChemCompoundResponse> {
  const url = `${PUBCHEM_BASE}/compound/name/${encodeURIComponent(name)}/JSON`;
  return pubchemFetch<PubChemCompoundResponse>(url);
}

/** Fetch synonyms for a compound by CID (includes CAS numbers) */
export async function getCompoundSynonyms(
  cid: number,
): Promise<string[]> {
  const url = `${PUBCHEM_BASE}/compound/cid/${cid}/synonyms/JSON`;
  const data = await pubchemFetch<{
    InformationList: { Information: { Synonym: string[] }[] };
  }>(url);
  return data.InformationList?.Information?.[0]?.Synonym ?? [];
}

/** Fetch clean property table for a compound by CID */
export async function getCompoundProperties(
  cid: number,
): Promise<PubChemPropertyRow> {
  const url = `${PUBCHEM_BASE}/compound/cid/${cid}/property/MolecularFormula,MolecularWeight,IUPACName,InChIKey/JSON`;
  const data = await pubchemFetch<PubChemPropertyResponse>(url);
  return data.PropertyTable.Properties[0];
}

/** Fetch GHS classification data from PUG View API */
export async function getCompoundGhsData(
  cid: number,
): Promise<PubChemViewResponse> {
  const url = `${PUBCHEM_VIEW_BASE}/data/compound/${cid}/JSON?heading=GHS+Classification`;
  return pubchemFetch<PubChemViewResponse>(url);
}
