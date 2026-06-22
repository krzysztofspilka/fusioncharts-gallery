export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <div className="flex items-center justify-between gap-3">
        <div className="h-4 w-48 animate-pulse rounded bg-surface2" />
        <div className="h-8 w-40 animate-pulse rounded-lg bg-surface2" />
      </div>
      <div className="mt-6 h-8 w-64 animate-pulse rounded bg-surface2" />
      <div className="mt-3 h-4 w-full max-w-2xl animate-pulse rounded bg-surface2" />
      <div className="mt-2 h-4 w-3/4 max-w-xl animate-pulse rounded bg-surface2" />
      <div className="mt-6 aspect-[16/10] w-full animate-pulse rounded-2xl border border-line bg-surface sm:aspect-[16/9]" />
    </div>
  );
}
