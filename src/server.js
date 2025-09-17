const express = require('express');
const axios = require('axios');
const net = require('net');

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.json({ ok: true, nowUtc: new Date().toISOString() });
});

app.post('/probe/http', async (req, res) => {
  const {
    url,
    method = 'GET',
    headers = {},
    body = undefined,
    timeoutMs = 5000,
    validateStatus = false
  } = req.body || {};

  if (!url) {
    return res.status(400).json({ ok: false, error: "Field 'url' is required" });
  }

  const startedAt = Date.now();
  try {
    const response = await axios({
      url,
      method,
      headers,
      data: body,
      timeout: timeoutMs,
      validateStatus: () => (validateStatus ? true : true)
    });

    const durationMs = Date.now() - startedAt;
    res.json({
      ok: true,
      request: { url, method, headers, timeoutMs },
      response: {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        body: typeof response.data === 'string' && response.data.length > 2000
          ? response.data.slice(0, 2000) + '...<truncated>'
          : response.data
      },
      metrics: { durationMs }
    });
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    res.status(200).json({
      ok: false,
      request: { url, method, headers, timeoutMs },
      error: {
        message: error.message,
        code: error.code,
        cause: error.cause ? String(error.cause) : undefined
      },
      metrics: { durationMs }
    });
  }
});

app.get('/probe/tcp', (req, res) => {
  const host = req.query.host;
  const port = Number(req.query.port || 80);
  const timeoutMs = Number(req.query.timeoutMs || 3000);

  if (!host || !port) {
    return res.status(400).json({ ok: false, error: "Query 'host' and 'port' are required" });
  }

  const startedAt = Date.now();
  const socket = new net.Socket();
  let finished = false;

  const done = (result) => {
    if (finished) return;
    finished = true;
    try { socket.destroy(); } catch (_) {}
    const durationMs = Date.now() - startedAt;
    res.json({ ...result, metrics: { durationMs } });
  };

  socket.setTimeout(timeoutMs);

  socket.once('connect', () => {
    done({ ok: true, host, port, event: 'connect' });
  });

  socket.once('timeout', () => {
    done({ ok: false, host, port, event: 'timeout' });
  });

  socket.once('error', (err) => {
    done({ ok: false, host, port, event: 'error', error: { message: err.message, code: err.code } });
  });

  socket.connect(port, host);
});

app.get('/whoami', (req, res) => {
  res.json({ hostname: process.env.HOSTNAME, env: process.env.NODE_ENV || 'unknown' });
});

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`vpc-probe listening on :${port}`);
});


