# EngUnit — Engineering Unit Converter

A fast, zero-dependency engineering unit converter built with NIST/SI constants.

## Features
- **16 Engineering Categories**: Length, Mass, Force, Pressure & Stress, Torque & Moment, Energy & Work, Power, Temperature (affine), Velocity, Volumetric Flow, Density, Area, Volume, Angle, Frequency & Angular Velocity, Digital Storage (SI & IEC).
- **Math Expression Input**: Evaluate expressions inline (`2*pi`, `1.5e-3`, `g0*10`, `(100+25)/2`).
- **Scientific & Engineering Notation**: Switch between `Auto`, `Eng (10³ⁿ)`, and `Sci (e)` with 4–12 significant figures.
- **All-Units Reference Grid**: View all units in the active quantity simultaneously; click any value to copy.
- **Quick Search (`/` or `Ctrl+K`)** & **Pinned Pairs** persisted in `localStorage`.

## Local Development
Serve the directory with any static HTTP server:
```bash
python -m http.server 8080
```
