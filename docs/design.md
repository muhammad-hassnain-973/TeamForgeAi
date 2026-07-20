<!-- design.md -->
# TeamForge AI — Design System

## 1. Design Principle
Clean, confident, "product" feeling — not a hackathon template look. Judges see a lot
of default ShadCN/Tailwind starter styling; a couple of deliberate choices below make
it feel considered instead of generated.

## 2. Color Palette
| Role | Color | Hex |
|---|---|---|
| Primary (brand) | Deep indigo | `#4F46E5` |
| Primary hover | Indigo-dark | `#4338CA` |
| Accent (AI moments only) | Warm amber | `#F59E0B` |
| Success | Emerald | `#10B981` |
| Danger | Rose | `#F43F5E` |
| Background (light) | Off-white | `#FAFAFA` |
| Background (dark) | Near-black slate | `#0F1117` |
| Surface / card | White / `#1A1D27` (dark) | — |
| Text primary | `#111827` / `#F3F4F6` (dark) | — |
| Text muted | `#6B7280` / `#9CA3AF` (dark) | — |
| Border | `#E5E7EB` / `#2A2E3A` (dark) | — |

**Usage rule:** amber is reserved *only* for AI-generated content (architecture
cards, task suggestions, pitch output) — it becomes a visual signal that "this came
from the AI," which reinforces the product's core differentiator during the demo.

## 3. Typography
- **Headings:** `Space Grotesk` (distinctive but still clean — avoids the generic
  Inter-everywhere look)
- **Body / UI:** `Inter` — highly legible at small sizes for dense UI (task cards,
  forms)
- **Monospace (code/JSON previews, if shown):** `JetBrains Mono`

| Style | Font | Size | Weight |
|---|---|---|---|
| H1 (page titles) | Space Grotesk | 32px | 600 |
| H2 (section headers) | Space Grotesk | 22px | 600 |
| H3 (card titles) | Space Grotesk | 16px | 500 |
| Body | Inter | 14px | 400 |
| Small / muted | Inter | 12px | 400 |
| Button label | Inter | 14px | 500 |

## 4. Theme & Spacing
- Base spacing unit: **4px**, scale in multiples (4, 8, 12, 16, 24, 32, 48)
- Border radius: **8px** for buttons/inputs, **12px** for cards — soft but not overly
  rounded
- Shadows: single soft shadow tier for cards — `0 1px 3px rgba(0,0,0,0.08)` in light
  mode, avoid heavy shadows in dark mode (use a 1px border instead)
- Default mode: **dark theme** as primary (reads better on a projector/screen-share
  during judging), light theme as a toggle-able secondary

## 5. Component Notes
- **AI output cards** (architecture, tasks, pitch): subtle amber left-border accent
  (3px) to distinguish "generated" content from user-entered content at a glance
- **Kanban columns:** consistent card height, skill-tag chips using muted background
  + primary-color text, not full-color fills (keeps the board calm, not noisy)
- **Compatibility score badge:** circular progress ring (not just a number) — small
  visual flourish for the team-matching screen, cheap to build, reads well on camera
- **Buttons:** primary = solid indigo; secondary = outline; destructive = rose outline,
  never solid (reduces accidental-destructive-click risk during a live demo)