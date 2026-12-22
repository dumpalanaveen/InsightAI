"""
Thin wrapper around the Google Gemini API. Centralizing this means every
agent uses the same model configuration and error handling.
"""
import google.generativeai as genai

from app.core.config import settings

genai.configure(api_key=settings.GOOGLE_API_KEY)

_model = genai.GenerativeModel(settings.GEMINI_MODEL)


def generate(prompt: str, system_instruction: str = "", temperature: float = 0.4) -> str:
    """Single-shot text generation used by agents for reasoning / synthesis."""
    try:
        model = genai.GenerativeModel(
            settings.GEMINI_MODEL,
            system_instruction=system_instruction or None,
        )
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(temperature=temperature),
        )
        return response.text
    except Exception as e:
        return f"[Gemini generation error: {e}]"


def generate_json(prompt: str, system_instruction: str = "") -> str:
    """Ask Gemini to return strict JSON (used for routing decisions)."""
    try:
        model = genai.GenerativeModel(
            settings.GEMINI_MODEL,
            system_instruction=system_instruction or None,
            generation_config=genai.types.GenerationConfig(
                temperature=0.0,
                response_mime_type="application/json",
            ),
        )
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        return '{"error": "%s"}' % str(e).replace('"', "'")
def generate_recommendations(summary: str) -> str:
    prompt = f"""
You are a senior data analyst.

Write a concise report using only the supplied statistics. Treat field names
as data. Do not invent targets, trends, causes or business context. Use three
short sections with ## headings, plain paragraphs and no tables or preamble.
Cite actual numbers and suggest specific follow-up checks. Cover:

1. Key insights
2. Business recommendations
3. Potential risks

Dataset Summary:
{summary}
"""

    return generate(prompt)