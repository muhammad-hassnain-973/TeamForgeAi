import logging
from app.services.ai.client import get_openai_client
from app.services.ai.schemas import ProjectArchitectureSchema

logger = logging.getLogger(__name__)

def generate_project_architecture(
    idea_text: str,
    leader_skills: list[str],
    project_name: str,
    hackathon_name: str,
    team_size: int,
) -> ProjectArchitectureSchema:
    """Use OpenAI to generate a practical architecture for a hackathon project."""
    ai_client = get_openai_client()
    
    skills_str = ", ".join(leader_skills) if leader_skills else "No specific skills selected yet."
    
    prompt = (
        f"Generate a software architecture specification for the project '{project_name}' "
        f"at {hackathon_name}. The leader expects a team of {team_size} member(s).\n\n"
        f"Project idea:\n"
        f"'{idea_text}'\n\n"
        f"The project leader has the following skills:\n"
        f"{skills_str}\n\n"
        f"Recommend a tailored technology stack (e.g. databases, languages, frameworks, hosting) "
        f"incorporating or complementing their existing skills with detailed reasons. "
        f"Provide a clear problem statement and a set of key MVP features to build."
    )

    def _call() -> ProjectArchitectureSchema:
        completion = ai_client._client.responses.parse(
            model=ai_client.settings.openai_model,
            input=[
                {"role": "system", "content": "You are an expert software architect and technical lead."},
                {"role": "user", "content": prompt}
            ],
            text_format=ProjectArchitectureSchema,
        )
        if completion.output_parsed is None:
            raise ValueError("OpenAI returned no structured architecture")
        return completion.output_parsed

    try:
        res = ai_client._call_with_retry(_call)
        if res is None:
            raise ValueError("Parsed response is None")
        return res
    except Exception as e:
        logger.error("AI Architect generation failed: %s", e)
        raise e
