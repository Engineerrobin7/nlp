# MySQL Setup Guide for Neurons Backend

## Problem
MySQL Server 9.5 is installed but root password is unknown/locked. Need to reset it or configure authentication.

## Quick Fix (Run as Administrator)

### Option 1: Reset Root Password via MySQL Installer
1. Open **MySQL Installer** from Start Menu
2. Click **Reconfigure** next to MySQL Server 9.5
3. Follow wizard:
   - Authentication Method: **Use Strong Password Encryption** (recommended)
   - Set **Root Password**: `neurons123`
   - Create user if needed
4. Complete reconfiguration

### Option 2: Command Line Reset (Admin PowerShell)
```powershell
# Stop service
Stop-Service MySQL95

# Start with skip-grant-tables (requires manual start)
# Open NEW Admin PowerShell window:
cd "C:\Program Files\MySQL\MySQL Server 9.5\bin"
.\mysqld.exe --skip-grant-tables --skip-networking

# In ANOTHER Admin PowerShell window:
.\mysql.exe -u root
# Then run:
# ALTER USER 'root'@'localhost' IDENTIFIED BY 'neurons123';
# FLUSH PRIVILEGES;
# EXIT;

# Stop mysqld (Ctrl+C in first window)
# Restart service
Start-Service MySQL95
```

### Option 3: Use MySQL Workbench
1. Open MySQL Workbench
2. Create new connection: localhost:3306, user: root
3. If password prompt fails, use Option 1 or 2

## After Password Reset
Update `backend/.env`:
```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=neurons123
MYSQL_DATABASE=neurons
```

Restart backend:
```powershell
$env:PORT=5002; & "C:\Program Files\nodejs\node.exe" C:\Users\ROBIN\OneDrive\Desktop\nlp\backend\server.js
```

Test:
```powershell
Invoke-WebRequest -Uri "http://localhost:5002/ready" -UseBasicParsing
```

## Alternative: Cloud MySQL (No Local Setup)
**PlanetScale (Free 5GB)** - Recommended for production
1. Sign up: https://planetscale.com
2. Create database "neurons"
3. Get connection string from "Connect" → "Node.js"
4. Update `.env` with provided credentials

**Railway (Free 500MB)**
1. Sign up: https://railway.app
2. New Project → Add MySQL
3. Copy connection variables
5. Update `.env`