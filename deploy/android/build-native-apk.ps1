$ErrorActionPreference = "Stop"

$jdkDir = "C:\Users\deepa\AppData\Local\CityFixTools\jdk-17.0.12+7"
$androidSdk = "C:\Users\deepa\AppData\Local\CityFixTools\AndroidSDK"
$buildTools = "$androidSdk\build-tools\34.0.0"
$platformJar = "$androidSdk\platforms\android-34\android.jar"

$env:JAVA_HOME = $jdkDir
$env:PATH = "$jdkDir\bin;$buildTools;$env:PATH"

$workDir = "d:\project\deploy\android\build-out"
if (Test-Path $workDir) { Remove-Item -Recurse -Force $workDir }
New-Item -ItemType Directory -Force -Path "$workDir\gen" | Out-Null
New-Item -ItemType Directory -Force -Path "$workDir\obj" | Out-Null
New-Item -ItemType Directory -Force -Path "$workDir\dex" | Out-Null

$manifest = "d:\project\deploy\android\app\src\main\AndroidManifest.xml"
$resDir = "d:\project\deploy\android\app\src\main\res"
$assetsDir = "d:\project\deploy\android\app\src\main\assets"
$javaFiles = (Get-ChildItem -Path "d:\project\deploy\android\app\src\main\java\org\cityfix\app\*.java").FullName

Write-Host "1. Compiling Android Resources with AAPT2..." -ForegroundColor Cyan
& "$buildTools\aapt2.exe" compile --dir $resDir -o "$workDir\res.zip"

Write-Host "2. Linking Manifest, Resources, and Bundled Offline Assets with AAPT2..." -ForegroundColor Cyan
& "$buildTools\aapt2.exe" link -I $platformJar --manifest $manifest -A $assetsDir --java "$workDir\gen" -o "$workDir\base.apk" "$workDir\res.zip"

Write-Host "3. Compiling Java with javac..." -ForegroundColor Cyan
$rJava = "$workDir\gen\org\cityfix\app\R.java"
& "$jdkDir\bin\javac.exe" -encoding UTF-8 -cp "$platformJar" -d "$workDir\obj" $javaFiles $rJava

Write-Host "4. Translating to DEX with d8..." -ForegroundColor Cyan
$classFiles = (Get-ChildItem -Path "$workDir\obj\org\cityfix\app\*.class" -Recurse).FullName
& "$buildTools\d8.bat" --output "$workDir\dex" --min-api 24 --lib $platformJar $classFiles

Write-Host "5. Adding DEX bytecode to APK package..." -ForegroundColor Cyan
Copy-Item "$workDir\base.apk" "$workDir\unaligned.apk"
& "$jdkDir\bin\jar.exe" -uf "$workDir\unaligned.apk" -C "$workDir\dex" classes.dex

Write-Host "6. Aligning APK with zipalign..." -ForegroundColor Cyan
& "$buildTools\zipalign.exe" -f -p 4 "$workDir\unaligned.apk" "$workDir\aligned.apk"

Write-Host "7. Signing APK with v1 + v2 signature scheme via apksigner..." -ForegroundColor Cyan
$keystore = "$workDir\debug.keystore"
& "$jdkDir\bin\keytool.exe" -genkeypair -keystore $keystore -storepass android -alias androiddebugkey -keypass android -dname "CN=CityFix Production Mobile,O=CityFix Civic Foundation,C=IN" -keyalg RSA -keysize 2048 -validity 10000

$outputApk = "d:\project\deploy\CityFix.apk"
& "$buildTools\apksigner.bat" sign --ks $keystore --ks-pass pass:android --out $outputApk "$workDir\aligned.apk"
Copy-Item $outputApk "d:\project\deploy\android\CityFix.apk" -Force
Copy-Item $outputApk "d:\project\apps\web\public\CityFix.apk" -Force

Write-Host "SUCCESS! Production Native Android APK built and signed!" -ForegroundColor Green
Get-Item $outputApk | Select-Object Name, Length, LastWriteTime
