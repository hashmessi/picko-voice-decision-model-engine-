import { VoiceCanvasShell } from "@/components/VoiceCanvasShell";
import { getConfiguredCapabilities } from "@/lib/env";
import { getCityDataset } from "@/lib/transit/corridors";
import { getWisprPack } from "@/lib/wispr/transit-pack";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const dataset = getCityDataset();
  const wisprPack = getWisprPack("ALL");
  const capabilities = getConfiguredCapabilities();

  return (
    <VoiceCanvasShell
      cities={dataset.cities}
      wisprPack={wisprPack}
      speechConfigured={capabilities.speechBackend || capabilities.wisprApi}
    />
  );
}
