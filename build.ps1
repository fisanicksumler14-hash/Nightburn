#requires -Version 7.2
param(
    [string] $Sdk = $env:ANDROID_HOME,
    [string] $Work = (Join-Path (Split-Path $PSScriptRoot -Parent) 'Nightburn-2.0.1-build'),
    [string] $KeyDirectory = (Join-Path (Split-Path $PSScriptRoot -Parent) 'Nightburn-2.0.1-signing-private'),
    [Alias('Unsigned')]
    [switch] $UnsignedBuild
)
$ErrorActionPreference = 'Stop'
if (!$Sdk) { $Sdk = $env:ANDROID_SDK_ROOT }
if (!$Sdk) { throw 'Set ANDROID_HOME to your Android SDK.' }
$bt = Join-Path $Sdk 'build-tools\35.0.0'
$api = Join-Path $Sdk 'platforms\android-35\android.jar'
if (!(Test-Path -LiteralPath $api)) { throw 'Android SDK Platform 35 required.' }
function Invoke-NightburnBuild([string]$program, [string[]]$parameters) {
    # AAPT2 and zipalign for Windows cannot reliably handle non-ASCII absolute paths.
    Push-Location -LiteralPath $PSScriptRoot
    try {
        if ([IO.Path]::GetFileName($program) -in @('aapt2.exe','zipalign.exe')) {
            $parameters = foreach ($argItem in $parameters) {
                if ([IO.Path]::IsPathFullyQualified($argItem)) { [IO.Path]::GetRelativePath($PSScriptRoot,$argItem) }
                else { $argItem }
            }
        }
        & $program @parameters
        if ($LASTEXITCODE -ne 0) { throw "$program failed with exit code $LASTEXITCODE" }
    } finally { Pop-Location }
}
$Work = (New-Item -ItemType Directory -Force -Path $Work).FullName
$src = Join-Path $PSScriptRoot 'java\GameActivity.java'
Invoke-NightburnBuild 'node.exe' @((Join-Path $PSScriptRoot 'build-web.cjs'),$Work)
$stage = (New-Item -ItemType Directory -Path (Join-Path $Work ('compile-'+[guid]::NewGuid().ToString('N').Substring(0,10)))).FullName
$classes = (New-Item -ItemType Directory -Path (Join-Path $stage 'classes')).FullName
$dex = (New-Item -ItemType Directory -Path (Join-Path $stage 'dex')).FullName
$assets = (New-Item -ItemType Directory -Path (Join-Path $stage 'assets')).FullName
Copy-Item -LiteralPath (Join-Path $Work 'www') -Destination $assets -Recurse
$res = Join-Path $stage 'res.zip'
$unsigned = Join-Path $stage 'unsigned.apk'
$aligned = Join-Path $stage 'aligned.apk'
$signed = Join-Path $stage 'nightburn.apk'
$aapt2 = Join-Path $bt 'aapt2.exe'
Invoke-NightburnBuild $aapt2 @('compile','--dir',(Join-Path $PSScriptRoot 'res'),'-o',$res)
Invoke-NightburnBuild $aapt2 @('link','-o',$unsigned,'--manifest',(Join-Path $PSScriptRoot 'AndroidManifest.xml'),'-I',$api,'--min-sdk-version','26','--target-sdk-version','35',$res)
Invoke-NightburnBuild 'javac.exe' @('-encoding','UTF-8','--release','8','-classpath',$api,'-d',$classes,$src)
$compiled = (Get-ChildItem -LiteralPath $classes -Recurse -Filter '*.class').FullName
Invoke-NightburnBuild 'java.exe' (@('-cp',(Join-Path $bt 'lib\d8.jar'),'com.android.tools.r8.D8','--release','--min-api','26','--lib',$api,'--output',$dex) + $compiled)
# Add the asset tree via the JDK so nested entry names always use forward slashes on Windows.
Invoke-NightburnBuild 'jar.exe' @('--update','--file',$unsigned,'-C',$dex,'classes.dex','-C',$stage,'assets')
Invoke-NightburnBuild (Join-Path $bt 'zipalign.exe') @('-f','4',$unsigned,$aligned)

# Unsigned builds support source verification without signing credentials.
if ($UnsignedBuild) {
    $target = Join-Path $Work 'Nightburn-Apex-2.0.1-unsigned.apk'
    Copy-Item -LiteralPath $aligned -Destination $target
    Get-FileHash -LiteralPath $target -Algorithm SHA256 | Format-List
    return
}

# Generate this project's signing identity once. Keep it outside all distributed sources.
# The random password is saved using Windows DPAPI for this Windows user.
$KeyDirectory = (New-Item -ItemType Directory -Force -Path $KeyDirectory).FullName
$keyfile = Join-Path $KeyDirectory 'nightburn-release.p12'
$protected = Join-Path $KeyDirectory 'keystore.dpapi'
if (!(Test-Path -LiteralPath (Join-Path $KeyDirectory '.gitignore'))) {
    Set-Content -LiteralPath (Join-Path $KeyDirectory '.gitignore') -Value '*' -Encoding ascii
}
if(!(Test-Path -LiteralPath $protected)){
    if(Test-Path -LiteralPath $keyfile){throw 'Missing encrypted keystore password. Keep the original key.'}
    $random = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(36)
    $secure = ConvertTo-SecureString ([Convert]::ToBase64String($random)) -AsPlainText -Force
    ConvertFrom-SecureString -SecureString $secure | Set-Content -LiteralPath $protected -Encoding ascii
}
$secure = (Get-Content -Raw -LiteralPath $protected).Trim() | ConvertTo-SecureString
$env:NIGHTBURN_KEY_PASS = ConvertFrom-SecureString -SecureString $secure -AsPlainText
$signer = Join-Path $bt 'lib\apksigner.jar'
try {
    if(!(Test-Path -LiteralPath $keyfile)) {
        Invoke-NightburnBuild 'keytool.exe' @('-genkeypair','-keystore',$keyfile,'-storetype','PKCS12','-storepass:env','NIGHTBURN_KEY_PASS','-alias','nightburn','-keyalg','RSA','-keysize','3072','-sigalg','SHA256withRSA','-validity','12000','-dname','CN=Nightburn City Lights')
    }
    Invoke-NightburnBuild 'java.exe' @('-jar',$signer,'sign','--ks',$keyfile,'--ks-key-alias','nightburn','--ks-pass','env:NIGHTBURN_KEY_PASS','--v4-signing-enabled','false','--out',$signed,$aligned)
} finally {
    $env:NIGHTBURN_KEY_PASS = $null
}
Invoke-NightburnBuild 'java.exe' @('-jar',$signer,'verify','--verbose','--print-certs',$signed)
Invoke-NightburnBuild (Join-Path $bt 'zipalign.exe') @('-c','4',$signed)
$zip = [IO.Compression.ZipFile]::OpenRead($signed)
try {
    if (-not $zip.GetEntry('assets/www/index.html') -or -not $zip.GetEntry('classes.dex')) {throw 'Missing Android entry point.'}
    foreach ($entry in $zip.Entries) {
        if ($entry.FullName.Contains('\')) { throw 'Invalid backslash in APK path' }
    }
    foreach ($file in (Get-ChildItem -LiteralPath $assets -Recurse -File)) {
        $name = [IO.Path]::GetRelativePath($stage,$file.FullName).Replace('\','/')
        $entry = $zip.GetEntry($name)
        if (!$entry) {throw "Missing $name in package"}
        $stream = $entry.Open()
        try {
            if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash) {throw "Archive mismatch in $name"}
        } finally {$stream.Dispose()}
    }
} finally {$zip.Dispose()}
$target = Join-Path $Work 'Nightburn-Apex-2.0.1.apk'
Copy-Item -LiteralPath $signed -Destination $target
Get-FileHash -LiteralPath $target -Algorithm SHA256 | Format-List
