@echo off
echo ========================================================
echo   Starting Chilies & Pepperoni Web Application
echo ========================================================

start "Chilies Backend (Django)" cmd /k "cd backend && C:\Users\nmarf\AppData\Local\Programs\Python\Python314\python.exe manage.py runserver 127.0.0.1:8000"

start "Chilies Frontend (Vite React)" cmd /k "cd frontend && npm run dev"

echo Backend running on:  http://127.0.0.1:8000
echo Frontend running on: http://localhost:5173
echo Admin portal path:   http://localhost:5173/manage-site (admin / chilies2026)
echo ========================================================
