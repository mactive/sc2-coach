@echo off
chcp 65001 >nul
echo ===================================================
echo   SC2 Protoss Coach - Windows 打包 .exe / .msi
echo ===================================================

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 20+: https://nodejs.org/
    pause
    exit /b 1
)

where cargo >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Rust/Cargo，请先安装 rustup: https://rustup.rs/
    pause
    exit /b 1
)

echo [1/2] 安装/校验前端依赖...
call npm install
if %errorlevel% neq 0 exit /b 1

echo [2/2] 编译 Tauri v2 Windows 安装包 (NSIS .exe + .msi)...
call npm run tauri:build
if %errorlevel% neq 0 exit /b 1

echo.
echo ===================================================
echo   打包完成！安装包输出目录：
echo   src-tauri\target\release\bundle\nsis\
echo   src-tauri\target\release\bundle\msi\
echo ===================================================
pause
