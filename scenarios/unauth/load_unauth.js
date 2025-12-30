import http from "k6/http";
import { check } from "k6";
import { BASE_URL } from "../../config/env.js";
import { thresholds } from "../../config/thresholds.js";
import { randomAgent } from "../../utils/random.js";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

/* -------------------------------------------------------------------------- */
/*                               TEST OPTIONS                                 */
/* -------------------------------------------------------------------------- */

export const options = {
  thresholds,
  scenarios: {
    UNAUTH_LOAD: {
      executor: "ramping-arrival-rate",
      startRate: 10,
      timeUnit: "1s",
      preAllocatedVUs: 150,
      maxVUs: 500,
      tags: { test_type: "load_unauth" },
      stages: [
        { target: 10, duration: "2m" },
        { target: 20, duration: "5m" },
        { target: 30, duration: "5m" },
        { target: 40, duration: "5m" },
        { target: 0, duration: "2m" },
      ],
    },
  },
};

/* -------------------------------------------------------------------------- */
/*                                   SETUP                                    */
/* -------------------------------------------------------------------------- */

export function setup() {
  const res = http.get(`${BASE_URL}/api/agent-hub`, { timeout: "5s" });
  if (res.status === 200) {
    return res.json()?.data?.agents || [];
  }
  return [];
}

/* -------------------------------------------------------------------------- */
/*                               TEST EXECUTION                               */
/* -------------------------------------------------------------------------- */

export default function (agents) {
  const r = Math.random();
  let res;

  const params = { timeout: "10s" };

  if (r < 0.4) {
    res = http.get(`${BASE_URL}/api/agent-hub`, {
      ...params,
      tags: { endpoint: "agent-hub" },
    });
  } else if (r < 0.7) {
    res = http.get(`${BASE_URL}/api/leaderboard`, {
      ...params,
      tags: { endpoint: "leaderboard" },
    });
  } else if (r < 0.9) {
    res = http.get(`${BASE_URL}/`, {
      ...params,
      tags: { endpoint: "homepage" },
    });
  } else if (agents.length) {
    const agent = randomAgent(agents);
    res = http.get(`${BASE_URL}/api/agents/${agent.id}`, {
      ...params,
      tags: { endpoint: "agent-detail" },
    });
  }

  check(res, {
    "status is 2xx": (r) => r && r.status >= 200 && r.status < 300,
  });
}

/* -------------------------------------------------------------------------- */
/*                                   REPORT                                   */
/* -------------------------------------------------------------------------- */

export function handleSummary(data) {
  return {
    "reports/load/unauth_load.html": htmlReport(data),
  };
}
