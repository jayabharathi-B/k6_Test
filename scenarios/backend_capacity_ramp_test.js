import http from "k6/http";
import { check, fail } from "k6";
import { BASE_URL } from "../config/env.js";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

let agentIds = [];
const LOG_ERRORS = __ENV.LOG_ERRORS === "true";
const LOG_LIMIT = Number.parseInt(__ENV.LOG_LIMIT || "20", 10);
const ABORT_ON_ERROR = __ENV.ABORT_ON_ERROR === "true";
const LOG_ALL = __ENV.LOG_ALL === "true";
let loggedErrors = 0;
let lastStageLabel = "";

const STAGES = [
  { target: 5, duration: "2m" },
  { target: 10, duration: "2m" },
  { target: 25, duration: "3m" },
  { target: 50, duration: "3m" },
  { target: 75, duration: "3m" },
  { target: 100, duration: "3m" },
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
    BACKEND_CAPACITY_RAMP_RPS: {
      executor: "ramping-arrival-rate",
      startRate: 10,
      timeUnit: "1s",
      preAllocatedVUs: 120,
      maxVUs: 600,
      stages: STAGES,
    },
  },
};

export function setup() {
  const res = http.get(`${BASE_URL}/agents?page=1&page_size=20`, {
    timeout: "30s",
  });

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

  if (stageTag !== lastStageLabel) {
    console.info(`Entering ${stageTag}`);
    lastStageLabel = stageTag;
  }

  res = http.get(`${BASE_URL}/agents?page=1&page_size=20`, {
    tags: { endpoint: "agents-list", stage: stageTag },
    timeout: "30s",
  });

  if (LOG_ALL) {
    const durationMs = res ? Math.round(res.timings.duration) : -1;
    console.info(
      `[${stageTag}] agents-list status=${res?.status ?? "n/a"} duration_ms=${durationMs}`
    );
  }

  check(res, {
    "status is 2xx": (r) => r && r.status >= 200 && r.status < 300,
  });

  if (res && (res.status < 200 || res.status >= 300)) {
    if (res.error_code) {
      console.error(
        `[${stageTag}] timeout_or_error error_code=${res.error_code} error=${res.error || "n/a"} url=${res.url}`
      );
    }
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
    "reports/backend_capacity/report.html": htmlReport(data),
  };
}
