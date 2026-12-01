import type { Game } from "@/lib/games";

/** Placeholder cover drawn from the game's hue; real covers come from the provider. */
export function GameArt({ game, small, tall }: { game: Game; small?: boolean; tall?: boolean }) {
  const h = game.hue;
  return (
    <div
      className="art"
      aria-hidden="true"
      style={{
        aspectRatio: tall ? "16 / 9" : "1 / 1",
        background: `radial-gradient(circle at 30% 25%, hsl(${h} 70% 45%), hsl(${h} 60% 18%) 70%)`,
        color: `hsl(${h} 90% 88%)`,
        fontSize: small ? 10 : tall ? 28 : 13,
        opacity: game.available ? 1 : 0.45,
      }}
    >
      {small ? game.name.split(" ")[0] : game.name}
    </div>
  );
}
