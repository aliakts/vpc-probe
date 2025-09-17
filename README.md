vpc-probe

A small Cloud Run service for testing HTTP and TCP connectivity.

Run locally:

```bash
npm install
npm start
```

HTTP probe example:

```bash
curl -sS -X POST http://localhost:5000/probe/http \
  -H 'Content-Type: application/json' \
  -d '{
    "url": "http://<your-url>/exchange/monthly",
    "method": "GET",
    "headers": {"Authorization": "Basic <base64 encoded username:password>"},
    "timeoutMs": 5000
  }'
```

TCP probe (telnet-like) example:

```bash
curl -sS "http://localhost:5000/probe/tcp?host=<your-url>&port=<your-port>&timeoutMs=3000"
```

For deployment with Cloud Build, fill the `substitutions` section in `cloudbuild.yaml`.


