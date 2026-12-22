export type OutfitStyle = 'keep_reference' | 'one_new' | 'different_each';

export interface EditImageOptions {
  outfitStyle?: OutfitStyle;
  outfitSpec?: string | null;
  sceneIndex?: number;
  totalScenes?: number;
}

export interface GeneratedImagePayload {
  image: string;
  mimeType: string;
}

export class GeminiServiceError extends Error {
  requiresPaidKey?: boolean;
  constructor(message: string, requiresPaidKey?: boolean) {
    super(message);
    this.name = "GeminiServiceError";
    this.requiresPaidKey = requiresPaidKey;
  }
}

const RETRYABLE_STATUS_CODES = new Set([408, 429, 502, 503, 504]);
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_RETRIES = 2;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    err.name === "TypeError" ||
    err.name === "AbortError" ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed")
  );
}

async function postGeminiJson<T>(endpoint: string, payload: Record<string, unknown>, contextLabel: string): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 413) {
          throw new GeminiServiceError("Your image file is too large for the server to process. Please try a smaller photo.");
        }

        const errorData = await response.json().catch(() => ({}));
        if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < MAX_RETRIES && !errorData.requiresPaidKey) {
          await sleep(800 * (attempt + 1));
          continue;
        }

        throw new GeminiServiceError(
          errorData.error || `Server responded with status ${response.status}`,
          errorData.requiresPaidKey
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;

      if (error instanceof GeminiServiceError) {
        throw error;
      }

      if (isTransientNetworkError(error) && attempt < MAX_RETRIES) {
        await sleep(800 * (attempt + 1));
        continue;
      }

      break;
    }
  }

  console.error(`Error ${contextLabel} via API:`, lastError);
  if (lastError instanceof GeminiServiceError) {
    throw lastError;
  }
  if (lastError instanceof Error && lastError.name === "AbortError") {
    throw new GeminiServiceError(`Request timed out while ${contextLabel}. Please try again.`);
  }
  if (isTransientNetworkError(lastError)) {
    throw new GeminiServiceError(
      `Connection interrupted while ${contextLabel}. Please check your network connection or try a smaller photo, then try again.`
    );
  }
  if (lastError instanceof Error) {
    throw new GeminiServiceError(`Failed while ${contextLabel}: ${lastError.message}`);
  }
  throw new GeminiServiceError(`An unknown error occurred while ${contextLabel}.`);
}

/**
 * Analyzes an image and returns a detailed character profile via the backend API.
 */
export async function analyzeImage(base64Image: string, mimeType: string): Promise<string> {
  const data = await postGeminiJson<{ text?: string }>(
    "/api/gemini/analyze",
    { base64Image, mimeType },
    "analyzing your reference photo"
  );
  if (!data.text) {
    throw new GeminiServiceError("The AI did not return a character profile. Please try another portrait.");
  }
  return data.text;
}

/**
 * Designs one consistent new outfit specification to reuse across all generated photos.
 */
export async function designConsistentOutfit(
  characterProfile: string,
  outfitPreference: string,
  scenes: string[]
): Promise<string> {
  const data = await postGeminiJson<{ outfitSpec?: string }>(
    "/api/gemini/design-outfit",
    { characterProfile, outfitPreference, scenes },
    "designing a consistent outfit"
  );
  if (!data.outfitSpec) {
    throw new GeminiServiceError("The AI did not return an outfit specification. Please try again.");
  }
  return data.outfitSpec;
}

/**
 * Calls the backend API edit image endpoint.
 */
export async function editImage(
  base64Image: string,
  mimeType: string,
  prompt: string,
  characterProfile: string,
  options: EditImageOptions = {}
): Promise<GeneratedImagePayload | null> {
  const data = await postGeminiJson<{ image?: string; mimeType?: string }>(
    "/api/gemini/edit",
    {
      base64Image,
      mimeType,
      prompt,
      characterProfile,
      outfitStyle: options.outfitStyle,
      outfitSpec: options.outfitSpec,
      sceneIndex: options.sceneIndex,
      totalScenes: options.totalScenes,
    },
    "generating scene image"
  );

  if (!data.image) return null;
  return {
    image: data.image,
    mimeType: data.mimeType || "image/png",
  };
}

/**
 * Applies an artistic style to a given image using the backend API.
 */
export async function applyArtisticStyle(
  base64Image: string,
  mimeType: string,
  style: string
): Promise<GeneratedImagePayload | null> {
  const data = await postGeminiJson<{ image?: string; mimeType?: string }>(
    "/api/gemini/style",
    { base64Image, mimeType, style },
    `applying "${style}" style`
  );

  if (!data.image) return null;
  return {
    image: data.image,
    mimeType: data.mimeType || "image/png",
  };
}
