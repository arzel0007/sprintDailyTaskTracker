# UI Animation & Motion Guidelines

## Timing Categories

### Entrance (200-300ms)
- **Duration**: 250ms
- **Use for**: Page transitions, modals, panels, tab content, dropdowns
- **Easing**: `ease-out` or `cubic-bezier(0.34, 1.56, 0.64, 1)` for bounce

### Exit (150ms)
- **Duration**: 150ms
- **Use for**: Closing modals, removing elements, hiding panels
- **Easing**: `ease-in`

### Feedback (50ms — Doherty Threshold)
- **Duration**: 50ms
- **Use for**: Press, hover, toggle, focus — must feel instant
- **Easing**: `ease`
- **Examples**: Button press, input focus, checkbox toggle, card hover

### Attention (500-800ms with bounce)
- **Duration**: 500-800ms
- **Use for**: Errors, alerts, success confirmations, important state changes
- **Easing**: `cubic-bezier(0.34, 1.56, 0.64, 1)` (spring/bounce)
- **Examples**: Toast notifications, delete shake, save checkmark, validation errors

### Stagger (50ms between items)
- **Delay**: 50ms per item
- **Use for**: Lists, grids, sequential reveals
- **Examples**: Week items, activity rows, todo items, search results

## Implementation Pattern

```css
/* Entrance */
.modal-content {
    animation: slideIn 250ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* Exit */
.modal.closing {
    animation: fadeOut 150ms ease-in forwards;
}

/* Feedback */
.button {
    transition: transform 50ms ease;
}
.button:active {
    transform: scale(0.97);
}

/* Attention */
.toast {
    animation: bounceIn 600ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* Stagger */
.list-item:nth-child(1) { animation-delay: 0ms; }
.list-item:nth-child(2) { animation-delay: 50ms; }
.list-item:nth-child(3) { animation-delay: 100ms; }
```

## Rules

1. **Never exceed 300ms for entrance** — feels sluggish
2. **Exit must be faster than entrance** — 150ms max
3. **Feedback must be ≤50ms** — Doherty threshold for "instant" perception
4. **Attention animations need bounce** — spring easing makes them noticeable
5. **Stagger cap at ~500ms total** — don't delay the last item more than half a second
6. **Always include `prefers-reduced-motion`** — respect accessibility settings

## Accessibility

```css
@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
    }
}
```
