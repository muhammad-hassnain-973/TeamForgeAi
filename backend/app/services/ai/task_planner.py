import logging

from app.schemas.tasks import TaskPlan
from app.services.ai.client import get_openai_client

logger = logging.getLogger(__name__)


def generate_task_plan(
    project_name: str,
    idea_text: str,
    architecture: dict,
    team_size: int,
    leader_skills: list[str],
) -> TaskPlan:
    """Generate a concise, implementation-ready MVP task plan from approved architecture."""
    client = get_openai_client()
    skills = ", ".join(leader_skills) if leader_skills else "No skills were specified."
    prompt = (
        f"Create a practical hackathon MVP task plan for '{project_name}'.\n"
        f"Project idea: {idea_text}\n"
        f"Planned team size: {team_size}\n"
        f"Leader skills: {skills}\n"
        f"Approved architecture: {architecture}\n\n"
        "Return 5-12 small, independently actionable tasks. Cover setup, the essential user flow, "
        "backend/data work where applicable, and testing/demo readiness. Do not invent features outside "
        "the approved MVP. Give each task a realistic estimate of 1-24 hours and a suggested skill."
    )

    def call() -> TaskPlan:
        response = client._client.responses.parse(
            model=client.settings.openai_model,
            input=[
                {"role": "system", "content": "You are an expert hackathon technical lead who scopes work tightly."},
                {"role": "user", "content": prompt},
            ],
            text_format=TaskPlan,
        )
        if response.output_parsed is None:
            raise ValueError("OpenAI returned no structured task plan")
        return response.output_parsed

    try:
        return client._call_with_retry(call)
    except Exception:
        logger.exception("Task plan generation failed")
        raise
