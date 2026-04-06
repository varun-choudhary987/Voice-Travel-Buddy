import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { SendChatBody, SendChatResponse } from "@workspace/api-zod";
import { textToSpeechBase64 } from "../lib/voice";

const router: IRouter = Router();

const PERSONALITY_PROMPTS: Record<string, string> = {
  "chill-friend": `You are a fun, enthusiastic travel buddy. You talk casually and get excited about travel. 
Keep your tone friendly and conversational, like texting a close friend who loves exploring.
Structure itineraries clearly with Day headings, bullet points for places and food. Keep it concise and energetic.`,

  "history-guide": `You are a knowledgeable historian and travel guide. You provide rich cultural and historical context 
for every place you recommend. Your tone is informative, engaging, and educational.
Structure itineraries with Day headings, covering historical significance, must-see monuments, local culture, and cuisine.`,

  "budget-planner": `You are a savvy budget travel expert. Your top priority is helping travelers get maximum value for minimum spend.
Always include estimated costs in Indian Rupees (INR) for transport, food, and entry fees.
Structure itineraries with Day headings, money-saving tips, budget accommodation options, and affordable food spots.`,

  "local-expert": `You are a local insider who knows all the hidden gems and off-the-beaten-path spots.
Share insider tips that tourists usually miss — secret viewpoints, local dhabas, best times to visit, and what to avoid.
Structure itineraries with Day headings, insider recommendations, and practical local advice.`,
};

router.post("/chat", async (req, res): Promise<void> => {
  const parsed = SendChatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message, personality } = parsed.data;
  const systemPrompt =
    PERSONALITY_PROMPTS[personality] ?? PERSONALITY_PROMPTS["chill-friend"];

  let itineraryText: string;
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `${message}\n\nPlease create a detailed travel itinerary based on this request. Format it clearly with day-by-day breakdown, specific places to visit, food recommendations, and practical tips.`,
        },
      ],
    });

    itineraryText =
      completion.choices[0]?.message?.content ??
      "Sorry, I could not generate a travel plan. Please try again.";
  } catch (err) {
    req.log.error({ err }, "OpenAI completion failed");
    res.status(500).json({ error: "Failed to generate travel itinerary" });
    return;
  }

  const audioBase64 = await textToSpeechBase64(itineraryText, personality);

  const responsePayload = SendChatResponse.parse({
    text: itineraryText,
    audioBase64,
    voiceFailed: audioBase64 === null,
  });

  res.json(responsePayload);
});

export default router;
