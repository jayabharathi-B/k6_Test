import http from "k6/http";
import { check } from "k6";
import { BASE_URL } from "../../config/env.js";
import { thresholds } from "../../config/thresholds.js";
import { randomAgent } from "../../utils/random.js";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

export const options = {
  thresholds,
  scenarios: {
    UNAUTH_STRESS: {
      executor: "ramping-arrival-rate",
      startRate: 15,
      timeUnit: "1s",
      preAllocatedVUs: 300,
      maxVUs: 800,
      tags: { test_type: "stress_unauth" },
      stages: [
        { target: 15, duration: "2m" },
        { target: 25, duration: "3m" },
        { target: 35, duration: "3m" },
        { target: 50, duration: "2m" },
        { target: 10, duration: "3m" }, // recovery
        { target: 0, duration: "1m" },
      ],
    },
  },
};

export function setup() {
  const res = http.get(`${BASE_URL}/api/agent-hub`, { timeout: "5s" });
  if (res.status === 200) {
    return res.json()?.data?.agents || [];
  }
  return [];
}

export default function (agents) {
  const r = Math.random();
  let res;
  const params = { timeout: "10s" };

  if (r < 0.4) {
    res = http.get(`${BASE_URL}/api/agent-hub`, { ...params });
  } else if (r < 0.7) {
    res = http.get(`${BASE_URL}/api/leaderboard`, { ...params });
  } else if (r < 0.9) {
    res = http.get(`${BASE_URL}/`, { ...params });
  } else if (agents.length) {
    const agent = randomAgent(agents);
    res = http.get(`${BASE_URL}/api/agents/${agent.id}`, { ...params });
  }

  check(res, {
    "status is 2xx": r => r && r.status >= 200 && r.status < 300,
  });
}

export function handleSummary(data) {
  return {
    "reports/stress/unauth_stress.html": htmlReport(data),
  };
}
