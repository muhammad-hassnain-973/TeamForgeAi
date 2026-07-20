import logging

from app.schemas.pitch import PitchContent, PitchSlide
from app.services.ai.client import get_openai_client

logger = logging.getLogger(__name__)


def _parse(prompt: str, schema: type[PitchContent] | type[PitchSlide]):
    client = get_openai_client()

    def call():
        response = client._client.responses.parse(
            model=client.settings.openai_model,
            input=[
                {"role": "system", "content": "You are a concise hackathon pitch coach. Use only supplied project facts; do not invent outcomes or metrics."},
                {"role": "user", "content": prompt},
            ],
            text_format=schema,
        )
        if response.output_parsed is None:
            raise ValueError("OpenAI returned no structured pitch content")
        return response.output_parsed

    return client._call_with_retry(call)


def generate_pitch(project: dict, tasks: list[dict]) -> PitchContent:
    prompt = (
        "Create a Devpost-ready write-up and a 5-8 slide pitch outline from these facts. "
        "Include the problem, solution, key features, technology, build plan/progress, and a clear close. "
        f"Project: {project}\nTask state: {tasks}"
    )
    try:
        return _parse(prompt, PitchContent)
    except Exception:
        logger.exception("Pitch generation failed")
        raise


def regenerate_slide(project: dict, tasks: list[dict], existing_slide: dict, instruction: str) -> PitchSlide:
    prompt = (
        f"Regenerate one pitch slide using this direction: {instruction}\n"
        f"Project: {project}\nTask state: {tasks}\nExisting slide: {existing_slide}\n"
        "Keep it concise and factually grounded."
    )
    return _parse(prompt, PitchSlide)
