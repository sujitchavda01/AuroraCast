@echo off
title AuroraCast Full-Stack Launcher
where node >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    node run.js
) else (
    where python >nul 2>nul
    if %ERRORLEVEL% EQU 0 (
        python run.py
    ) else (
        echo [ERROR] Neither Node.js nor Python was found in PATH!
        pause
    )
)
