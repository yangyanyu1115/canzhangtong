@echo off
chcp 65001 >nul
setlocal

REM ===== 餐账通 一键启动脚本 =====
REM 需要 Node.js 已解压到 C:\nodejs

echo ========================================
echo   餐账通 启动脚本
echo ========================================
echo.

REM 配置 PATH
set "PATH=C:\nodejs;%PATH%"

REM 检查 Node 是否存在
if not exist "C:\nodejs\node.exe" (
    echo [错误] 未找到 Node.js,请确认 C:\nodejs 存在
    pause
    exit /b 1
)

REM 显示版本
echo [1/5] Node 版本:
"C:\nodejs\node.exe" --version
"C:\nodejs\npm.cmd" --version
echo.

REM 进入项目目录
cd /d "%~dp0"

REM 允许 Prisma 脚本(幂等,重复执行无副作用)
echo [2/5] 配置 npm 允许 Prisma 安装脚本...
call "C:\nodejs\npm.cmd" config set ignore-scripts false
call "C:\nodejs\npm.cmd" approve-scripts --allow-scripts-pending >nul 2>&1
echo       完成
echo.

REM 安装依赖(若 node_modules 已存在则很快)
if not exist "node_modules" (
    echo [3/5] 安装依赖(首次需要 1-2 分钟)...
    call "C:\nodejs\npm.cmd" install --no-audit --no-fund
    if errorlevel 1 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo [3/5] 依赖已存在,跳过
)
echo.

REM 初始化数据库
echo [4/5] 初始化数据库...
call "C:\nodejs\npx.cmd" prisma generate >nul 2>&1
call "C:\nodejs\npx.cmd" prisma db push --skip-generate
if errorlevel 1 (
    echo [警告] prisma db push 失败,可能数据库已存在
)
echo.

REM 检查是否需要填充示例数据
if not exist "prisma\dev.db" (
    echo       填充示例数据...
    call "C:\nodejs\node.exe" prisma\seed.js
    echo.
)

REM 启动开发服务器
echo [5/5] 启动开发服务器...
echo.
echo ========================================
echo   服务已启动!
echo   浏览器打开: http://localhost:3000
echo   演示账号: demo@canzhangtong.com
echo   演示密码: demo123
echo.
echo   按 Ctrl+C 停止服务
echo ========================================
echo.

call "C:\nodejs\npm.cmd" run dev

pause
