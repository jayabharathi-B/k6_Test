import http from "k6/http";
import { DEFAULT_TIMEOUT } from "../config/env.js";

export function get(url, tags = {}) {
  return http.get(url, {
    timeout: DEFAULT_TIMEOUT,
    tags,
  });
}
