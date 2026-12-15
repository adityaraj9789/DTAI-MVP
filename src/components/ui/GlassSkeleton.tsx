export function GlassSkeleton({ className = 'h-24 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-3xl glass-skeleton ${className}`}
    />
  );
}
