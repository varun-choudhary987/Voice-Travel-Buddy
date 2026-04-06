import { logger } from "./logger";

const VOICE_IDS: Record<string, string> = {
  "chill-friend": "21m00Tcm4TlvDq8ikWAM",
  "history-guide": "pNInz6obpgDQGcFmaJgB",
  "budget-planner": "TxGEqnHWrfWFTfGW9XjX",
  "local-expert": "ErXwobaYiN019PkySvjV",
};

export async function textToSpeechBase64(
  text: string,
  personality: string,
): Promise<string | null> {
  const apiKey = process.env.ELEVEN_API_KEY;
  if (!apiKey) {
    logger.warn("ELEVEN_API_KEY not set — skipping voice generation");
    return null;
  }

  const voiceId = VOICE_IDS[personality] ?? VOICE_IDS["chill-friend"];

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        }),
      },
    );

    if (!response.ok) {
      const errText = await response.text();
      logger.error(
        { status: response.status, body: errText },
        "ElevenLabs TTS request failed",
      );
      return null;
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    return buffer.toString("base64");
  } catch (err) {
    logger.error({ err }, "ElevenLabs TTS fetch error");
    return null;
  }
}
