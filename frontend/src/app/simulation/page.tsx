import { getFacilities, getSimulationScenarios } from "@/lib/api";
import { PageHeader, SampleDataNotice } from "@/components/ui";
import { SimulationExplorer } from "@/components/simulation-explorer";

export default async function SimulationPage() {
  const [facilities, scenarios] = await Promise.all([getFacilities(), getSimulationScenarios()]);

  return (
    <>
      <PageHeader
        title="Simulation"
        description="Switch facilities offline and see how the allocation, cost and unplaced waste change."
      />
      <SampleDataNotice />
      <SimulationExplorer facilities={facilities} scenarios={scenarios} />
    </>
  );
}
