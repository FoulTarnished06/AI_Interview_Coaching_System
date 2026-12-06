from tests.conftest import new_session

RESUME = """Nikhil Example
Projects
- Built a college attendance app with React and FastAPI used by 300 students
- Developed a cricket score predictor in Python with scikit-learn
Skills: Python, SQL, React
"""


def _pdf_with_text(text: str) -> bytes:
    """A tiny valid one-page PDF containing `text`, built by hand so tests need no extra library."""
    stream = f"BT /F1 12 Tf 50 750 Td ({text}) Tj ET".encode()
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for i, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += f"{i} 0 obj\n".encode() + body + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode()
    out += b"".join(f"{o:010d} 00000 n \n".encode() for o in offsets)
    out += f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF".encode()
    return bytes(out)


def test_create_and_list(client, user):
    s = new_session(client)
    assert len(s["questions"]) == 3
    assert all(q["kind"] == "main" for q in s["questions"])
    listed = client.get("/api/sessions").json()
    assert listed[0]["id"] == s["id"] and listed[0]["answered"] == 0


def test_resume_shapes_the_questions(client, user):
    s = new_session(client, resume_text=RESUME, job_description="We need React and SQL skills.")
    assert s["has_resume"] and s["has_job_description"]
    assert any("attendance app" in q["text"] or "cricket score" in q["text"] for q in s["questions"])


def test_resume_upload_reads_pdf_and_text(client, user):
    pdf = _pdf_with_text("Built a college attendance app with React and FastAPI for 300 students")
    r = client.post("/api/resume/read", files={"file": ("resume.pdf", pdf, "application/pdf")})
    assert r.status_code == 200, r.text
    assert "attendance app" in r.json()["text"]
    r = client.post("/api/resume/read", files={"file": ("resume.txt", RESUME.encode(), "text/plain")})
    assert r.status_code == 200 and "cricket" in r.json()["text"]
    r = client.post("/api/resume/read", files={"file": ("resume.docx", b"PK\x03\x04", "application/zip")})
    assert r.status_code == 415
    r = client.post("/api/resume/read", files={"file": ("empty.txt", b"hi", "text/plain")})
    assert r.status_code == 422


def test_answer_and_try_again_keeps_previous_score(client, user):
    s = new_session(client)
    q = s["questions"][0]
    url = f"/api/sessions/{s['id']}/questions/{q['id']}/answer"
    first = client.post(url, json={"text": "Um, I built a project. It was good."}).json()["answer"]
    second = client.post(url, json={"text": "First I gathered requirements, then I built an app used by 300 students, so the result was faster attendance."}).json()["answer"]
    prev = second["feedback"]["previous_attempt"]
    assert prev["overall_score"] == first["overall_score"]
    assert set(prev["scores"]) == set(first["scores"])


def test_staged_voice_answer_keeps_metrics(client, user):
    s = new_session(client)
    q = s["questions"][0]
    metrics = {"wpm": 140, "filler_count": 1, "fillers": [], "pauses": [], "voice_score": 8, "tips": []}
    r = client.post(f"/api/sessions/{s['id']}/questions/{q['id']}/answer",
                    json={"text": "I built an attendance app with React for 300 students.", "source": "voice", "voice_metrics": metrics})
    a = r.json()["answer"]
    assert a["source"] == "voice" and a["voice_metrics"]["wpm"] == 140


def test_follow_up_goes_right_after_its_question(client, user):
    s = new_session(client)
    first, second = s["questions"][0], s["questions"][1]
    url = f"/api/sessions/{s['id']}/questions/{first['id']}"
    assert client.post(f"{url}/follow-up").status_code == 409  # not answered yet
    client.post(f"{url}/answer", json={"text": "We migrated the dashboard from jQuery to React and cut load time by half."})
    s2 = client.post(f"{url}/follow-up").json()
    qs = s2["questions"]
    assert len(qs) == 4
    assert qs[1]["kind"] == "follow_up" and qs[1]["parent_id"] == first["id"]
    assert "jQuery to React" in qs[1]["text"] or "dashboard" in qs[1]["text"]
    assert qs[2]["id"] == second["id"]
    assert [q["position"] for q in qs] == [0, 1, 2, 3]
    # asking again does not add a second one, and follow-ups don't get their own follow-ups
    assert len(client.post(f"{url}/follow-up").json()["questions"]) == 4
    client.post(f"/api/sessions/{s['id']}/questions/{qs[1]['id']}/answer", json={"text": "I wrote the migration plan myself."})
    assert client.post(f"/api/sessions/{s['id']}/questions/{qs[1]['id']}/follow-up").status_code == 409


def test_unknown_model_gives_a_clear_error(client, user):
    r = client.post("/api/sessions", json={"field": "Data Science", "model_id": "no-such-model"})
    assert r.status_code == 502 and "Unknown model" in r.json()["detail"]


def test_mock_metrics_and_delete(client, user):
    s = new_session(client, mode="mock")
    r = client.put(f"/api/sessions/{s['id']}/mock-metrics", json={"eye_contact_pct": 81.5, "duration_sec": 300})
    assert r.json()["mock_metrics"]["eye_contact_pct"] == 81.5
    assert client.delete(f"/api/sessions/{s['id']}").status_code == 204
    assert client.get(f"/api/sessions/{s['id']}").status_code == 404


def test_requests_get_a_reference_id(client, user):
    r = client.get("/api/sessions")
    assert len(r.headers["x-request-ref"]) == 8
