import http from "k6/http";
import { check } from "k6";
import { Counter } from "k6/metrics";
import { BASE_URL } from "../config/env.js";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

let agentIds = [];
const statusCount = new Counter("status_count");
const errorCount = new Counter("error_count");
const LOG_ERRORS = __ENV.LOG_ERRORS === "true";
const LOG_LIMIT = Number.parseInt(__ENV.LOG_LIMIT || "20", 10);
let loggedErrors = 0;

/* -------------------------------------------------------------------------- */
/*                               TEST OPTIONS                                 */
/* -------------------------------------------------------------------------- */

export const options = {
  scenarios: {
    BASELINE_RPS_API_UNAUTH_20to40: {
      executor: "ramping-arrival-rate",
      startRate: 20,
      timeUnit: "1s",
      preAllocatedVUs: 40,
      maxVUs: 200,
      stages: [
        { target: 20, duration: "3m" }, // warm-up
        { target: 40, duration: "5m" }, // ramp-up
        { target: 40, duration: "5m" }, // steady
        { target: 0, duration: "2m" },  // ramp-down
      ],
    },
  },
};

/* -------------------------------------------------------------------------- */
/*                                   SETUP                                    */
/* -------------------------------------------------------------------------- */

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

  return { agentIds: [] };
}

/* -------------------------------------------------------------------------- */
/*                               TEST EXECUTION                               */
/* -------------------------------------------------------------------------- */

export default function (data) {
  const r = Math.random();
  let res;
  let endpointTag = "";

  // Endpoint distribution:
  // agent-hub     → 40%
  // leaderboard   → 30%
  // homepage      → 20%
  // agent-detail  → 10%

  if (r < 0.4) {
    res = http.get(`${BASE_URL}/api/agent-hub`, {
      tags: { endpoint: "agent-hub" },
    });
    endpointTag = "agent-hub";

  } else if (r < 0.7) {
    res = http.get(`${BASE_URL}/api/leaderboard`, {
      tags: { endpoint: "leaderboard" },
    });
    endpointTag = "leaderboard";

  } else if (r < 0.9) {
    res = http.get(`${BASE_URL}/`, {
      tags: { endpoint: "homepage" },
    });
    endpointTag = "homepage";

  } else {
    if (data.agentIds.length > 0) {
      const id = data.agentIds[Math.floor(Math.random() * data.agentIds.length)];
      res = http.get(`${BASE_URL}/api/agents/${id}`, {
        tags: { endpoint: "agent-detail" },
      });
      endpointTag = "agent-detail";
    }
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
    "reports/baseline/report.html": htmlReport(data),
  };
}
