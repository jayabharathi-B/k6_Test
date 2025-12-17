import http from "k6/http";
import { check, sleep } from "k6";
import { Counter } from "k6/metrics";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { BASE_URL } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/*                               🔐 JWT POOL                                  */
/* -------------------------------------------------------------------------- */
/**
 * 👉 REPLACE these with your real test JWTs
 * - Must be long-lived
 * - Must be valid Bearer tokens
 * - No refresh / login calls are made
 */
const JWT_TOKENS = [
    "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjZDM1NGMzZi1lN2JlLTRmNWUtYTgzZi1jMmY1MTk2NmFiYjUiLCJ3YWxsZXQiOiIweDZjMEYwREVGNGNBNjFCZEYwM0MxQUI2MDY2N2Y1QTczQTRmNTUyRDYiLCJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiaWF0IjoxNzY1OTYzNjk1LCJleHAiOjE3NjU5NjcyOTUsImlzcyI6ImNvaW5mYW50YXN5LmlvIiwiYXVkIjoiY29pbmZhbnRhc3ktYXBpIiwianRpIjoiMjM5NTE1OTExZTY5MzNlZmZlZmRiOWRhYjRhZWMyMjUiLCJjb3JyZWxhdGlvbl9pZCI6IjU2NjhmNTYyLWI3MjYtNGJjYy1hNTAyLTVjZTFlMjZjYjdmZCIsInVzZXJuYW1lIjpudWxsLCJpc192ZXJpZmllZCI6ZmFsc2V9.7nqiS8mY-hV_DAaWvsq43XQNvxNHcUU0DHtaze1fmhk",
    "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwZjVlNTEzMi0yYTgyLTQxYWYtOTE0OC1lMzU2MjFiMDMxZjQiLCJ3YWxsZXQiOiIweDREMmI3OGUxNjcyYmI1OWVGOGJiQzFERkMzMTIyNmU0YjdERjQ1RUYiLCJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiaWF0IjoxNzY1OTYzODg5LCJleHAiOjE3NjU5Njc0ODksImlzcyI6ImNvaW5mYW50YXN5LmlvIiwiYXVkIjoiY29pbmZhbnRhc3ktYXBpIiwianRpIjoiOTdkMjkwN2U4MjIyOTJiYzNlYzYxNjk2Y2ZkZTAxZGUiLCJjb3JyZWxhdGlvbl9pZCI6ImViMzUxMjA5LTQyNTYtNGViYy04Yjk5LTkzNzhiYTU1ZjUxMiIsInVzZXJuYW1lIjpudWxsLCJpc192ZXJpZmllZCI6ZmFsc2V9.oibkGMIz1Knb7SK7ltQSnaA4nzMAwV4bwUMtpWSBRrQ",
    "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwZjVlNTEzMi0yYTgyLTQxYWYtOTE0OC1lMzU2MjFiMDMxZjQiLCJ3YWxsZXQiOiIweDREMmI3OGUxNjcyYmI1OWVGOGJiQzFERkMzMTIyNmU0YjdERjQ1RUYiLCJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImlhdCI6MTc2NTk2Mzg4OSwiZXhwIjoxNzY4NTU1ODg5LCJpc3MiOiJjb2luZmFudGFzeS5pbyIsImF1ZCI6ImNvaW5mYW50YXN5LWFwaSIsImp0aSI6ImExN2RhZjU1YjE5ZGM3ZGYzN2NmYmQ3MjdjN2ZjNzhhIiwiY29ycmVsYXRpb25faWQiOiJlYjM1MTIwOS00MjU2LTRlYmMtOGI5OS05Mzc4YmE1NWY1MTIiLCJ1c2VybmFtZSI6bnVsbCwiaXNfdmVyaWZpZWQiOmZhbHNlfQ.HVx_K2Vh3fptRIaCkwfVBDsTbBmV7HKID1H9r3CyoKo",
    "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiNjYxY2QwZS0xZDQwLTQ1MzktYWMzMi1kMWViOGEyNmQ5MGYiLCJ3YWxsZXQiOiIweEZFNjg5ZkRFQzEzNWFiOGRDNzgwNzQ1Q2YwODAwNzE3N0M1MENiNzEiLCJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiaWF0IjoxNzY1OTY0MDMzLCJleHAiOjE3NjU5Njc2MzMsImlzcyI6ImNvaW5mYW50YXN5LmlvIiwiYXVkIjoiY29pbmZhbnRhc3ktYXBpIiwianRpIjoiZjQxZTFlMmJlNmVmOWM4OTM4NzRkMzcxMzhiZDIzZWEiLCJjb3JyZWxhdGlvbl9pZCI6ImQyZTllYmM0LTAwNDMtNGJmMi1hMTg3LWZhYmJiMzg5MzNmMCIsInVzZXJuYW1lIjpudWxsLCJpc192ZXJpZmllZCI6ZmFsc2V9.CaS2a8B3qmvl2JAWBfsIJEvF8EnEYDewBbNke5puc9o",
    "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiNjYxY2QwZS0xZDQwLTQ1MzktYWMzMi1kMWViOGEyNmQ5MGYiLCJ3YWxsZXQiOiIweEZFNjg5ZkRFQzEzNWFiOGRDNzgwNzQ1Q2YwODAwNzE3N0M1MENiNzEiLCJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImlhdCI6MTc2NTk2NDAzMywiZXhwIjoxNzY4NTU2MDMzLCJpc3MiOiJjb2luZmFudGFzeS5pbyIsImF1ZCI6ImNvaW5mYW50YXN5LWFwaSIsImp0aSI6IjI2NjNkNWMyODMwNzkyODUyMWNiODVmOTUxMTIyMzE1IiwiY29ycmVsYXRpb25faWQiOiJkMmU5ZWJjNC0wMDQzLTRiZjItYTE4Ny1mYWJiYjM4OTMzZjAiLCJ1c2VybmFtZSI6bnVsbCwiaXNfdmVyaWZpZWQiOmZhbHNlfQ.V1qPBRXA11bOzhaaBVVxR4VF04XWExG-u_1ArUdXMIs",
];

/* -------------------------------------------------------------------------- */
/*                               📊 METRICS                                   */
/* -------------------------------------------------------------------------- */
const userOK = new Counter("user_2xx");
const agentsOK = new Counter("my_agents_2xx");
const sessionsOK = new Counter("sessions_2xx");

/* -------------------------------------------------------------------------- */
/*                               ⚙️ OPTIONS                                   */
/* -------------------------------------------------------------------------- */
export const options = {
    scenarios: {
        AUTH_SOAK_RPS_5: {
            executor: "constant-arrival-rate",
            rate: 5,                 // 🎯 5 RPS
            timeUnit: "1s",
            duration: "30m",         // ⏱ 30-minute soak
            preAllocatedVUs: 10,
            maxVUs: 30,
            gracefulStop: "30s",
        },
    },
};

/* -------------------------------------------------------------------------- */
/*                               🔁 HELPERS                                   */
/* -------------------------------------------------------------------------- */
function getAuthHeaders() {
    const token =
        JWT_TOKENS[Math.floor(Math.random() * JWT_TOKENS.length)];

    return {
        headers: {
            Authorization: token,
            "Content-Type": "application/json",
        },
        timeout: "60s",
    };
}

/* -------------------------------------------------------------------------- */
/*                               🚀 TEST FLOW                                 */
/* -------------------------------------------------------------------------- */
export default function authSoakFlow() {
    const params = getAuthHeaders();

    // 1️⃣ /api/user
    let res = http.get(`${BASE_URL}/api/user`, params);
    if (check(res, { "user is 2xx": (r) => r.status === 200 })) {
        userOK.add(1);
    }

    sleep(0.2);

    // 2️⃣ /api/my-agents
    res = http.get(`${BASE_URL}/api/my-agents`, params);
    if (check(res, { "my-agents is 2xx": (r) => r.status === 200 })) {
        agentsOK.add(1);
    }

    sleep(0.2);

    // 3️⃣ /api/sessions
    res = http.get(`${BASE_URL}/api/sessions`, params);
    if (check(res, { "sessions is 2xx": (r) => r.status === 200 })) {
        sessionsOK.add(1);
    }

    sleep(0.4); // pacing to avoid burst
}

/* -------------------------------------------------------------------------- */
/*                               📄 REPORT                                    */
/* -------------------------------------------------------------------------- */
export function handleSummary(data) {
    return {
        "reports/auth/auth_soak_rps_5/report.html": htmlReport(data),
    };
}
