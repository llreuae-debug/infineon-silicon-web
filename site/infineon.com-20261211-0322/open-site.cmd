@echo off
rem A page that uses ES modules or fetch() cannot run from a file:// double
rem click - the browser blocks both there. This serves the folder instead.
cd /d "%~dp0"
python serve.py
if errorlevel 1 py serve.py
if errorlevel 1 npx --yes serve .
pause
