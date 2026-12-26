import { Link } from "@/components/Link";
import { dashboardHref } from "@/lib/dashboards";
import { SOLUTIONS, solutionDashboards, type Solution } from "@/lib/solutions";
import { ArrowRightIcon } from "@/components/Icon";

export function SolutionsGallery() {
  return (
    <ul aria-label="Industries" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {SOLUTIONS.map((item, i) => (
        <SolutionTile key={item.slug} item={item} order={i} />
      ))}
    </ul>
  );
}

function SolutionTile({ item, order }: { item: Solution; order: number }) {
  const related = solutionDashboards(item);

  return (
    <li
      style={{ animationDelay: `${Math.min(order, 12) * 90}ms` }}
      className="pop-tile dash-enter flex flex-col overflow-hidden"
    >
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-bold text-ink">
          {item.title}
        </h2>
        <p className="mt-0.5 text-pretty text-note leading-[1.125rem] text-muted">{item.description}</p>
        <ul aria-label="Use cases" className="mt-3 flex flex-wrap gap-1.5">
          {item.useCases.map((tag) => (
            <li key={tag} className="rounded-md bg-surface2 px-2 py-0.5 text-note text-muted">
              {tag}
            </li>
          ))}
        </ul>
        {related.length > 0 && (
          <div className="mt-auto pt-3.5">
            <ul aria-label="Live dashboards" className="flex flex-col gap-0.5 border-t border-line pt-2.5">
              {related.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={dashboardHref(d.slug)}
                    className="group/link inline-flex min-h-6 items-center gap-1.5 text-note font-medium text-ink transition-colors hover:text-brand2"
                  >
                    {d.title}
                    <ArrowRightIcon size={13} className="text-dim transition group-hover/link:translate-x-0.5 group-hover/link:text-brand2" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </li>
  );
}
