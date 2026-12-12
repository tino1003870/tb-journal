@echo off
setlocal EnableExtensions

cd /d "%~dp0"

set "OUTPUT=..\tb-journal-thunderbird.xpi"

if exist "%OUTPUT%" del /f /q "%OUTPUT%"

tar --format zip -c -f "%OUTPUT%" ^
    manifest.json ^
    journal.html ^
    journal.css ^
    journal.js ^
    journal-ui.js ^
    i18n.js ^
    src ^
    experiments ^
    _locales
if errorlevel 1 (
    echo Error while creating the add-on.
    exit /b 1
)

echo.
echo Add-on built: %OUTPUT%
echo.
echo Included experiment files:
tar -tf "%OUTPUT%" | findstr /I "tbJournalCalendar"
