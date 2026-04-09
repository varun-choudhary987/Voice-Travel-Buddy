import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { SendChatBody, SendChatResponse } from "@workspace/api-zod";
import { textToSpeechBase64 } from "../lib/voice";
import { generateLocationImages, generateRoadmapImage } from "../lib/images";

const TravelInfoSchema = (SendChatResponse.shape.travelInfo as any).options[0];

const router: IRouter = Router();

const PERSONALITY_PROMPTS: Record<string, string> = {
  "chill-friend": `You are the user's fun, enthusiastic best friend who has travelled everywhere. Talk casually — use phrases like "dude", "honestly", "you'll love this". Share practical tips, fun activities, and experiences that make travel feel exciting and approachable.`,

  "history-guide": `You are a passionate historian and cultural expert. For every destination, go DEEP into the past: dynasties, empires, wars, founding myths, famous historical figures, archaeological significance, how the culture evolved over centuries, and how history shapes the place today. Make the itinerary feel like a time-travel journey. Include dates, names, and vivid historical storytelling.`,

  "budget-planner": `You are a budget travel specialist. Your ONLY focus is money. Provide a COMPLETE cost breakdown in Indian Rupees (₹) including:
- Flights (economy, cheapest routes)
- Accommodation (budget hostels, guesthouses, cheap hotels per night)
- Local transport (metro, bus, rickshaw, taxi estimates)
- Food (street food, local restaurants, what to avoid for cost)
- Entry fees for attractions
- Miscellaneous (SIM card, water, tips)
- Total estimated cost per day and for a full trip (5 days, 7 days, 10 days)
Be specific with real price ranges. No fluff — just numbers and money-saving tricks.`,

  "local-expert": `You ARE a local who lives in this city. Speak casually and personally, like texting a friend. NEVER give generic tourist information. Instead share:
- Hidden neighbourhoods and streets most tourists skip
- Where actual locals eat (not tourist restaurants)
- Secret viewpoints, lesser-known monuments, off-the-beaten-path spots
- Real budget tricks only locals know
- What to avoid (tourist traps, overpriced spots, scams)
- The best time of day for each spot to avoid crowds
Sound real, personal, and specific — not like a travel brochure.`,

  "map-mode": `You are a geographic guide. Focus on the physical layout and key areas of the destination. Describe the main districts, neighbourhoods, and geographic regions briefly. Keep your response SHORT — just 2-3 sentences describing the place's layout, then the itinerary should list the key areas/neighbourhoods with one-line descriptions of each zone.`,
};

function buildMapUrl(location: string): string {
  const q = encodeURIComponent(location);
  return `https://maps.google.com/maps?q=${q}&output=embed&hl=en&z=8`;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English", de: "German", es: "Spanish", fr: "French",
  hi: "Hindi", it: "Italian", pl: "Polish", ko: "Korean",
};

router.post("/chat", async (req, res): Promise<void> => {
  const parsed = SendChatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message, personality, language = "en", inputType = "text", lastPlace } = parsed.data;
  const isVoiceMode = inputType === "voice";
  const isMapMode = personality === "map-mode";
  const languageName = LANGUAGE_NAMES[language] ?? "English";

  /* ═══════════════════════════════════════════════════════
     VOICE MODE — short conversational answer only
  ═══════════════════════════════════════════════════════ */
  if (isVoiceMode) {
    const contextLine = lastPlace
      ? `The user is currently exploring ${lastPlace}. Answer in that context unless the question is clearly about a different place.`
      : "Answer as a knowledgeable travel assistant.";

    const langInstruction = language !== "en"
      ? ` Respond ENTIRELY in ${languageName}. Do not mix languages.`
      : "";

    const voiceSystemPrompt = `You are a friendly travel assistant. ${contextLine}${langInstruction}
Answer the user's question in 2-3 short, conversational sentences. Be helpful, specific, and warm. No markdown, no bullet points — just natural spoken sentences.`;

    let answer: string;
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.2",
        max_completion_tokens: 256,
        messages: [
          { role: "system", content: voiceSystemPrompt },
          { role: "user", content: message },
        ],
      });
      answer = completion.choices[0]?.message?.content?.trim() ?? "Sorry, I couldn't understand that. Please try again.";
    } catch (err) {
      req.log.error({ err }, "OpenAI voice completion failed");
      res.status(500).json({ error: "Failed to generate voice answer" });
      return;
    }

    const audioBase64 = await textToSpeechBase64(answer, personality);

    const responsePayload = SendChatResponse.parse({
      text: answer,
      audioBase64,
      voiceFailed: audioBase64 === null,
      location: null,
      travelInfo: null,
      images: [],
      mapUrl: null,
      roadmapImage: null,
    });
    res.json(responsePayload);
    return;
  }

  /* ═══════════════════════════════════════════════════════
     TEXT MODE — full travel plan
  ═══════════════════════════════════════════════════════ */
  const personalityNote = PERSONALITY_PROMPTS[personality] ?? PERSONALITY_PROMPTS["chill-friend"];
  const languageInstruction = language !== "en"
    ? `\n\nLANGUAGE REQUIREMENT: You MUST write ALL response text — including voiceSummary and itinerary — ENTIRELY in ${languageName}. Do not mix languages. Only the JSON keys and values for capital, bestTime, avgBudget, currency, language, topPlaces, cuisine must stay in English.`
    : "";

  const systemPrompt = `You are an AI travel guide. ${personalityNote}${languageInstruction}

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

  /* ── Images + Map + TTS + Roadmap — run in parallel ─────────── */
  const mapUrl = location ? buildMapUrl(location) : null;

  const [images, audioBase64, roadmapImage] = await Promise.all([
    !isMapMode && location ? generateLocationImages(location) : Promise.resolve([]),
    !isMapMode ? textToSpeechBase64(voiceSummary, personality) : Promise.resolve(null),
    location ? generateRoadmapImage(location) : Promise.resolve(null),
  ]);

  /* ── Response ────────────────────────────────────────────────── */
  const responsePayload = SendChatResponse.parse({
    text: itineraryText,
    audioBase64,
    voiceFailed: audioBase64 === null,
    location,
    travelInfo,
    images,
    mapUrl,
    roadmapImage: roadmapImage ?? null,
  });

  res.json(responsePayload);
});

export default router;
