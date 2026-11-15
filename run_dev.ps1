Write-Host "========================================================" -ForegroundColor Red
Write-Host "  Starting Chilies & Pepperoni Web Application" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Red

Start-Process -FilePath "cmd.exe" -ArgumentList '/k', 'cd backend && C:\Users\nmarf\AppData\Local\Programs\Python\Python314\python.exe manage.py runserver 127.0.0.1:8000'
Start-Process -FilePath "cmd.exe" -ArgumentList '/k', 'cd frontend && npm run dev'

Write-Host "Backend running on:  http://127.0.0.1:8000" -ForegroundColor Green
Write-Host "Frontend running on: http://localhost:5173" -ForegroundColor Green
Write-Host "Admin portal path:   http://localhost:5173/manage-site (admin / chilies2026)" -ForegroundColor Cyan
