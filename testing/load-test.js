import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users over 30s
    { duration: '1m', target: 50 },   // Stay at 50 users for 1 minute
    { duration: '30s', target: 100 }, // Ramp up to 100 users over 30s
    { duration: '1m', target: 100 },  // Stay at 100 users for 1 minute
    { duration: '30s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.05'],   // Error rate should be less than 5%
  },
};

export default function() {
  const BASE_URL = 'http://localhost:8080';
  
  // Scenario 1 for Get all products
  let res1 = http.get(`${BASE_URL}/api/products`);
  check(res1, {
    'Get all products - status 200': (r) => r.status === 200,
    'Get all products - has data': (r) => {
      const json = r.json();
      return json.success === true && json.data && json.data.products !== undefined;
    },
  });
  sleep(1);
  
  // Scenario 2 for Range filter
  let res2 = http.get(`${BASE_URL}/api/products?min_price=10000&max_price=50000`);
  check(res2, {
    'Range filter - status 200': (r) => r.status === 200,
    'Range filter - has data': (r) => {
      const json = r.json();
      return json.success === true && json.data && json.data.products !== undefined;
    },
  });
  sleep(1);
  
  // Scenario 3 for Category filter
  let res3 = http.get(`${BASE_URL}/api/products?category_id=1`);
  check(res3, {
    'Category filter - status 200': (r) => r.status === 200,
    'Category filter - has data': (r) => {
      const json = r.json();
      return json.success === true && json.data && json.data.products !== undefined;
    },
  });
  sleep(1);
  
  // Scenario 4 for Search
  let res4 = http.get(`${BASE_URL}/api/products?search=laptop`);
  check(res4, {
    'Search - status 200': (r) => r.status === 200,
    'Search - has data': (r) => {
      const json = r.json();
      return json.success === true && json.data && json.data.products !== undefined;
    },
  });
  sleep(1);
}
