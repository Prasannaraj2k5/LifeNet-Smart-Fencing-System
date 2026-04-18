#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <DHT.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <ArduinoJson.h>

// ======================= CONFIGURATION =======================
const char* ssid = "prasanna";
const char* password = "Password";

// REPLACE WITH YOUR FLASK SERVER'S LOCAL IP (e.g., "192.168.1.5")
const char* flaskServerIP = "10.39.229.36"; 
const int flaskServerPort = 5000;

// ======================= PIN ASSIGNMENTS =======================
#define DHTPIN 4
#define DHTTYPE DHT11

#define MQ135_PIN 34

// OLED Pins (Standard I2C)
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1 // Reset pin # (or -1 if sharing Arduino reset pin)

// 4-Channel Relay (Active Low)
#define RELAY1_PIN 26 // Buzzer/Siren
#define RELAY2_PIN 27 // Lights
#define RELAY3_PIN 14 // Fencing/Sprinkler
#define RELAY4_PIN 13 // Aux

// ======================= HARDWARE INIT =======================
DHT dht(DHTPIN, DHTTYPE);
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// State variables
String lastAiThreat = "Scanning...";
String threatLevel = "SAFE";

unsigned long lastSensorUpdate = 0;
const long updateInterval = 2000; // Update every 2 seconds

void drawOLED(int temp, int gas, String aiTarget, String threat) {
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    
    // Header
    display.setCursor(0,0);
    display.print("LIFENET NODE");
    display.setCursor(100,0);
    if(WiFi.status() == WL_CONNECTED) display.print("WIFI");
    else display.print("----");
    
    // Separator
    display.drawLine(0, 10, 128, 10, SSD1306_WHITE);
    
    // Sensor readings
    display.setCursor(0, 15);
    display.print("Temp: ");
    display.print(temp);
    display.print(" C");

    display.setCursor(0, 25);
    display.print("Gas:  ");
    display.print(gas);
    display.print(" ppm");

    // AI Classification
    display.setCursor(0, 35);
    display.print("AI: ");
    display.print(aiTarget);

    // Threat Assessment Block
    display.fillRect(0, 48, 128, 16, SSD1306_WHITE);
    display.setTextColor(SSD1306_BLACK);
    display.setTextSize(1);
    
    // Center crop for threat text
    display.setCursor(15, 52);
    display.print("STATUS: ");
    display.print(threat);

    display.display();
}

void setup() {
    Serial.begin(115200);

    // Initialize Relays
    pinMode(RELAY1_PIN, OUTPUT);
    pinMode(RELAY2_PIN, OUTPUT);
    pinMode(RELAY3_PIN, OUTPUT);
    pinMode(RELAY4_PIN, OUTPUT);
    
    // Set to HIGH, which turns relays OFF (Active Low modules)
    digitalWrite(RELAY1_PIN, HIGH);
    digitalWrite(RELAY2_PIN, HIGH);
    digitalWrite(RELAY3_PIN, HIGH);
    digitalWrite(RELAY4_PIN, HIGH);

    // Initialize DHT
    dht.begin();

    // Initialize OLED
    if(!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) { 
        Serial.println(F("SSD1306 allocation failed"));
    }
    display.clearDisplay();
    display.setTextColor(WHITE);
    display.setCursor(0,0);
    display.println("Booting Lifenet...");
    display.display();

    // Connect to WiFi
    WiFi.begin(ssid, password);
    Serial.print("Connecting to WiFi");
    display.println("Connecting WiFi...");
    display.display();
    
    while(WiFi.status() != WL_CONNECTED) {
        delay(500);
        Serial.print(".");
    }
    Serial.println("\nWiFi Connected.");
    display.println("Connected!");
    display.display();
    delay(1000);
}

void loop() {
    if ((millis() - lastSensorUpdate) > updateInterval) {
        lastSensorUpdate = millis();

        // 1. Read Sensors
        int tempPos = dht.readTemperature();
        int temp = isnan(tempPos) ? 0 : tempPos; // fallback if sensor fails
        
        // Read raw voltage from MQ135 (0-4095 mapped for simple ppm logic)
        int gasVal = analogRead(MQ135_PIN); 

        // Simulated motion for now (can expand with PIR later)
        bool motion = true; 

        // Display locally before network
        drawOLED(temp, gasVal, lastAiThreat, threatLevel);

        // 2. Transmit to Flask Server & sync Relay States
        if (WiFi.status() == WL_CONNECTED) {
            HTTPClient http;
            String url = "http://" + String(flaskServerIP) + ":" + String(flaskServerPort);
            
            // --- POST SENSOR DATA ---
            http.begin(url + "/api/sensors/update");
            http.addHeader("Content-Type", "application/json");
            
            // Build JSON
            StaticJsonDocument<200> docOut;
            docOut["temp"] = temp;
            docOut["gas"] = gasVal;
            docOut["motion"] = motion;
            
            String jsonPayload;
            serializeJson(docOut, jsonPayload);

            int httpResponseCode = http.POST(jsonPayload);
            http.end();

            // --- GET FLASK STATE --- 
            // In a better system we'd use WebSockets. Here we poll.
            http.begin(url + "/api/sensors");
            int getStateCode = http.GET();
            if (getStateCode > 0) {
                String payload = http.getString();
                StaticJsonDocument<512> docIn;
                DeserializationError error = deserializeJson(docIn, payload);
                
                if (!error) {
                    bool buzzerOn = docIn["buzzer_on"]; // Relay 1
                    bool relayOn = docIn["relay_on"];   // Relay 2
                    lastAiThreat = docIn["ai_detection"].as<String>();
                    threatLevel = docIn["threat_level"].as<String>();
                    
                    // Trigger Relays (Active LOW)
                    digitalWrite(RELAY1_PIN, buzzerOn ? LOW : HIGH);
                    digitalWrite(RELAY2_PIN, relayOn ? LOW : HIGH);
                }
            } else {
                threatLevel = "DISCONNECTED";
            }
            http.end();
            
            // Update display again with fresh network state
            drawOLED(temp, gasVal, lastAiThreat, threatLevel);
        }
    }
}
