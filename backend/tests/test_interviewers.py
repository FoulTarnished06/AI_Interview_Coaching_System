import base64

# A real 1x1 PNG
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")


def test_photo_upload_view_and_delete(client, user):
    status = client.get("/api/interviewers").json()
    assert status["photos"] == {"asha": False, "arjun": False}
    assert client.get("/api/interviewers/asha/photo").status_code == 404
    r = client.post("/api/interviewers/asha/photo", files={"image": ("me.png", PNG, "image/png")})
    assert r.status_code == 201
    got = client.get("/api/interviewers/asha/photo")
    assert got.status_code == 200 and got.content == PNG
    assert client.get("/api/interviewers").json()["photos"]["asha"] is True
    assert client.delete("/api/interviewers/asha/photo").status_code == 204
    assert client.get("/api/interviewers/asha/photo").status_code == 404


def test_photo_rejects_non_images_and_unknown_people(client, user):
    r = client.post("/api/interviewers/asha/photo", files={"image": ("x.png", b"not an image", "image/png")})
    assert r.status_code == 400
    assert client.get("/api/interviewers/bob/photo").status_code == 404


def test_generating_without_a_key_explains_why(client, user):
    r = client.post("/api/interviewers/arjun/photo/generate")
    assert r.status_code == 400 and "OpenAI key" in r.json()["detail"]
