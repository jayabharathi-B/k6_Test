import http from "k6/http";
import { check } from "k6";
import { BASE_URL } from "../config/env.js";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

/* -------------------------------------------------------------------------- */
/*                               TEST OPTIONS                                 */
/* -------------------------------------------------------------------------- */

export const options = {
  scenarios: {
    BASELINE_RPS_API_AGENT_DETAIL_5to15: {
      executor: "ramping-arrival-rate",
      startRate: 5,
      timeUnit: "1s",
      preAllocatedVUs: 30,
      maxVUs: 150,
      stages: [
        { target: 5, duration: "3m" },   // warm-up
        { target: 15, duration: "5m" },  // ramp-up
        { target: 15, duration: "5m" },  // steady
        { target: 0, duration: "2m" },   // ramp-down
      ],
    },
  },
};

/* -------------------------------------------------------------------------- */
/*                                   SETUP                                    */
/* -------------------------------------------------------------------------- */
/**
 * Fetch valid agent IDs once.
 * This avoids invalid UUIDs and keeps the test realistic.
 */
export function setup() {
  const res = http.get(`${BASE_URL}/api/agent-hub`, { timeout: "5s" });

  if (res && res.status === 200) {
    const json = res.json();
    if (json?.data?.agents?.length) {
      return {
        agentIds: json.data.agents.map((a) => a.id),
      };
    }
  }

  // If setup fails, still allow test to run safely
  return { agentIds: [] };
}

/* -------------------------------------------------------------------------- */
/*                               TEST EXECUTION                               */
/* -------------------------------------------------------------------------- */

export default function (data) {
  // If we don’t have agent IDs, skip request safely
  if (!data.agentIds.length) {
    return;
  }

  const id = data.agentIds[Math.floor(Math.random() * data.agentIds.length)];

  const res = http.get(`${BASE_URL}/api/agents/${id}`, {
    tags: {
      endpoint: "agent-detail",
      test: "BASELINE_RPS_API_AGENT_DETAIL_5to15",
    },
    timeout: "30s", // explicit so we see real backend slowness
  });

  check(res, {
    "status is 2xx": (r) => r && r.status >= 200 && r.status < 300,
  });
}

/* -------------------------------------------------------------------------- */
/*                                   REPORT                                   */
/* -------------------------------------------------------------------------- */

export function handleSummary(data) {
  return {
    "reports/BASELINE_RPS_API_AGENT_DETAIL_5to15/report.html": htmlReport(data),
  };
}
