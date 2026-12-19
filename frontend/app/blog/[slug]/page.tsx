import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { blogArticlePage } from "@/config/pages";
import { getCollection } from "@/lib/server/content";
import { pageMetadata } from "@/lib/seo";

/** Articles are built at deploy time; ones added later in the admin panel render on first visit. */
export async function generateStaticParams() {
  return (await getCollection("blog")).map((a) => ({ slug: a.slug }));
}

async function findArticle(slug: string) {
  return (await getCollection("blog")).find((a) => a.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const a = await findArticle(slug);
  return a ? pageMetadata(`/blog/${slug}`, { entry: blogArticlePage(a) }) : { title: "Article not found" };
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const a = await findArticle(slug);
  if (!a) notFound();
  return (
    <>
      <PageHero
        path={`/blog/${slug}`}
        entry={blogArticlePage(a)}
        eyebrow={a.category}
        title={a.title}
        lead={a.intro}
        size="md"
      />
      <article className="container-page max-w-3xl py-12">
        {a.cover ? (
          <div className="relative mb-12 aspect-[16/9] overflow-hidden rounded-3xl border border-line bg-surface-2">
            <Image src={a.cover} alt="" fill sizes="(min-width:768px) 48rem, 100vw" className="object-cover" priority />
          </div>
        ) : null}
        {a.sections.map((s, i) => (
          <section key={i} className="mb-10">
            <h2 className="text-2xl font-semibold text-text">{s.title}</h2>
            <p className="mt-4 text-base leading-8 whitespace-pre-line text-text-muted">{s.body}</p>
          </section>
        ))}
        <div className="mt-12 flex flex-wrap gap-5 border-t border-line pt-7">
          <Link href="/blog" className="text-sm font-medium text-primary">
            ← Back to the notebook
          </Link>
          <Link href="/build-your-proposal" className="text-sm font-medium text-primary">
            Discuss your project →
          </Link>
        </div>
      </article>
    </>
  );
}
