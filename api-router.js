/**
 * NeuroCare Backend — HTTP REST API Router
 */

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 128) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function handleApiRequest(req, res, urlPath, store) {
  try {
    if (req.method === 'GET' && urlPath === '/api/v1/health') {
      sendJson(res, 200, {
        status: 'ok',
        service: 'neurocare-telemetry-backend',
        uptimeSec: Math.round(process.uptime()),
        timestamp: new Date().toISOString()
      });
      return true;
    }

    if (req.method === 'GET' && urlPath === '/api/v1/state') {
      sendJson(res, 200, store.getState());
      return true;
    }

    if (req.method === 'POST' && urlPath === '/api/v1/source-mode') {
      const body = await readJsonBody(req);
      const state = store.setSourceMode(body.mode);
      sendJson(res, 200, { sourceMode: state.sourceMode });
      return true;
    }

    if (req.method === 'POST' && urlPath === '/api/v1/alerts') {
      const body = await readJsonBody(req);
      const alert = store.createAlert(body);
      if (!alert) {
        sendJson(res, 404, { error: 'Patient not found' });
        return true;
      }
      sendJson(res, 201, { alert, state: store.getState() });
      return true;
    }

    const ackMatch = urlPath.match(/^\/api\/v1\/alerts\/([^/]+)\/ack$/);
    if (req.method === 'POST' && ackMatch) {
      const alertId = decodeURIComponent(ackMatch[1]);
      const updated = store.acknowledgeAlert(alertId);
      if (!updated) {
        sendJson(res, 404, { error: 'Alert not found' });
        return true;
      }
      sendJson(res, 200, { alert: updated, state: store.getState() });
      return true;
    }

    const ackPatientMatch = urlPath.match(/^\/api\/v1\/patients\/([^/]+)\/ack$/);
    if (req.method === 'POST' && ackPatientMatch) {
      const patientId = decodeURIComponent(ackPatientMatch[1]);
      const ok = store.acknowledgePatientAlerts(patientId);
      if (!ok) {
        sendJson(res, 404, { error: 'Patient not found' });
        return true;
      }
      sendJson(res, 200, { ok: true, state: store.getState() });
      return true;
    }

    if (req.method === 'POST' && urlPath === '/api/v1/responses') {
      const body = await readJsonBody(req);
      const entry = store.addResponse(body);
      if (!entry) {
        sendJson(res, 400, { error: 'Message is required' });
        return true;
      }
      sendJson(res, 201, { response: entry, state: store.getState() });
      return true;
    }

    const calMatch = urlPath.match(/^\/api\/v1\/nodes\/([^/]+)\/calibrate$/);
    if (req.method === 'POST' && calMatch) {
      const nodeId = decodeURIComponent(calMatch[1]);
      const state = store.calibrateNode(nodeId);
      sendJson(res, 200, { nodeId, state });
      return true;
    }

    if (req.method === 'POST' && urlPath === '/api/v1/nodes/impedance-check') {
      const state = store.runFleetImpedanceCheck();
      sendJson(res, 200, { state });
      return true;
    }

    if (req.method === 'POST' && urlPath === '/api/v1/telemetry/eeg-packet') {
      const body = await readJsonBody(req);
      const receipt = store.ingestPacket(body);
      sendJson(res, 200, receipt);
      return true;
    }

    if (req.method === 'GET' && urlPath === '/api/v1/export/alerts.csv') {
      const alerts = store.getState().alerts;
      const header = 'AlertID,Timestamp,PatientID,PatientName,Room,Title,Severity,Acknowledged,AckBy\n';
      const rows = alerts
        .map((a) =>
          [a.id, a.timestamp, a.patientId, a.patientName, a.room, a.title, a.severity, a.acked, a.ackBy || '']
            .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
            .join(',')
        )
        .join('\n');
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="neurocare_alert_log.csv"'
      });
      res.end(header + rows);
      return true;
    }
  } catch (err) {
    sendJson(res, 400, { error: err.message || 'Bad Request' });
    return true;
  }

  return false;
}

module.exports = { handleApiRequest };
