export function CourseProgress({ percent }: { percent: number }) {
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label="Course progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-secondary h-2 flex-1 overflow-hidden rounded-full"
      >
        <div className="bg-brand h-full rounded-full" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-muted-foreground font-mono text-xs">{percent}%</span>
    </div>
  )
}
