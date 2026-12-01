"""
Engine-grade illustrative Brayton-cycle thermodynamic solver for a conceptual
two-spool high-bypass hydrogen turbofan.

Uses ISA atmosphere, temperature-dependent variable specific heats c_p(T) and
gamma(T) for dry air vs H2O-rich hydrogen combustion products, two-spool shaft
work matching (HPT->HPC, LPT->Fan+LPC), cooling bleed, cryogenic H2 heat-exchanger
energy recovery, choked nozzle checks, and thermal NOx / surge-margin estimates.
"""

from __future__ import annotations

import math
from typing import Literal
from pydantic import BaseModel, Field

H2_STOICH_FAR = 0.0292
LHV_H2_J_KG = 120.0e6
R_AIR = 287.05
R_GAS = 295.0  # H2-air combustion products have lower molar mass -> higher R
LH2_STORAGE_TEMP_K = 20.3


class SimInputs(BaseModel):
    throttle: float = Field(70.0, ge=0.0, le=100.0)
    airflow: float = Field(60.0, ge=0.0, le=100.0)
    phi: float = Field(0.35, ge=0.10, le=0.60)
    altitude: float = Field(0.0, ge=0.0, le=14000.0)
    mach: float = Field(0.0, ge=0.0, le=0.88)
    isa_offset: float = Field(0.0, ge=-15.0, le=25.0)


class StationState(BaseModel):
    station: str
    name: str
    temp_k: float
    press_bar: float


class Metrics(BaseModel):
    rpm: float
    n1_rpm: float
    n1_pct: float
    n2_pct: float
    pr: float
    fpr: float
    bpr: float
    t2: float
    t25: float
    t3: float
    t4: float
    t45: float
    t5: float
    p3: float
    p5: float
    fuel: float
    airflow: float
    bypass_airflow: float
    ve: float
    v19: float
    thrust: float
    core_thrust: float
    bypass_thrust: float
    tsfc: float
    eta_thermal: float
    eta_propulsive: float
    eta_overall: float
    surge_margin: float
    nox: float
    h2o: float
    hx_power_kw: float
    h2_temp_k: float
    nozzle_choked: bool
    stations: list[StationState]


class TransientRequest(BaseModel):
    inputs: SimInputs
    current: Metrics | None = None
    dt: float = Field(0.5, gt=0.0, le=5.0)


class TwinSampleInput(BaseModel):
    temp: float
    vib: float
    press: float
    flow: float
    ew: dict[str, float] = Field(default_factory=lambda: {"temp": 0.0, "vib": 0.0, "press": 0.0, "flow": 0.0})


class TwinAnalysis(BaseModel):
    ew: dict[str, float]
    statuses: dict[str, Literal["ok", "warn", "alert"]]
    score: float
    overall: Literal["ok", "warn", "alert"]
    worst_channel: str
    estimated_rul_cycles: int
    recommendation: str


def isa_atmosphere(alt_m: float, isa_offset: float = 0.0) -> tuple[float, float]:
    """Return (T_amb [K], P_amb [Pa]) for standard atmosphere + ISA offset."""
    h = max(0.0, min(14000.0, alt_m))
    if h <= 11000.0:
        t_std = 288.15 - 0.0065 * h
        p = 101325.0 * math.pow(t_std / 288.15, 5.25588)
    else:
        t_std = 216.65
        p_11 = 101325.0 * math.pow(216.65 / 288.15, 5.25588)
        p = p_11 * math.exp(-9.80665 * (h - 11000.0) / (R_AIR * 216.65))
    return t_std + isa_offset, p


def cp_air(t_k: float) -> float:
    """Temperature-dependent c_p [J/(kg*K)] for dry air (200-1400 K)."""
    t = max(200.0, min(1600.0, t_k))
    return 985.0 + 0.068 * t + 8.5e-5 * t * t


def cp_h2_gas(t_k: float, phi: float) -> float:
    """
    Temperature- and composition-dependent c_p [J/(kg*K)] for H2-air combustion
    products (elevated water-vapor fraction raises specific heat).
    """
    t = max(300.0, min(2400.0, t_k))
    h2o_boost = 1.0 + 0.16 * max(0.0, min(1.0, phi))
    return (1010.0 + 0.145 * t + 3.2e-5 * t * t) * h2o_boost


def gamma_from_cp(cp: float, r: float) -> float:
    return cp / (cp - r)


def compute_cycle(inp: SimInputs) -> Metrics:
    """Solve steady-state two-spool hydrogen turbofan thermodynamic cycle."""
    frac = 0.30 + 0.70 * (inp.throttle / 100.0)
    t_amb, p_amb = isa_atmosphere(inp.altitude, inp.isa_offset)

    # Station 0 -> 2: Inlet ram recovery
    cp0 = cp_air(t_amb)
    g0 = gamma_from_cp(cp0, R_AIR)
    a0 = math.sqrt(g0 * R_AIR * t_amb)
    v0 = inp.mach * a0
    ram_factor = 1.0 + 0.5 * (g0 - 1.0) * inp.mach * inp.mach
    eta_intake = 0.995 - 0.025 * max(0.0, inp.mach - 0.55)
    t2 = t_amb * ram_factor
    p2 = p_amb * math.pow(1.0 + eta_intake * (ram_factor - 1.0), g0 / (g0 - 1.0))

    # Spool speeds (N1 fan/LP, N2 HP core)
    n1_pct = 26.0 + 74.0 * math.pow(frac, 0.92)
    n2_pct = 54.0 + 46.0 * math.pow(frac, 0.85)
    n1_rpm = 3400.0 * (n1_pct / 100.0)
    rpm = 13200.0 * (n2_pct / 100.0)

    # Mass flow corrected for ambient density & inlet schedule
    rho_ratio = (p2 / 101325.0) * (288.15 / t2)
    bpr = 10.4 - 1.8 * frac
    schedule = 0.55 + 0.45 * (inp.airflow / 100.0)
    m_core = (16.0 + 38.0 * frac) * schedule * math.pow(rho_ratio, 0.78)
    m_byp = m_core * bpr

    # Station 2 -> 13 (Fan)
    fpr = 1.0 + 0.62 * math.pow(frac, 1.35)
    eta_fan = 0.905 - 0.03 * abs(frac - 0.82)
    cp_f = cp_air(t2 * 1.08)
    g_f = gamma_from_cp(cp_f, R_AIR)
    t13 = t2 * (1.0 + (math.pow(fpr, (g_f - 1.0) / g_f) - 1.0) / eta_fan)
    p13 = p2 * fpr
    w_fan = (m_core + m_byp) * cp_f * (t13 - t2)

    # Bypass nozzle (13 -> 19)
    npr_byp = p13 / p_amb
    v19 = 0.985 * math.sqrt(max(0.0, 2.0 * cp_f * t13 * (1.0 - math.pow(1.0 / max(1.001, npr_byp), (g_f - 1.0) / g_f))))
    f_byp_n = m_byp * max(0.0, v19 - v0)

    # Station 2 -> 25 (LPC / Booster)
    pr_lpc = 1.0 + 1.85 * math.pow(frac, 1.25)
    eta_lpc = 0.89
    cp_l = cp_air(t13 * 1.1)
    g_l = gamma_from_cp(cp_l, R_AIR)
    t25 = t13 * (1.0 + (math.pow(pr_lpc, (g_l - 1.0) / g_l) - 1.0) / eta_lpc)
    p25 = p13 * pr_lpc
    w_lpc = m_core * cp_l * (t25 - t13)

    # Station 25 -> 3 (HPC)
    pr_hpc = 1.0 + 11.4 * math.pow(frac, 1.45)
    eta_hpc = 0.885 - 0.025 * (1.0 - inp.airflow / 100.0)
    # 2-pass cp refinement for HPC
    t3_est = t25 * math.pow(pr_hpc, 0.2857 / eta_hpc)
    cp_h = cp_air(0.5 * (t25 + t3_est))
    g_h = gamma_from_cp(cp_h, R_AIR)
    t3 = t25 * (1.0 + (math.pow(pr_hpc, (g_h - 1.0) / g_h) - 1.0) / eta_hpc)
    p3 = p25 * pr_hpc
    opr = p3 / p2

    bleed_cool = 0.11
    m_comb_air = m_core * (1.0 - bleed_cool)
    w_hpc = m_core * cp_h * (t3 - t25)

    surge_margin = max(2.0, 29.0 - 9.5 * frac - 6.5 * (1.0 - inp.airflow / 100.0) + 2.0 * (inp.mach - 0.4))

    # Station 3 -> 4 (Hydrogen Combustor + HX preheating)
    m_fuel = m_comb_air * inp.phi * H2_STOICH_FAR
    eta_b = 0.995 if inp.phi >= 0.15 else 0.995 - 0.14 * (0.15 - inp.phi) / 0.05
    p4 = p3 * 0.955  # 4.5% combustor total pressure drop

    # Iterative enthalpy balance for T4 with variable c_p_gas
    m_4 = m_comb_air + m_fuel
    t4 = t3 + 900.0
    for _ in range(4):
        cp_g = cp_h2_gas(0.5 * (t3 + t4), inp.phi)
        q_comb = m_fuel * LHV_H2_J_KG * eta_b
        # Assume preheat from HX (~12.5 kJ/kg per K above 20 K) adds sensible enthalpy
        t4 = t3 + q_comb / (m_4 * cp_g)

    # Station 4 -> 45 (HPT work match to HPC)
    eta_mech = 0.99
    cp_hpt = cp_h2_gas(t4 - 180.0, inp.phi)
    dt_hpt = w_hpc / (m_4 * cp_hpt * eta_mech)
    t45_raw = max(500.0, t4 - dt_hpt)
    eta_hpt = 0.90
    g_hpt = gamma_from_cp(cp_hpt, R_GAS)
    pr_hpt = math.pow(max(0.25, 1.0 - (t4 - t45_raw) / (t4 * eta_hpt)), -g_hpt / (g_hpt - 1.0))
    p45 = p4 / pr_hpt
    # Re-mix cooling bleed air at HPT exit
    m_45 = m_core + m_fuel
    t45 = (m_4 * cp_hpt * t45_raw + (m_core * bleed_cool) * cp_air(t3) * t3) / (m_45 * cp_hpt)

    # Station 45 -> 5 (LPT work match to Fan + LPC)
    cp_lpt = cp_h2_gas(t45 - 150.0, inp.phi)
    dt_lpt = (w_fan + w_lpc) / (m_45 * cp_lpt * eta_mech)
    t5 = max(420.0, t45 - dt_lpt)
    eta_lpt = 0.91
    g_lpt = gamma_from_cp(cp_lpt, R_GAS)
    pr_lpt = math.pow(max(0.22, 1.0 - (t45 - t5) / (t45 * eta_lpt)), -g_lpt / (g_lpt - 1.0))
    p5 = max(p_amb * 1.02, p45 / pr_lpt)

    # Cryogenic H2 heat exchanger on exhaust (20.3 K -> warmed before injectors)
    hx_effectiveness = 0.42
    cp_h2_gas_fuel = 14300.0
    t_h2_inj = min(420.0, LH2_STORAGE_TEMP_K + hx_effectiveness * max(0.0, t5 - LH2_STORAGE_TEMP_K))
    hx_power_kw = (m_fuel * cp_h2_gas_fuel * (t_h2_inj - LH2_STORAGE_TEMP_K)) / 1000.0

    # Station 5 -> 9 (Core Nozzle)
    cp_noz = cp_h2_gas(t5, inp.phi)
    g_noz = gamma_from_cp(cp_noz, R_GAS)
    npr_crit = math.pow((g_noz + 1.0) / 2.0, g_noz / (g_noz - 1.0))
    npr_core = p5 / p_amb
    choked = npr_core >= npr_crit
    c_fg = 0.985
    if choked:
        t9 = t5 * (2.0 / (g_noz + 1.0))
        ve_exit = c_fg * math.sqrt(g_noz * R_GAS * t9)
        p9 = p5 / npr_crit
        # Pressure-thrust term for choked converging nozzle
        a9 = (m_45 * R_GAS * t9) / (p9 * max(1.0, ve_exit))
        f_core_n = m_45 * (ve_exit - v0) + (p9 - p_amb) * a9
        ve_eff = ve_exit + ((p9 - p_amb) * a9) / max(0.1, m_45)
    else:
        ve_eff = c_fg * math.sqrt(max(0.0, 2.0 * cp_noz * t5 * (1.0 - math.pow(1.0 / max(1.001, npr_core), (g_noz - 1.0) / g_noz))))
        f_core_n = m_45 * max(0.0, ve_eff - v0)

    total_thrust_kn = max(0.0, (f_core_n + f_byp_n) / 1000.0)
    core_thrust_kn = max(0.0, f_core_n / 1000.0)
    byp_thrust_kn = max(0.0, f_byp_n / 1000.0)

    tsfc = (m_fuel * 1000.0) / max(0.1, total_thrust_kn)  # g/(kN*s)
    fuel_power = m_fuel * LHV_H2_J_KG
    ke_jet = 0.5 * m_45 * (ve_eff * ve_eff - v0 * v0) + 0.5 * m_byp * (v19 * v19 - v0 * v0)
    thrust_power = total_thrust_kn * 1000.0 * max(1.0, v0)
    eta_th = max(0.0, min(72.0, 100.0 * ke_jet / max(1.0, fuel_power)))
    eta_p = 0.0 if v0 < 1.0 else max(0.0, min(92.0, 100.0 * thrust_power / max(1.0, ke_jet)))
    eta_o = (eta_th * eta_p) / 100.0 if v0 >= 1.0 else 0.0

    # Zeldovich thermal NOx scaling with T4, P3, and residence time
    nox = math.pow(max(1.0, p3 / 101325.0) / 25.0, 0.4) * math.exp((t4 - 1600.0) / 195.0)
    h2o = m_fuel * 8.94  # Stoichiometric H2O/H2 mass ratio = 18.015 / 2.016 = 8.936

    stations = [
        StationState(station="0", name="Ambient", temp_k=round(t_amb, 1), press_bar=round(p_amb / 1e5, 3)),
        StationState(station="2", name="Intake / Fan Face", temp_k=round(t2, 1), press_bar=round(p2 / 1e5, 3)),
        StationState(station="25", name="LPC Exit", temp_k=round(t25, 1), press_bar=round(p25 / 1e5, 3)),
        StationState(station="3", name="HPC Exit", temp_k=round(t3, 1), press_bar=round(p3 / 1e5, 2)),
        StationState(station="4", name="Combustor Exit", temp_k=round(t4, 1), press_bar=round(p4 / 1e5, 2)),
        StationState(station="45", name="HPT Exit", temp_k=round(t45, 1), press_bar=round(p45 / 1e5, 2)),
        StationState(station="5", name="LPT Exit", temp_k=round(t5, 1), press_bar=round(p5 / 1e5, 2)),
        StationState(station="9", name="Core Nozzle", temp_k=round(t5 * 0.85, 1), press_bar=round(p_amb / 1e5, 3)),
    ]

    return Metrics(
        rpm=round(rpm, 1),
        n1_rpm=round(n1_rpm, 1),
        n1_pct=round(n1_pct, 1),
        n2_pct=round(n2_pct, 1),
        pr=round(opr, 2),
        fpr=round(fpr, 3),
        bpr=round(bpr, 2),
        t2=round(t2, 1),
        t25=round(t25, 1),
        t3=round(t3, 1),
        t4=round(t4, 1),
        t45=round(t45, 1),
        t5=round(t5, 1),
        p3=round(p3 / 1e5, 2),
        p5=round(p5 / 1e5, 2),
        fuel=round(m_fuel, 4),
        airflow=round(m_core, 2),
        bypass_airflow=round(m_byp, 1),
        ve=round(ve_eff, 1),
        v19=round(v19, 1),
        thrust=round(total_thrust_kn, 2),
        core_thrust=round(core_thrust_kn, 2),
        bypass_thrust=round(byp_thrust_kn, 2),
        tsfc=round(tsfc, 2),
        eta_thermal=round(eta_th, 1),
        eta_propulsive=round(eta_p, 1),
        eta_overall=round(eta_o, 1),
        surge_margin=round(surge_margin, 1),
        nox=round(nox, 3),
        h2o=round(h2o, 3),
        hx_power_kw=round(hx_power_kw, 1),
        h2_temp_k=round(t_h2_inj, 1),
        nozzle_choked=choked,
        stations=stations,
    )


def step_transient(req: TransientRequest) -> Metrics:
    """First-order spool & thermal inertia lag toward steady-state targets."""
    target = compute_cycle(req.inputs)
    if req.current is None:
        return target
    alpha_spool = 1.0 - math.exp(-req.dt / 1.1)
    alpha_thermal = 1.0 - math.exp(-req.dt / 1.6)
    cur = req.current

    def blend(a: float, b: float, k: float) -> float:
        return a + (b - a) * k

    return Metrics(
        rpm=round(blend(cur.rpm, target.rpm, alpha_spool), 1),
        n1_rpm=round(blend(cur.n1_rpm, target.n1_rpm, alpha_spool * 0.85), 1),
        n1_pct=round(blend(cur.n1_pct, target.n1_pct, alpha_spool * 0.85), 1),
        n2_pct=round(blend(cur.n2_pct, target.n2_pct, alpha_spool), 1),
        pr=round(blend(cur.pr, target.pr, alpha_spool), 2),
        fpr=round(blend(cur.fpr, target.fpr, alpha_spool * 0.85), 3),
        bpr=round(blend(cur.bpr, target.bpr, alpha_spool), 2),
        t2=target.t2,
        t25=round(blend(cur.t25, target.t25, alpha_thermal), 1),
        t3=round(blend(cur.t3, target.t3, alpha_thermal), 1),
        t4=round(blend(cur.t4, target.t4, alpha_thermal * 1.3), 1),
        t45=round(blend(cur.t45, target.t45, alpha_thermal), 1),
        t5=round(blend(cur.t5, target.t5, alpha_thermal), 1),
        p3=round(blend(cur.p3, target.p3, alpha_spool), 2),
        p5=round(blend(cur.p5, target.p5, alpha_spool), 2),
        fuel=round(blend(cur.fuel, target.fuel, alpha_spool * 1.4), 4),
        airflow=round(blend(cur.airflow, target.airflow, alpha_spool), 2),
        bypass_airflow=round(blend(cur.bypass_airflow, target.bypass_airflow, alpha_spool * 0.85), 1),
        ve=round(blend(cur.ve, target.ve, alpha_spool), 1),
        v19=round(blend(cur.v19, target.v19, alpha_spool * 0.85), 1),
        thrust=round(blend(cur.thrust, target.thrust, alpha_spool), 2),
        core_thrust=round(blend(cur.core_thrust, target.core_thrust, alpha_spool), 2),
        bypass_thrust=round(blend(cur.bypass_thrust, target.bypass_thrust, alpha_spool * 0.85), 2),
        tsfc=round(blend(cur.tsfc, target.tsfc, alpha_thermal), 2),
        eta_thermal=round(blend(cur.eta_thermal, target.eta_thermal, alpha_thermal), 1),
        eta_propulsive=round(blend(cur.eta_propulsive, target.eta_propulsive, alpha_thermal), 1),
        eta_overall=round(blend(cur.eta_overall, target.eta_overall, alpha_thermal), 1),
        surge_margin=round(blend(cur.surge_margin, target.surge_margin, alpha_spool), 1),
        nox=round(blend(cur.nox, target.nox, alpha_thermal), 3),
        h2o=round(blend(cur.h2o, target.h2o, alpha_spool * 1.4), 3),
        hx_power_kw=round(blend(cur.hx_power_kw, target.hx_power_kw, alpha_thermal), 1),
        h2_temp_k=round(blend(cur.h2_temp_k, target.h2_temp_k, alpha_thermal), 1),
        nozzle_choked=target.nozzle_choked,
        stations=target.stations,
    )


TWIN_BASE = {
    "temp": (880.0, 6.0, "Turbine temperature", "Inspect hot-section cooling passages and combustor liner; schedule a borescope inspection and review fuel-air mixing at the injectors."),
    "vib": (2.0, 0.12, "Vibration", "Check rotor balance, bearings and blade condition on the low-pressure spool; review recent vibration trend before next flight."),
    "press": (24.0, 0.25, "Fuel pressure", "Inspect fuel pump, valves and line connections for restriction or leakage; verify tank outlet pressure and hydrogen leak sensors."),
    "flow": (1.2, 0.02, "Fuel consumption", "Compare metered fuel flow against commanded flow; inspect metering unit and injector flow distribution."),
}


def analyze_twin(sample: TwinSampleInput) -> TwinAnalysis:
    """EWMA z-score anomaly detector with fault ranking and illustrative RUL estimate."""
    vals = {"temp": sample.temp, "vib": sample.vib, "press": sample.press, "flow": sample.flow}
    next_ew: dict[str, float] = {}
    statuses: dict[str, Literal["ok", "warn", "alert"]] = {}

    for k, (mu, sd, _, _) in TWIN_BASE.items():
        z = abs((vals[k] - mu) / sd)
        ew_val = 0.5 * sample.ew.get(k, 0.0) + 0.5 * z
        next_ew[k] = round(ew_val, 3)
        statuses[k] = "alert" if ew_val > 7.0 else "warn" if ew_val > 3.5 else "ok"

    worst = max(next_ew, key=lambda k: next_ew[k])
    score = next_ew[worst]
    overall: Literal["ok", "warn", "alert"] = "alert" if score > 7.0 else "warn" if score > 3.5 else "ok"
    rul = max(12, int(2500 - score * 210))
    rec = (
        "No action required. All sensors are within their learned normal range."
        if overall == "ok"
        else f"{TWIN_BASE[worst][2]}: {TWIN_BASE[worst][3]}"
    )

    return TwinAnalysis(
        ew=next_ew,
        statuses=statuses,
        score=round(score, 2),
        overall=overall,
        worst_channel=worst,
        estimated_rul_cycles=rul,
        recommendation=rec,
    )
