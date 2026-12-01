export type Kind = 'research' | 'goal' | 'projection'
export const KIND_LABEL: Record<Kind, string> = { research: 'Public research direction', goal: 'Stated research goal', projection: 'Future projection' }

export interface Era {
  id: string; years: string; title: string; status: string
  milestones: { title: string; text: string; kind: Kind; diagram: string[] }[]
  challenges: string[]
}

export const ERAS: Era[] = [
  { id: 'e1', years: '2027–2030', title: 'Demonstrate and Refine', status: 'Active research and demonstration programmes; no hydrogen aircraft engine is in commercial service.',
    milestones: [
      { title: 'Hybrid-electric propulsion demonstrations', text: 'Ground and flight demonstrators combine a gas turbine with electric motors to study efficiency gains.', kind: 'research', diagram: ['Gas turbine', 'Generator', 'Electric motor', 'Propulsor'] },
      { title: 'Improved turbofan efficiency', text: 'Incremental gains from higher bypass ratios, better materials and geared architectures reduce fuel burn per flight.', kind: 'research', diagram: ['Better materials', 'Higher bypass', 'Lower fuel burn'] },
      { title: 'Advanced propulsion research', text: 'Studies of new cycles and heat-recovery concepts, including intercooling and steam injection.', kind: 'research', diagram: ['Concept study', 'Rig test', 'Evaluation'] },
      { title: 'Hydrogen combustion research', text: 'Rig testing of hydrogen injectors and combustors to understand flame stability and NOx.', kind: 'goal', diagram: ['H₂ injector', 'Combustor rig', 'Emission data'] },
    ],
    challenges: ['Proving safe hydrogen handling in test environments', 'Scaling electric machines in power density', 'Funding and test-facility availability'] },
  { id: 'e2', years: '2030–2040', title: 'Develop and Integrate', status: 'Direction described in public research goals; timing is uncertain and depends on technical and regulatory progress.',
    milestones: [
      { title: 'Advanced hybrid-electric architectures', text: 'Larger electrical power levels distributed across the aircraft, with improved power management.', kind: 'goal', diagram: ['Turbine', 'High-voltage bus', 'Distributed motors'] },
      { title: 'Hydrogen propulsion development', text: 'Engine and fuel-system development, including tank integration and safety design for hydrogen.', kind: 'goal', diagram: ['Engine design', 'Tank integration', 'Safety case'] },
      { title: 'High-performance electrical systems', text: 'Lighter motors, generators and power electronics with better cooling.', kind: 'research', diagram: ['Materials', 'Thermal design', 'Power density'] },
      { title: 'Improved SAF compatibility', text: 'Work toward engines and fuel systems that can use higher sustainable-fuel blends.', kind: 'goal', diagram: ['SAF blend', 'Fuel system', 'Engine test'] },
    ],
    challenges: ['Certification pathways for hydrogen aircraft', 'Airport hydrogen supply', 'Tank weight and volume'] },
  { id: 'e3', years: '2040–2050', title: 'Scale and Optimise', status: 'Long-range projection; these are possibilities, not commitments or confirmed products.',
    milestones: [
      { title: 'Advanced electrical propulsion', text: 'Higher-power electric drive for some aircraft classes, depending on energy-storage progress.', kind: 'projection', diagram: ['Energy source', 'Power electronics', 'Motor'] },
      { title: 'Cryocooled electrical machines', text: 'Using very cold fluid, potentially liquid hydrogen, to cool machines for higher power density.', kind: 'projection', diagram: ['LH₂ coolant', 'Cryo machine', 'High power density'] },
      { title: 'High-voltage power electronics', text: 'Compact, efficient converters operating at high voltage in flight environments.', kind: 'projection', diagram: ['Generation', 'Conversion', 'Distribution'] },
      { title: 'Low-carbon propulsion architectures', text: 'Mixed fleets could include SAF, hybrid-electric and hydrogen aircraft where each fits the mission.', kind: 'projection', diagram: ['SAF', 'Hybrid-electric', 'Hydrogen'] },
    ],
    challenges: ['Lifecycle emissions of hydrogen production', 'Fleet turnover time', 'Global infrastructure coordination'] },
]

export const UNSOLVED = [
  { title: 'Hydrogen storage weight and volume', text: 'Liquid hydrogen needs roughly several times the volume of kerosene for the same energy, and tanks add weight.' },
  { title: 'Cryogenic insulation', text: 'Tank and line insulation must limit heat leak for hours of flight and ground time, while being light.' },
  { title: 'Leakage and safety', text: 'Hydrogen leaks easily and burns across a wide range of concentrations, so detection, ventilation and zoning are critical.' },
  { title: 'Combustion stability', text: 'Fast flames risk flashback; combustors must stay stable from idle to take-off.' },
  { title: 'NOx emissions', text: 'High flame temperature can still produce nitrogen oxides; injector design aims to keep them low.' },
  { title: 'Thermal management', text: 'Warming cold fuel and cooling hot parts must be balanced with minimal weight.' },
  { title: 'Lightweight electric motors', text: 'Electric propulsion needs motors and power electronics with high power per kilogram.' },
  { title: 'Aircraft certification', text: 'Regulators need evidence of safety for new fuels, tanks and engines; this takes years.' },
  { title: 'Airport hydrogen infrastructure', text: 'Production, liquefaction, storage and refuelling systems must exist at the airports served.' },
]
