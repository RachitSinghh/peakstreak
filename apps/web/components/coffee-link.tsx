import { Coffee } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

const COFFEE_URL = "https://buymeacoffee.com/rachitsingz"

export function CoffeeLink({ className }: { className?: string }) {
  return (
    <a
      href={COFFEE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "border-border bg-card hover:border-primary/40 text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        className
      )}
    >
      <Coffee className="size-3.5" />
      Buy me a coffee
    </a>
  )
}
