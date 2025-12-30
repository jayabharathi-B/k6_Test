export const thresholds = {
  http_req_failed: ["rate<0.01"],          // <1% errors
  http_req_duration: [
    "p(95)<8000",                           // p95 < 8s
    "p(99)<12000"                           // p99 < 12s
  ],
};
