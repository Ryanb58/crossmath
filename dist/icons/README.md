# App Icons

This directory should contain PWA icons in various sizes for different devices.

## Required Icon Sizes

- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png
- icon-384x384.png
- icon-512x512.png

## Generating Icons

You can use online tools or image editors to generate these icons from a source design:

1. **Using Photoshop/Figma/Sketch**: Export the icon design at each required size
2. **Using ImageMagick**:
   ```bash
   convert icon-source.png -resize 192x192 icon-192x192.png
   ```
3. **Using Online Tools**:
   - https://realfavicongenerator.net/
   - https://www.pwa-icon-generator.com/

## Design Guidelines

- Use a square canvas with rounded corners
- Ensure the icon works well on both light and dark backgrounds
- Include safe padding (10-15% margin) for maskable icons
- Use the app's primary color (#d4a84b) as the background
- Keep the design simple and recognizable at small sizes

## Temporary Solution

Currently using a placeholder SVG icon (`/icon.svg`). Replace with proper PNG icons for production.
