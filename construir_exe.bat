@echo off
chcp 65001 >nul
echo ============================================
echo   Construir DMN-Editor.exe  (solo una vez)
echo ============================================
echo Ejecuta este archivo desde la carpeta donde estan los .py y la carpeta admin.
where py >nul 2>nul || (echo Falta instalar Python 3 desde https://www.python.org/downloads/ ^(marca "Add python.exe to PATH" y "tcl/tk"^) & pause & exit /b 1)
py -c "import tkinter" 2>nul || (echo Falta tkinter: reinstala Python y deja marcada la opcion "tcl/tk and IDLE". & pause & exit /b 1)
py -m pip install --upgrade pyinstaller pillow || (echo No se pudo instalar PyInstaller. Revisa tu internet. & pause & exit /b 1)
py hacer_icono.py
rem El panel /admin va DENTRO del .exe (sin tus datos: historial, visitas, sesiones...).
rmdir /S /Q _admin_empaquetado 2>nul
robocopy admin _admin_empaquetado /E /XD datos sesiones sesiones-chrome perfil-app >nul
py -m PyInstaller --onefile --noconsole --clean --name DMN-Editor --icon dm.ico --add-data "_admin_empaquetado;admin" --add-data ".gitignore;." --hidden-import PIL.Image --hidden-import PIL.ImageOps --hidden-import tkinter lanzador.py || (echo Fallo la construccion. & pause & exit /b 1)
move /Y dist\DMN-Editor.exe . >nul
rmdir /S /Q build dist _admin_empaquetado 2>nul
del /Q DMN-Editor.spec dm.ico 2>nul
echo.
echo Listo: DMN-Editor.exe. Puedes copiarlo SOLO a cualquier carpeta o computadora (no necesita el proyecto).
echo La primera vez te pide la direccion de GitHub y descarga el sitio solo.
echo Necesita Git instalado: https://git-scm.com/download/win
pause
