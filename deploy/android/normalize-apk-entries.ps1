param([string]$apkPath)

Add-Type -AssemblyName System.IO.Compression.FileSystem

$tempDir = Join-Path (Split-Path $apkPath) "zip-temp"
if (Test-Path $tempDir) { Remove-Item -Recurse -Force $tempDir }
New-Item -ItemType Directory -Path $tempDir | Out-Null

Write-Host "Extracting APK: $apkPath"
[System.IO.Compression.ZipFile]::ExtractToDirectory($apkPath, $tempDir)

Write-Host "Rebuilding APK with normalized forward slashes..."
$tempZip = Join-Path (Split-Path $apkPath) "normalized.apk"
if (Test-Path $tempZip) { Remove-Item -Force $tempZip }

$fullTempDir = (Get-Item $tempDir).FullName

$zip = [System.IO.Compression.ZipFile]::Open($tempZip, [System.IO.Compression.ZipArchiveMode]::Create)
Get-ChildItem -Path $tempDir -Recurse | Where-Object { -not $_.PSIsContainer } | ForEach-Object {
    $relPath = $_.FullName.Substring($fullTempDir.Length + 1).Replace("\", "/")
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $relPath) | Out-Null
}
$zip.Dispose()

Remove-Item -Recurse -Force $tempDir
Move-Item -Force $tempZip $apkPath
Write-Host "Successfully normalized all APK zip entries with forward slashes!"
