# Hydrogen Propulsion Lab

Interactive 3D educational explorer of a **conceptual** hydrogen-powered turbofan.
Not a certified or operational engine and not a Pratt & Whitney / RTX design. All simulation values are illustrative.

## Quick Start

### 1. Frontend (Vite + React + Three.js)
```bash
npm install
npm run dev      # development (proxies /api -> http://127.0.0.1:8000)
npm run build    # type-check + production build
npm run preview  # serve the production build
```

### 2. Optional FastAPI Backend (Thermodynamic Solver, Digital Twin & GLTF Catalog)
```bash
cd backend
.venv\Scripts\python -m uvicorn main:app --reload --port 8000
```
If the backend is not running, the app seamlessly uses its client-side TypeScript Brayton-cycle solver and browser GLTF loader.

## Features
- **3D Engine Explorer**: Procedural turbofan + **GLTF/GLB model loader** (`GLTFLoader`), built-in sample `.glb`, local file upload, and **one-click `.glb` export** (`GLTFExporter`).
- **Multi-Station Thermodynamic Simulator**: Two-spool high-bypass hydrogen Brayton cycle (`ISA` atmosphere, variable `c_p(T)` / `γ(T)`, HPT/LPT shaft work matching, cryogenic heat-exchanger balance, choked nozzle check, TSFC, surge margin, thermal NOx, and station T/P profile).
- **FastAPI Backend**: Steady/transient cycle APIs (`/api/simulate/*`), EWMA digital-twin analysis (`/api/twin/analyze`), and `.glb`/`.gltf` model upload/serving (`/api/models/*`).

Stack: React 18, Vite, TypeScript (strict), Tailwind 4, Three.js, React Three Fiber, Drei, Framer Motion, GSAP, Recharts, Lucide, FastAPI, Pydantic.
