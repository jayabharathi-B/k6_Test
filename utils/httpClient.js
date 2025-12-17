import http from "k6/http";

export function get(url, params = {}) {
  return http.get(url, params);
}
