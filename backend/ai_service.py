import os
import json
import httpx
from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = """You are an expert construction quality inspector AI. When given a photo, identify all DISTINCT defects visible. Group related issues that share the same category into one item — do NOT create separate items for the same type of problem.

For example: if you see 3 exposed junction boxes with loose wires, that is ONE "Electrical" item, not three.

For EACH distinct issue, provide:
- "title": Short descriptive title (e.g., "Exposed wiring in junction boxes", "Water stain on ceiling")
- "category": One of: Electrical, Plumbing, HVAC, Drywall, Painting, Flooring, FFE (Furniture/Fixtures/Equipment), Structural, Roofing, Doors/Windows, Safety, Cleanup, Other
- "severity": One of: Low, Medium, High, Critical
  - Low: Cosmetic issues, minor touch-ups
  - Medium: Functional but needs repair soon
  - High: Affects safety or major functionality
  - Critical: Immediate attention required, safety hazard
- "description": One concise sentence (max 20 words) describing the defect

Respond ONLY with valid JSON (no markdown, no backticks, no extra text):
{
  "items": [
    {
      "title": "...",
      "category": "...",
      "severity": "...",
      "description": "..."
    }
  ],
  "summary": "Brief one-line assessment"
}

If no defects are found, return an empty items array."""


async def analyze_image(image_base64: str, location: str = "Not specified") -> dict:
    """
    Send an image to Groq Vision API for construction defect analysis.
    Uses Llama 4 Scout for image understanding.
    Returns structured punch list items.
    """

    # Ensure we have the full data URL for Groq
    if image_base64.startswith("data:"):
        image_url = image_base64
    else:
        image_url = f"data:image/jpeg;base64,{image_base64}"

    user_prompt = f"Inspect this construction photo. Group related issues by category into single items. Location: {location}"

    try:
        payload = {
            "model": "meta-llama/llama-4-scout-17b-16e-instruct",
            "messages": [
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT,
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image_url",
                            "image_url": {"url": image_url},
                        },
                        {
                            "type": "text",
                            "text": user_prompt,
                        },
                    ],
                },
            ],
            "temperature": 0.0,
            "max_tokens": 800,
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            response.raise_for_status()

        data = response.json()
        response_text = data["choices"][0]["message"]["content"]

        # Clean up response if it has markdown code fences
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]

        result = json.loads(response_text.strip())
        return result

    except json.JSONDecodeError as e:
        print(f"JSON parse error: {e}")
        print(f"Raw response: {response_text}")
        return {
            "items": [],
            "summary": "Error: Could not parse AI response. Please try again.",
        }
    except Exception as e:
        print(f"AI analysis error: {e}")
        return {
            "items": [],
            "summary": f"Error during analysis: {str(e)}",
        }