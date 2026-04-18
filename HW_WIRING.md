# Hardware Wiring Guide for Smart Fencing

Use this guide to physically wire your ESP32 microcontrollers. 

Because we are creating a reliable and robust system, the **ESP32-CAM** and the **Main ESP32** operate as two separate network nodes. They don't need any data wires between them; they will talk to the Flask server over Wi-Fi.

## 1. Power Supply

The ESP32-CAM requires a stable 5V connection. Since it doesn't have a built-in USB port for power (on most standard modules without a breakout board), we power it from the main ESP32's 5V pin.

| ESP32 (Main Node) | ESP32-CAM |
| :--- | :--- |
| `5V` (or `VIN`) | `5V` |
| `GND` | `GND` |

## 2. Main ESP32 Connections

Wire your main ESP32 Node to your sensors as follows:

### A. DHT11 (Temp / Humidity)
| Sensor Pin | ESP32 Pin |
| :--- | :--- |
| VCC | `3V3` |
| GND | `GND` |
| DATA | `GPIO 4` |

### B. MQ-135 Gas Sensor
| Sensor Pin | ESP32 Pin |
| :--- | :--- |
| VCC | `5V` |
| GND | `GND` |
| A0 (Analog Out) | `GPIO 34` |

### C. 0.96" OLED Display (I2C)
| Screen Pin | ESP32 Pin |
| :--- | :--- |
| VCC | `3V3` |
| GND | `GND` |
| SCL | `GPIO 22` |
| SDA | `GPIO 21` |

### D. 4-Channel Relay Module
Used for deterrents (Buzzer alarm, Floodlights, Sprinklers, etc.)
| Relay Pin | ESP32 Pin | Logic |
| :--- | :--- | :--- |
| VCC | `5V` | |
| GND | `GND` | |
| IN1 (Buzzer/Siren) | `GPIO 26` | Active Low usually |
| IN2 (Warning Lights) | `GPIO 27` | Active Low usually |
| IN3 (Sprinkler/Fence) | `GPIO 14` | Active Low usually |
| IN4 (Aux) | `GPIO 13` | Active Low usually |

> [!CAUTION]
> If you are connecting **High Voltage/Mains power** to the relay outputs, ensure the board is isolated inside a safe plastic enclosure and completely unpowered via USB when handling the wires!

## 3. Libraries Needed

When flashing the code in the Arduino IDE, you will need to open the Library Manager (`Sketch` -> `Include Library` -> `Manage Libraries`) and install:

1. **DHT sensor library** by Adafruit
2. **Adafruit Unified Sensor** by Adafruit
3. **Adafruit GFX Library** by Adafruit
4. **Adafruit SSD1306** by Adafruit
5. **ArduinoJson** by Benoit Blanchon
