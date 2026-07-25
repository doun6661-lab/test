@echo off
chcp 65001 > nul
cd /d "%~dp0"

echo =========================================
echo  GitHub Automatic Upload Script
echo =========================================

set GIT_PATH=git
where git >nul 2>nul
if %errorlevel% neq 0 (
    if exist "C:\Program Files\Git\cmd\git.exe" (
        set GIT_PATH="C:\Program Files\Git\cmd\git.exe"
    )
)

%GIT_PATH% config --global credential.helper manager

if not exist ".git" (
    echo Initializing Git repository...
    %GIT_PATH% init
    %GIT_PATH% branch -M main
    %GIT_PATH% remote add origin https://github.com/doun6661-lab/test.git
)

echo Adding files...
%GIT_PATH% add .

echo Committing changes...
%GIT_PATH% commit -m "Update web source"

echo Pushing to GitHub...
%GIT_PATH% push -u origin main

echo =========================================
echo  Upload completed!
echo =========================================
pause
