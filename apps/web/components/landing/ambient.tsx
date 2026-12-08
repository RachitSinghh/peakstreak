export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className="absolute inset-0 opacity-40 dark:opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(40% 50% at 15% 10%, #b3f3d8, transparent), radial-gradient(40% 50% at 85% 5%, #d8c9ff, transparent), radial-gradient(45% 50% at 50% 30%, #b8d1ff, transparent)",
          maskImage: "linear-gradient(to bottom, #000 40%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 40%, transparent)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(var(--border) 1.5px, transparent 1.5px)",
          backgroundSize: "24px 24px",
          maskImage: "radial-gradient(120% 90% at 50% 0%, #000 25%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(120% 90% at 50% 0%, #000 25%, transparent 75%)",
        }}
      />
    </div>
  )
}
