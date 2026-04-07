const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_IMG_URL = (key: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${key}`;

const IMAGE_PROMPTS = (location: string) => [
  `Stunning travel photography of ${location}, breathtaking landscape, golden hour lighting, ultra-realistic, cinematic 4K quality`,
  `${location} iconic landmarks and architecture, travel magazine cover style, vivid colors, bright blue sky`,
  `${location} vibrant local streets, markets and culture, authentic atmosphere, people, warm tones`,
  `${location} scenic nature panorama, lush greenery, serene vistas, aerial perspective`,
];

const ROADMAP_PROMPT = (location: string) =>
  `Create a bright, colorful illustrated travel infographic for ${location} shaped like a visual roadmap guide. ` +
  `Design a stylized top-down illustrated map showing the destination. ` +
  `Mark must-visit tourist spots and safe recommended areas with large green checkmark pins and green labels. ` +
  `Mark unsafe areas, tourist trap zones, and places to avoid with red X markers and red warning labels. ` +
  `Draw a clear dotted travel route connecting the top 5 recommended spots in order. ` +
  `Add small cute icons for food spots, cultural sites, nature areas, and budget tips. ` +
  `Include a legend box: green pin = GO HERE, red X = AVOID. ` +
  `Style: colorful modern illustrated travel poster infographic, clean lines, white background, vibrant flat-design illustration. ` +
  `Make it look like a professional travel guide infographic that a tourist would actually use.`;

async function generateWithGemini(prompt: string, key: string): Promise<string | null> {
  try {
    const res = await fetch(GEMINI_IMG_URL(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`Gemini image API error (${res.status}):`, err.slice(0, 300));
      return null;
    }

    const data = await res.json();
    const parts: any[] = data.candidates?.[0]?.content?.parts ?? [];
    const imgPart = parts.find((p) => p.inlineData?.mimeType?.startsWith("image/"));
    if (!imgPart?.inlineData) return null;
    return `data:${imgPart.inlineData.mimeType};base64,${imgPart.inlineData.data}`;
  } catch (err) {
    console.error("Gemini image generation failed:", (err as Error).message);
    return null;
  }
}

export async function generateLocationImages(location: string): Promise<string[]> {
  if (!GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY not set — skipping image generation");
    return [];
  }
  const prompts = IMAGE_PROMPTS(location);
  const results = await Promise.all(prompts.map((p) => generateWithGemini(p, GEMINI_API_KEY)));
  return results.filter((r): r is string => r !== null);
}

export async function generateRoadmapImage(location: string): Promise<string | null> {
  if (!GEMINI_API_KEY) return null;
  return generateWithGemini(ROADMAP_PROMPT(location), GEMINI_API_KEY);
}
