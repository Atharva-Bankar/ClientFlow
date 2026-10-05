# TaskFlow Design System & Guidelines

## Overview
This document outlines the design system, visual language, and UI/UX guidelines for the TaskFlow application. The design aims to be clean, modern, and professional while maintaining usability and accessibility.

## Design Philosophy
- **Clarity over complexity**: Prioritize clear information hierarchy and intuitive interactions
- **Consistency**: Maintain visual and interaction consistency across the application
- **Feedback**: Provide clear feedback for user actions
- **Accessibility**: Ensure WCAG 2.1 AA compliance where possible
- **Scalability**: Design system should accommodate future feature additions

## Color Palette

### Primary Colors (Indigo)
- **Primary-500**: #3b82f6 (Main brand color)
- **Primary-600**: #2563eb (Hover/active states)
- **Primary-700**: #1d4ed8 (Pressed states)
- Used for: Primary buttons, links, active states, key accents

### Neutral Colors (Slate)
- **Slate-50**: #f8fafc (Backgrounds)
- **Slate-100**: #f1f5f9 (Card backgrounds, subtle borders)
- **Slate-600**: #475569 (Body text)
- **Slate-800**: #273549 (Headings, dark text)
- Used for: Backgrounds, text, borders, subtle elements

### Status Colors
- **Success (Emerald)**: #22c55e - For positive actions, completed tasks
- **Warning (Amber)**: #f59e0b - For caution, pending items, overdue tasks
- **Danger (Rose)**: #e946c3 - For errors, deleted items, critical alerts
- **Info (Cyan)**: #06b6d4 - For informational elements, notifications

## Typography

### Font Families
- **Primary**: DM Sans (clean, readable sans-serif for body and UI)
- **Accent**: Fraunces (for headings, logos, special elements)
- **Code**: DM Mono (for code snippets, technical details)

### Font Weights
- 400: Regular (body text)
- 500: Medium (sub-headings, emphasized text)
- 600: Semi-bold (buttons, strong emphasis)
- 700: Bold (headings, important labels)

### Text Styles
- **Display**: 2.5rem (40px) - Main page titles
- **Heading 1**: 2rem (32px) - Section titles
- **Heading 2**: 1.5rem (24px) - Card titles, subsection headers
- **Heading 3**: 1.25rem (20px) - Form labels, tertiary headings
- **Body**: 1rem (16px) - Main content, descriptions
- **Small**: 0.875rem (14px) - Helper text, captions
- **Text Smooth**: 0.75rem (12px) - Footnotes, metadata

## Layout & Spacing

### Container Widths
- **Small**: 640px (mobile-optimized content)
- **Medium**: 768px (tablet, narrow desktop)
- **Large**: 1024px (standard desktop)
- **Full**: 100% (fluid layouts)

### Spacing Scale (based on 4px grid)
- 0.25rem (4px) - xs
- 0.5rem (8px) - sm
- 1rem (16px) - base
- 1.5rem (24px) - md
- 2rem (32px) - lg
- 3rem (48px) - xl
- 4rem (64px) - 2xl
- 6rem (96px) - 3xl
- 8rem (128px) - 4xl

### Border Radius
- **None**: 0px (for borders, dividers)
- **Small**: 0.25rem (4px) - subtle rounding
- **Medium**: 0.5rem (8px) - standard cards, inputs
- **Large**: 1rem (16px) - modals, prominent elements
- **Full**: 9999px (pills, circles)

## Elevation & Shadows

### Shadow Levels
- **None**: No shadow (flat elements)
- **Soft**: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1) (cards, buttons)
- **Medium**: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.1) (modals, dropdowns)
- **Hard**: 0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1) (drawers, large overlays)
- **Inner**: inset 0 2px 4px 0 rgba(0,0,0,0.05) (pressed states, inset effects)

## Component Guidelines

### Buttons
#### Primary Button
- Background: Primary-500
- Text: White
- Padding: 0.5rem 1rem (8px 16px)
- Border Radius: 0.5rem
- Font Weight: 600
- Hover: Background -> Primary-600
- Active: Background -> Primary-700 + transform: translate(1px,1px)
- Disabled: Opacity 50%, cursor: not-allowed

#### Secondary Button
- Background: Transparent
- Text: Primary-500
- Border: 1px solid Primary-500
- Padding: 0.5rem 1rem
- Border Radius: 0.5rem
- Font Weight: 600
- Hover: Background -> Primary-50 (10% opacity)

#### Outline Button (Danger)
- Background: Transparent
- Text: Danger-500
- Border: 1px solid Danger-500
- Hover: Background -> Danger-50

### Inputs & Form Elements
#### Text Inputs
- Border: 1px solid Slate-300
- Background: White
- Padding: 0.5rem 0.75rem (8px 12px)
- Border Radius: 0.375rem (6px)
- Font Size: 0.875rem (14px)
- Focus: Border -> Primary-500, Ring -> Primary-200 (25% opacity)
- Disabled: Background -> Slate-50, Border -> Slate-200

#### Select Dropdowns
- Same styling as text inputs
- Padding Right: 2rem (for arrow icon)
- Arrow: Inline SVG, color Slate-500

#### Checkboxes & Radio Buttons
- Size: 1rem (16px)
- Border: 1px solid Slate-300
- Border Radius: 0.1875rem (3px)
- Checked State: Background -> Primary-500, Border -> Primary-500
- Focus: Ring -> Primary-200

### Cards
- Background: White
- Border Radius: 0.5rem
- Padding: 1.5rem (24px)
- Box Shadow: Soft
- Border: 1px solid Slate-200 (optional, for emphasis)
- Hover (interactive cards): Shadow -> Medium, Transform -> translateY(-2px)

### Tables
- Border Collapse: Separate
- Border Spacing: 0
- Header Background: Slate-50
- Header Text Weight: 600
- Row Border Bottom: 1px solid Slate-200
- Hover Row Background: Slate-50
- Cell Padding: 1rem (16px) vertical, 1.5rem (24px) horizontal

### Navigation
#### Navbar
- Height: 3rem (48px)
- Background: White
- Border Bottom: 1px solid Slate-200
- Padding: 0 1.5rem
- Display: Flex, Justify Between, Align Center

#### Sidebar (if implemented)
- Width: 14rem (224px) collapsed, 18rem (288px) expanded
- Background: White
- Border Right: 1px solid Slate-200
- Padding Top: 2rem

## Interaction States

### Hover States
- Duration: 150ms ease-out
- Typically: slight color shift or shadow increase

### Active/Pressed States
- Duration: 100ms ease-in
- Typically: scale(0.98) or translate(1px,1px) + color darkening

### Focus States
- Outline: 2px solid Primary-500
- Outline Offset: 2px
- Or: Ring effect (Primary-200 with 3px width)

### Loading States
- Spinner: 1rem size, border 2px solid Slate-200, border-top-color Primary-500
- Skeleton: Background gradient from Slate-100 to Slate-200

## Responsive Design Breakpoints
- **sm**: 640px
- **md**: 768px
- **lg**: 1024px
- **xl**: 1280px
- **2xl**: 1536px

### Mobile-First Approach
All styles start mobile-first, then enhance at breakpoints.

## Iconography
- Use consistent stroke width (typically 1.5-2px)
- Prefer outline styles for secondary icons, filled for primary actions
- Size: 1rem (16px) for inline, 1.5rem (24px) for button icons
- Color: Typically Slate-600, Primary-500 for active/primary

## Imagery & Illustrations
- Style: Line art with flat color fills
- Color Usage: Single accent color (usually Primary-500) or monochrome
- Purpose: Enhance understanding, not decoration
- Empty States: Include illustration + clear actionable text

## Animation & Motion
- Duration: 150-200ms for most transitions
- Easing: cubic-bezier(0.4, 0, 0.2, 1) (standard material ease-out)
- Page Transitions: Fade (150ms) or slide (200ms)
- Micro-interactions: Subtle scale or bounce effects (80-100ms)

## Accessibility Guidelines
### Color Contrast
- Minimum 4.5:1 for normal text
- Minimum 3:1 for large text (18pt+ or 14pt bold)
- Minimum 3:1 for UI components (borders, icons)

### Touch Targets
- Minimum 44x44px (Apple) or 48x48px (Google/Material)
- Minimum 24x24px with sufficient spacing

### Keyboard Navigation
- Logical tab order
- Visible focus indicators
- Skip links for repetitive navigation

### Screen Reader Support
- Semantic HTML (header, nav, main, section, article, footer)
- ARIA labels where necessary
- Descriptive alt text for meaningful images
- Proper heading hierarchy (h1-h6)

## Design Tokens (for future implementation)
If implementing a design token system in the future:
```
{
  "color": {
    "primary": "{color.primary.500}",
    "primary-hover": "{color.primary.600}",
    "primary-active": "{color.primary.700}",
    "background": "{color.slate.50}",
    "surface": "{color.white}",
    "border": "{color.slate.200}",
    "text-primary": "{color.slate.800}",
    "text-secondary": "{color.slate.600}",
    "text-muted": "{color.slate.400}",
    "success": "{color.success.500}",
    "warning": "{color.warning.500}",
    "error": "{color.danger.500}",
    "info": "{color.info.500}"
  },
  "spacing": {
    "xs": "0.25rem",
    "sm": "0.5rem",
    "md": "1rem",
    "lg": "1.5rem",
    "xl": "2rem",
    "2xl": "3rem"
  },
  "radius": {
    "none": "0",
    "sm": "0.25rem",
    "md": "0.5rem",
    "lg": "1rem",
    "circle": "9999px"
  },
  "shadow": {
    "none": "none",
    "sm": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    "md": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    "lg": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -2px rgb(0 0 0 / 0.1)",
    "xl": "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)"
  }
}
```

## Implementation Notes
1. **CSS Approach**: Using Tailwind CSS for utility-first styling with custom configurations
2. **Component Library**: Consider extracting repeated UI patterns into reusable components
3. **Dark Mode**: Can be implemented later using CSS variables or Tailwind dark mode
4. **Theming**: The color system is designed to be easily themeable
5. **Performance**: Optimize CSS purging to remove unused styles
6. **Consistency**: Regular design reviews to maintain consistency as the project grows

## Inspiration & References
While not incorporating full 3D elements (which would be excessive for a task management app), the design draws inspiration from:
- **Depth and Layering**: Subtle shadows and elevation to create visual hierarchy
- **Micro-interactions**: Small animated feedback for user actions
- **Color Psychology**: Blue for trust and reliability, green for success, red for urgency
- **Modern SaaS Patterns**: Clean, professional interfaces focused on productivity

## Future Design Considerations
1. **Data Visualization**: Charts and graphs for dashboard analytics
2. **Customization**: Allow users to adjust density, color accents
3. **Dark Mode**: Implement dark/light theme toggle
4. **Animation Library**: Consider Framer Motion or similar for complex animations
5. **Design System Tooling**: Storybook or similar for component documentation