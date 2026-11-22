@echo off
set JAVA_HOME=C:\Users\deepa\AppData\Local\CityFixTools\jdk-17.0.12+7
set ANDROID_HOME=C:\Users\deepa\AppData\Local\CityFixTools\AndroidSDK
set PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\build-tools\34.0.0;%PATH%
echo Compiling Native Android APK...
powershell -ExecutionPolicy Bypass -File "%~dp0build-native-apk.ps1"
pause
