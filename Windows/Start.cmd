@echo off
setlocal
cd /d "%~dp0"
for %%I in ("..\Resources\index.html") do set "page=%%~fI"
set "page=%page:\=/%"
for %%B in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do (
 if exist "%%~B" (
  start "" "%%~B" --app="file:///%page%"
  exit /b
 )
)
start "" "..\Resources\index.html"
