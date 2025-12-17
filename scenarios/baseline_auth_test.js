import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { BASE_URL } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* 🔐 TOKEN POOL — PASTE YOUR 5 JWTs HERE                                      */
/* -------------------------------------------------------------------------- */
const TOKENS = new SharedArray("auth tokens", function () {
    return [
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjZDM1NGMzZi1lN2JlLTRmNWUtYTgzZi1jMmY1MTk2NmFiYjUiLCJ3YWxsZXQiOiIweDZjMEYwREVGNGNBNjFCZEYwM0MxQUI2MDY2N2Y1QTczQTRmNTUyRDYiLCJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiaWF0IjoxNzY1OTYzNjk1LCJleHAiOjE3NjU5NjcyOTUsImlzcyI6ImNvaW5mYW50YXN5LmlvIiwiYXVkIjoiY29pbmZhbnRhc3ktYXBpIiwianRpIjoiMjM5NTE1OTExZTY5MzNlZmZlZmRiOWRhYjRhZWMyMjUiLCJjb3JyZWxhdGlvbl9pZCI6IjU2NjhmNTYyLWI3MjYtNGJjYy1hNTAyLTVjZTFlMjZjYjdmZCIsInVzZXJuYW1lIjpudWxsLCJpc192ZXJpZmllZCI6ZmFsc2V9.7nqiS8mY-hV_DAaWvsq43XQNvxNHcUU0DHtaze1fmhk",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwZjVlNTEzMi0yYTgyLTQxYWYtOTE0OC1lMzU2MjFiMDMxZjQiLCJ3YWxsZXQiOiIweDREMmI3OGUxNjcyYmI1OWVGOGJiQzFERkMzMTIyNmU0YjdERjQ1RUYiLCJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiaWF0IjoxNzY1OTYzODg5LCJleHAiOjE3NjU5Njc0ODksImlzcyI6ImNvaW5mYW50YXN5LmlvIiwiYXVkIjoiY29pbmZhbnRhc3ktYXBpIiwianRpIjoiOTdkMjkwN2U4MjIyOTJiYzNlYzYxNjk2Y2ZkZTAxZGUiLCJjb3JyZWxhdGlvbl9pZCI6ImViMzUxMjA5LTQyNTYtNGViYy04Yjk5LTkzNzhiYTU1ZjUxMiIsInVzZXJuYW1lIjpudWxsLCJpc192ZXJpZmllZCI6ZmFsc2V9.oibkGMIz1Knb7SK7ltQSnaA4nzMAwV4bwUMtpWSBRrQ",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwZjVlNTEzMi0yYTgyLTQxYWYtOTE0OC1lMzU2MjFiMDMxZjQiLCJ3YWxsZXQiOiIweDREMmI3OGUxNjcyYmI1OWVGOGJiQzFERkMzMTIyNmU0YjdERjQ1RUYiLCJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImlhdCI6MTc2NTk2Mzg4OSwiZXhwIjoxNzY4NTU1ODg5LCJpc3MiOiJjb2luZmFudGFzeS5pbyIsImF1ZCI6ImNvaW5mYW50YXN5LWFwaSIsImp0aSI6ImExN2RhZjU1YjE5ZGM3ZGYzN2NmYmQ3MjdjN2ZjNzhhIiwiY29ycmVsYXRpb25faWQiOiJlYjM1MTIwOS00MjU2LTRlYmMtOGI5OS05Mzc4YmE1NWY1MTIiLCJ1c2VybmFtZSI6bnVsbCwiaXNfdmVyaWZpZWQiOmZhbHNlfQ.HVx_K2Vh3fptRIaCkwfVBDsTbBmV7HKID1H9r3CyoKo",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiNjYxY2QwZS0xZDQwLTQ1MzktYWMzMi1kMWViOGEyNmQ5MGYiLCJ3YWxsZXQiOiIweEZFNjg5ZkRFQzEzNWFiOGRDNzgwNzQ1Q2YwODAwNzE3N0M1MENiNzEiLCJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiaWF0IjoxNzY1OTY0MDMzLCJleHAiOjE3NjU5Njc2MzMsImlzcyI6ImNvaW5mYW50YXN5LmlvIiwiYXVkIjoiY29pbmZhbnRhc3ktYXBpIiwianRpIjoiZjQxZTFlMmJlNmVmOWM4OTM4NzRkMzcxMzhiZDIzZWEiLCJjb3JyZWxhdGlvbl9pZCI6ImQyZTllYmM0LTAwNDMtNGJmMi1hMTg3LWZhYmJiMzg5MzNmMCIsInVzZXJuYW1lIjpudWxsLCJpc192ZXJpZmllZCI6ZmFsc2V9.CaS2a8B3qmvl2JAWBfsIJEvF8EnEYDewBbNke5puc9o",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiNjYxY2QwZS0xZDQwLTQ1MzktYWMzMi1kMWViOGEyNmQ5MGYiLCJ3YWxsZXQiOiIweEZFNjg5ZkRFQzEzNWFiOGRDNzgwNzQ1Q2YwODAwNzE3N0M1MENiNzEiLCJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImlhdCI6MTc2NTk2NDAzMywiZXhwIjoxNzY4NTU2MDMzLCJpc3MiOiJjb2luZmFudGFzeS5pbyIsImF1ZCI6ImNvaW5mYW50YXN5LWFwaSIsImp0aSI6IjI2NjNkNWMyODMwNzkyODUyMWNiODVmOTUxMTIyMzE1IiwiY29ycmVsYXRpb25faWQiOiJkMmU5ZWJjNC0wMDQzLTRiZjItYTE4Ny1mYWJiYjM4OTMzZjAiLCJ1c2VybmFtZSI6bnVsbCwiaXNfdmVyaWZpZWQiOmZhbHNlfQ.V1qPBRXA11bOzhaaBVVxR4VF04XWExG-u_1ArUdXMIs",
    ];
});

/* -------------------------------------------------------------------------- */
/* 📊 TEST CONFIG                                                              */
/* -------------------------------------------------------------------------- */
export const options = {
    scenarios: {
        AUTH_BASELINE_RPS_READ_5to15: {
            executor: "ramping-arrival-rate",
            startRate: 5,
            timeUnit: "1s",
            preAllocatedVUs: 20,
            maxVUs: 80,
            stages: [
                { target: 5, duration: "3m" },
                { target: 10, duration: "6m" },
                { target: 15, duration: "6m" },
            ],
        },
    },
};

/* -------------------------------------------------------------------------- */
/* 🧠 HELPERS                                                                  */
/* -------------------------------------------------------------------------- */
function getAuthHeaders() {
    const token = TOKENS[Math.floor(Math.random() * TOKENS.length)];
    return {
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
    };
}

/* -------------------------------------------------------------------------- */
/* 🚀 TEST FLOW                                                               */
/* -------------------------------------------------------------------------- */
export default function () {
    const headers = getAuthHeaders();

    // 1️⃣ Authenticated user
    let res = http.get(`${BASE_URL}/api/user`, headers);
    check(res, { "user 2xx": (r) => r.status === 200 });

    // 2️⃣ My agents
    res = http.get(`${BASE_URL}/api/my-agents`, headers);
    check(res, { "my-agents 2xx": (r) => r.status === 200 });

    // 3️⃣ Sessions (GET only)
    res = http.get(`${BASE_URL}/api/sessions?limit=10`, headers);
    check(res, { "sessions 2xx": (r) => r.status === 200 });

    sleep(1);
}

/* -------------------------------------------------------------------------- */
/* 📄 HTML REPORT                                                              */
/* -------------------------------------------------------------------------- */
export function handleSummary(data) {
    return {
        "reports/auth/BASELINE_RPS_AUTH_READ_5to15/report.html": htmlReport(data),
    };
}
