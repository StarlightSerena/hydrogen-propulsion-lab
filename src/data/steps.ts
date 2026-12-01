import type { FlowConfig, PartId } from '../types/engine'

export interface Step {
  id: number; title: string; short: string; body: string[]; facts: string[]
  parts: PartId[]; flow: FlowConfig; focus: PartId[] | null
  equation?: string; callout?: { tone: 'info' | 'warn'; text: string }
  visual?: 'tank' | 'combustion' | 'newton'
}
const f = (air: boolean, hydrogen: boolean, combustion: boolean, exhaust: boolean): FlowConfig => ({ air, hydrogen, combustion, exhaust })

export const STEPS: Step[] = [
  { id: 1, title: 'Hydrogen Storage', short: 'Storage',
    body: ['Liquid hydrogen is stored in a specially insulated cryogenic tank. At atmospheric pressure it only stays liquid below about −253 °C.', 'A vacuum gap and multilayer insulation limit heat leaking in. Pressure inside is managed by controlled venting or recirculation of boil-off gas.'],
    facts: ['Cryogenic insulation', 'Fuel outlet valve', 'Temperature and pressure monitoring', 'Pressure management'],
    parts: ['tank'], flow: f(false, false, false, false), focus: ['tank', 'fuelSystem'], visual: 'tank' },
  { id: 2, title: 'Fuel Conditioning & Delivery', short: 'Delivery',
    body: ['Hydrogen leaves the tank through insulated lines. Pumps and regulators set the pressure, heat exchangers warm the fuel, and a metering unit sets flow to match engine demand.', 'Blue particles show hydrogen travelling to the injector manifold.'],
    facts: ['Fuel conditioning', 'Pressure regulation', 'Thermal management', 'Fuel metering', 'Injector system'],
    parts: ['tank', 'fuelSystem', 'thermal', 'injectors'], flow: f(false, true, false, false), focus: ['fuelSystem', 'injectors'] },
  { id: 3, title: 'Air Intake', short: 'Intake',
    body: ['Atmospheric air enters through the inlet and meets the fan. The fan accelerates it; part of the flow goes into the engine core and the rest passes around it through the bypass duct.'],
    facts: ['Air intake', 'Airflow', 'Fan operation', 'Initial compression'],
    parts: ['intake', 'fan'], flow: f(true, false, false, false), focus: ['intake', 'fan', 'lpc'] },
  { id: 4, title: 'Compression', short: 'Compression',
    body: ['The low-pressure and high-pressure compressors squeeze the core air through alternating rotating blades and fixed vanes. Pressure and temperature rise stage by stage.', 'Higher pressure before combustion gives a more efficient cycle.'],
    facts: ['Low-pressure compressor', 'High-pressure compressor', 'Pressure rises, temperature rises'],
    parts: ['lpc', 'hpc'], flow: f(true, false, false, false), focus: ['lpc', 'hpc'] },
  { id: 5, title: 'Hydrogen Combustion', short: 'Combustion',
    body: ['Hydrogen is injected into the combustion chamber and mixes with compressed air. It ignites and burns, producing a stream of hot gas, shown by the orange glow.', 'The reaction produces water vapour and releases energy.'],
    equation: '2H₂ + O₂ → 2H₂O + Energy',
    callout: { tone: 'warn', text: 'Hydrogen combustion produces no CO₂ from the fuel itself, but it is not impact-free: at high flame temperature, nitrogen and oxygen in the air also react to form nitrogen oxides (NOx), and water vapour can form contrails.' },
    facts: ['Hydrogen injection', 'Compressed air', 'Fuel-air mixing', 'Combustion zone', 'Hot combustion gases'],
    parts: ['injectors', 'combustor'], flow: f(true, true, true, false), focus: ['injectors', 'combustor'], visual: 'combustion' },
  { id: 6, title: 'Turbine Rotation', short: 'Turbines',
    body: ['Hot gas expands through the turbines. The high-pressure turbine drives the high-pressure compressor; the low-pressure turbine drives the fan and low-pressure compressor through a shaft.', 'The turbines extract only part of the energy; the rest is left to make thrust.'],
    facts: ['Gas expansion', 'Energy extraction', 'Shaft power to compressor and fan'],
    parts: ['hpt', 'lpt'], flow: f(true, true, true, false), focus: ['hpt', 'lpt'] },
  { id: 7, title: 'Exhaust & Thrust', short: 'Thrust',
    body: ['The nozzle accelerates the remaining exhaust to high velocity. The engine pushes gas backward, and by Newton’s third law the gas pushes the engine forward.', 'Exhaust contains water vapour; the bypass stream adds additional thrust.'],
    facts: ['Nozzle acceleration', 'Momentum change = thrust', 'Water-vapour exhaust'],
    parts: ['nozzle'], flow: f(true, true, true, true), focus: ['hpt', 'lpt', 'nozzle'], visual: 'newton' },
  { id: 8, title: 'Complete Engine Operation', short: 'Full cycle',
    body: ['The whole sequence runs continuously: storage → delivery → intake → compression → combustion → turbines → exhaust. The highlight moves through each stage in sync with the caption below.'],
    facts: ['Continuous cycle', 'Shaft power links turbines to fan and compressors', 'Fuel flow sets power'],
    parts: [], flow: f(true, true, true, true), focus: null },
]

export interface SubStage { label: string; text: string; parts: PartId[] }
export const SEQUENCE: SubStage[] = [
  { label: 'Storage', text: 'Liquid hydrogen waits in the insulated cryogenic tank.', parts: ['tank'] },
  { label: 'Delivery', text: 'Conditioned hydrogen travels through the fuel line to the injectors.', parts: ['fuelSystem', 'thermal', 'injectors'] },
  { label: 'Intake', text: 'The fan draws in air and splits it into core and bypass flow.', parts: ['intake', 'fan'] },
  { label: 'Compression', text: 'Compressors raise the pressure and temperature of core air.', parts: ['lpc', 'hpc'] },
  { label: 'Combustion', text: 'Hydrogen and compressed air burn to create hot gas.', parts: ['injectors', 'combustor'] },
  { label: 'Turbines', text: 'Turbines extract energy to drive the compressors and fan.', parts: ['hpt', 'lpt'] },
  { label: 'Thrust', text: 'The nozzle accelerates exhaust rearward; the engine is pushed forward.', parts: ['nozzle'] },
]
