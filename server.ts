import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Helper to get initialized Gemini SDK client
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Helper to detect and format billing/quota/free-tier limits for image models
function formatGeminiError(err: any): { message: string; requiresPaidKey: boolean } {
  const errMsg = err?.message || String(err);
  const isBillingOrQuota =
    errMsg.includes("RESOURCE_EXHAUSTED") ||
    errMsg.includes("Quota exceeded") ||
    errMsg.includes("limit: 0") ||
    errMsg.includes("PERMISSION_DENIED") ||
    errMsg.includes("permission2") ||
    errMsg.includes("billing") ||
    errMsg.includes("API_KEY_INVALID") ||
    errMsg.includes("API key not valid");

  if (isBillingOrQuota) {
    return {
      message: "Image generation & editing models require or have exceeded the free-tier quota. Please ensure a paid API key is configured for this workspace.",
      requiresPaidKey: true
    };
  }

  return {
    message: errMsg || "An unexpected error occurred while communicating with Gemini.",
    requiresPaidKey: false
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase body size limits for base64 images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // API Route: Analyze Image to create a character profile
  app.post("/api/gemini/analyze", async (req, res) => {
    try {
      const { base64Image, mimeType } = req.body;
      if (!base64Image || !mimeType) {
        return res.status(400).json({ error: "Missing base64Image or mimeType in request body." });
      }

      const prompt = `Perform a forensic-level analysis of the person in the reference image to create a "Digital Identity Profile." This profile is CRITICAL for maintaining perfect visual consistency. Every detail must be captured with extreme precision.

    **IDENTITY SPECIFICATION SHEET**
    
    **1. FACIAL GEOMETRY & STRUCTURE:**
    - **Face Shape:** (e.g., Oval, Round, Square, Heart) Describe proportions, bone structure, and specific geometry. Note prominent features like 'strong, defined jawline', 'high cheekbones', 'soft chin'.
    - **Eyebrows:** Detail the color, thickness, arch shape (e.g., 'dark brown, full, with a soft, high arch'), and grooming (e.g., 'perfectly manicured').
    - **Eyes:** Specify shape (e.g., 'Almond-shaped, slightly upturned'), size, and EXACT color (e.g., 'deep chocolate brown', 'honey-hazel with gold flecks'). Note eyelash details (e.g., 'long, curled, appears to have extensions').
    - **Nose:** Describe the bridge, tip, and width (e.g., 'Straight bridge, refined tip, narrow').
    - **Lips:** Detail the volume and shape (e.g., 'Very full lips, prominent cupid\'s bow, symmetrical').
    
    **2. SKIN & COMPLEXION:**
    - **Precise Skin Tone:** Be extremely specific. Use descriptive terms (e.g., 'Rich caramel with warm golden undertones', 'deep espresso', 'warm honey tan').
    - **Texture & Finish:** (e.g., 'Flawless, smooth, often has a dewy or luminous finish from highlighter').
    
    **3. UNIQUE IDENTIFIERS (MANDATORY):**
    - List ALL unique features, no matter how small. Examples: 'a tiny mole above the left lip', 'a specific tattoo on the left shoulder', 'dimples when smiling', 'freckles across the nose bridge', 'specific ear piercings'. THIS IS ESSENTIAL.
    
    **4. HAIR PROFILE:**
    - **Natural Color & Texture:** (e.g., 'Natural hair appears to be dark brown, type 4c curls').
    - **Styled Appearance:** Describe how it's most often seen (e.g., 'Often styled as long, sleek, jet-black extensions', 'Worn in honey-blonde waves reaching the mid-back').
    
    **5. PHYSICAL BUILD:**
    - **Body Type:** (e.g., 'Curvy and athletic', 'Slim, hourglass figure').
    - **Approximate Height:** (e.g., 'Appears to be around 5'7"').
    
    **6. AESTHETIC & VIBE:**
    - **Fashion Style:** (e.g., 'Glamorous, body-conscious, luxury brands').
    - **Makeup Signature:** (e.g., 'Soft glam with a defined winged eyeliner, contoured cheeks, and glossy nude lips').
    
    **7. INFERRED ETHNICITY (FOR AUTHENTICITY):**
    - Infer and list key ethnic features to preserve for authentic representation (e.g., 'Appears to be of Black or mixed-race heritage').

    **8. REFERENCE OUTFIT SPECIFICATION:**
    - Capture the exact clothing and accessories worn in the reference photo: top/dress, bottoms, outerwear, exact colors, fabric textures, patterns, neckline, sleeve length, jewelry, and visible footwear.

    Compile this into a dense, paragraph-style description. The output must be a portable character profile that ensures the AI can replicate this EXACT person without any deviation.`;

      // Remove prefix like data:image/png;base64, if present
      const cleanBase64 = base64Image.includes(",") ? base64Image.split(",")[1] : base64Image;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType,
              },
            },
            { text: prompt },
          ],
        },
      });

      const profileText = response.text?.trim();
      if (!profileText) {
        return res.status(500).json({ error: "Model did not return a character profile." });
      }

      res.json({ text: profileText });
    } catch (err: any) {
      console.error("Error analyzing image on server:", err);
      const formatted = formatGeminiError(err);
      res.status(500).json({ error: formatted.message, requiresPaidKey: formatted.requiresPaidKey });
    }
  });

  // API Route: Design one consistent new outfit specification for an entire shoot
  app.post("/api/gemini/design-outfit", async (req, res) => {
    try {
      const { characterProfile, outfitPreference, scenes } = req.body;
      if (!characterProfile || typeof characterProfile !== "string") {
        return res.status(400).json({ error: "Missing characterProfile in request body." });
      }

      const cleanedPreference = typeof outfitPreference === "string" ? outfitPreference.trim() : "";
      const sceneList = Array.isArray(scenes)
        ? scenes.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 12)
        : [];

      const outfitDesignPrompt = `You are a high-fashion wardrobe stylist creating a single, locked "Wardrobe Specification Sheet" to keep ONE brand-new outfit 100% consistent across an entire 8-photo editorial shoot.

Subject Identity & Reference Notes:
${characterProfile}

${cleanedPreference ? `User's Requested Outfit Preference (MUST HONOR EXACTLY):
"${cleanedPreference}"` : `User did not specify a custom outfit. Design ONE elevated, versatile, cohesive new outfit that complements the subject and fits well across these planned scenes:
${sceneList.map((s, i) => `${i + 1}. ${s}`).join("\n")}`}

RULES:
1. This MUST be a NEW outfit, clearly distinct from the clothing worn in the reference photo (unless the user explicitly requested similar pieces).
2. Be hyper-specific so an image generator renders the EXACT SAME garments in every single frame: specify exact garment pieces (top/dress, bottoms, outerwear if any), exact color tones, fabric materials/textures, neckline, sleeve length, fit/silhouette, footwear, and 1-2 signature accessories (jewelry, bag, eyewear, etc.).
3. Output a single dense, concise paragraph (90-140 words) describing ONLY the locked outfit. Do not include headings, bullet lists, or commentary.`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: outfitDesignPrompt,
      });

      const outfitSpec = response.text?.trim();
      if (!outfitSpec) {
        return res.status(500).json({ error: "Model did not return an outfit specification." });
      }

      res.json({ outfitSpec });
    } catch (err: any) {
      console.error("Error designing outfit on server:", err);
      const formatted = formatGeminiError(err);
      res.status(500).json({ error: formatted.message, requiresPaidKey: formatted.requiresPaidKey });
    }
  });

  // API Route: Generate edited image
  app.post("/api/gemini/edit", async (req, res) => {
    try {
      const {
        base64Image,
        mimeType,
        prompt,
        characterProfile,
        outfitStyle,
        outfitSpec,
        sceneIndex,
        totalScenes,
      } = req.body;
      if (!base64Image || !mimeType || !prompt || !characterProfile) {
        return res.status(400).json({ error: "Missing required fields in request body." });
      }

      const validOutfitStyles = new Set(['keep_reference', 'one_new', 'different_each']);
      const resolvedOutfitStyle =
        typeof outfitStyle === 'string' && validOutfitStyles.has(outfitStyle)
          ? outfitStyle
          : 'different_each';

      const frameNumber = typeof sceneIndex === 'number' && sceneIndex >= 0 ? sceneIndex + 1 : 1;
      const frameTotal = typeof totalScenes === 'number' && totalScenes > 0 ? totalScenes : 8;
      const sanitizedOutfitSpec = typeof outfitSpec === 'string' ? outfitSpec.trim() : '';

      let outfitDirective = '';
      let outfitChecklistItem = '';

      if (resolvedOutfitStyle === 'keep_reference') {
        outfitDirective = `**WARDROBE DIRECTIVE — KEEP REFERENCE OUTFIT (STRICT ADHERENCE REQUIRED):**
    You MUST preserve the EXACT outfit worn by the person in the uploaded reference photo (same garments, colors, patterns, fabric textures, neckline, sleeve length, fit, and accessories).
    - Even if the scene description mentions different clothing, gowns, robes, coats, or attire, IGNORE those clothing changes and keep the subject dressed in the EXACT reference outfit from the uploaded photo.
    - Adapt only the lighting, shadows, posture, and environment around the preserved reference outfit.`;
        outfitChecklistItem = `6.  **Outfit Match (Keep Reference):** Is the subject wearing the EXACT same outfit, colors, fabrics, and accessories as in the uploaded reference photo?`;
      } else if (resolvedOutfitStyle === 'one_new') {
        outfitDirective = `**WARDROBE DIRECTIVE — ONE CONSISTENT NEW OUTFIT FOR ALL PHOTOS (STRICT ADHERENCE REQUIRED):**
    Replace the outfit from the reference photo with the following LOCKED OUTFIT SPECIFICATION. This exact outfit must remain 100% consistent across all ${frameTotal} frames in the shoot:
    "${sanitizedOutfitSpec || 'A cohesive, elevated modern editorial outfit distinct from the reference photo.'}"
    - Even if the scene description mentions different attire, OVERRIDE any conflicting clothing in the scene text and dress the subject in the EXACT locked outfit above.
    - Preserve exact garment cuts, colors, fabrics, footwear, and accessories identically so this frame matches every other frame in the series.`;
        outfitChecklistItem = `6.  **Outfit Match (Locked New Outfit):** Is the subject wearing the EXACT locked new outfit specified above with zero color or garment drift?`;
      } else {
        outfitDirective = `**WARDROBE DIRECTIVE — UNIQUE OUTFIT FOR EACH PHOTO (FRAME ${frameNumber} OF ${frameTotal}):**
    Generate a completely NEW, distinct, scene-appropriate outfit tailored specifically for Frame ${frameNumber} of ${frameTotal}.
    - Do NOT repeat or copy the outfit worn in the uploaded reference photo.
    - Choose original clothing silhouettes, color palettes, fabric textures, layering, and accessories that fit this specific scene and feel distinct from other frames in the shoot.`;
        outfitChecklistItem = `6.  **Outfit Match (Unique Per Frame):** Is the subject wearing a fresh, distinctive, scene-appropriate outfit that is clearly different from the reference photo's clothing?`;
      }

      const detailedPrompt = `Generate a photorealistic, professional-quality lifestyle photograph.
    
    **PRIMARY DIRECTIVE: IDENTITY PRESERVATION.**
    Your single most important task is to perfectly replicate the person described in the following "Digital Identity Profile". This is not a creative interpretation. It is a direct transposition of the identified person into a new context. **Any deviation in facial features, skin tone, body type, or key identifiers is a failure.**

    ---
    **DIGITAL IDENTITY PROFILE (STRICT ADHERENCE REQUIRED):**
    ${characterProfile}
    ---
    
    **SCENE DIRECTIVE:**
    Place the person from the profile into the following scene: "${prompt}"

    ${outfitDirective}
    
    **MANDATORY PRE-FLIGHT CHECKLIST:**
    Before finalizing the image, you MUST verify it against the Digital Identity Profile and the original reference image.
    1.  **Face Match:** Is the facial geometry (jaw, cheeks, nose, lips) a 1:1 match?
    2.  **Skin Tone Match:** Is the skin color and undertone IDENTICAL?
    3.  **Identifier Match:** Are all unique moles, tattoos, or other features present and in the correct location?
    4.  **Hair Match:** Is the hair color, texture, and style consistent with the profile?
    5.  **Eye Match:** Is the eye color and shape an exact match?
    ${outfitChecklistItem}

    The final image MUST look like the same person from the reference photo, seamlessly integrated into the new scene. Do not alter their identity.`;

      const cleanBase64 = base64Image.includes(",") ? base64Image.split(",")[1] : base64Image;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType,
              },
            },
            {
              text: detailedPrompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1",
          },
          responseModalities: ['IMAGE'],
        },
      });

      let responseImageBase64: string | null = null;
      let responseMimeType = "image/png";
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData?.data && (!part.inlineData.mimeType || part.inlineData.mimeType.startsWith('image/'))) {
          responseImageBase64 = part.inlineData.data;
          if (part.inlineData.mimeType) {
            responseMimeType = part.inlineData.mimeType;
          }
          break;
        }
      }

      if (responseImageBase64) {
        res.json({ image: responseImageBase64, mimeType: responseMimeType });
      } else {
        res.status(500).json({ error: "Model did not return an image." });
      }
    } catch (err: any) {
      console.error("Error editing image on server:", err);
      const formatted = formatGeminiError(err);
      res.status(500).json({ error: formatted.message, requiresPaidKey: formatted.requiresPaidKey });
    }
  });

  // API Route: Apply style to image
  app.post("/api/gemini/style", async (req, res) => {
    try {
      const { base64Image, mimeType, style } = req.body;
      if (!base64Image || !mimeType || !style) {
        return res.status(400).json({ error: "Missing required fields in request body." });
      }

      const detailedPrompt = `Apply the artistic style of "${style}" to the provided image.
    
    CRITICAL: Recreate the image, transforming its visual characteristics to match the chosen style. The subject matter and composition of the original image must be preserved.
    - For "${style}", focus on its distinctive elements like color palette, brushstrokes, line work, and overall aesthetic.
    - This is a style transfer, not a content change. Do not add or remove elements from the original scene.
    `;

      const cleanBase64 = base64Image.includes(",") ? base64Image.split(",")[1] : base64Image;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType,
              },
            },
            {
              text: detailedPrompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1",
          },
          responseModalities: ['IMAGE'],
        },
      });

      let responseImageBase64: string | null = null;
      let responseMimeType = "image/png";
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData?.data && (!part.inlineData.mimeType || part.inlineData.mimeType.startsWith('image/'))) {
          responseImageBase64 = part.inlineData.data;
          if (part.inlineData.mimeType) {
            responseMimeType = part.inlineData.mimeType;
          }
          break;
        }
      }

      if (responseImageBase64) {
        res.json({ image: responseImageBase64, mimeType: responseMimeType });
      } else {
        res.status(500).json({ error: "Model did not return styled image." });
      }
    } catch (err: any) {
      console.error("Error applying style on server:", err);
      const formatted = formatGeminiError(err);
      res.status(500).json({ error: formatted.message, requiresPaidKey: formatted.requiresPaidKey });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // Keep-alive longer than upstream reverse proxies (e.g. Cloud Run) to prevent 502/reset races
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 120_000;
}

startServer();
