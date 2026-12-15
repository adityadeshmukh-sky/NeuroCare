/**
 * NeuroCare Backend — Persistent Clinical Telemetry Store
 * Stores patients, alerts, caregiver responses, signal events, and ESP32 node states.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'telemetry-db.json');

function nowTime() {
  return new Date().toTimeString().slice(0, 8);
}

function nowShort() {
  return new Date().toTimeString().slice(0, 5);
}

function createInitialState() {
  return {
    sourceMode: 'simulated',
    lastFleetCheck: '10:50:00',
    calibratedNodes: {},
    patients: {
      'NC-0402': {
        id: 'NC-0402',
        name: 'Elena Rostova',
        room: 'Rm 402',
        roomFull: 'Room 402',
        condition: 'ALS',
        conditionFull: 'Amyotrophic Lateral Sclerosis (ALS)',
        nodeId: 'SIM-ESP32-0402',
        status: 'alert',
        statusLabel: 'Alert',
        pattern: 'Double-Blink',
        confidence: '96.4% confidence',
        patternNote: '>120 µV sustained 350 ms',
        impedance: '4.2 kΩ',
        snr: 'SNR 18.4 dB',
        contactNote: 'Dry Ag/AgCl contact nominal',
        latency: '38 ms',
        hr: 'HR 82 bpm',
        battery: 92,
        rssi: -52,
        hasAlert: true,
        alertText:
          '<strong>Emergency Signal Detected:</strong> Elena Rostova (Rm 402) triggered intentional double-blink pattern (96.4% confidence).',
        bands: { alpha: 38, beta: 44, theta: 18 }
      },
      'NC-0408': {
        id: 'NC-0408',
        name: 'Marcus Vance',
        room: 'Rm 408',
        roomFull: 'Room 408',
        condition: 'C4 Injury',
        conditionFull: 'C4 Spinal Cord Injury',
        nodeId: 'SIM-ESP32-0408',
        status: 'calibrating',
        statusLabel: 'Calibrating',
        pattern: 'Calibration Drift',
        confidence: '74.1% confidence',
        patternNote: 'C3 contact impedance elevated',
        impedance: '14.8 kΩ',
        snr: 'SNR 13.2 dB',
        contactNote: 'Reseating C3 dry electrode recommended',
        latency: '44 ms',
        hr: 'HR 76 bpm',
        battery: 78,
        rssi: -59,
        hasAlert: false,
        alertText: '',
        bands: { alpha: 31, beta: 39, theta: 30 }
      },
      'NC-0415': {
        id: 'NC-0415',
        name: 'Priya Nair',
        room: 'Rm 415',
        roomFull: 'Room 415',
        condition: 'Locked-In',
        conditionFull: 'Locked-In Syndrome',
        nodeId: 'SIM-ESP32-0415',
        status: 'stable',
        statusLabel: 'Stable',
        pattern: 'Alpha Baseline',
        confidence: '98.1% confidence',
        patternNote: 'Nominal resting frontal rhythm',
        impedance: '3.6 kΩ',
        snr: 'SNR 20.1 dB',
        contactNote: 'Dry Ag/AgCl contact nominal',
        latency: '31 ms',
        hr: 'HR 69 bpm',
        battery: 86,
        rssi: -49,
        hasAlert: false,
        alertText: '',
        bands: { alpha: 46, beta: 36, theta: 18 }
      },
      'NC-0419': {
        id: 'NC-0419',
        name: 'David Chen',
        room: 'Rm 419',
        roomFull: 'Room 419',
        condition: 'Post-Stroke',
        conditionFull: 'Post-Stroke Rehab',
        nodeId: 'SIM-ESP32-0419',
        status: 'stable',
        statusLabel: 'Stable',
        pattern: 'Alpha Baseline',
        confidence: '95.8% confidence',
        patternNote: 'Nominal resting frontal rhythm',
        impedance: '4.9 kΩ',
        snr: 'SNR 17.9 dB',
        contactNote: 'Dry Ag/AgCl contact nominal',
        latency: '35 ms',
        hr: 'HR 72 bpm',
        battery: 95,
        rssi: -56,
        hasAlert: false,
        alertText: '',
        bands: { alpha: 41, beta: 37, theta: 22 }
      }
    },
    alerts: [
      {
        id: 'ALT-901',
        patientId: 'NC-0402',
        patientName: 'Elena Rostova',
        room: 'Rm 402',
        title: 'Intentional Double-Blink',
        severity: 'critical',
        timestamp: '10:54:12',
        detail: 'FP1/FP2 amplitude 142 µV (Simulated). Caregiver attention requested.',
        acked: false,
        ackBy: null,
        ackTime: null
      },
      {
        id: 'ALT-899',
        patientId: 'NC-0408',
        patientName: 'Marcus Vance',
        room: 'Rm 408',
        title: 'Electrode Drift Warning',
        severity: 'warning',
        timestamp: '10:49:05',
        detail: 'C3 impedance rose to 14.8 kΩ during calibration.',
        acked: false,
        ackBy: null,
        ackTime: null
      },
      {
        id: 'ALT-894',
        patientId: 'NC-0415',
        patientName: 'Priya Nair',
        room: 'Rm 415',
        title: 'Comfort Check Request',
        severity: 'info',
        timestamp: '09:18:40',
        detail: 'Patient initiated scheduled comfort check via frontal blink.',
        acked: true,
        ackBy: 'Nurse K. Patel',
        ackTime: '09:18:54'
      }
    ],
    responses: [
      {
        sender: 'Nurse K. Patel',
        patientId: 'NC-0402',
        message: 'Baseline verified',
        time: '10:32'
      }
    ],
    patientMessages: [
      {
        sender: 'Dr. Maya Lin',
        time: '10:55',
        text: 'Monitoring active. Double-blink anytime if you need assistance.',
        isSystem: false
      }
    ],
    signalEvents: [
      {
        time: '10:54:12',
        patient: 'Elena Rostova (NC-0402)',
        source: 'SIMULATED',
        pattern: 'Intentional Double-Blink',
        confidence: '96.4%',
        peakUv: '142.0 µV',
        outcome: 'Emergency Alert Sent',
        tone: 'error'
      },
      {
        time: '10:49:05',
        patient: 'Marcus Vance (NC-0408)',
        source: 'SIMULATED',
        pattern: 'EMG Jaw-Clench Artifact',
        confidence: '88.1%',
        peakUv: '118.4 µV',
        outcome: 'Filtered (No Alert)',
        tone: 'warning'
      },
      {
        time: '10:41:28',
        patient: 'Priya Nair (NC-0415)',
        source: 'SIMULATED',
        pattern: 'Resting Alpha Baseline',
        confidence: '98.1%',
        peakUv: '33.6 µV',
        outcome: 'Nominal',
        tone: 'stable'
      }
    ]
  };
}

class TelemetryStore {
  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    this.state = this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      }
    } catch (err) {
      // Fallback to fresh initial state if JSON is unreadable
    }
    const fresh = createInitialState();
    this.save(fresh);
    return fresh;
  }

  save(nextState) {
    const target = nextState || this.state;
    fs.writeFileSync(DB_FILE, JSON.stringify(target, null, 2), 'utf8');
  }

  getState() {
    return this.state;
  }

  setSourceMode(mode) {
    if (mode !== 'simulated' && mode !== 'hardware') return this.state;
    this.state.sourceMode = mode;
    this.save();
    return this.state;
  }

  createAlert({ patientId, type = 'emergency', peakUv, confidence }) {
    const p = this.state.patients[patientId];
    if (!p) return null;

    const isComfort = type === 'comfort';
    const uv = peakUv || (isComfort ? '126.0 µV' : '148.0 µV');
    const conf = confidence || (isComfort ? '93.5%' : '97.2%');
    const title = isComfort ? 'Comfort Check Request' : 'Intentional Double-Blink';
    const ts = nowTime();

    if (!isComfort) {
      p.hasAlert = true;
      p.status = 'alert';
      p.statusLabel = 'Alert';
      p.pattern = 'Double-Blink';
      p.confidence = `${conf} confidence`;
      p.alertText = `<strong>Emergency Signal Detected:</strong> ${p.name} (${p.room}) triggered intentional double-blink pattern (${conf} confidence).`;
    }

    const alert = {
      id: `ALT-${902 + this.state.alerts.length}`,
      patientId,
      patientName: p.name,
      room: p.room,
      title,
      severity: isComfort ? 'info' : 'critical',
      timestamp: ts,
      detail: `${this.state.sourceMode === 'hardware' ? 'ESP32 hardware' : 'Simulated'} FP1/FP2 spike ${uv} detected. ${
        isComfort ? 'Comfort check requested.' : 'Caregiver attention requested.'
      }`,
      acked: false,
      ackBy: null,
      ackTime: null
    };

    this.state.alerts.unshift(alert);
    this.state.signalEvents.unshift({
      time: ts,
      patient: `${p.name} (${patientId})`,
      source: this.state.sourceMode === 'hardware' ? 'ESP32-WIFI' : 'SIMULATED',
      pattern: title,
      confidence: conf,
      peakUv: uv,
      outcome: isComfort ? 'Comfort Alert Sent' : 'Emergency Alert Sent',
      tone: isComfort ? 'warning' : 'error'
    });
    this.save();
    return alert;
  }

  acknowledgeAlert(alertId, clinician = 'Dr. Maya Lin') {
    const target = this.state.alerts.find((a) => a.id === alertId);
    if (!target) return null;
    if (!target.acked) {
      target.acked = true;
      target.ackBy = clinician;
      target.ackTime = nowTime();
    }

    const p = this.state.patients[target.patientId];
    if (p) {
      const stillCritical = this.state.alerts.some(
        (a) => a.patientId === p.id && !a.acked && a.severity === 'critical'
      );
      if (!stillCritical) {
        p.hasAlert = false;
        if (p.status === 'alert') {
          p.status = 'stable';
          p.statusLabel = 'Stable';
          p.pattern = 'Alpha Baseline';
        }
      }
    }
    this.save();
    return target;
  }

  acknowledgePatientAlerts(patientId, clinician = 'Dr. Maya Lin') {
    const p = this.state.patients[patientId];
    if (!p) return false;
    p.hasAlert = false;
    if (p.status === 'alert') {
      p.status = 'stable';
      p.statusLabel = 'Stable';
    }
    const ts = nowTime();
    this.state.alerts.forEach((a) => {
      if (a.patientId === patientId && !a.acked) {
        a.acked = true;
        a.ackBy = clinician;
        a.ackTime = ts;
      }
    });
    this.save();
    return true;
  }

  addResponse({ patientId, message, sender = 'Dr. Maya Lin' }) {
    const trimmed = String(message || '').trim();
    if (!trimmed) return null;
    const entry = {
      sender,
      patientId,
      message: trimmed,
      time: nowShort()
    };
    this.state.responses.unshift(entry);
    this.state.patientMessages.unshift({
      sender,
      time: entry.time,
      text: trimmed,
      isSystem: false
    });
    this.save();
    return entry;
  }

  calibrateNode(nodeId) {
    this.state.calibratedNodes[nodeId] = true;
    Object.values(this.state.patients).forEach((p) => {
      if (p.nodeId === nodeId) {
        p.impedance = '3.9 kΩ';
        p.snr = 'SNR 19.2 dB';
        p.contactNote = 'Dry Ag/AgCl contact calibrated';
        if (p.status === 'calibrating') {
          p.status = 'stable';
          p.statusLabel = 'Stable';
          p.pattern = 'Alpha Baseline';
          p.confidence = '96.2% confidence';
        }
      }
    });
    this.state.lastFleetCheck = nowTime();
    this.save();
    return this.state;
  }

  runFleetImpedanceCheck() {
    this.state.lastFleetCheck = `${nowTime()} (ALL NOMINAL)`;
    Object.values(this.state.patients).forEach((p) => {
      if (parseFloat(p.impedance) > 10) {
        p.impedance = '4.4 kΩ';
        p.snr = 'SNR 18.7 dB';
        p.contactNote = 'Post-check contact nominal';
        if (p.status === 'calibrating') {
          p.status = 'stable';
          p.statusLabel = 'Stable';
        }
      }
    });
    this.save();
    return this.state;
  }

  ingestPacket(packet) {
    const nodeId = packet.nodeId || packet.node || 'ESP32-0402';
    const uv = Number(packet.uv || packet.peakUv || 42.1);
    const ts = nowTime();

    const matchedPatient =
      Object.values(this.state.patients).find((p) => p.nodeId.includes(nodeId)) ||
      this.state.patients['NC-0402'];

    if (uv >= 120 && matchedPatient) {
      this.createAlert({
        patientId: matchedPatient.id,
        type: 'emergency',
        peakUv: `${uv.toFixed(1)} µV`,
        confidence: '97.4%'
      });
    }

    return {
      status: 'accepted',
      nodeId,
      patientId: matchedPatient ? matchedPatient.id : null,
      peakUv: uv,
      sampleRateHz: 256,
      receivedAt: new Date().toISOString(),
      serverTime: ts
    };
  }
}

module.exports = { TelemetryStore };
