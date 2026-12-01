export interface CompareRow { key: string; kerosene: string; hydrogen: string; note?: string }

export const COMPARE: CompareRow[] = [
  { key: 'Fuel type', kerosene: 'Hydrocarbon liquid (jet fuel).', hydrogen: 'Liquid hydrogen (H₂), a carbon-free molecule.' },
  { key: 'Fuel storage', kerosene: 'Integral wing tanks at ambient temperature.', hydrogen: 'Insulated cryogenic tanks, likely in the fuselage; low energy per litre.' },
  { key: 'Fuel delivery', kerosene: 'Pumps and lines at ambient temperature.', hydrogen: 'Insulated lines, cryogenic-capable pumps and valves, leak detection.' },
  { key: 'Combustion', kerosene: 'Slower flame, well-understood combustors.', hydrogen: 'Faster flame and wider flammability range; new injector and combustor designs needed.' },
  { key: 'Water emissions', kerosene: 'Water vapour roughly 1.2 kg per kg of fuel burned.', hydrogen: 'Much more water vapour per kg of fuel (about 9 kg per kg of H₂); contrail effects are under study.' },
  { key: 'CO₂ at point of combustion', kerosene: 'About 3.15 kg CO₂ per kg of fuel burned.', hydrogen: 'None from the fuel itself.' },
  { key: 'NOx considerations', kerosene: 'NOx forms in hot combustion; modern low-NOx combustors reduce it.', hydrogen: 'NOx can still form at high flame temperature; low-NOx injection concepts are being researched.' },
  { key: 'Tank design', kerosene: 'Simple, lightweight, conformal.', hydrogen: 'Heavy, bulky, vacuum-insulated pressure vessels.' },
  { key: 'Thermal management', kerosene: 'Fuel used as a modest heat sink.', hydrogen: 'Very cold fuel is a strong heat sink but must be warmed before combustion.' },
  { key: 'Aircraft integration', kerosene: 'Established design rules.', hydrogen: 'Changes fuselage shape, centre of gravity, safety zoning and weight distribution.' },
  { key: 'Infrastructure', kerosene: 'Global distribution already exists.', hydrogen: 'Production, liquefaction, transport and refuelling infrastructure must be built.' },
  { key: 'Technology maturity', kerosene: 'Mature, certified, in service.', hydrogen: 'Research and early development; not in commercial service.' },
]

// Approximate, commonly cited lower-heating-value figures.
export const ENERGY = [
  { metric: 'Energy per kilogram (MJ/kg)', Kerosene: 43, 'Liquid hydrogen': 120 },
  { metric: 'Energy per litre (MJ/L)', Kerosene: 34.5, 'Liquid hydrogen': 8.5 },
]

export const LIFECYCLE = [
  { name: 'Grey hydrogen', text: 'Made from fossil gas without carbon capture; large upstream CO₂ emissions.' },
  { name: 'Blue hydrogen', text: 'Made from fossil gas with carbon capture; benefit depends on capture rate and methane leakage.' },
  { name: 'Green hydrogen', text: 'Made by electrolysis using renewable electricity; lowest lifecycle emissions, but needs a lot of clean power.' },
]
