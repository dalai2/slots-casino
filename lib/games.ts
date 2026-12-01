// Catalog of the mock provider. In production this comes from the
// aggregator's game list endpoint; here it is the one toy slot engine with
// three skins. RTP figures are computed from the paytable in provider.ts.
export interface Game {
  id: string;
  name: string;
  provider: string;
  reels: number;
  lines: number;
  volatility: "Low" | "Medium" | "High";
  minBet: number; // cents
  maxBet: number;
  tags: string[];
  hue: number;
  available: boolean;
}

export const GAMES: Game[] = [
  { id: "lunar-fruits", name: "Lunar Fruits", provider: "Demo Provider", reels: 3, lines: 1, volatility: "Low", minBet: 1_00, maxBet: 100_00, tags: ["3 reels", "New"], hue: 40, available: true },
  { id: "jade-lanterns", name: "Jade Lanterns", provider: "Demo Provider", reels: 3, lines: 1, volatility: "Medium", minBet: 2_00, maxBet: 200_00, tags: ["3 reels"], hue: 150, available: true },
  { id: "neon-sevens", name: "Neon Sevens", provider: "Demo Provider", reels: 3, lines: 1, volatility: "High", minBet: 5_00, maxBet: 500_00, tags: ["3 reels", "Jackpot"], hue: 300, available: true },
  { id: "storm-temple", name: "Storm Temple", provider: "Demo Provider", reels: 3, lines: 1, volatility: "High", minBet: 5_00, maxBet: 500_00, tags: ["3 reels"], hue: 210, available: false },
];

export function game(id: string): Game | undefined {
  return GAMES.find((g) => g.id === id);
}
