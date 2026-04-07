import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { SendChatBody, SendChatResponse, TravelInfoSchema } from "@workspace/api-zod";
import { textToSpeechBase64 } from "../lib/voice";

const router: IRouter = Router();

const PERSONALITY_PROMPTS: Record<string, string> = {
  "chill-friend": `You are a fun, enthusiastic travel buddy speaking casually like a close friend.`,
  "history-guide": `You are a knowledgeable historian and travel guide providing rich cultural and historical context.`,
  "budget-planner": `You are a savvy budget travel expert focused on maximum value for minimum spend. Always include INR costs.`,
  "local-expert": `You are a local insider sharing hidden gems, secret viewpoints, and off-the-beaten-path spots.`,
};

function buildImageUrls(location: string): string[] {
  const loc = encodeURIComponent(location.toLowerCase());
  const keywords = ["travel", "landmark", "city", "nature", "culture", "food"];
  return keywords.map(
    (kw, i) =>
      `https://source.unsplash.com/800x500/?${loc},${kw}&sig=${i + 1}`
  );
}

function buildMapUrl(location: string): string {
  const q = encodeURIComponent(location);
  return `https://maps.google.com/maps?q=${q}&output=embed&hl=en&z=8`;
}

router.post("/chat", async (req, res): Promise<void> => {
  const parsed = SendChatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message, personality } = parsed.data;
  const personalityNote = PERSONALITY_PROMPTS[personality] ?? PERSONALITY_PROMPTS["chill-friend"];

  const systemPrompt = `You are an AI travel guide. ${personalityNote}

IMPORTANT: You MUST respond with a single valid JSON object — no markdown, no code fences, just raw JSON.

The JSON must have exactly this shape:
{
  "location": "<destination name, e.g. Switzerland>",
  "travelInfo": {
    "capital": "<capital or main city>",
    "bestTime": "<best months/season to visit>",
    "avgBudget": "<average daily budget, e.g. ₹8,000-15,000/day>",
    "currency": "<local currency name and code>",
    "language": "<primary language(s)>",
    "topPlaces": ["<place1>", "<place2>", "<place3>", "<place4>", "<place5>"],
    "cuisine": ["<dish1>", "<dish2>", "<dish3>", "<dish4>"]
  },
  "voiceSummary": "<2-3 natural, spoken sentences summarising the destination — friendly, no markdown>",
  "itinerary": "<full day-by-day markdown itinerary with Day headings, bullet points, bold highlights, and INR costs where relevant>"
}

If the user's query is not about a specific travel destination, set location to null, travelInfo to null, voiceSummary to a short friendly reply, and itinerary to the same friendly reply.`;

  let rawContent: string;
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
    });
    rawContent = completion.choices[0]?.message?.content ?? "{}";
  } catch (err) {
    req.log.error({ err }, "OpenAI completion failed");
    res.status(500).json({ error: "Failed to generate travel itinerary" });
    return;
  }

  /* ── Parse JSON from AI ─────────────────────────────────────── */
  let location: string | null = null;
  let travelInfo = null;
  let itineraryText = rawContent;
  let voiceSummary = rawContent;

  try {
    const cleaned = rawContent
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const json = JSON.parse(cleaned);

    location = json.location ?? null;
    itineraryText = json.itinerary ?? json.voiceSummary ?? rawContent;
    voiceSummary = json.voiceSummary ?? json.itinerary ?? rawContent;

    if (json.travelInfo) {
      const infoResult = TravelInfoSchema.safeParse(json.travelInfo);
      if (infoResult.success) travelInfo = infoResult.data;
    }
  } catch {
    req.log.warn("Could not parse JSON from AI — falling back to raw text");
    itineraryText = rawContent;
    voiceSummary = rawContent;
  }

  /* ── Images + Map ────────────────────────────────────────────── */
  const images = location ? buildImageUrls(location) : [];
  const mapUrl = location ? buildMapUrl(location) : null;

  /* ── TTS (use short voice summary, not full itinerary) ───────── */
  const audioBase64 = await textToSpeechBase64(voiceSummary, personality);

  /* ── Response ────────────────────────────────────────────────── */
  const responsePayload = SendChatResponse.parse({
    text: itineraryText,
    audioBase64,
    voiceFailed: audioBase64 === null,
    location,
    travelInfo,
    images,
    mapUrl,
  });

  res.json(responsePayload);
});

export default router;
