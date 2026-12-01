import Link from "next/link";
import { FaqList } from "@/components/faq/faq-list";
import { faqById } from "@/data/faq";
import { getServicePage, type ServicePage } from "@/data/service-pages";

/**
 * Answer-first content of a dedicated service page (Server Component):
 * explainer, optional table, offerings, examples, considerations, FAQs and
 * related services. Everything here is in the HTML so search engines and AI
 * assistants can read and quote it; the FAQ answers match the FAQPage markup.
 */
export function ServiceDetailSections({ service }: { service: ServicePage }) {
  const faqs = service.faqIds.map(faqById);
  const related = service.related
    .map((slug) => getServicePage(slug))
    .filter((s): s is ServicePage => Boolean(s));

  return (
    <div className="section-y-sm">
      <div className="container-page max-w-4xl space-y-16">
        <section aria-labelledby={`${service.slug}-explainer`}>
          <h2 id={`${service.slug}-explainer`} className="text-heading-2 text-text">
            {service.explainer.heading}
          </h2>
          <div className="mt-5 space-y-4 text-[1.0625rem] leading-relaxed text-text-muted">
            {service.explainer.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>

        {service.table ? (
          <section aria-label={service.table.caption} className="overflow-x-auto">
            <table className="w-full min-w-[32rem] border-collapse text-left text-[0.9375rem]">
              <caption className="mb-4 text-left font-semibold text-text">{service.table.caption}</caption>
              <thead>
                <tr>
                  {service.table.columns.map((c) => (
                    <th key={c} scope="col" className="border-b border-line-strong py-3 pr-4 font-semibold text-text">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {service.table.rows.map((row) => (
                  <tr key={row.join("|")}>
                    {row.map((cell, i) =>
                      i === 0 ? (
                        <th key={i} scope="row" className="border-b border-line py-3 pr-4 font-medium text-text">
                          {cell}
                        </th>
                      ) : (
                        <td key={i} className="border-b border-line py-3 pr-4 text-text-muted">
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}

        <section aria-labelledby={`${service.slug}-offerings`}>
          <h2 id={`${service.slug}-offerings`} className="text-heading-2 text-text">
            {service.offerings.heading}
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {service.offerings.items.map((item) => (
              <li key={item.title} className="rounded-2xl border border-line bg-white p-5">
                <h3 className="font-semibold text-text">
                  {item.href ? (
                    <Link href={item.href} className="underline-offset-4 hover:underline">
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-text-muted">{item.desc}</p>
              </li>
            ))}
          </ul>
        </section>

        {service.examples ? (
          <section aria-labelledby={`${service.slug}-examples`}>
            <h2 id={`${service.slug}-examples`} className="text-heading-2 text-text">
              {service.examples.heading}
            </h2>
            {service.examples.intro ? (
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-text-muted">{service.examples.intro}</p>
            ) : null}
            {(() => {
              const List = service.examples.ordered ? "ol" : "ul";
              return (
                <List
                  className={`mt-5 space-y-2 pl-6 text-[1.0625rem] leading-relaxed text-text-muted ${
                    service.examples.ordered ? "list-decimal" : "list-disc"
                  }`}
                >
                  {service.examples.items.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </List>
              );
            })()}
          </section>
        ) : null}

        <section aria-labelledby={`${service.slug}-considerations`}>
          <h2 id={`${service.slug}-considerations`} className="text-heading-2 text-text">
            {service.considerations.heading}
          </h2>
          <dl className="mt-6 space-y-5">
            {service.considerations.items.map((item) => (
              <div key={item.title}>
                <dt className="font-semibold text-text">{item.title}</dt>
                <dd className="mt-1 text-[0.9375rem] leading-relaxed text-text-muted">{item.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        {faqs.length ? (
          <section aria-labelledby={`${service.slug}-faq`}>
            <h2 id={`${service.slug}-faq`} className="mb-4 text-heading-2 text-text">
              Frequently asked questions
            </h2>
            <FaqList items={faqs} name={`faq-${service.slug}`} />
          </section>
        ) : null}

        {related.length ? (
          <nav aria-labelledby={`${service.slug}-related`}>
            <h2 id={`${service.slug}-related`} className="text-heading-2 text-text">
              Related services
            </h2>
            <ul className="mt-5 flex flex-wrap gap-3">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link
                    href={`/services/${r.slug}`}
                    className="inline-flex rounded-full border border-line-strong px-4 py-2 text-sm text-text hover:border-text/40"
                  >
                    {r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </div>
  );
}

/** Links from a category page to its dedicated service pages. */
export function ServiceGuideLinks({ services }: { services: ServicePage[] }) {
  if (!services.length) return null;
  return (
    <section aria-labelledby="service-guides" className="section-y-sm pt-0">
      <div className="container-page">
        <h2 id="service-guides" className="text-heading-2 text-text">
          Learn more about these services
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/services/${s.slug}`}
                className="block h-full rounded-2xl border border-line bg-white p-5 transition-colors hover:border-text/30"
              >
                <span className="font-semibold text-text">{s.name}</span>
                <span className="mt-2 block text-[0.9375rem] leading-relaxed text-text-muted">{s.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
