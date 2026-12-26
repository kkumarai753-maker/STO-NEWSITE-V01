"""Schemas for website content edited in the admin panel.

Every document is validated before it is stored, so the website can trust what
it reads. Image fields hold a site path: a built-in file ("/banners/x.webp") or
an uploaded image ("/media/<id>").
"""

from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.schemas.contact import EMAIL_PATTERN, UtcDatetime

Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=4000)]
Required = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]


def _site_path_or_url(value: str) -> str:
    """Links may be site paths, https URLs, mailto: or tel:. Nothing else (no javascript:)."""
    if value == "" or value.startswith(("/", "https://", "http://", "mailto:", "tel:", "#")):
        if value.startswith("//"):
            raise ValueError("Use a full https:// address or a path starting with one /.")
        return value
    raise ValueError("Use a page path like /contact, or a full https:// address.")


def _image_path(value: str) -> str:
    if value == "" or (value.startswith("/") and not value.startswith("//")):
        return value
    raise ValueError("Pick an image from the media library or a built-in image path.")


Link = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500), AfterValidator(_site_path_or_url)]
Image = Annotated[str, StringConstraints(strip_whitespace=True, max_length=300), AfterValidator(_image_path)]
# CSS object-position, e.g. "64% 22%" or "center". Kept to safe characters.
Focus = Annotated[str, StringConstraints(strip_whitespace=True, max_length=24, pattern=r"^[a-z0-9%. ]*$")]


class Doc(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


# ---- Settings (one document per key) ---------------------------------------------

class SocialLink(Doc):
    label: Required
    icon: Literal["instagram", "facebook", "linkedin", "x", "threads", "whatsapp", "youtube", "website", "email"]
    href: Annotated[Link, StringConstraints(min_length=1)]


class BusinessInfo(Doc):
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    phone: str = Field(max_length=24, pattern=r"^\+?[0-9 ()-]{7,24}$")
    whatsapp_number: str = Field(max_length=16, pattern=r"^[0-9]{8,15}$")
    whatsapp_message: Text = ""
    location: Required
    hours: Required
    socials: list[SocialLink] = Field(default_factory=list, max_length=12)


class HeroSlide(Doc):
    image: Annotated[Image, StringConstraints(min_length=1)]
    focus_mobile: Focus = "center"
    focus_desktop: Focus = "center"
    label: Text = ""
    title: Required
    description: Text = ""
    button: Text = ""
    href: Link = ""


class HeroSettings(Doc):
    slides: list[HeroSlide] = Field(min_length=1, max_length=8)
    seconds: int = Field(default=7, ge=3, le=30)


class FormTopic(Doc):
    label: Required


class FormSettings(Doc):
    """Wording and choices of the enquiry forms (fields themselves stay fixed so
    every submission still reaches the admin in the same shape)."""

    topics: list[FormTopic] = Field(default_factory=list, max_length=20)
    contact_heading: Text = ""
    contact_intro: Text = ""
    message_label: Text = ""
    message_placeholder: Text = ""
    submit_label: Text = ""
    thank_you: Text = ""
    phone_required: bool = False


DEFAULT_AUTO_REPLY_SUBJECT = "Thank you for contacting Sunrise Tech Origin"
DEFAULT_AUTO_REPLY_MESSAGE = """Dear {name},

Thank you for contacting Sunrise Tech Origin. We have received your enquiry, and a member of our team will get back to you within 24 hours.

If your requirement is urgent, simply reply to this email and we will prioritise it.

Warm regards,
Team Sunrise Tech Origin
https://sunrisetechorigin.com"""


class NotificationSettings(Doc):
    enabled: bool = True
    recipient: str = Field(default="", max_length=254, pattern=r"^$|" + EMAIL_PATTERN)
    # Which submissions send an alert email.
    forms: list[Literal["contact", "home", "proposal", "callback", "feedback", "website"]] = Field(
        default_factory=lambda: ["contact", "home", "proposal", "callback", "feedback", "website"]
    )
    # Automatic thank-you email to the customer. {name} is replaced by their name.
    auto_reply: bool = True
    auto_reply_forms: list[Literal["contact", "home", "proposal", "callback", "feedback", "website"]] = Field(
        default_factory=lambda: ["contact", "home", "proposal", "callback", "website"]
    )
    auto_reply_subject: str = Field(default=DEFAULT_AUTO_REPLY_SUBJECT, min_length=1, max_length=200)
    auto_reply_message: str = Field(default=DEFAULT_AUTO_REPLY_MESSAGE, min_length=1, max_length=4000)


ServiceIcon = Literal[
    "building", "cart", "image", "calendar", "graduation", "home", "users", "layers", "badge", "receipt",
    "box", "monitor", "message", "workflow", "plug", "cpu", "sparkles", "video", "megaphone", "trending",
]


class ServiceCard(Doc):
    """One card inside a service category (e.g. "E-commerce website")."""

    name: Required
    text: Text = ""
    icon: ServiceIcon = "sparkles"
    href: Link = ""


class ServiceCategory(Doc):
    label: Text = ""
    title: Required
    intro: Text = ""
    photo: Image = ""
    photo_2: Image = ""
    focus: Focus = "center"
    badge: Text = ""
    caption: Text = ""
    button: Text = ""
    href: Link = ""
    items: list[ServiceCard] = Field(default_factory=list, max_length=12)


class PartnerChip(Doc):
    label: Required


class HomePartner(Doc):
    show: bool = True
    label: Text = ""
    title: Text = ""
    text: Text = ""
    chips: list[PartnerChip] = Field(default_factory=list, max_length=8)
    button: Text = ""
    href: Link = ""
    note: Text = ""


class HomeServices(Doc):
    """The services section on the home page: heading, guide, four categories and the partner card."""

    kicker: Text = ""
    title: Required
    title_accent: Text = ""
    intro: Text = ""
    guide_photo: Image = ""
    guide_text: Text = ""
    guide_button: Text = ""
    website: ServiceCategory
    software: ServiceCategory
    ai: ServiceCategory
    marketing: ServiceCategory
    partner: HomePartner = Field(default_factory=HomePartner)


SETTINGS: dict[str, type[Doc]] = {
    "business": BusinessInfo,
    "hero": HeroSettings,
    "forms": FormSettings,
    "notifications": NotificationSettings,
    "home_services": HomeServices,
}


# ---- Collections (ordered items) --------------------------------------------------

class GalleryItem(Doc):
    kind: Literal["Website templates", "Software templates", "Social media templates"]
    title: Required
    caption: Text = ""
    image: Annotated[Image, StringConstraints(min_length=1)]
    alt: Required
    href: Link = ""
    download: Image = ""
    login: bool = False


class BlogSection(Doc):
    title: Required
    body: Annotated[LongText, StringConstraints(min_length=1)]


class BlogPost(Doc):
    slug: str = Field(min_length=3, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    category: Required
    title: Required
    intro: Annotated[Text, StringConstraints(min_length=1)]
    cover: Image = ""
    published_on: date | None = None
    sections: list[BlogSection] = Field(min_length=1, max_length=30)


class FaqLink(Doc):
    label: Required
    href: Annotated[Link, StringConstraints(min_length=1)]


class FaqItem(Doc):
    topic: Literal["services", "ai", "payments", "process", "ownership", "working"]
    question: Required
    answer: Annotated[LongText, StringConstraints(min_length=1)]
    links: list[FaqLink] = Field(default_factory=list, max_length=6)


class Testimonial(Doc):
    quote: Annotated[LongText, StringConstraints(min_length=1, max_length=1000)]
    name: Required
    role: Text = ""
    company: Text = ""
    photo: Image = ""


COLLECTIONS: dict[str, type[Doc]] = {
    "gallery": GalleryItem,
    "blog": BlogPost,
    "faq": FaqItem,
    "testimonials": Testimonial,
}


# ---- API shapes --------------------------------------------------------------------

class SettingRead(BaseModel):
    key: str
    value: dict | None
    updated_at: UtcDatetime | None = None


class ItemWrite(BaseModel):
    data: dict
    published: bool = True


class ItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    collection: str
    position: int
    published: bool
    data: dict
    updated_at: UtcDatetime


class ItemImport(BaseModel):
    items: list[ItemWrite] = Field(min_length=1, max_length=300)


class ReorderRequest(BaseModel):
    ids: list[str] = Field(min_length=1, max_length=500)


class MediaRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    content_type: str
    size: int
    alt: str
    created_at: UtcDatetime
    url: str = ""


class MediaUpdate(BaseModel):
    alt: Text = ""


class NoteCreate(BaseModel):
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]


class ReplyCreate(BaseModel):
    subject: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)]


class NoteRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    kind: str
    subject: str
    body: str
    author: str
    created_at: UtcDatetime


class EmailStatus(BaseModel):
    """Whether the API can send email (alerts and replies)."""

    configured: bool
    sender: str

