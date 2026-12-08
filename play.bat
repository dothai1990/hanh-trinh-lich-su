@echo off
rem play.bat - the ONE launcher for Hanh Trinh Lich Su (PC and tablet use the same server).
rem serve.py listens on port 8735 for IPv4 and IPv6 and prints the tablet addresses.
rem Close-first: serve.py closes this project's old server before it starts.
rem Keep this file ASCII-only with CRLF line endings: cmd.exe misparses UTF-8 text
rem (Vietnamese diacritics) and LF-only lines in .bat files.
setlocal
title Hanh Trinh Lich Su - may chu (dong cua so nay de tat)
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay Python. Hay cai Python 3 tu python.org, nho tick "Add Python to PATH", roi chay lai.
  pause
  exit /b 1
)
echo Dang mo Hanh Trinh Lich Su... trinh duyet se tu mo trong giay lat.
echo Giu cua so nay mo trong khi xem. Dong cua so de tat may chu.
echo.
echo May tinh bang: dung chung Wi-Fi nha, quet ma QR o trang chu (nut Mo tren may tinh bang).
echo Lan dau, Windows co the hoi cho phep Python qua tuong lua:
echo   chi tick "Private networks" (mang rieng), KHONG tick "Public networks".
echo Chi dung o mang Wi-Fi gia dinh.
echo.
python "%~dp0serve.py"
if errorlevel 1 (
  echo Co loi khi chay may chu. Xem thong bao phia tren.
  pause
)
endlocal
