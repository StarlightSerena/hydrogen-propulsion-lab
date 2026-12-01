from pathlib import Path
from fastapi import HTTPException
import pytest

from main import health, get_presets, simulate_steady, simulate_transient, twin_analyze, list_models
from physics import SimInputs, TransientRequest, TwinSampleInput


def test_health_and_presets():
    h = health()
    assert h["status"] == "ok"
    assert h["solver"] == "hydrogen-brayton-v2"
    presets = get_presets()["presets"]
    assert len(presets) >= 5


def test_steady_cycle_altitude_and_mach():
    sl = simulate_steady(SimInputs(throttle=85, airflow=80, phi=0.40, altitude=0, mach=0.0, isa_offset=0))
    cr = simulate_steady(SimInputs(throttle=85, airflow=80, phi=0.40, altitude=11000, mach=0.80, isa_offset=0))
    assert sl.thrust > cr.thrust > 0
    assert cr.eta_propulsive > sl.eta_propulsive
    assert len(sl.stations) == 8
    assert sl.t4 > sl.t3 > sl.t25 > sl.t2
    assert sl.hx_power_kw > 0
    assert sl.h2o > sl.fuel * 8.5


def test_transient_lags_behind_target():
    low = simulate_steady(SimInputs(throttle=20, airflow=40, phi=0.20, altitude=0, mach=0.0, isa_offset=0))
    high_inp = SimInputs(throttle=95, airflow=90, phi=0.45, altitude=0, mach=0.0, isa_offset=0)
    high_target = simulate_steady(high_inp)
    step = simulate_transient(TransientRequest(inputs=high_inp, current=low, dt=0.5))
    assert low.rpm < step.rpm < high_target.rpm


def test_twin_analysis_detects_fault():
    ok = twin_analyze(TwinSampleInput(temp=880, vib=2.0, press=24, flow=1.2, ew={"temp": 0, "vib": 0, "press": 0, "flow": 0}))
    assert ok.overall == "ok"
    fault = twin_analyze(TwinSampleInput(temp=965, vib=2.0, press=24, flow=1.2, ew={"temp": 6.5, "vib": 0, "press": 0, "flow": 0}))
    assert fault.overall == "alert"
    assert fault.worst_channel == "temp"
    assert fault.estimated_rul_cycles < ok.estimated_rul_cycles


def test_builtin_glb_in_models_catalog():
    models = list_models()["models"]
    assert any(m["name"] == "hydrogen-turbofan-concept.glb" and m["source"] == "builtin" for m in models)
    glb_path = Path("public/models/hydrogen-turbofan-concept.glb")
    assert glb_path.exists()
    assert glb_path.read_bytes()[:4] == b"glTF"
