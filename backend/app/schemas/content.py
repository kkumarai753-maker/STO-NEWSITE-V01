"""Schemas for website content edited in the admin panel.

Every document is validated before it is stored, so the website can trust what
it reads. Image fields hold a site path: a built-in file ("/banners/x.webp") or
an uploaded image ("/media/<id>").
"""

from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, model_validator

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
    details_heading: Text = ""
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


class HappyClientsSettings(Doc):
    """Heading of the Happy clients section (the cards are the testimonials collection)."""

    kicker: Text = "Happy clients"
    title: Required = "Businesses we've built for,"
    title_accent: Text = "in their words"
    button_label: Text = "See our work"
    button_link: Link = "/gallery"
    max_items: int = Field(default=6, ge=3, le=12)


class OffersSettings(Doc):
    """Heading of the Offers & events section (the items are the offers collection)."""

    kicker: Text = "Offers & events"
    title: Required = "What's new at Sunrise"


FEEDBACK_SERVICES = ["Website", "Software / CRM", "AI tools", "Social media & ads", "Other"]


class Choice(Doc):
    value: Required


class FeedbackPage(Doc):
    """Wording of the client feedback form and its thank-you screen."""

    banner_image: Image = "/images/feedback/feedback-banner.webp"
    banner_alt: Text = "Your feedback matters: Sunrise Tech Origin"
    kicker: Text = "Your feedback"
    title: Required = "How did we do?"
    intro: Text = "Two minutes of your time helps us serve you and other businesses better. Every answer is read by our team."
    box_title: Text = "Loved working with us?"
    box_text: Text = "Tick \u201cYou may show my feedback\u201d and you could be featured in our Happy clients section, with a link to your website."
    rating_label: Required = "Overall, how happy are you?"
    services_label: Required = "Which service did you use?"
    services: list[Choice] = Field(
        default_factory=lambda: [Choice(value=v) for v in FEEDBACK_SERVICES], min_length=1, max_length=10
    )
    liked_label: Required = "What did you like most?"
    improve_label: Required = "What could we do better?"
    recommend_label: Required = "How likely are you to recommend us to a friend? (0\u201310)"
    consent_label: Required = "You may show my feedback on sunrisetechorigin.com with my name and business."
    button: Required = "Send feedback"
    thanks_title: Required = "Thank you, {name}!"
    thanks_text: Text = "Your feedback reached our team. It means a lot to us, and we read every word."
    social_title: Text = "Stay connected with Sunrise Tech Origin"
    social_text: Text = "Offers, festival greetings and our latest work, first on our social pages."


class ReelsSettings(Doc):
    """Texts of the reels row on the home page and the /reels page."""

    kicker: Text = "Sunrise reels"
    title: Required = "Our work, in 30 seconds"
    intro: Text = "Client launches, festival greetings and quick tips. Tap a reel to watch."
    home_button: Text = "See all reels"
    home_count: int = Field(5, ge=1, le=12)
    page_name: Required = "sunrisetechorigin"
    page_bio: Text = "We help small businesses build their complete digital presence."
    follow_label: Text = "Follow on Instagram"
    quote_label: Text = "Get a quote"
    quote_link: Link = "/contact"


class InternationalSettings(Doc):
    """Visitors from outside India: country switcher, price display and the Arabic version."""

    show_switcher: bool = True
    arabic_enabled: bool = True
    quote_label: Required = "Get a quote"
    quote_label_ar: Required = "اطلب عرض سعر"


SETTINGS: dict[str, type[Doc]] = {
    "business": BusinessInfo,
    "hero": HeroSettings,
    "forms": FormSettings,
    "notifications": NotificationSettings,
    "home_services": HomeServices,
    "happy_clients": HappyClientsSettings,
    "offers_section": OffersSettings,
    "feedback_page": FeedbackPage,
    "reels_section": ReelsSettings,
    "international": InternationalSettings,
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
    project: Text = ""
    rating: int = Field(default=5, ge=1, le=5)
    website: Link = ""


class OfferItem(Doc):
    """An offer, festival greeting or event. Shown only between its start and end dates."""

    kind: Literal["Offer", "Festival", "Event"] = "Offer"
    title: Required
    text: Annotated[LongText, StringConstraints(max_length=600)] = ""
    image: Image = ""
    start_date: date | None = None
    end_date: date | None = None
    button_label: Text = ""
    button_link: Link = ""
    # Also show it in the thin strip at the top of every page.
    banner: bool = False
    banner_text: Text = ""

    @model_validator(mode="after")
    def dates_in_order(self) -> "OfferItem":
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("The end date must be on or after the start date.")
        return self


VIDEO_HOSTS = ("youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "instagram.com", "www.instagram.com")
REEL_CATEGORIES = ("Client work", "Offers", "Festivals", "Tips", "Events", "Demos", "Behind the scenes")


def _video_link(value: str) -> str:
    """An uploaded video (Vercel Blob), a built-in video (/videos/...), or a YouTube /
    Instagram link. Nothing else is embedded."""
    from urllib.parse import urlsplit

    if value.startswith("/videos/") and ".." not in value and "//" not in value:
        return value
    parts = urlsplit(value)
    host = (parts.hostname or "").lower()
    if parts.scheme == "https" and (host.endswith(".public.blob.vercel-storage.com") or host in VIDEO_HOSTS):
        return value
    raise ValueError("Upload a video, or paste a YouTube Shorts or Instagram reel link.")


VideoLink = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500), AfterValidator(_video_link)]


class ReelItem(Doc):
    video: VideoLink
    cover: Image = ""
    caption: Required
    category: Literal[REEL_CATEGORIES] = "Client work"  # type: ignore[valid-type]
    button_label: Text = ""
    button_link: Link = ""
    home: bool = True


class LiveDemo(Doc):
    """A live project card in "Our work, live on the web" (home page and /templates)."""

    name: Required
    group: Literal["Websites", "AI products", "Business software"]
    category: Required
    description: Annotated[Text, StringConstraints(min_length=1)]
    url: Annotated[Link, StringConstraints(min_length=1)]
    image: Image = ""
    image_alt: Text = ""
    badge: Annotated[str, StringConstraints(strip_whitespace=True, max_length=40)] = ""
    # Up to three short feature chips, separated by commas.
    highlights: Text = ""
    login: bool = False


Translation = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]


class ArabicPhrase(Doc):
    """One Arabic translation: website text in English, exactly as shown, and its Arabic version."""

    english: Translation
    arabic: Translation


COLLECTIONS: dict[str, type[Doc]] = {
    "gallery": GalleryItem,
    "blog": BlogPost,
    "faq": FaqItem,
    "testimonials": Testimonial,
    "offers": OfferItem,
    "reels": ReelItem,
    "live_demos": LiveDemo,
    "arabic_phrases": ArabicPhrase,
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

