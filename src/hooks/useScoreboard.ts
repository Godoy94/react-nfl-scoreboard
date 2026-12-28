import { useCallback, useEffect, useState } from "react";
import { fetchScoreboard } from "../services/espn";
import type { Scoreboard, ScoreboardQuery } from "../types/nfl";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: Scoreboard };

export function useScoreboard(query: ScoreboardQuery) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(query);

  useEffect(() => {
    const controller = new AbortController();
    const parsed = JSON.parse(key) as ScoreboardQuery;
    fetchScoreboard(parsed, controller.signal)
      .then((data) => setState({ status: "ready", data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Erro inesperado ao carregar os placares.",
        });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
