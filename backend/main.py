"""
FastAPI backend for Hydrogen Propulsion Lab.
Provides:
- Engine-grade two-spool hydrogen Brayton cycle solver (/api/simulate/steady, /api/simulate/transient)
- Flight envelope presets (/api/presets)
- Digital Twin server-side anomaly detector (/api/twin/analyze)
- GLTF/GLB model catalog & upload endpoints (/api/models, /api/models/upload)
"""

from __future__ import annotations

import re
from pathlib import Path
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from physics import (
    Metrics,
    SimInputs,
    TransientRequest,
    TwinAnalysis,
    TwinSampleInput,
    analyze_twin,
    compute_cycle,
    step_transient,
)

ROOT_DIR = Path(__file__).resolve().parent
MODELS_DIR = ROOT_DIR / "models_store"
PUBLIC_MODELS_DIR = ROOT_DIR.parent / "public" / "models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTS = {".glb", ".gltf"}
MAX_MODEL_BYTES = 25 * 1024 * 1024  # 25 MB

app = FastAPI(
    title="Hydrogen Propulsion Lab API",
    version="1.0.0",
    description="Thermodynamic cycle solver, digital-twin analytics, and GLTF model server.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


PRESETS = [
    {
        "id": "takeoff",
        "label": "Sea-Level Takeoff",
        "description": "Max thrust at sea level static (Mach 0.0, 0 m)",
        "inputs": {"throttle": 96, "airflow": 92, "phi": 0.44, "altitude": 0, "mach": 0.0, "isa_offset": 10},
    },
    {
        "id": "climb",
        "label": "Climb (6 km)",
        "description": "High-power climb at 6,000 m, Mach 0.55",
        "inputs": {"throttle": 85, "airflow": 80, "phi": 0.39, "altitude": 6000, "mach": 0.55, "isa_offset": 0},
    },
    {
        "id": "cruise",
        "label": "Mach 0.80 Cruise",
        "description": "Typical subsonic cruise at 11,000 m, lean H2 burn",
        "inputs": {"throttle": 72, "airflow": 68, "phi": 0.33, "altitude": 11000, "mach": 0.80, "isa_offset": 0},
    },
    {
        "id": "descent",
        "label": "Idle Descent",
        "description": "Low-power descent at 4,000 m, Mach 0.45",
        "inputs": {"throttle": 20, "airflow": 35, "phi": 0.19, "altitude": 4000, "mach": 0.45, "isa_offset": 0},
    },
    {
        "id": "lean_test",
        "label": "Ultra-Lean Stability Test",
        "description": "Low-NOx lean limit check near blowout boundary",
        "inputs": {"throttle": 60, "airflow": 75, "phi": 0.13, "altitude": 0, "mach": 0.0, "isa_offset": 0},
    },
]


@app.get("/api/health")
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "solver": "hydrogen-brayton-v2",
        "features": ["steady-cycle", "transient-spool", "digital-twin", "gltf-catalog"],
    }


@app.get("/api/presets")
def get_presets() -> dict[str, object]:
    return {"presets": PRESETS}


@app.post("/api/simulate/steady", response_model=Metrics)
def simulate_steady(inputs: SimInputs) -> Metrics:
    return compute_cycle(inputs)


@app.post("/api/simulate/transient", response_model=Metrics)
def simulate_transient(req: TransientRequest) -> Metrics:
    return step_transient(req)


@app.post("/api/twin/analyze", response_model=TwinAnalysis)
def twin_analyze(sample: TwinSampleInput) -> TwinAnalysis:
    return analyze_twin(sample)


def _list_glb_files(directory: Path, source: str, url_prefix: str) -> list[dict[str, object]]:
    if not directory.exists():
        return []
    items = []
    for p in sorted(directory.iterdir()):
        if p.is_file() and p.suffix.lower() in ALLOWED_EXTS:
            items.append({
                "name": p.name,
                "size_bytes": p.stat().st_size,
                "source": source,
                "url": f"{url_prefix}/{p.name}",
            })
    return items


@app.get("/api/models")
def list_models() -> dict[str, object]:
    builtin = _list_glb_files(PUBLIC_MODELS_DIR, "builtin", "/models")
    uploaded = _list_glb_files(MODELS_DIR, "uploaded", "/api/models")
    return {"models": builtin + uploaded}


@app.post("/api/models/upload")
async def upload_model(file: UploadFile = File(...)) -> dict[str, object]:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required.")
    raw_name = Path(file.filename).name
    ext = Path(raw_name).suffix.lower()
    if ext not in ALLOWED_EXTS:
        raise HTTPException(status_code=400, detail="Only .glb and .gltf files are supported.")
    safe_stem = re.sub(r"[^a-zA-Z0-9._-]+", "-", Path(raw_name).stem).strip("-") or "engine-model"
    safe_name = f"{safe_stem}{ext}"
    data = await file.read()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > MAX_MODEL_BYTES:
        raise HTTPException(status_code=413, detail="Model exceeds 25 MB limit.")
    dest = MODELS_DIR / safe_name
    dest.write_bytes(data)
    return {
        "name": safe_name,
        "size_bytes": len(data),
        "source": "uploaded",
        "url": f"/api/models/{safe_name}",
    }


@app.get("/api/models/{filename}")
def get_model(filename: str) -> FileResponse:
    safe = Path(filename).name
    target = MODELS_DIR / safe
    if not target.exists() or target.suffix.lower() not in ALLOWED_EXTS:
        raise HTTPException(status_code=404, detail="Model not found.")
    media = "model/gltf-binary" if target.suffix.lower() == ".glb" else "model/gltf+json"
    return FileResponse(path=target, media_type=media, filename=safe)
