import os
import sys
import subprocess
import zipfile
import shutil

jdk_dir = r"C:\Users\deepa\AppData\Local\CityFixTools\jdk-17.0.12+7"
android_sdk = r"C:\Users\deepa\AppData\Local\CityFixTools\AndroidSDK"
build_tools = os.path.join(android_sdk, "build-tools", "34.0.0")
platform_jar = os.path.join(android_sdk, "platforms", "android-34", "android.jar")

os.environ["JAVA_HOME"] = jdk_dir
os.environ["PATH"] = f"{jdk_dir}\\bin;{build_tools};" + os.environ.get("PATH", "")

work_dir = r"d:\project\deploy\android\build-out"
if os.path.exists(work_dir):
    shutil.rmtree(work_dir)
os.makedirs(os.path.join(work_dir, "gen"), exist_ok=True)
os.makedirs(os.path.join(work_dir, "obj"), exist_ok=True)
os.makedirs(os.path.join(work_dir, "dex"), exist_ok=True)

manifest = r"d:\project\deploy\android\app\src\main\AndroidManifest.xml"
res_dir = r"d:\project\deploy\android\app\src\main\res"
assets_dir = r"d:\project\deploy\android\app\src\main\assets"
java_src = r"d:\project\deploy\android\app\src\main\java\org\cityfix\app\MainActivity.java"

print("1. Compiling Android Resources with AAPT2...")
res_zip = os.path.join(work_dir, "res.zip")
subprocess.check_call([os.path.join(build_tools, "aapt2.exe"), "compile", "--dir", res_dir, "-o", res_zip])

print("2. Linking Manifest and Resources with AAPT2...")
base_apk = os.path.join(work_dir, "base.apk")
subprocess.check_call([
    os.path.join(build_tools, "aapt2.exe"), "link",
    "-I", platform_jar,
    "--manifest", manifest,
    "--java", os.path.join(work_dir, "gen"),
    "-o", base_apk,
    res_zip
])

print("3. Compiling Java with javac...")
r_java = os.path.join(work_dir, "gen", "org", "cityfix", "app", "R.java")
javac_exe = os.path.join(jdk_dir, "bin", "javac.exe")
subprocess.check_call([javac_exe, "-encoding", "UTF-8", "-cp", platform_jar, "-d", os.path.join(work_dir, "obj"), java_src, r_java])

print("4. Translating to DEX bytecode with d8...")
d8_bat = os.path.join(build_tools, "d8.bat")
class_files = []
for root, _, files in os.walk(os.path.join(work_dir, "obj")):
    for f in files:
        if f.endswith(".class"):
            class_files.append(os.path.join(root, f))

subprocess.check_call([d8_bat, "--output", os.path.join(work_dir, "dex"), "--min-api", "24", "--lib", platform_jar] + class_files)

print("5. Packaging Standalone APK with strict POSIX forward-slash entries...")
unaligned_apk = os.path.join(work_dir, "unaligned.apk")

with zipfile.ZipFile(unaligned_apk, "w", compression=zipfile.ZIP_DEFLATED) as zout:
    # Read compiled resources and manifest from base.apk
    with zipfile.ZipFile(base_apk, "r") as zin:
        for item in zin.infolist():
            data = zin.read(item.filename)
            # Store uncompressed for resources.arsc
            compress_type = zipfile.ZIP_STORED if item.filename == "resources.arsc" else zipfile.ZIP_DEFLATED
            zout.writestr(item.filename.replace("\\", "/"), data, compress_type=compress_type)

    # Add classes.dex (uncompressed)
    dex_path = os.path.join(work_dir, "dex", "classes.dex")
    zout.write(dex_path, "classes.dex", compress_type=zipfile.ZIP_STORED)

    # Add all bundled assets with guaranteed forward slashes
    for root, _, files in os.walk(assets_dir):
        for f in files:
            full_path = os.path.join(root, f)
            rel_path = os.path.relpath(full_path, assets_dir).replace("\\", "/")
            archive_entry = f"assets/{rel_path}"
            zout.write(full_path, archive_entry)

print("6. Aligning APK with zipalign (4-byte alignment)...")
aligned_apk = os.path.join(work_dir, "aligned.apk")
zipalign_exe = os.path.join(build_tools, "zipalign.exe")
subprocess.check_call([zipalign_exe, "-f", "-p", "4", unaligned_apk, aligned_apk])

print("7. Generating Keystore & Signing APK with v1 + v2 signature scheme...")
keystore = os.path.join(work_dir, "debug.keystore")
keytool_exe = os.path.join(jdk_dir, "bin", "keytool.exe")
subprocess.check_call([
    keytool_exe, "-genkeypair", "-keystore", keystore,
    "-storepass", "android", "-alias", "androiddebugkey", "-keypass", "android",
    "-dname", "CN=CityFix Standalone Mobile,O=CityFix Civic Foundation,C=IN",
    "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000"
])

output_apk = r"d:\project\deploy\CityFix.apk"
apksigner_bat = os.path.join(build_tools, "apksigner.bat")
subprocess.check_call([
    apksigner_bat, "sign",
    "--ks", keystore,
    "--ks-pass", "pass:android",
    "--out", output_apk,
    aligned_apk
])

shutil.copyfile(output_apk, r"d:\project\deploy\android\CityFix.apk")
shutil.copyfile(output_apk, r"d:\project\apps\web\public\CityFix.apk")

size_mb = os.path.getsize(output_apk) / (1024 * 1024)
print(f"SUCCESS! Standalone Native Android APK built and signed: {output_apk} ({size_mb:.2f} MB)")
