# EngUnit — Precision Engineering Unit Converter

**Live App**: https://bitwisebro.github.io/eng-unit-converter/  
**Author Portfolio**: https://bitwisebro.github.io/

A fast, zero-dependency engineering unit converter built on **exact NIST and 2019 SI constants**. Designed for mechanical, civil, aerospace, electrical, and chemical engineers.

## Features
- **16 Engineering Categories**: Length, Mass, Force, Pressure & Stress, Torque & Moment, Energy & Work, Power, Temperature (affine), Velocity, Volumetric Flow, Density, Area, Volume, Angle, Frequency & Angular Velocity, and Digital Storage (SI & IEC).
- **Inline Math Expression Input**: Evaluate expressions directly (`2*pi`, `1.5e-3`, `g0*10`, `(100+25)/2`).
- **Scientific & Engineering Notation**: Switch between `Auto`, `Eng (10³ⁿ)` (exponents aligned to SI prefixes), and `Sci (e)` with 4–12 significant figures.
- **All-Units Reference Grid**: View all units in the active quantity simultaneously; click any value to copy.
- **Quick Search (`/` or `Ctrl+K`)** & **Pinned Pairs** persisted in `localStorage`.
- **100% Client-Side & Private**: No ads, no tracking, no server calls.

## SEO & AI Discoverability
- `WebApplication` and `FAQPage` JSON-LD structured data in `index.html`
- Open Graph & Twitter Card metadata + canonical URL
- `robots.txt` (allowing search & AI crawlers), `sitemap.xml`, and `llms.txt`

## Local Development
Serve the directory with any static HTTP server:
```bash
python -m http.server 8080
```
