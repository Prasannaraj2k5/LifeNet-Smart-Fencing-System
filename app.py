import cv2
import numpy as np
import base64
import random
import threading
import time
import requests as http_requests
from flask import Flask, jsonify, request, render_template, Response

app = Flask(__name__)

# System state
system_state = {
    "buzzer_on": False,
    "relay_on": False,
    "fence_voltage": "Low"
}

# Real-time sensor state from hardware
current_sensors = {
    "motion": False,
    "gas": 100,
    "temp": 25,
    "ai_detection": "None"
}

# Track if real hardware is posting data
hardware_connected = {"active": False, "last_update": 0}

# Backend system state is independent of frontend AI thread


def calculate_threat_and_voltage(motion, gas, temp, ai_detection):
    threat_score = 0
    if motion:
        threat_score += 15
    if gas > 300:
        threat_score += 20
    if temp > 35:
        threat_score += 15
        
    voltage = "Low"

    # Dynamic pulse changes according to object classification
    ai_low = ai_detection.lower() if ai_detection else ""
    if ai_low in ["human", "person"]:
        threat_score += 60 # HIGH threat
        voltage = "Off" # Safety precaution
    elif ai_low in ["elephant", "tiger", "bear", "buffalo", "wild pig", "cheetah"]:
        threat_score += 40 # MEDIUM-HIGH threat
        voltage = "High"
    elif ai_low in ["dog", "cat", "fox", "wild boar/monkey", "monkey", "rabbit", "mice"]:
        threat_score += 20 # MEDIUM-LOW threat
        voltage = "Medium"
    else:
        voltage = "Low"

    # Cap threat score
    threat_score = min(100, threat_score)

    if threat_score < 30:
        threat_level = "SAFE"
    elif threat_score <= 60:
        threat_level = "WARNING"
    else:
        threat_level = "CRITICAL"
        
    return threat_score, threat_level, voltage

# ---- ESP32-CAM Stream Proxy & Annotations ----
ESP32_CAM_URL = "http://10.39.229.92"

@app.route("/camera_test")
def camera_test():
    """Diagnostic: test all ESP32-CAM URLs and report what works."""
    results = []
    test_urls = [
        f"{ESP32_CAM_URL}",
        f"{ESP32_CAM_URL}:81/stream",
        f"{ESP32_CAM_URL}/stream",
        f"{ESP32_CAM_URL}/capture",
        f"{ESP32_CAM_URL}/jpg",
        f"{ESP32_CAM_URL}/cam-hi.jpg",
    ]
    for url in test_urls:
        try:
            r = http_requests.get(url, stream=True, timeout=5)
            ct = r.headers.get('Content-Type', 'unknown')
            results.append({"url": url, "status": r.status_code, "content_type": ct})
        except Exception as e:
            results.append({"url": url, "error": str(e)})
    return jsonify(results)

@app.route("/video_feed")
def video_feed():
    """Proxy the ESP32-CAM stream through Flask."""
    stream_urls = [
        f"{ESP32_CAM_URL}:81/stream",
        f"{ESP32_CAM_URL}/stream",
        f"{ESP32_CAM_URL}",
    ]
    for url in stream_urls:
        try:
            r = http_requests.get(url, stream=True, timeout=5)
            if r.status_code == 200:
                content_type = r.headers.get('Content-Type', 'multipart/x-mixed-replace; boundary=frame')
                resp = Response(
                    r.iter_content(chunk_size=1024),
                    content_type=content_type
                )
                resp.headers['Access-Control-Allow-Origin'] = '*'
                return resp
        except Exception:
            continue
    return "Camera stream not reachable", 503



@app.route("/video_capture")
def video_capture():
    """Grab a single JPEG frame from ESP32-CAM."""
    capture_urls = [
        f"{ESP32_CAM_URL}/capture",
        f"{ESP32_CAM_URL}/jpg",
        f"{ESP32_CAM_URL}/cam-hi.jpg",
        f"{ESP32_CAM_URL}",
    ]
    for url in capture_urls:
        try:
            r = http_requests.get(url, timeout=5)
            if r.status_code == 200:
                ct = r.headers.get('Content-Type', '')
                if 'image' in ct or 'multipart' in ct:
                    return Response(r.content, content_type=ct)
        except Exception:
            continue
    return "Camera capture not reachable", 503

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/sensors/update", methods=["POST"])
def update_sensors():
    """
    Endpoint for the ESP32 / Edge device to post real-time data.
    Expected JSON payload: {"motion": bool, "gas": int, "temp": int, "ai_detection": str}
    """
    data = request.json
    if not data:
        return jsonify({"error": "No JSON payload provided"}), 400
        
    if "motion" in data:
        current_sensors["motion"] = data["motion"]
    if "gas" in data:
        current_sensors["gas"] = data["gas"]
    if "temp" in data:
        current_sensors["temp"] = data["temp"]
    if "ai_detection" in data:
        current_sensors["ai_detection"] = data["ai_detection"]
        
    return jsonify({"success": True, "current_sensors": current_sensors})

@app.route("/api/sensors", methods=["GET"])
def get_sensors():
    motion = current_sensors["motion"]
    gas = current_sensors["gas"]
    temp = current_sensors["temp"]
    ai_detection = current_sensors["ai_detection"]
    
    threat_score, threat_level, voltage = calculate_threat_and_voltage(motion, gas, temp, ai_detection)
    
    # Update system state automatically based on threat/logic
    system_state["fence_voltage"] = voltage
    
    # In critical situations we might want to auto-trigger buzzer or relay
    if threat_level == "CRITICAL" and not system_state["buzzer_on"]:
        system_state["buzzer_on"] = True # auto alarm
        
    return jsonify({
        "temperature": temp,
        "gas": gas,
        "motion": motion,
        "ai_detection": ai_detection,
        "threat_score": threat_score,
        "threat_level": threat_level,
        "fence_voltage": system_state["fence_voltage"],
        "buzzer_on": system_state["buzzer_on"],
        "relay_on": system_state["relay_on"]
    })

@app.route("/api/control", methods=["POST"])
def control():
    data = request.json
    if "buzzer" in data:
        system_state["buzzer_on"] = data["buzzer"]
    if "relay" in data:
        system_state["relay_on"] = data["relay"]
        
    return jsonify({"success": True, "state": system_state})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
