const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

async function buildNative() {
  console.log('🛠️ [BUILD] Starting Ultra-Stable Forge...');
  
  const exec = (cmd) => {
    console.log('> ' + cmd);
    return execSync(cmd, { stdio: 'inherit' });
  };

  try {
    // 1. Sanitize Environment
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    if (!fs.existsSync(path.join('www', 'index.html'))) {
       fs.writeFileSync(path.join('www', 'index.html'), '<html><body><h1>Forge Build Error: Content Missing</h1></body></html>');
    }

    // 2. Hardcore Capacitor Config
    const config = {
      appId: "com.forge.stealth.v13",
      appName: "Stealth AI Native",
      webDir: "www",
      bundledWebRuntime: false,
      server: {
        androidScheme: "https",
        allowNavigation: ["*"],
        cleartext: true
      },
      android: {
        allowMixedContent: true,
        captureInput: true,
        webContentsDebuggingEnabled: true
      }
    };
    fs.writeFileSync('capacitor.config.json', JSON.stringify(config, null, 2));

    // 3. Platform Syncing
    if (!fs.existsSync('android')) {
      console.log('➕ [ANDROID] Adding native layer...');
      exec('npx cap add android');
    }
    
    console.log('🔄 [SYNC] Unifying web and native layers...');
    exec('npx cap sync android');

    // 4. Gradle Permission & Build Force
    if (process.platform !== 'win32') {
      exec('chmod -R 777 android');
    }

    console.log('🏗️ [GRADLE] Compiling Production APK...');
    const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
    
    // We gebruiken --no-daemon om memory issues op GitHub te voorkomen
    exec('cd android && ' + gradlew + ' assembleDebug --no-daemon --stacktrace');
    
    console.log('✅ [COMPLETE] Hyper-Forge successful.');
  } catch (e) {
    console.error('❌ [ERROR] Pipeline failure:', e.message);
    process.exit(1);
  }
}
buildNative();