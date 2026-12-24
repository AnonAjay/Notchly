import { MediaCard } from "./components/MediaCard";
import { useMediaSession } from "./hooks/useMediaSession";

export function App() {
  const {
    track,
    positionMs,
    sourceMode,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
  } = useMediaSession();

  return (
    <main className="w-screen h-screen bg-transparent overflow-hidden">
      <MediaCard
        track={track}
        positionMs={positionMs}
        isLocked={sourceMode.mode === "locked"}
        onTogglePlay={() => void togglePlay()}
        onNext={() => void nextTrack()}
        onPrev={() => void prevTrack()}
        onSeek={(ms) => void seekTo(ms)}
      />
    </main>
  );
}

export default App;
