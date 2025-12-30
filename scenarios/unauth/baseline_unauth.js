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
    UNAUTH_BASELINE: {
      executor: "ramping-arrival-rate",
      startRate: 10,
      timeUnit: "1s",
      preAllocatedVUs: 100,
      maxVUs: 400,
      tags: { test_type: "baseline_unauth" },
      stages: [
        { target: 10, duration: "1m" },
        { target: 20, duration: "3m" },
        // { target: 30, duration: "5m" },
        { target: 0, duration: "1m" },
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
  let endpointTag = "";

  const params = {
    timeout: "10s",
  };

  if (r < 0.4) {
    res = http.get(`${BASE_URL}/api/agent-hub`, {
      ...params,
      tags: { endpoint: "agent-hub" },
    });
    endpointTag = "agent-hub";

  } else if (r < 0.7) {
    res = http.get(`${BASE_URL}/api/leaderboard`, {
      ...params,
      tags: { endpoint: "leaderboard" },
    });
    endpointTag = "leaderboard";

  } else if (r < 0.9) {
    res = http.get(`${BASE_URL}/`, {
      ...params,
      tags: { endpoint: "homepage" },
    });
    endpointTag = "homepage";

<<<<<<< HEAD:scenarios/unauth/baseline_unauth.js
  } else if (agents.length) {
    const agent = randomAgent(agents);
    res = http.get(`${BASE_URL}/api/agents/${agent.id}`, {
      ...params,
      tags: { endpoint: "agent-detail" },
    });
=======
  } else {
    if (data.agentIds.length > 0) {
      const id = data.agentIds[Math.floor(Math.random() * data.agentIds.length)];
      res = http.get(`${BASE_URL}/api/agents/${id}`, {
        tags: { endpoint: "agent-detail" },
      });
      endpointTag = "agent-detail";
    }
>>>>>>> 58e532cf2acdd5c6032879eeff756d09b4187a12:scenarios/baseline_test.js
  }

  check(res, {
    "status is 2xx": (r) => r && r.status >= 200 && r.status < 300,
  });

  if (res) {
    const status = String(res.status);
    statusCount.add(1, { endpoint: endpointTag || "unknown", status });
    if (res.status < 200 || res.status >= 300) {
      errorCount.add(1, { endpoint: endpointTag || "unknown", status });
      if (LOG_ERRORS && loggedErrors < LOG_LIMIT) {
        console.error(
          `Non-2xx ${status} from ${endpointTag || "unknown"} ${res.url}`
        );
        loggedErrors += 1;
      }
    }
  }
}

/* -------------------------------------------------------------------------- */
/*                                   REPORT                                   */
/* -------------------------------------------------------------------------- */

export function handleSummary(data) {
  return {
    "reports/baseline/unauth_baseline.html": htmlReport(data),
  };
}
