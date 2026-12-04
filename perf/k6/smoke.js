import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL;

export const options = {
  vus: 10,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<1000'],
    checks: ['rate>0.99'],
  },
};

export default function smoke() {
  const response = http.get(`${BASE}/api/v1/app/version`);
  check(response, {
    'responde 200': (r) => r.status === 200,
    'incluye versionCode': (r) => {
      try {
        return typeof r.json('versionCode') === 'number';
      } catch {
        return false;
      }
    },
  });
  sleep(0.5);
}
