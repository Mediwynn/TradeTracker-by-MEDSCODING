REM Turn off command echo so the command window stays uncluttered.
@echo off
REM Keep variable changes local to this launcher process.
setlocal
REM %~dp0 means the folder containing this .bat file; open its index.html.
set "APP=%~dp0index.html"
REM Open the local page in the user's default web browser.
start "" "%APP%"
REM Restore the command environment before the launcher exits.
endlocal
