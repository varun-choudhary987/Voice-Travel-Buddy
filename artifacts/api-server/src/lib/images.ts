import { generateImageBuffer } from "@workspace/integrations-openai-ai-server";

const IMAGE_PROMPTS = (location: string) => [
  `Breathtaking travel photography of ${location}, stunning golden hour landscape, ultra-realistic, cinematic 4K quality, no text, no watermarks`,
  `${location} most iconic landmark and architecture, travel magazine cover photo, vivid colors, bright blue sky, professional photography, no text`,
  `${location} vibrant local streets, colourful markets and culture, authentic atmosphere, warm golden lighting, no text, no watermarks`,
  `${location} panoramic aerial view of nature and scenery, breathtaking vistas, lush greenery, serene, no text`,
];

const ROADMAP_PROMPT = (location: string) =>
  `Create a bright colourful illustrated travel roadmap infographic for ${location}. ` +
  `The entire image must have a wide white border/padding — NO labels, icons, or text within 80px of any edge. ` +
  `Show a stylised bird's-eye illustrated map centered in the canvas with generous inner margins. ` +
  `Mark must-visit tourist spots with large green checkmark pins; place their bold readable name labels INSIDE the map, well away from edges. ` +
  `Mark unsafe areas and tourist traps with red X markers; place their bold warning labels clearly inside the map. ` +
  `Draw a dotted travel route connecting the top 5 recommended spots in the center of the map. ` +
  `Add clear icons for: food (fork/spoon), cultural sites (columns), nature (tree). ` +
  `Place a compact legend box in the bottom-center with a clear boundary: green pin = GO HERE, red X = AVOID. ` +
  `Use large bold readable fonts for all labels. No text should be cropped or near the edge. ` +
  `Style: modern travel poster infographic, flat design illustration, clean white background, professional. No watermarks.`;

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
