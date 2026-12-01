import { currentPlayer, ok } from "@/lib/session";
import { publicPlayer } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const p = await currentPlayer();
  return ok({ player: p ? publicPlayer(p) : null });
}
