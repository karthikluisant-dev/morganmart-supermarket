# Design System Strategy: The Organic Editorial Experience

## 1. Overview & Creative North Star: "The Digital Greenhouse"
The objective of this design system is to transcend the generic "utility" feel of supermarket apps. Instead of a rigid grid of boxes, we are building a **Digital Greenhouse**. 

The brand identity for "Morganmart Delivery" is rooted in the concept of **Breathable Freshness**. We break the "template" look through intentional asymmetry, overlapping product imagery, and a high-contrast typography scale that feels more like a premium food magazine than a database. By utilizing generous white space and soft, tonal layering, we create a sense of calm and efficiency, ensuring the user feels the "freshness" of the produce before they even place an order.

---

## 2. Color & Tonal Depth
Our palette moves beyond simple green and white. We use a sophisticated hierarchy of "Surface" tokens to create depth without visual noise.

### The "No-Line" Rule
**Strict Mandate:** 1px solid borders are prohibited for sectioning or containment. 
Boundaries must be defined solely through background color shifts. To separate a product category from the main feed, place a `surface-container-lowest` card on top of a `surface-container-low` background. This creates a soft, natural edge that feels high-end and integrated.

### Surface Hierarchy & Nesting
Treat the UI as a series of stacked, semi-translucent sheets:
- **Base Layer:** `surface` (#f8f9ff) for the main application background.
- **Sectional Layer:** `surface-container-low` (#eff4ff) for large grouping areas.
- **Interactive Layer:** `surface-container-lowest` (#ffffff) for individual product cards and interactive elements.

### The "Glass & Gradient" Rule
To inject "soul" into the UI, main CTAs and Hero sections must utilize the **Freshness Gradient**: a subtle transition from `primary` (#006e2f) to `primary_container` (#22c55e) at a 135-degree angle. Floating navigation bars should use **Glassmorphism**: a semi-transparent `surface` color with a `backdrop-blur` of 20px, allowing the vibrant colors of fresh produce to bleed through softly as the user scrolls.

---

## 3. Typography: Editorial Authority
We pair **Plus Jakarta Sans** (Display/Headlines) with **Inter** (Body/Labels) to balance character with extreme legibility.

| Level | Token | Font | Size | Character |
| :--- | :--- | :--- | :--- | :--- |
| **Display** | `display-lg` | Plus Jakarta Sans | 3.5rem | Bold, tight tracking (-2%). Used for Hero promos. |
| **Headline** | `headline-md` | Plus Jakarta Sans | 1.75rem | Medium. For category titles (e.g., "Organic Orchard"). |
| **Title** | `title-md` | Inter | 1.125rem | Semi-bold. For product names and card headers. |
| **Body** | `body-md` | Inter | 0.875rem | Regular. For descriptions and metadata. |
| **Label** | `label-sm` | Inter | 0.6875rem | Bold, All-caps (+5% tracking). For status tags. |

**Intentional Asymmetry:** Use `display-lg` for promotional headers, but offset them slightly to the left or right of the main content grid to create an editorial, non-linear flow.

---

## 4. Elevation & Depth: Tonal Layering
We do not use "drop shadows" in the traditional sense. We use **Ambient Light Simulation**.

*   **The Layering Principle:** Depth is achieved by "stacking" surface tiers. A `surface-container-highest` button floating over a `surface` background provides enough contrast to signify clickability without any shadow at all.
*   **Ambient Shadows:** When a floating element (like a "View Cart" FAB) is required, use an extra-diffused shadow: `box-shadow: 0 20px 40px rgba(11, 28, 48, 0.06)`. Note the use of the `on-surface` color (#0b1c30) for the shadow tint—never use pure black.
*   **The "Ghost Border" Fallback:** For accessibility in input fields, use a "Ghost Border": `outline-variant` (#bccbb9) at 20% opacity. This provides a guide for the eye without "boxing in" the design.

---

## 5. Components

### Cards & Lists
*   **The Card Rule:** Every product card must use the `xl` (3rem) or `lg` (2rem) roundedness scale. 
*   **Forbid Dividers:** Do not use horizontal lines between list items. Use vertical white space (spacing tokens) or a subtle shift to `surface-container-low` on every second item to create a rhythm.

### Buttons
*   **Primary:** Gradient of `primary` to `primary_container`. White text. `full` (9999px) roundedness for high-speed "Add to Cart" actions.
*   **Secondary:** `surface-container-highest` background with `primary` text. No border.

### Status Chips
*   **Pending (Orange):** Use `tertiary_container` (#ff8e4d) with `on_tertiary_container` (#6d2d00).
*   **Success (Green):** Use `primary_container` (#22c55e) with `on_primary_container` (#004b1e).
*   **Delayed (Red):** Use `error_container` (#ffdad6) with `on_error_container` (#93000a).
*   **Neutral (Blue):** Use `secondary_container` (#2170e4) with `on_secondary_container` (#fefcff).

### Input Fields
*   Background: `surface-container-low`.
*   Active State: Transition background to `surface-container-lowest` and apply a 2px `primary` ghost-border at 30% opacity.

---

## 6. Do’s and Don’ts

### Do:
*   **Use High-Quality Cutouts:** Place high-resolution PNGs of fresh fruit/vegetables so they "break out" of their containers, overlapping onto the `surface` background.
*   **Embrace Negative Space:** If a screen feels "busy," remove a border and add 16px of padding.
*   **Micro-interactions:** Use soft eases (cubic-bezier 0.4, 0, 0.2, 1) for card hover states, slightly increasing the "Ambient Shadow" opacity.

### Don't:
*   **Don't use pure black (#000):** Use `on_surface` (#0b1c30) for all text to keep the interface feeling soft and premium.
*   **Don't use 1px lines:** They "trap" the content. Let the colors define the space.
*   **Don't overcrowd:** If the user sees more than 6 product cards without a break in the background color, insert a "Editorial Break" (a full-width hero or a lifestyle image).

---

## 7. Contextual Component: The "Freshness Indicator"
Since this is a supermarket app, we include a signature component: **The Freshness Bar**. A thin, 4px high track using the `primary` to `primary_fixed` gradient, placed at the top of a product card to indicate the items "Picked Today" or "Organic" status. It acts as a visual seal of quality.