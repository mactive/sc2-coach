@echo off
chcp 65001 >nul
echo ===================================================
echo   SC2 Protoss Coach - Windows 一键开发运行脚本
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

if not exist "node_modules" (
    echo [1/2] 首次运行，正在安装前端依赖...
    call npm install
    if %errorlevel% neq 0 exit /b 1
)

echo [2/2] 启动 Tauri v2 双窗口桌面应用（控制台 + 游戏置顶穿透 HUD）...
echo 提示：星际2请在「图像设置」中选择「窗口模式(全屏)」，按 F8 锁定鼠标穿透！
call npm run tauri:dev
pause
