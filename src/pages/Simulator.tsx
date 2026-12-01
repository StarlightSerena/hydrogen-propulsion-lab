import SimulationDashboard from '../components/SimulationDashboard'
import { Page, PageHeader } from '../components/ui'

export default function Simulator() {
  return (
    <>
      <PageHeader eyebrow="Live dashboard" title="Engineering Simulator">Adjust throttle, airflow and fuel delivery and watch a simplified model respond. Try lowering fuel for lean-flame warnings, or raising it to see temperature and NOx indicators climb.</PageHeader>
      <Page><SimulationDashboard /></Page>
    </>
  )
}
