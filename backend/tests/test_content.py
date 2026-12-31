import base64

API = "/api/v1"
PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)
BUSINESS = {
    "email": "info@example.com",
    "phone": "+91 87668 03990",
    "whatsapp_number": "918766803990",
    "whatsapp_message": "Hi",
    "location": "Nagpur",
    "hours": "Mon–Sat 9–7",
    "socials": [{"label": "Instagram", "icon": "instagram", "href": "https://instagram.com/x"}],
}
FAQ = {"topic": "services", "question": "What do you do?", "answer": "Websites and software."}


def test_admin_content_needs_a_session(client):
    assert client.get(f"{API}/admin/settings/business").status_code == 401
    assert client.post(f"{API}/admin/collections/faq", json={"data": FAQ}).status_code == 401


def test_settings_are_validated_saved_and_public(admin_client):
    assert admin_client.get(f"{API}/content/settings/business").json()["value"] is None
    bad = admin_client.post(f"{API}/admin/settings/business", json={**BUSINESS, "email": "nope"})
    assert bad.status_code == 422
    assert "email" in bad.json()["detail"]
    res = admin_client.post(f"{API}/admin/settings/business", json=BUSINESS)
    assert res.status_code == 200, res.text
    assert admin_client.get(f"{API}/content/settings/business").json()["value"]["phone"] == "+91 87668 03990"
    assert admin_client.post(f"{API}/admin/settings/nope", json={}).status_code == 404
    assert admin_client.post(f"{API}/admin/settings/business/reset").status_code == 204
    assert admin_client.get(f"{API}/content/settings/business").json()["value"] is None


def test_home_services_section_is_validated(admin_client):
    category = {"title": "Websites", "items": [{"name": "Business website", "icon": "building", "href": "/services"}]}
    doc = {
        "title": "Your goals.",
        "website": category,
        "software": category,
        "ai": category,
        "marketing": {**category, "photo": "/images/home/team.jpg"},
    }
    res = admin_client.post(f"{API}/admin/settings/home_services", json=doc)
    assert res.status_code == 200, res.text
    assert admin_client.get(f"{API}/content/settings/home_services").json()["value"]["partner"]["show"] is True

    bad_icon = {**doc, "ai": {"title": "AI", "items": [{"name": "Bot", "icon": "rocket"}]}}
    assert admin_client.post(f"{API}/admin/settings/home_services", json=bad_icon).status_code == 422
    bad_link = {**doc, "software": {**category, "href": "javascript:alert(1)"}}
    assert admin_client.post(f"{API}/admin/settings/home_services", json=bad_link).status_code == 422
    bad_photo = {**doc, "marketing": {**category, "photo_2": "https://evil.example/x.jpg"}}
    assert admin_client.post(f"{API}/admin/settings/home_services", json=bad_photo).status_code == 422


def test_links_cannot_run_scripts(admin_client):
    slide = {"image": "/banners/a.webp", "title": "Hi", "href": "javascript:alert(1)"}
    res = admin_client.post(f"{API}/admin/settings/hero", json={"slides": [slide]})
    assert res.status_code == 422
    slide["href"] = "/contact"
    assert admin_client.post(f"{API}/admin/settings/hero", json={"slides": [slide]}).status_code == 200


def test_collection_crud_publish_and_reorder(admin_client):
    first = admin_client.post(f"{API}/admin/collections/faq", json={"data": FAQ}).json()
    second = admin_client.post(
        f"{API}/admin/collections/faq", json={"data": {**FAQ, "question": "Second?"}, "published": False}
    ).json()
    public = admin_client.get(f"{API}/content/collections/faq").json()
    assert [i["id"] for i in public] == [first["id"]]  # drafts stay hidden

    res = admin_client.post(f"{API}/admin/collections/faq/reorder", json={"ids": [second["id"], first["id"]]})
    assert [i["id"] for i in res.json()] == [second["id"], first["id"]]

    upd = admin_client.post(
        f"{API}/admin/collections/faq/{second['id']}", json={"data": {**FAQ, "question": "Now live"}, "published": True}
    )
    assert upd.json()["data"]["question"] == "Now live"
    assert len(admin_client.get(f"{API}/content/collections/faq").json()) == 2

    assert admin_client.post(f"{API}/admin/collections/faq/{first['id']}/delete").status_code == 204
    assert admin_client.get(f"{API}/admin/collections/gallery/{second['id']}").status_code == 404


def test_import_only_into_an_empty_collection_and_slugs_are_unique(admin_client):
    post = {"slug": "hello-world", "category": "News", "title": "Hello", "intro": "Hi", "sections": [{"title": "A", "body": "B"}]}
    res = admin_client.post(f"{API}/admin/collections/blog/import", json={"items": [{"data": post}]})
    assert res.status_code == 201
    again = admin_client.post(f"{API}/admin/collections/blog/import", json={"items": [{"data": post}]})
    assert again.status_code == 409
    dup = admin_client.post(f"{API}/admin/collections/blog", json={"data": post})
    assert dup.status_code == 409


def test_media_upload_serve_and_protect_in_use(admin_client):
    res = admin_client.post(
        f"{API}/admin/media", files={"file": ("photo.png", PNG, "image/png")}, data={"alt": "A dot"}
    )
    assert res.status_code == 201, res.text
    media = res.json()
    assert media["content_type"] == "image/png" and media["url"] == f"/media/{media['id']}"

    served = admin_client.get(f"{API}/media/{media['id']}")
    assert served.status_code == 200 and served.content == PNG
    assert "immutable" in served.headers["cache-control"]

    fake = admin_client.post(f"{API}/admin/media", files={"file": ("x.png", b"<svg onload=alert(1)>", "image/png")})
    assert fake.status_code == 415

    item = {"kind": "Website templates", "title": "Site", "image": media["url"], "alt": "Site"}
    admin_client.post(f"{API}/admin/collections/gallery", json={"data": item})
    blocked = admin_client.post(f"{API}/admin/media/{media['id']}/delete")
    assert blocked.status_code == 409 and "gallery" in blocked.json()["detail"]
    assert admin_client.post(f"{API}/admin/media/{media['id']}/delete?force=true").status_code == 204
    assert admin_client.get(f"{API}/media/{media['id']}").status_code == 404


def test_notes_export_and_reply_needs_email(admin_client):
    contact = admin_client.post(
        f"{API}/contacts",
        json={"name": "=HYPERLINK(1)", "email": "a@example.com", "phone": "", "message": "Need a website please"},
    ).json()
    note = admin_client.post(f"{API}/admin/contacts/{contact['id']}/notes", json={"body": "Called back"})
    assert note.status_code == 201 and note.json()["author"] == "Ada Admin"
    assert len(admin_client.get(f"{API}/admin/contacts/{contact['id']}/notes").json()) == 1
    assert admin_client.get(f"{API}/admin/contacts/{contact['id']}").json()["email"] == contact["email"]

    reply = admin_client.post(f"{API}/admin/contacts/{contact['id']}/reply", json={"subject": "Hi", "body": "Thanks"})
    assert reply.status_code == 503  # email not set up in tests

    csv = admin_client.get(f"{API}/admin/contacts-export")
    assert csv.status_code == 200 and csv.headers["content-type"].startswith("text/csv")
    assert "'=HYPERLINK(1)" in csv.text  # formula neutralised

    assert admin_client.post(f"{API}/admin/contacts/{contact['id']}/delete").status_code == 204


def test_new_enquiry_sends_alert_and_thank_you(admin_client, engine, monkeypatch):
    from sqlalchemy.orm import sessionmaker

    from app.services import contact_service, mailer

    sent = []
    monkeypatch.setattr(mailer, "is_configured", lambda: True)
    monkeypatch.setattr(mailer, "send_email", lambda **kw: sent.append(kw) or True)
    monkeypatch.setattr(contact_service, "SessionLocal", sessionmaker(bind=engine, expire_on_commit=False))

    admin_client.post(f"{API}/contacts", json={"name": "Asha Rao", "email": "asha@example.com", "phone": "", "message": "Need a website please"})
    to = {m["to"]: m for m in sent}
    assert "asha@example.com" in to and to["asha@example.com"]["subject"] == "Thank you for contacting Sunrise Tech Origin"
    assert to["asha@example.com"]["text"].startswith("Dear Asha Rao,")

    # Editable, and can be switched off from the admin panel.
    saved = admin_client.post(
        f"{API}/admin/settings/notifications",
        json={"auto_reply": False, "auto_reply_subject": "Thanks {name}", "auto_reply_message": "Hi {name}"},
    )
    assert saved.status_code == 200, saved.text
    sent.clear()
    admin_client.post(f"{API}/contacts", json={"name": "Ravi", "email": "ravi@example.com", "phone": "", "message": "Need an app built"})
    assert [m["to"] for m in sent if m["to"] == "ravi@example.com"] == []


def test_offers_are_validated(admin_client):
    url = f"{API}/admin/collections/offers"
    ok = {"kind": "Festival", "title": "Diwali offer", "start_date": "2026-11-01", "end_date": "2026-11-15", "banner": True}
    assert admin_client.post(url, json={"data": ok}).status_code in (200, 201)
    bad = {**ok, "end_date": "2026-10-01"}
    assert admin_client.post(url, json={"data": bad}).status_code == 422
    assert admin_client.post(url, json={"data": {**ok, "kind": "Party"}}).status_code == 422
    assert admin_client.post(f"{API}/admin/settings/feedback_page", json={"title": "How did we do?"}).status_code == 200


def test_feedback_details_saved_and_published_as_testimonial(admin_client):
    base = {"name": "Asha Rao", "email": "asha@example.com", "message": "Rating 5/5. Loved the new website!", "source": "feedback"}
    details = {"rating": 5, "business": "Rao Sweets", "service": "Website", "liked": "Fast, beautiful website.",
               "website": "https://raosweets.example", "consent": True}
    with_consent = admin_client.post(f"{API}/contacts", json={**base, "details": details}).json()
    without = admin_client.post(f"{API}/contacts", json={**base, "details": {**details, "consent": False}}).json()
    assert admin_client.get(f"{API}/admin/contacts/{with_consent['id']}").json()["details"]["business"] == "Rao Sweets"

    assert admin_client.post(f"{API}/admin/contacts/{without['id']}/publish-testimonial").status_code == 400
    assert admin_client.post(f"{API}/admin/contacts/{with_consent['id']}/publish-testimonial").status_code == 201
    card = admin_client.get(f"{API}/content/collections/testimonials").json()[0]["data"]
    assert card["quote"] == "Fast, beautiful website." and card["company"] == "Rao Sweets"
    assert card["project"] == "Website" and card["rating"] == 5 and card["website"] == "https://raosweets.example"

    too_many = {f"k{i}": "x" for i in range(25)}
    assert admin_client.post(f"{API}/contacts", json={**base, "details": too_many}).status_code == 422


def test_reels_validated_and_counted(admin_client):
    url = f"{API}/admin/collections/reels"
    blob = "https://abc123.public.blob.vercel-storage.com/reels/launch.mp4"
    for video in (blob, "https://www.youtube.com/shorts/abc123", "https://www.instagram.com/reel/XYZ/", "/videos/reels/a.mp4"):
        assert admin_client.post(url, json={"data": {"video": video, "caption": "Launch"}}).status_code in (200, 201)
    for video in ("https://evil.example.com/x.mp4", "http://youtu.be/abc", "javascript:alert(1)", "", "/videos/../etc", "/media/x"):
        assert admin_client.post(url, json={"data": {"video": video, "caption": "x"}}).status_code == 422
    assert admin_client.post(url, json={"data": {"video": blob, "caption": "x", "category": "Party"}}).status_code == 422

    reel = admin_client.get(f"{API}/content/collections/reels").json()[0]["id"]
    assert admin_client.post(f"{API}/content/reels/{reel}/view").json() == {"likes": 0, "views": 1}
    assert admin_client.post(f"{API}/content/reels/{reel}/like", json={"delta": 1}).json()["likes"] == 1
    assert admin_client.post(f"{API}/content/reels/{reel}/like", json={"delta": -1}).json()["likes"] == 0
    assert admin_client.post(f"{API}/content/reels/{reel}/like", json={"delta": -1}).json()["likes"] == 0
    assert admin_client.post(f"{API}/content/reels/{reel}/like", json={"delta": 5}).status_code == 422
    assert admin_client.get(f"{API}/content/reels/stats").json()[reel] == {"likes": 0, "views": 1}
    assert admin_client.post(f"{API}/content/reels/nope/view").status_code == 404
    assert admin_client.post(f"{API}/admin/settings/reels_section", json={"title": "Reels"}).status_code == 200


def test_live_demos_are_validated(admin_client):
    demo = {
        "name": "Aapki Pharmacy",
        "group": "Websites",
        "category": "Pharmacy & Healthcare",
        "description": "An online medical store with prescription upload.",
        "url": "https://medical-demo-site.example.workers.dev/",
        "image": "/templates/live/pharmacy.webp",
        "image_alt": "Pharmacy home page",
        "badge": "Demo website",
        "highlights": "Prescription upload, Cart, Home delivery",
        "login": False,
    }
    res = admin_client.post(f"{API}/admin/collections/live_demos", json={"data": demo})
    assert res.status_code in (200, 201), res.text
    public = admin_client.get(f"{API}/content/collections/live_demos").json()
    assert any(item["data"]["name"] == "Aapki Pharmacy" for item in public)
    assert admin_client.post(f"{API}/admin/collections/live_demos", json={"data": {**demo, "group": "Games"}}).status_code == 422
    assert admin_client.post(f"{API}/admin/collections/live_demos", json={"data": {**demo, "url": "javascript:alert(1)"}}).status_code == 422
    assert admin_client.post(f"{API}/admin/collections/live_demos", json={"data": {**demo, "url": ""}}).status_code == 422


def test_international_settings_and_arabic_phrases(admin_client):
    good = {"show_switcher": True, "arabic_enabled": True, "quote_label": "Get a quote", "quote_label_ar": "اطلب عرض سعر"}
    assert admin_client.post(f"{API}/admin/settings/international", json=good).status_code in (200, 201)
    assert admin_client.get(f"{API}/content/settings/international").json()["value"]["quote_label_ar"] == "اطلب عرض سعر"
    assert admin_client.post(f"{API}/admin/settings/international", json={**good, "quote_label": ""}).status_code == 422
    assert admin_client.post(f"{API}/admin/settings/international", json={**good, "price": "1"}).status_code == 422

    phrase = {"english": "Explore our services", "arabic": "استكشف خدماتنا"}
    res = admin_client.post(f"{API}/admin/collections/arabic_phrases", json={"data": phrase})
    assert res.status_code in (200, 201), res.text
    public = admin_client.get(f"{API}/content/collections/arabic_phrases").json()
    assert any(item["data"]["arabic"] == "استكشف خدماتنا" for item in public)
    assert admin_client.post(f"{API}/admin/collections/arabic_phrases", json={"data": {**phrase, "arabic": ""}}).status_code == 422
