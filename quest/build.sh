# Runs on GitHub's build computer. Makes quest/out/app.apk, not yet signed: the signing key is never put online.
set -ex
npm install -g @meta-quest/bubblewrap-cli
bubblewrap --version || true
SDK="$ANDROID_HOME"
yes | "$SDK/cmdline-tools/latest/bin/sdkmanager" "build-tools;34.0.0" "build-tools;35.0.0" > /dev/null || true
[ -e "$SDK/bin" ] || [ -e "$SDK/tools" ] || ln -s "$SDK/cmdline-tools/latest/bin" "$SDK/bin"
mkdir -p ~/.bubblewrap
printf '{"jdkPath":"%s","androidSdkPath":"%s"}' "$JAVA_HOME" "$SDK" > ~/.bubblewrap/config.json
mkdir -p quest/work quest/out
cp quest/twa-manifest.json quest/work/
cd quest/work
bubblewrap update --skipVersionUpgrade < /dev/null
timeout 900 bubblewrap build --skipSigning --skipPwaValidation < /dev/null
ls -la . app/build/outputs/apk/release || true
APK=$(ls app-release-unsigned-aligned.apk app/build/outputs/apk/release/*.apk 2>/dev/null | head -1)
cp "$APK" ../out/app.apk
"$SDK/build-tools/35.0.0/aapt" dump badging ../out/app.apk | head -40
"$SDK/build-tools/35.0.0/aapt" dump xmltree ../out/app.apk AndroidManifest.xml | head -150
