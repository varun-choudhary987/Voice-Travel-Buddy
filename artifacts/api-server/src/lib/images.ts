const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const IMAGEN_URL = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:predict?key=${GEMINI_API_KEY}`;

const IMAGE_PROMPTS = (location: string) => [
  `Professional travel photography of ${location}, stunning landscape, golden hour, cinematic, ultra-realistic, 4k`,
  `${location} iconic landmarks and architecture, travel magazine cover photo, blue sky, vivid colors`,
  `${location} local streets and culture, vibrant atmosphere, people, markets, authentic travel photography`,
  `${location} scenic nature panorama, breathtaking vistas, lush, serene, travel destination`,
];

type ImagenResponse = {
  predictions?: { bytesBase64Encoded?: string; mimeType?: string }[];
  error?: { message?: string };
};

async function generateOne(prompt: string): Promise<string | null> {
  try {
    const res = await fetch(IMAGEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { sampleCount: 1, aspectRatio: "16:9", safetyFilterLevel: "block_only_high" },
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`Imagen API error (${res.status}):`, err.slice(0, 200));
      return null;
    }

    const data: ImagenResponse = await res.json();
    const b64 = data.predictions?.[0]?.bytesBase64Encoded;
    const mime = data.predictions?.[0]?.mimeType ?? "image/png";
    return b64 ? `data:${mime};base64,${b64}` : null;
  } catch (err) {
    console.error("Imagen generation failed:", (err as Error).message);
    return null;
  }
}

export async function generateLocationImages(location: string): Promise<string[]> {
  if (!GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY not set — skipping image generation");
    return [];
  }

  const prompts = IMAGE_PROMPTS(location);
  const results = await Promise.all(prompts.map(generateOne));
  return results.filter((r): r is string => r !== null);
}
