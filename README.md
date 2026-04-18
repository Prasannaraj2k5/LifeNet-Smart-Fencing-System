<div align="center">
  <h1>🛡️ LifeNet Smart Fencing System</h1>
  <p><strong>Intelligent AI-powered animal deterrent and environmental monitoring system</strong></p>
</div>

---

## 📖 Overview

LifeNet is an advanced Smart Fencing solution built to intelligently detect threats, monitor environmental conditions, and trigger dynamic deterrents. Utilizing computer vision (via an ESP32-CAM) and an array of environmental sensors (via a main ESP32 node), it processes data through a Flask backend to determine real-time threat levels.

The system dynamically adjusts its response based on the classification of the detected entity (e.g., human vs. different types of animals) to ensure both safety and effective deterrence.

## ✨ Key Features

- **🧠 AI Object Detection**: Integrates with Roboflow and ESP32-CAM to identify specific animals or humans.
- **📱 Telegram Alerts**: Instantly sends critical threat notifications, including captured images and GPS location data, directly to your phone.
- **🌡️ Environmental Monitoring**: Tracks temperature, humidity, and gas levels using DHT11 and MQ-135 sensors.
- **⚡ Dynamic Threat Assessment**: Automatically adjusts the threat level and "virtual" fence voltage or deterrent intensity based on the severity of the threat.
- **🚨 Automated Deterrents**: Triggers relays for buzzers, sirens, warning lights, or sprinklers when threats are classified as critical.
- **🌐 Web Dashboard**: A central web interface (built with Flask) to monitor live video feeds, real-time sensor data, and system status.
- **📡 Wireless IoT Communication**: Uses Wi-Fi to seamlessly connect the ESP32 sensor node, the ESP32-CAM, and the central server.

## 🛠️ Technology Stack

- **Backend:** Python, Flask, OpenCV (Headless)
- **Computer Vision:** Roboflow 
- **Hardware:** ESP32, ESP32-CAM
- **Sensors:** DHT11 (Temp/Humidity), MQ-135 (Gas), Motion Sensor
- **Output:** OLED Display (I2C), 4-Channel Relay Module
- **Integrations:** Telegram API (for notifications)

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:
- Python 3.8+
- Arduino IDE (for flashing ESP32 modules)

### 1. Hardware Setup

For complete wiring instructions and required Arduino libraries, please refer to the **[Hardware Wiring Guide (`HW_WIRING.md`)](./HW_WIRING.md)** included in this repository.

### 2. Software Setup

Navigate to the project directory and install the required Python dependencies:

```bash
# (Optional but recommended) Create a virtual environment
python -m venv venv
source venv/bin/activate  # On Windows use: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Configuration

Open `app.py` and ensure the `ESP32_CAM_URL` is set to the correct IP address of your ESP32-CAM on your local network:
```python
ESP32_CAM_URL = "http://192.168.1.X" # Replace with your ESP32-CAM IP
```

### 4. Running the Server

Start the Flask application:

```bash
python app.py
```

The server will start on `http://0.0.0.0:5000/`. You can access the dashboard by navigating to `http://localhost:5000` in your web browser.

## 📡 API Endpoints

The backend provides several endpoints for the hardware to interact with:

- `POST /api/sensors/update`: Endpoint for the ESP32 to post real-time telemetry (motion, gas, temp, ai_detection).
- `GET /api/sensors`: Fetches the current calculated threat level, sensor states, and system status.
- `POST /api/control`: Manual override to toggle buzzers and relays from the frontend.
- `GET /video_feed`: Proxies the MJPEG stream from the ESP32-CAM.
- `GET /camera_test`: Diagnostic endpoint to test all ESP32-CAM URLs and report what works.

## 🔒 Safety Warning

> **CAUTION:** When connecting high-voltage deterrents or mains power to the relay outputs, ensure all wiring is properly insulated and the board is mounted in a safe, non-conductive enclosure. **Always disconnect power before handling any wiring.**

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! 
