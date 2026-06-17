import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check } from 'k6';
import { Trend, Rate } from 'k6/metrics';

export const getContactsDuration = new Trend('get_contacts', true);
export const RateContentOK = new Rate('content_OK');

export const options = {
  thresholds: {
    // Menos de 25% das requisições retornando erro
    http_req_failed: ['rate<0.25'],
    // 90% das respostas devem estar abaixo de 6800ms
    http_req_duration: ['p(90)<6800'],
    // Mantemos uma métrica custom de duração como referência (p99 menor que 500ms é opcional)
    get_contacts: ['p(99)<500'],
    content_OK: ['rate>0.95']
  },
  // Total desired time: 3.5 minutes = 3m30s
  // Plan: 30s ramp-up to 7 VUs, 2m ramp-up to 92 VUs, 30s hold at 92 VUs, 30s ramp-down to 0
  stages: [
    { duration: '30s', target: 7 },
    { duration: '2m', target: 92 },
    { duration: '30s', target: 92 },
    { duration: '30s', target: 0 }
  ]
};

export function handleSummary(data) {
  return {
    './src/output/index.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true })
  };
}

export default function () {
  // Usando a API escolhida: https://jsonplaceholder.typicode.com
  // Endpoint simples para GET de posts
  const baseUrl = 'https://jsonplaceholder.typicode.com/posts';

  const params = {
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const OK = 200;

  const res = http.get(`${baseUrl}`, params);

  getContactsDuration.add(res.timings.duration);

  RateContentOK.add(res.status === OK);

  check(res, {
    'GET Posts - Status 200': () => res.status === OK,
    'GET Posts - Body not empty': () => res.body && res.body.length > 0
  });
}
