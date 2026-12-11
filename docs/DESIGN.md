---
name: milind-design-guidelines
description: Use when building or reviewing Milind Kumar Mishra's portfolio pages, project stories, writing, developer tools, and interactive experiments.
---

# Design like Milind

## Start with the visitor's task

1. Identify what the visitor needs to find, understand, or do. Put the title and the first useful piece of content before any optional introduction.
2. Find the closest existing portfolio page. Reuse its column, typography, and controls where they serve the same purpose. Compare layouts with real content if the choice changes what readers see or do first.
3. Resolve conflicts in this order. Preserve the facts and explicit constraints first, then legibility and access, then established patterns, then visual flourishes.

## Choose a layout by content

- **Article or note.** Use the centered reading column, about 582px wide including padding. Leave about 24px at each side on mobile and 16px on desktop. Use about 32px of top space on mobile and 80px on desktop. Align the title, prose, dividers, and footer to the same edges so readers can scan without finding a new starting point.
- **Index or directory.** Use aligned rows for comparable entries. Group directories by the task that brings readers there. Use dividers between groups and give each entry a title and a description that helps readers decide whether to open it. Add an image when it identifies the project or explains what it does.
- **Project story.** Lead with what the project does or show a working demo. Explain the problem, Milind's contribution, the implementation that mattered, and the outcome supported by evidence.
- **Canvas, presentation, or tool.** Give the workspace more room when its content or controls need it. Keep the editorial column for accompanying prose.

Put content directly on the page. Use spacing to group related items, a divider when spacing alone leaves the boundary unclear, and a container when the group needs a distinct surface or interaction. Use 6–8px radii for ordinary containers and controls. Keep nested corners concentric. Reserve pill shapes for compact controls.

## Apply the visual system

### Color

Define raw palette values under `--palette-*` in `apps/web/src/styles/global.css`. Map semantic roles in `:root` and `.dark`. Components use the same role in both themes, so the hierarchy stays consistent when the palette switches. For example, `bg-background` resolves to warm white in light mode and near-black in dark mode.

| Role | Utility or CSS variable | Use |
| --- | --- | --- |
| Background | `bg-background` | Page background |
| Foreground | `text-foreground` | Headings and primary text |
| Muted foreground | `text-muted-foreground` | Secondary copy |
| Faint | `text-faint` | Nonessential supporting details |
| Error | `text-error`, `border-error` | Errors and failed actions |
| Muted surface | `bg-muted` | Recessed surfaces |
| Hover and press | `--interactive-hover`, `--interactive-pressed` | Neutral fills for interactive states |
| Text selection | `--selection-background`, `--selection-foreground` | Highlight and ink for selected text |
| Border | `border-border` | Edges and light separation |
| Rule | `border-rule` | Dividers. Same value as border |
| Underline | `decoration-underline` | Resting link underlines |
| Input | `border-input` | Input boundaries. Clears 3:1 |
| Focus ring | `outline-ring` | Keyboard focus indicator |

Use an existing role before adding a new one. In plain CSS, use the corresponding variable, such as `var(--foreground)`. Define new roles in both themes. Reserve `dark:` for changes beyond a color mapping, such as swapping an illustration.

Use foreground for headings and essential text. Use muted foreground for secondary copy. Use faint only for nonessential details. Every text role clears 4.5:1 in both themes, and faint sits visibly below muted foreground. Use error for failed actions and invalid fields, and pair it with text that explains the fix. Add other status roles, such as success or warning, only when a component needs one. Keep interface color for status and interaction cues. Authored media and syntax highlighting can retain their own colors. Give fixed-purpose colors named roles, such as `bg-drawing-paper` for the canvas and `bg-qr-paper` for the pairing code. If a page feels empty, fix grouping or hierarchy before reaching for gradients, tints, or shadows.

Keep hover and press fills neutral. Reserve the soft yellow highlight for text selection and pair it with the selection foreground in both themes. Use the theme foreground for focus outlines. When a control sits over media or a custom surface, check the outline against the adjacent color and give it a solid backing if needed. Measure contrast on the actual surface, including hover and press tints. Aim for at least 4.5:1 for normal text and 3:1 for large text and meaningful control boundaries or indicators.

Run `pnpm lint` after changing portfolio UI. It catches palette classes, undeclared color utilities, arbitrary color utilities, and literal SVG colors in web source. Choose a replacement by role. Check CSS color declarations, variable references, and both themes during review.

Keep the neutral fills and edges to a short ramp: muted surface, hover, border and rule, pressed, and input. Borders and rules stay soft because they separate content. The input boundary is stronger because it identifies a control.

### Spacing

Use the Tailwind 4px spacing scale. Use 4–8px inside controls, 12–16px between related items, 24px between groups inside a section, and 40–48px between sections. Prefer `gap-*` on the parent over margins on children.

### Surfaces and elevation

Use the page surface for reading and a recessed fill for compact wells or tracks. Give a menu or dialog an opaque surface so content behind it stays separate. In light mode, a restrained edge or shadow can define a raised surface. In dark mode, use a lighter surface or a visible edge when the shadow disappears. Check a menu opened inside a dialog against the dialog surface, where they actually meet.

Keep floating controls above the surface they belong to. Stack layers in this order: page content, the top fade, sticky controls such as the back link, the format switch, the safe-area edges, then a modal backdrop with the modal and its menus above it. Place a modal backdrop above sticky page controls, with the modal and its own menus or hints above that backdrop. Check that a portaled overlay picks up its trigger's theme when the tool or demo uses a local palette.

### Control size and shape

Match control height, padding, icon size, and gaps within a toolbar or group.

Icon buttons are 32px square with a faint icon that turns foreground on hover, as in the code copy and footer controls. Segmented choices use the format switch: a pill on a page-colored track with a hairline edge and `aria-pressed` on each option. Text actions in prose are links when they go somewhere. Define a text button style here before shipping one.

### Icons

Use Remix Icon through the `Icon` component. Use the line style for interface icons and the fill style for brand marks. Size icons at 20px on mobile and 16px from 640px (`size-5 sm:size-4`), add `shrink-0` inside flex rows, and give icon-only controls an accessible name. Let a compact toolbar use tighter spacing throughout, including in its menus, while keeping touch targets usable. Keep nested corners concentric, including the rows inside a menu and the focus outline around a rounded control.

### Typography

Use `font-sans` for prose and interface text. The stack uses Allo Variable Friendly for Latin glyphs and Noto Sans Devanagari for Hindi glyphs, including when both scripts appear in the same line. Use `font-mono` for inline code and code blocks. It uses Paper Mono, a self-hosted variable upright face at weights 100–800. Browsers synthesize oblique text from the upright face. Keep ordinary titles at the body size. Use weight and section spacing to show hierarchy while preserving the compact reading rhythm. The homepage display headline is the exception. Keep metadata at the body size and reduce emphasis with a text token.

| Role                                      | Mobile, below 640px                               | Larger screens, 640px and above                   | Weight |
| ----------------------------------------- | ------------------------------------------------- | ------------------------------------------------- | ------ |
| Default body text, lists, and metadata    | 16px / 24px                                       | 14px / 20px                                       | 460    |
| Ordinary page titles                      | 16px / 24px                                       | 14px / 20px                                       | 500    |
| Article subheadings                       | Inherit the surrounding text size and line height | Inherit the surrounding text size and line height | 560    |
| Homepage introduction and supporting copy | 16px / 28px                                       | 14px / 24px                                       | 460    |
| Interactive homepage headline             | `clamp(24px, 7.2vw, 30px)` / 1.35                  | 36px / 1.35                                       | 500    |

Each size pair gives font size and line height. Keep default tracking near −0.09px. Use tabular numerals for changing counts and aligned numbers.

Use the self-hosted Allo Variable Friendly WOFF2 with its default glyph forms. Preserve weights 100–900 and leave optical sizing on (9–32) so letterforms adapt to the rendered size. Browsers synthesize oblique text from the upright face.

Keep font-face declarations in [`fonts.css`](apps/web/src/styles/fonts.css) and the portfolio font stacks in [`global.css`](apps/web/src/styles/global.css). See the [font asset notes](apps/web/public/fonts/readme.md) for the files and social-card font generation.

If the font files or features change, check “canvas” and “paragraph” in upright and italic at body and heading sizes. Check digits, punctuation, accented Latin, and mixed Hindi and Latin text.

### Images

Preserve the colors of photographs. When a screenshot, logo, or illustration only works on one background, ship a light and a dark file and swap them with `dark:hidden` and `not-dark:hidden`, as the homepage tool icons do. Don't use CSS filters to adapt an image to the theme. Give images a visible edge with a token outline when they meet the page at similar brightness.

### Share cards

- Use Allo for Latin and Noto Sans Devanagari for Hindi in share cards. The Link Previews editor uses the shared web fonts. The build-time renderer uses static Allo instances at weights 300, 400, 500, and 600, all at optical size 32.
- In the Link Previews plate template, set the `milindmishra.com` wordmark at 24px. Use medium (500) for `milindmishra` and light (300) for `.com` to distinguish the suffix without shrinking it. The shared settings live in the [Link Previews manifest](apps/web/link-previews/manifest.json).

## Set interaction rules

- Reuse the site's back navigation, footer, and appearance control. Use links for destinations and buttons for actions. Underline prose links so they are recognizable before hover.
- Show copy, save, and load feedback beside the control that triggered it. Show success after the operation completes. On failure, clear the pending state and show what happened.
- Give each linked row a continuous hit area across its padding. Keep decorative overlays out of pointer hit testing and keep label weight stable when a row is hovered or selected.
- Keep the 2px keyboard focus outline and 2px offset. Give icon-only controls accessible names. Keep essential information visible on touch and without hover.

| State | What the visitor should see |
| --- | --- |
| Rest | The label and affordance are clear before interaction. |
| Hover and press | A neutral hover tint identifies the target. A stronger pressed tint responds while it is held. |
| Keyboard focus | The outline stays visible over hover, selection, and validation states. |
| Selected or toggled | A mark, label, or persistent fill distinguishes the current choice. Expose the state with the appropriate native or ARIA semantics. |
| Disabled or pending | Keep the label legible. For a pending action, keep its width stable, indicate progress, and prevent duplicate submissions. |
| Error | Explain the problem and how to fix it beside the affected control. Link field guidance and errors to the input so assistive technology can announce them. |

### Forms and touch

- Use a native form for submissions so Enter works. Associate visible labels with their controls and choose input types and autocomplete values that match the data. Put any reason an action is unavailable in nearby text that keyboard and touch users can reach.
- Apply hover-only styling where the primary input supports hover. Keep press feedback available on touch. Use at least 16px text in editable fields on iOS to avoid focus zoom, and leave initial focus alone on touch unless opening the keyboard is part of the visitor's action.

### Motion

- Start without motion. Add it when a state change needs a cue or when movement helps readers track where an element went. Reuse the closest existing transition for the same interaction. Skip entrance effects for ordinary content and leave hover color changes immediate. Keep short control transitions quicker than larger surface movement. Dismiss overlays promptly so they stop competing with the next action. With reduced motion enabled, preserve the same content and controls.
- Portfolio index rows are a deliberate hover-motion exception. Keep the highlight and hit area at the full row size. Move the title and metadata slightly inward and keep neighboring rows readable. Apply the inset immediately when reduced motion is enabled.
- Apply theme changes immediately so hover and press transitions do not run across the page during the switch. Pause looping demos and autoplaying video when they leave the viewport.
- Let the English and Hindi homepage headline wrap at its available width. When a pill changes the line breaks, translate the displaced words and pills over 300ms with `cubic-bezier(0.22, 1, 0.36, 1)` and use the same timing for the heading height. This keeps the sentence and the content below it easy to follow. Under reduced motion, update the layout immediately.
- Attach pill click handlers during initialization so a slow font request cannot delay interaction. Keep the visible label, icon, and accessible name in sync on every change.

## Write in Milind's voice

Use sentence case and name actions by what they do. Use first person for supplied or approved personal copy. Leave out unsupported claims about work, dates, availability, metrics, endorsements, and opinions. Remove copy that repeats a heading or describes the page instead of helping the visitor.

## Verify the changed interface

- At widths below 640px and at desktop width, check long titles, links, code, and applicable empty or dense states. Let wide code scroll inside its block. Check that fixed controls clear the last content, focused controls, and safe areas.
- In light and dark themes, check text contrast, dividers, focus, selected states, and overlays. Preserve the colors of photographs and screenshots. Use a visible edge when a dark shadow alone fails to separate surfaces.
- Compare the applicable control states side by side in both themes at the same viewport. Use the actual control and include combined states such as focus on a selected item or a field with an error.
- On touch, check that tapping a control leaves no stuck hover state and that focusing an input keeps the field and its guidance in view.
- Complete the main action with a keyboard and on touch. For changed async controls, exercise pending, success, and failure. If motion changed, repeat the interaction with reduced motion enabled. For the homepage pills, also check English and Hindi with fonts still loading.

The task-based grouping and review workflow draw on [AI for UI](https://aiforui.dev/) and its [Skills catalog](https://aiforui.dev/skills).

Further reading on input, touch, and motion details is available in [Web Interface Guidelines](https://interfaces.rauno.me/).
