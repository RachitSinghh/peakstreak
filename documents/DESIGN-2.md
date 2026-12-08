# PeakStreak design system 2 (Dodo-inspired)

Supersedes the dark lavender system in DESIGN.md. Tokens live in `packages/ui/src/styles/globals.css`.

## Theme
Light and dark via `next-themes` (class strategy, system default). Toggle: `components/theme-toggle.tsx`.

| Token | Light | Dark |
|---|---|---|
| background | #ffffff | #0e0d0d |
| foreground | #00160d | #fafafa |
| card | #ffffff | #161515 |
| secondary / muted | #fafafa / #f5f5f5 | #1b1a1a |
| accent (hover) | #f0f0f0 | #242323 |
| muted-foreground | #666666 | #a3a3a3 |
| border | #e5e5e5 | #2a2929 |
| primary | #c6fe1e | #c6fe1e |
| primary-foreground | #00160d | #00160d |
| brand (lime as text or data) | #4d7c0f | #c6fe1e |
| destructive | #d80027 | #f0405f |

Lime is a fill only. Text and data marks that need lime use `text-brand` and `bg-brand`, because lime on white fails contrast.

## Type
Headings: Space Grotesk (stand-in for ApfelGrotezk), weight 500, tracking -0.04em from 40px up. Body: Inter. Mono: JetBrains Mono.

## Shape
Radius: sm 4px, md 8px (buttons, inputs, menus), lg and xl 16px (cards). Pills only for badges.

## Depth
Flat tonal layers with a 1px border. No resting card shadow. Hover is a tonal shift, never a lift.

## Background
Page body carries a 24px dot grid at 14% foreground. The hero adds a pastel mint, lavender and blue wash.

## Components
- Button: 40px high, 20px padding, heading font. Primary is lime and goes to #bfeb3b on hover.
- Card: 16px radius, 24px padding, 1px border.
- Input: 40px high, 8px radius, 2px lime focus ring.
