from openai import OpenAI
from app.core.config import settings
import json

class OpenAIService:
    def __init__(self):
        self.client = OpenAI(api_key=settings.OPENAI_API_KEY)

    def extract_personal_info(self, text: str) -> dict:
        messages = [
            {
                "role": "system",
                "content": """Extract the following information..."""  # Your existing prompt
            },
            {"role": "user", "content": text}
        ]
        return self._get_completion(messages)

    def chat_completion(self, conversation_history: list) -> str:
        return self._get_completion(conversation_history)

    def _get_completion(self, messages: list) -> any:
        response = self.client.chat.completions.create(
            model=settings.MODEL_NAME,
            messages=messages,
            max_tokens=200,
            temperature=0.1
        )
        return response.choices[0].message.content

openai_service = OpenAIService()