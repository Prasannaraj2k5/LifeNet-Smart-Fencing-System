const UI = {
    tempVal: document.getElementById('temp-val'),
    gasVal: document.getElementById('gas-val'),
    motionVal: document.getElementById('motion-val'),
    aiDetectVal: document.getElementById('ai-detect-val'),
    voltageVal: document.getElementById('voltage-val'),
    threatLevelText: document.getElementById('threat-level-text'),
    threatBar: document.getElementById('threat-bar'),
    threatScoreVal: document.getElementById('threat-score-val'),
    threatSection: document.getElementById('threat-section'),
    
    buzzerToggle: document.getElementById('buzzer-toggle'),
    relayToggle: document.getElementById('relay-toggle'),
    
    cameraStream: document.getElementById('camera-stream'),
    cameraFallback: document.getElementById('camera-fallback')
};

// Remove old stream logic
UI.esp32Stream = document.getElementById('esp32-stream');
UI.webcamStream = document.getElementById('webcam-stream');
UI.aiCanvas = document.getElementById('ai-canvas');
UI.cameraFallback = document.getElementById('camera-fallback');

let activeVidSource = 'esp32';
let activeElement = UI.esp32Stream;
let activeWebcamStream = null;

const COLORS = {
    SAFE: '#10b981',
    WARNING: '#f59e0b',
    CRITICAL: '#ef4444',
    VOLTAGE_LOW: '#3b82f6',
    VOLTAGE_MEDIUM: '#f59e0b',
    VOLTAGE_HIGH: '#ef4444'
};

let userInteracted = {
    buzzer: false,
    relay: false
};

// Fetch data every 1.5 seconds
setInterval(fetchSensorData, 1500);
fetchSensorData(); // initial fetch

async function fetchSensorData() {
    try {
        const response = await fetch('/api/sensors');
        const data = await response.json();
        updateDashboard(data);
    } catch (err) {
        console.error("Error fetching sensor data: ", err);
    }
}

function updateDashboard(data) {
    // Basic Sensors
    UI.tempVal.innerText = data.temperature;
    UI.gasVal.innerText = data.gas;
    UI.motionVal.innerText = data.motion ? "Yes" : "No";
    
    // Highlight if abnormal
    UI.tempVal.style.color = data.temperature > 35 ? COLORS.WARNING : '#fff';
    UI.gasVal.style.color = data.gas > 300 ? COLORS.WARNING : '#fff';
    UI.motionVal.style.color = data.motion ? COLORS.WARNING : '#fff';
    
    // AI and Voltage
    UI.aiDetectVal.innerText = data.ai_detection;
    UI.voltageVal.innerText = data.fence_voltage;
    
    // Update Voltage glow
    if (data.fence_voltage === "High") {
        UI.voltageVal.style.color = COLORS.VOLTAGE_HIGH;
        UI.voltageVal.style.textShadow = `0 0 10px ${COLORS.VOLTAGE_HIGH}`;
    } else if (data.fence_voltage === "Medium") {
        UI.voltageVal.style.color = COLORS.VOLTAGE_MEDIUM;
        UI.voltageVal.style.textShadow = `0 0 10px ${COLORS.VOLTAGE_MEDIUM}`;
    } else {
        UI.voltageVal.style.color = COLORS.VOLTAGE_LOW;
        UI.voltageVal.style.textShadow = `0 0 10px ${COLORS.VOLTAGE_LOW}`;
    }
    
    if (data.fence_voltage === "Off") {
        UI.voltageVal.style.color = '#94a3b8';
        UI.voltageVal.style.textShadow = 'none';
    }

    // Threat Assessment
    UI.threatLevelText.innerText = data.threat_level;
    UI.threatScoreVal.innerText = data.threat_score;
    UI.threatBar.style.width = `${data.threat_score}%`;
    
    let threatColor = COLORS.SAFE;
    if (data.threat_level === "WARNING") threatColor = COLORS.WARNING;
    if (data.threat_level === "CRITICAL") threatColor = COLORS.CRITICAL;
        
    UI.threatLevelText.style.color = threatColor;
    UI.threatBar.style.backgroundColor = threatColor;
    
    // Pulse card if critical
    if (data.threat_level === "CRITICAL") {
        UI.threatSection.style.borderColor = COLORS.CRITICAL;
        UI.threatSection.style.boxShadow = `0 0 15px rgba(239, 68, 68, 0.3)`;
    } else {
        UI.threatSection.style.borderColor = 'rgba(255, 255, 255, 0.05)';
        UI.threatSection.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
    }

    // Update Controls only if backend toggled them automatically
    // or set initial state.
    if (!userInteracted.buzzer) {
        UI.buzzerToggle.checked = data.buzzer_on;
    }
    if (!userInteracted.relay) {
        UI.relayToggle.checked = data.relay_on;
    }
}

// Control Toggles Event Listeners
UI.buzzerToggle.addEventListener('change', (e) => {
    userInteracted.buzzer = true;
    sendControlCommand({ buzzer: e.target.checked });
    setTimeout(() => { userInteracted.buzzer = false; }, 2000);
});

UI.relayToggle.addEventListener('change', (e) => {
    userInteracted.relay = true;
    sendControlCommand({ relay: e.target.checked });
    setTimeout(() => { userInteracted.relay = false; }, 2000);
});

async function sendControlCommand(payload) {
    try {
        await fetch('/api/control', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
    } catch (err) {
        console.error("Error sending control command", err);
    }
}

const btnEsp32 = document.getElementById('btn-esp32');
const btnWebcam = document.getElementById('btn-webcam');

if (btnEsp32 && btnWebcam) {
    btnEsp32.addEventListener('click', () => switchCamera('esp32'));
    btnWebcam.addEventListener('click', () => switchCamera('webcam'));
}

async function switchCamera(source) {
    activeVidSource = source;
    
    // UI Updates
    if (source === 'esp32') {
        btnEsp32.classList.add('active');
        btnEsp32.style.background = '#3b82f6';
        btnEsp32.style.color = 'white';
        
        btnWebcam.classList.remove('active');
        btnWebcam.style.background = 'transparent';
        btnWebcam.style.color = '#3b82f6';
        
        // Stop webcam
        if (activeWebcamStream) {
            activeWebcamStream.getTracks().forEach(t => t.stop());
        }
        UI.webcamStream.style.display = 'none';
        UI.esp32Stream.style.display = 'block';
        activeElement = UI.esp32Stream;
        
    } else {
        btnWebcam.classList.add('active');
        btnWebcam.style.background = '#3b82f6';
        btnWebcam.style.color = 'white';
        
        btnEsp32.classList.remove('active');
        btnEsp32.style.background = 'transparent';
        btnEsp32.style.color = '#3b82f6';
        
        UI.esp32Stream.style.display = 'none';
        UI.webcamStream.style.display = 'block';
        activeElement = UI.webcamStream;
        
        // Start webcam
        try {
            activeWebcamStream = await navigator.mediaDevices.getUserMedia({ video: true });
            UI.webcamStream.srcObject = activeWebcamStream;
        } catch(e) {
            console.error("Camera access denied", e);
        }
    }
}

// ------ TENSORFLOW COCO-SSD LOCAL AI ------
let cocoModel = null;
let lastReportedThreat = "None";
let lastReportTime = 0;

async function initializeAI() {
    console.log("Loading TensorFlow COCO-SSD model locally...");
    try {
        cocoModel = await cocoSsd.load();
        console.log("COCO-SSD loaded successfully!");
        requestAnimationFrame(detectLoop);
    } catch(err) {
        console.error("TensorFlow failed to start", err);
    }
}

async function detectLoop() {
    if (!cocoModel) {
        requestAnimationFrame(detectLoop);
        return;
    }
    
    // Set canvas dimensions to match video element exactly
    UI.aiCanvas.width = activeElement.clientWidth;
    UI.aiCanvas.height = activeElement.clientHeight;
    
    if (UI.aiCanvas.width === 0) {
        requestAnimationFrame(detectLoop);
        return;
    }
    
    let ctx = UI.aiCanvas.getContext('2d');
    ctx.clearRect(0, 0, UI.aiCanvas.width, UI.aiCanvas.height);
    
    try {
        let predictions = await cocoModel.detect(activeElement);
        
        let currentThreat = "None";
        let maxConf = 0;
        
        // Calculate scaling if intrinsic size differs from display size
        const intrinsicWidth = activeElement.videoWidth || activeElement.naturalWidth || UI.aiCanvas.width;
        const intrinsicHeight = activeElement.videoHeight || activeElement.naturalHeight || UI.aiCanvas.height;
        const scaleX = UI.aiCanvas.width / intrinsicWidth;
        const scaleY = UI.aiCanvas.height / intrinsicHeight;
        
        for (let p of predictions) {
            // Ignore extremely low noise detections
            if (p.score < 0.20) continue;
            
            // Remap generic COCO objects to required Fencing project animals
            let displayClass = p.class; // Temporarily allow ALL objects to show (chairs, phones, etc)
            if (p.class === 'person') displayClass = 'Human';
            else if (p.class === 'cow') displayClass = 'Buffalo';
            else if (p.class === 'bear' || p.class === 'dog' || p.class === 'cat') displayClass = 'Wild Boar/Monkey';
            else if (p.class === 'elephant') displayClass = 'Elephant';
            
            // COCO bbox is [x, y, width, height]
            let cx = p.bbox[0] * scaleX;
            let cy = p.bbox[1] * scaleY;
            let w = p.bbox[2] * scaleX;
            let h = p.bbox[3] * scaleY;
            
            // Draw Box
            ctx.strokeStyle = "red";
            ctx.lineWidth = 3;
            ctx.strokeRect(cx, cy, w, h);
            
            // Draw Label
            ctx.fillStyle = "red";
            ctx.font = "16px sans-serif";
            ctx.fillText(`${displayClass} ${(p.score*100).toFixed(0)}%`, cx, cy - 5);
            
            if (p.score > maxConf) {
                maxConf = p.score;
                currentThreat = displayClass;
            }
        }
        
        // Report to backend if threat changed or periodically
        const now = Date.now();
        if (currentThreat !== lastReportedThreat || now - lastReportTime > 2000) {
            lastReportedThreat = currentThreat;
            lastReportTime = now;
            
            fetch('/api/sensors/update', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ ai_detection: currentThreat })
            }).catch(e => console.error("Threat sync failed", e));
        }
        
    } catch(err) {
        // usually happens if image isn't loaded yet
    }
    
    // Loop
    requestAnimationFrame(detectLoop);
}

// Start AI Engine once page loads
window.addEventListener('load', initializeAI);
