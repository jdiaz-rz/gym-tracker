# Arma Fortka solo para el celular simulado: x86_64, sin compactar y con firma de prueba. No toca el APK de `apk/`.
# Unos 8 minutos. Conviene con el celular simulado apagado: juntos llenan la memoria del PC.
$root = Resolve-Path "$PSScriptRoot\..\.."
$out = "$root\scripts\.tmp"
New-Item -ItemType Directory -Force $out | Out-Null
(Get-Process -Id $PID).PriorityClass = 'BelowNormal'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:NODE_ENV = 'production'
$start = Get-Date
Set-Location "$root\android"
cmd /c ".\gradlew.bat assembleRelease -I ../scripts/short-paths.init.gradle -PreactNativeArchitectures=x86_64 -Pandroid.enableMinifyInReleaseBuilds=false -Pandroid.enableShrinkResourcesInReleaseBuilds=false -x lintVitalAnalyzeRelease -x lintVitalReportRelease -x lintVitalRelease --console=plain > ..\scripts\.tmp\emu-build.log 2>&1 < nul"
cmd /c ".\gradlew.bat --stop > nul 2>&1 < nul"
Set-Location $root
Select-String -Path "$out\emu-build.log" -Pattern '^e: |FAILED|BUILD |went wrong|OutOfMemory' | Select-Object -First 8 -ExpandProperty Line
$apk = Get-Item android\app\build\outputs\apk\release\app-release.apk
if ($apk.LastWriteTime -gt $start) { Copy-Item $apk.FullName "$out\fortka-emu.apk" -Force; "listo $($apk.Length)" } else { 'sin apk nuevo' }
"minutos: " + [math]::Round(((Get-Date) - $start).TotalMinutes, 1)
