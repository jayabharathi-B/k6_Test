import http from "k6/http";
import { check, fail } from "k6";
import { BASE_URL } from "../config/env.js";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

let agentIds = [];
const LOG_ERRORS = __ENV.LOG_ERRORS === "true";
const LOG_LIMIT = Number.parseInt(__ENV.LOG_LIMIT || "20", 10);
const ABORT_ON_ERROR = __ENV.ABORT_ON_ERROR === "true";
let loggedErrors = 0;

const STAGES = [
  { target: 5, duration: "3m" },
  { target: 10, duration: "3m" },
  { target: 15, duration: "3m" },
  { target: 20, duration: "3m" },
  { target: 25, duration: "3m" },
  { target: 30, duration: "3m" },
  { target: 35, duration: "3m" },
  { target: 40, duration: "3m" },
  // { target: 80, duration: "3m" },
  // { target: 100, duration: "3m" },
  // { target: 120, duration: "3m" },
  { target: 0, duration: "2m" },
];

const parseDurationMs = (duration) => {
  const match = duration.match(/^(\d+)(ms|s|m|h)$/);
  if (!match) return 0;
  const value = Number.parseInt(match[1], 10);
  const unit = match[2];
  if (unit === "ms") return value;
  if (unit === "s") return value * 1000;
  if (unit === "m") return value * 60 * 1000;
  if (unit === "h") return value * 60 * 60 * 1000;
  return 0;
};

const getStageInfo = (elapsedMs) => {
  let cumulative = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    cumulative += parseDurationMs(STAGES[i].duration);
    if (elapsedMs <= cumulative) {
      return {
        index: i,
        target: STAGES[i].target,
        label: `stage-${i + 1}-rps-${STAGES[i].target}`,
      };
    }
  }
  return {
    index: STAGES.length - 1,
    target: STAGES[STAGES.length - 1].target,
    label: `stage-${STAGES.length}-rps-${STAGES[STAGES.length - 1].target}`,
  };
};

export const options = {
  scenarios: {
    CAPACITY_RAMP_RPS: {
      executor: "ramping-arrival-rate",
      startRate: 20,
      timeUnit: "1s",
      preAllocatedVUs: 80,
      maxVUs: 400,
      stages: STAGES,
    },
  },
};

export function setup() {
  const res = http.get(`${BASE_URL}/api/agent-hub`, { timeout: "5s" });

  if (res && res.status === 200) {
    const json = res.json();
    if (json?.data?.agents?.length) {
      return {
        agentIds: json.data.agents.map((a) => a.id),
        startTime: Date.now(),
      };
    }
  }

  return { agentIds: [], startTime: Date.now() };
}

export default function (data) {
  const r = Math.random();
  let res;
  const stageInfo = getStageInfo(Date.now() - data.startTime);
  const stageTag = stageInfo?.label || "stage-unknown";

  if (r < 0.4) {
    res = http.get(`${BASE_URL}/api/agent-hub`, {
      tags: { endpoint: "agent-hub", stage: stageTag },
    });
  } else if (r < 0.7) {
    res = http.get(`${BASE_URL}/api/leaderboard`, {
      tags: { endpoint: "leaderboard", stage: stageTag },
    });
  } else if (r < 0.9) {
    res = http.get(`${BASE_URL}/`, {
      tags: { endpoint: "homepage", stage: stageTag },
    });
  } else {
    if (data.agentIds.length > 0) {
      const id = data.agentIds[Math.floor(Math.random() * data.agentIds.length)];
      res = http.get(`${BASE_URL}/api/agents/${id}`, {
        tags: { endpoint: "agent-detail", stage: stageTag },
      });
    }
  }

  check(res, {
    "status is 2xx": (r) => r && r.status >= 200 && r.status < 300,
  });

  if (res && (res.status < 200 || res.status >= 300)) {
    if (LOG_ERRORS && loggedErrors < LOG_LIMIT) {
      console.error(`Non-2xx ${res.status} at ${stageTag} from ${res.url}`);
      loggedErrors += 1;
    }
    if (ABORT_ON_ERROR) {
      fail(`Non-2xx at ${stageTag}`);
    }
  }
}

export function handleSummary(data) {
  return {
    "reports/capacity/report.html": htmlReport(data),
  };
}
