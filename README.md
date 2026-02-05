# 🍔 Accessible Food Ordering Kiosk System

A simple, accessible food ordering system designed for elderly and visually impaired users. Features voice-assisted ordering, real-time synchronization between kiosk and mobile devices, and a clean, high-contrast UI.

## 📁 Project Structure

```
project-root/
│
├── kiosk/                    # Kiosk display application
│   ├── index.html            # Main kiosk HTML
│   ├── styles.css            # Kiosk styling
│   ├── kiosk.js              # Main kiosk logic
│   ├── menu.js               # Menu rendering helpers
│   └── ws-client.js          # WebSocket client for kiosk
│
├── mobile/                   # Mobile PWA application
│   ├── index.html            # Mobile app HTML
│   ├── styles.css            # Mobile styling
│   ├── app.js                # Main mobile app logic
│   ├── voice-agent.js        # AI voice assistant
│   ├── ws-client.js          # WebSocket client for mobile
│   ├── manifest.json         # PWA manifest
│   └── service-worker.js     # Service worker for offline
│
├── websocket-server/         # WebSocket relay server
│   └── server.js             # Node.js WebSocket server
│
└── shared/                   # Shared code
    └── menu-schema.js        # Menu data and helpers
```

## 🚀 How to Run

### Prerequisites

- **Node.js** (v14 or higher) - for the WebSocket server
- A modern web browser (Chrome recommended for voice features)

### Step 1: Install Dependencies

```bash
cd websocket-server
npm init -y
npm install ws
```

### Step 2: Start the WebSocket Server

```bash
cd websocket-server
node server.js
```

The server will start on port 8080. You should see:
```
═══════════════════════════════════════
  🍔 Food Ordering WebSocket Server
  Running on port 8080
  Health check: http://localhost:8080/health
═══════════════════════════════════════
```

### Step 3: Start a Simple HTTP Server

You need to serve the static files. Use any HTTP server:

**Using Python 3:**
```bash
# From the project root directory
python3 -m http.server 3000
```

**Using Node.js (npx):**
```bash
# From the project root directory
npx serve -l 3000
```

**Using PHP:**
```bash
# From the project root directory
php -S localhost:3000
```

### Step 4: Open the Applications

1. **Kiosk**: Open `http://localhost:3000/kiosk/` in a browser
2. **Mobile**: Open `http://localhost:3000/mobile/` on your phone or in another browser tab

### Step 5: Connect Them

1. The kiosk will display a **Session ID** (e.g., `ABC123`)
2. Enter this code in the mobile app to connect
3. Both devices are now synchronized!

## 📱 Using the System

### On the Kiosk
- Displays the current order state
- Shows QR code / session ID for mobile connection
- Updates in real-time as selections are made

### On the Mobile App
- **Voice Commands**: Tap the 🎤 button and speak
- **Touch**: Tap any button to navigate
- **Voice Toggle**: Tap 🔊 to enable/disable voice narration

### Voice Commands

| Screen | Commands |
|--------|----------|
| Welcome | "start order", "begin" |
| Categories | "burgers", "chicken", "sides", "drinks" |
| Items | Item names like "cheese burger", "fries" |
| Confirm | "confirm", "add to cart", "cancel" |
| Cart | "checkout", "add more" |
| Payment | "card", "mobile pay" |
| Complete | "new order" |
| Any | "back", "go back" |

## 🔧 Configuration

### Changing the WebSocket Server URL

If you're running the server on a different machine or port:

1. Edit `kiosk/ws-client.js` line 8:
   ```javascript
   const WS_URL = 'ws://YOUR_SERVER_IP:8080';
   ```

2. Edit `mobile/ws-client.js` line 8:
   ```javascript
   const WS_URL = 'ws://YOUR_SERVER_IP:8080';
   ```

### Adding Menu Items

Edit `shared/menu-schema.js` to add or modify menu items:

```javascript
{
  id: 'new_item',
  name: 'New Item',
  price: 750, // Price in cents ($7.50)
  description: 'Description here'
}
```

## ♿ Accessibility Features

- **Large Buttons**: Minimum 44px touch targets
- **High Contrast**: Dark theme with bright text
- **Voice Narration**: Every screen is narrated
- **Voice Commands**: Hands-free operation
- **Minimal Text**: Clear, simple language
- **Visual Feedback**: Button animations and color changes

## 🛠 Technical Details

### WebSocket Message Types

| Message Type | Direction | Description |
|--------------|-----------|-------------|
| `SESSION_CREATED` | Server → Kiosk | New session established |
| `SESSION_JOINED` | Server → Mobile | Successfully joined session |
| `STATE_UPDATE` | Server → Both | Current order state |
| `START_ORDER` | Client → Server | Begin ordering |
| `SELECT_CATEGORY` | Client → Server | Choose a category |
| `SELECT_ITEM` | Client → Server | Choose an item |
| `CONFIRM_ITEM` | Client → Server | Add item to cart |
| `CHECKOUT` | Client → Server | Proceed to payment |
| `SELECT_PAYMENT` | Client → Server | Choose payment method |

### Browser Compatibility

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| WebSocket | ✅ | ✅ | ✅ | ✅ |
| Speech Synthesis | ✅ | ✅ | ✅ | ✅ |
| Speech Recognition | ✅ | ❌ | ❌ | ✅ |
| Service Worker | ✅ | ✅ | ✅ | ✅ |

> Note: Speech recognition works best in Chrome. Other browsers can still use button/touch input.

## 🐛 Troubleshooting

### "WebSocket disconnected"
- Make sure the WebSocket server is running
- Check that the server URL is correct
- Verify no firewall is blocking port 8080

### Voice not working
- Check browser permissions for microphone
- Ensure you're using HTTPS or localhost
- Try Chrome for best speech recognition support

### Mobile app won't load offline
- The service worker needs to cache files first
- Load the app once while online
- Then it will work offline

## 📄 License

MIT License - Feel free to use and modify!
