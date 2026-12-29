import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "15s", target: 10 },
    { duration: "30s", target: 25 },
    { duration: "15s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<400"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  const live = http.get("http://127.0.0.1:8001/health/live/");
  check(live, { "health 200": (r) => r.status === 200 });

  const list = http.get("http://127.0.0.1:8001/api/v1/catalog/products/");
  check(list, { "products 200": (r) => r.status === 200 });

  sleep(0.5);
}
