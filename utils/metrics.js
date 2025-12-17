import { Trend } from "k6/metrics";

export const agentsListDuration = new Trend("duration_agents_list");
export const agentDetailDuration = new Trend("duration_agent_detail");
export const leaderboardDuration = new Trend("duration_leaderboard");
export const hubDuration = new Trend("duration_hub");
