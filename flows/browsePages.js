import { sleep } from "k6";
import { get } from "../utils/httpClient.js";
import { randomAgentId } from "../utils/helpers.js";

import {
  agentsListDuration,
  agentDetailDuration,
  leaderboardDuration,
  hubDuration,
} from "../utils/metrics.js";

const BASE_URL = __ENV.BASE_URL || "https://aistg.walle.xyz";

export default function browsePages() {

  // -------------------------
  // 1. /agents
  // -------------------------
  let res1 = get(`${BASE_URL}/agents`);
  agentsListDuration.add(res1.timings.duration);
  sleep(1);

  // -------------------------
  // 2. /agents/:id
  // -------------------------
  const agentId = randomAgentId();
  let res2 = get(`${BASE_URL}/agents/${agentId}`);
  agentDetailDuration.add(res2.timings.duration);
  sleep(1);

  // -------------------------
  // 3. /leaderboard
  // -------------------------
  let res3 = get(`${BASE_URL}/leaderboard`);
  leaderboardDuration.add(res3.timings.duration);
  sleep(1);

  // -------------------------
  // 4. /hub
  // -------------------------
  let res4 = get(`${BASE_URL}/hub`);
  hubDuration.add(res4.timings.duration);
  sleep(1);
}
