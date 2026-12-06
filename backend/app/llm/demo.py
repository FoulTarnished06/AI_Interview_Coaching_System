import json
import random
import re

from .base import LLMProvider

_FILLERS = re.compile(r"\b(um+|uh+|basically|actually|you know|sort of|kind of)\b", re.I)

_SAMPLE_QUESTIONS = [
    ("Tell me about yourself and why you are interested in this role.", "hr",
     ["Short background", "Relevant skills or projects", "Why this company and role"]),
    ("Describe a project you are proud of. What was your role and what was the result?", "behavioural",
     ["Situation and goal", "Your specific actions", "Measurable result", "What you learned"]),
    ("Tell me about a time you disagreed with a teammate. How did you handle it?", "behavioural",
     ["Context", "How you communicated", "Resolution", "Outcome for the team"]),
    ("Explain a core concept from your field to someone non-technical.", "technical",
     ["Clear simple definition", "Real-world analogy", "Why it matters"]),
    ("How would you approach a problem you have never seen before?", "technical",
     ["Clarify requirements", "Break the problem down", "Consider trade-offs", "Test and iterate"]),
    ("Where do you see yourself in three years?", "hr",
     ["Realistic goals", "Link to this role", "Growth mindset"]),
    ("Describe a time you failed and what you did next.", "behavioural",
     ["Honest description", "Ownership", "Corrective action", "Lesson applied later"]),
]


class DemoProvider(LLMProvider):
    """Offline stand-in for a real model, used to test the app without spending credits."""

    async def complete(self, system: str, user: str, max_tokens: int) -> str:
        if "TASK: FOLLOW_UP" in user:
            return json.dumps(self._follow_up(user))
        if "TASK: GENERATE_QUESTIONS" in user:
            match = re.search(r"Number of questions: (\d+)", user)
            count = int(match.group(1)) if match else 5
            round_match = re.search(r"Round type: (\w+)", user)
            wanted = round_match.group(1).lower() if round_match else "mixed"
            pool = [q for q in _SAMPLE_QUESTIONS if q[1] == wanted]
            pool += [q for q in _SAMPLE_QUESTIONS if q[1] != wanted]  # top up from others
            picks = pool[:count] if wanted != "mixed" else random.sample(pool, k=min(count, len(pool)))
            questions = [{"text": t, "category": c, "ideal_points": p} for t, c, p in picks]
            resume_items = self._resume_items(user)
            for i, item in enumerate(resume_items[: max(1, count // 2)]):
                if i < len(questions):
                    questions[i] = {
                        "text": f'Your resume mentions "{item}". Walk me through it: what was your part, and what was the result?',
                        "category": "behavioural",
                        "ideal_points": ["What the project or role was", "Your specific contribution", "A measurable result", "What you learned"],
                    }
            return json.dumps({"questions": questions})
        return json.dumps(self._evaluate(user))

    @staticmethod
    def _resume_items(user: str) -> list[str]:
        """Lines from the resume that look like projects or roles."""
        match = re.search(r"<resume>(.*?)</resume>", user, re.S)
        if not match:
            return []
        lines = [ln.strip(" -•*	") for ln in match.group(1).splitlines()]
        keywords = re.compile(r"project|built|developed|designed|intern|led|created|implemented|app|system", re.I)
        picks = [ln for ln in lines if 12 <= len(ln) <= 110 and keywords.search(ln)]
        return picks[:5]

    @staticmethod
    def _follow_up(user: str) -> dict:
        match = re.search(r"<answer>(.*?)</answer>", user, re.S)
        answer = match.group(1).strip() if match else ""
        clauses = [c.strip() for c in re.split(r"[.,;!?]", answer) if len(c.split()) >= 4]
        clauses = [c for c in clauses if not _FILLERS.match(c)]
        if clauses:
            phrase = " ".join(max(clauses, key=len).split()[:10])
            text = f'You said "{phrase}". What exactly was your part in that, and what would you do differently next time?'
        else:
            text = "Can you give me one specific example, with a number or a result, to back that up?"
        return {"text": text, "ideal_points": ["Your personal role", "A concrete detail or number", "A lesson or change you would make"]}

    @staticmethod
    def _evaluate(user: str) -> dict:
        match = re.search(r"<answer>(.*?)</answer>", user, re.S)
        answer = match.group(1).strip() if match else ""
        words = len(answer.split())
        fillers = len(_FILLERS.findall(answer))
        has_structure = any(k in answer.lower() for k in ("first", "then", "result", "because", "so that"))

        depth = min(10, 2 + words // 15)
        structure = 7 if has_structure else 4
        clarity = max(2, 8 - fillers)
        relevance = 6 if words > 20 else 3
        correctness = 6 if words > 40 else 4
        scores = {"relevance": relevance, "correctness": correctness, "structure": structure,
                  "depth": depth, "clarity": clarity}

        improvements = []
        if words < 60:
            improvements.append("Your answer is short. Add a concrete example with details.")
        if not has_structure:
            improvements.append("Use the STAR method: Situation, Task, Action, Result.")
        if fillers:
            improvements.append(f"You used {fillers} filler words. Pause instead of filling silence.")
        if not improvements:
            improvements.append("Add a measurable result, such as a number or percentage.")

        annotations = []
        for m in _FILLERS.finditer(answer):
            annotations.append({"quote": m.group(0), "kind": "cut", "note": "Cut the filler"})
        sentences = [x.strip() for x in re.split(r"(?<=[.!?])\s+", answer) if len(x.split()) >= 3]
        with_number = next((x for x in sentences if re.search(r"\d", x)), None)
        if with_number:
            annotations.append({"quote": " ".join(with_number.split()[:15]), "kind": "strong",
                                "note": "Good, a real number"})
        vague = next((x for x in sentences if x != with_number and not re.search(r"\d", x)), None)
        if vague:
            annotations.append({"quote": " ".join(vague.split()[:12]), "kind": "vague",
                                "note": "Make this specific"})

        return {
            "annotations": annotations,
            "scores": scores,
            "strengths": ["You answered the question directly."] if words > 20 else
                         ["You attempted the question."],
            "improvements": improvements,
            "missed_points": ["Demo mode cannot check content. Pick a real model for full feedback."],
            "improved_answer": "Demo mode does not write improved answers. "
                               "Select a real model to see a stronger version of your answer.",
        }
