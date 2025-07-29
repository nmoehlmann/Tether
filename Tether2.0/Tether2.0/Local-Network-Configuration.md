# ?? Local Network Configuration Guide

## ?? **Changes Made**

### 1. **Launch Settings Updated** (`launchSettings.json`)
**BEFORE:** 
```json
"applicationUrl": "http://localhost:5025"
```

**AFTER:**
```json
"applicationUrl": "http://0.0.0.0:5025"
```

**What this does:**
- `localhost` = only accessible from this computer
- `0.0.0.0` = accessible from ANY device on your network

### 2. **CORS Policy Enhanced** (`Program.cs`)
**BEFORE:** Only allowed `http://localhost:3000`

**AFTER:** Automatically allows:
- ? `localhost` (127.0.0.1, ::1)
- ? **192.168.x.x** (most home networks)
- ? **10.x.x.x** (corporate networks)
- ? **172.16-31.x.x** (some networks)

### 3. **Network Information Display**
Added automatic IP detection that shows:
```
?? Server is listening on:
   http://0.0.0.0:5025
   https://0.0.0.0:7136
?? Access from other devices using:
   http://192.168.1.100:5025
   https://192.168.1.100:7136
```

## ?? **How to Use**

### 1. **Start Your Server**
```bash
dotnet run
# or
dotnet run --launch-profile network
```

### 2. **Find Your Local IP Address**
The server will automatically display it, but you can also find it manually:

**Windows:**
```cmd
ipconfig
# Look for "IPv4 Address" under your network adapter
```

**Mac/Linux:**
```bash
ifconfig
# or
ip addr show
```

### 3. **Connect from Other Devices**

**From your phone/tablet browser:**
```
http://YOUR_IP_ADDRESS:5025
```

**From your React frontend on another computer:**
```javascript
// Update your frontend API base URL
const API_BASE_URL = "http://192.168.1.100:5025"; // Use your actual IP

// Update SignalR connection
const connection = new signalR.HubConnectionBuilder()
    .withUrl(`http://192.168.1.100:5025/chathub`)
    .build();
```

## ?? **Security Features**

### **Local Network Only**
The CORS policy **only allows local network addresses**:
- ? **Blocks** external internet connections
- ? **Allows** devices on your local network
- ? **Safe** for development and testing

### **Supported Network Types**
- **Home Networks:** 192.168.1.x, 192.168.0.x, etc.
- **Corporate Networks:** 10.x.x.x
- **Other Private Networks:** 172.16.x.x - 172.31.x.x

## ?? **Testing Guide**

### **Test from Different Devices:**

1. **Your Computer:**
   ```
   http://localhost:5025/api/account/search/test
   ```

2. **Another Computer on Same Network:**
   ```
   http://192.168.1.100:5025/api/account/search/test
   ```

3. **Mobile Device:**
   - Connect to same WiFi
   - Open browser
   - Go to `http://192.168.1.100:5025`

### **Test SignalR Connection:**
```javascript
const connection = new signalR.HubConnectionBuilder()
    .withUrl("http://192.168.1.100:5025/chathub")
    .build();

connection.start().then(() => {
    console.log("? Connected to server from remote device!");
}).catch(err => {
    console.error("? Connection failed:", err);
});
```

## ?? **Troubleshooting**

### **If devices can't connect:**

1. **Check Firewall:**
   ```bash
   # Windows: Allow port 5025 in Windows Firewall
   # Mac: System Preferences > Security & Privacy > Firewall
   ```

2. **Verify Network:**
   ```bash
   # Ping from other device
   ping 192.168.1.100
   ```

3. **Check Port Availability:**
   ```bash
   # On server computer
   netstat -an | findstr :5025
   ```

### **If CORS errors occur:**
The server will log rejected origins:
```
CORS policy blocked origin 'http://192.168.1.50:3000'
```
This means the IP detection isn't working - check the console output for your actual local IP.

## ?? **Example Usage**

**Start the server:**
```bash
dotnet run
```

**Console output:**
```
?? Server is listening on:
   http://0.0.0.0:5025
   https://0.0.0.0:7136
?? Access from other devices using:
   http://192.168.1.100:5025
   https://192.168.1.100:7136
```

**Test from phone:**
- Connect to same WiFi
- Open browser
- Go to `http://192.168.1.100:5025/swagger` (if you have Swagger enabled)
- Test API endpoints

**Connect React app from another computer:**
```javascript
// In your React app
const API_URL = "http://192.168.1.100:5025";
const SIGNALR_URL = "http://192.168.1.100:5025/chathub";
```

## ? **Benefits**

1. **Multi-Device Testing:** Test on phones, tablets, other computers
2. **Real Network Conditions:** Test over WiFi like production
3. **Team Development:** Other developers can connect to your server
4. **Voice Chat Testing:** Test WebRTC between different devices
5. **Real-time Features:** Test SignalR from multiple devices simultaneously

Your server is now ready for **local network testing**! ??