import http from "k6/http";
import { check } from "k6";
import { BASE_URL } from "../config/env.js";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

let agentIds = [];

export const options = {
  scenarios: {
    LOAD_RPS_API_UNAUTH_20: {
      executor: "constant-arrival-rate",
      rate: 20,              // fixed 20 RPS
      timeUnit: "1s",
      duration: "20m",
      preAllocatedVUs: 40,
      maxVUs: 150,
    },
  },
};

/* ------------------------------- SETUP ----------------------------------- */
export function setup() {
  const res = http.get(`${BASE_URL}/api/agent-hub`, { timeout: "5s" });

  if (res && res.status === 200) {
    const json = res.json();
    if (json?.data?.agents?.length) {
      return { agentIds: json.data.agents.map(a => a.id) };
    }
  }

  return { agentIds: [] };
}

/* --------------------------- TEST EXECUTION ------------------------------- */
export default function (data) {
  const r = Math.random();
  let res;

  // Same endpoint mix used in baseline
  if (r < 0.4) {
    res = http.get(`${BASE_URL}/api/agent-hub`, {
      tags: { endpoint: "agent-hub" },
    });

  } else if (r < 0.7) {
    res = http.get(`${BASE_URL}/api/leaderboard`, {
      tags: { endpoint: "leaderboard" },
    });

  } else if (r < 0.9) {
    res = http.get(`${BASE_URL}/`, {
      tags: { endpoint: "homepage" },
    });

  } else {
    if (data.agentIds.length > 0) {
      const id = data.agentIds[Math.floor(Math.random() * data.agentIds.length)];
      res = http.get(`${BASE_URL}/api/agents/${id}`, {
        tags: { endpoint: "agent-detail" },
        timeout: "30s",
      });
    }
  }

  check(res, {
    "status is 2xx": (r) => r && r.status >= 200 && r.status < 300,
  });
}

/* ------------------------------- REPORT ---------------------------------- */
export function handleSummary(data) {
  return {
    "reports/LOAD_RPS_API_UNAUTH_20/report.html": htmlReport(data),
  };
}
