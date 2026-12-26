import { DioramaCanvas } from '../diorama/DioramaCanvas';
import { DioramaProvider } from '../diorama/DioramaProvider';
import { useDiorama } from '../diorama/useDiorama';
import { LANDMARKS, type LandmarkId } from '../diorama/landmarks';
import { Hud } from '../components/Hud';
import { Overlays } from '../components/Overlays';

const DESTINATIONS: LandmarkId[] = [
  'library',
  'txnnova',
  'lot',
  'future',
  'email',
  'github',
];

function DestinationList() {
  const { select } = useDiorama();
  return (
    <ul className="sr-only">
      {DESTINATIONS.map((id) => (
        <li key={id}>
          <button type="button" onClick={() => select(id)}>
            {LANDMARKS[id].label}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Home() {
  return (
    <DioramaProvider>
      <main id="content" className="relative h-dvh overflow-hidden bg-[linear-gradient(#3a4e73,#8d7482_38%,#f4a15d_62%,#5a524c_62%)]">
        <DestinationList />
        <div className="absolute inset-0">
          <DioramaCanvas />
        </div>
        <div className="pointer-events-none absolute inset-0 [&_[role=dialog]]:pointer-events-auto">
          <Hud />
          <Overlays />
        </div>
      </main>
    </DioramaProvider>
  );
}
