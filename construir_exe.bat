@echo off
chcp 65001 >nul
echo ============================================
echo   Construir DMN-Editor.exe  (solo una vez)
echo ============================================
where py >nul 2>nul || (echo Falta instalar Python 3 desde https://www.python.org/downloads/ ^(marca "Add python.exe to PATH"^) & pause & exit /b 1)
py -m pip install --upgrade pyinstaller pillow || (echo No se pudo instalar PyInstaller. Revisa tu internet. & pause & exit /b 1)
py hacer_icono.py
py -m PyInstaller --onefile --noconsole --clean --name DMN-Editor --icon dm.ico --hidden-import PIL.Image --hidden-import PIL.ImageOps lanzador.py || (echo Fallo la construccion. & pause & exit /b 1)
move /Y dist\DMN-Editor.exe . >nul
rmdir /S /Q build dist 2>nul
del /Q DMN-Editor.spec 2>nul
echo.
echo Listo: DMN-Editor.exe quedo en esta carpeta (junto a index.html).
echo Doble clic = se abre el editor como aplicacion. Boton verde "Subir a GitHub" para publicar.
echo Necesita Git instalado: https://git-scm.com/download/win
pause
