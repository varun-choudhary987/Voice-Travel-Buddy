import { generateImageBuffer } from "@workspace/integrations-openai-ai-server";

const IMAGE_PROMPTS = (location: string) => [
  `Breathtaking travel photography of ${location}, stunning golden hour landscape, ultra-realistic, cinematic 4K quality, no text, no watermarks`,
  `${location} most iconic landmark and architecture, travel magazine cover photo, vivid colors, bright blue sky, professional photography, no text`,
  `${location} vibrant local streets, colourful markets and culture, authentic atmosphere, warm golden lighting, no text, no watermarks`,
  `${location} panoramic aerial view of nature and scenery, breathtaking vistas, lush greenery, serene, no text`,
];

const ROADMAP_PROMPT = (location: string) =>
  `Create a bright colourful illustrated travel roadmap infographic for ${location}. ` +
  `Show a stylised bird's-eye illustrated map. ` +
  `Mark must-visit tourist spots and safe recommended areas with large green checkmark pins and green labels. ` +
  `Mark unsafe areas, tourist traps, and places to avoid with red X markers and red warning labels. ` +
  `Draw a dotted travel route connecting the top 5 recommended spots. ` +
  `Add small icons for food spots, cultural sites, nature areas. ` +
  `Include a legend: green pin = GO HERE, red X = AVOID. ` +
  `Style: modern travel poster infographic, flat design illustration, white background, professional, clean.`;

async function generateOne(prompt: string): Promise<string | null> {
  try {
    const buffer = await generateImageBuffer(prompt, "1024x1024");
    return `data:image/png;base64,${buffer.toString("base64")}`;
  } catch (err) {
    console.error("Image generation failed:", (err as Error).message);
    return null;
  }
}

export async function generateLocationImages(location: string): Promise<string[]> {
  const prompts = IMAGE_PROMPTS(location);
  const results = await Promise.all(prompts.map(generateOne));
  return results.filter((r): r is string => r !== null);
}

export async function generateRoadmapImage(location: string): Promise<string | null> {
  return generateOne(ROADMAP_PROMPT(location));
}
