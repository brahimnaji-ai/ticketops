# Run from PowerShell after packaging SmartDesk and starting Oracle.
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$jar = Join-Path $root 'target/smartdesk-0.0.1-SNAPSHOT.jar'
if (-not (Test-Path -LiteralPath $jar)) {
    throw 'Build the SmartDesk JAR first with .\mvnw.cmd package -DskipTests.'
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead($jar)
try {
    $entries = @($archive.Entries | Where-Object { $_.FullName -match '^BOOT-INF/lib/spring-security-crypto-[^/]+\.jar$' })
    if ($entries.Count -ne 1) { throw 'Cannot locate the application BCrypt library.' }
    $toolDirectory = Join-Path $root 'target/bootstrap-tools'
    [IO.Directory]::CreateDirectory($toolDirectory) | Out-Null
    $cryptoJar = Join-Path $toolDirectory 'spring-security-crypto.jar'
    [IO.Compression.ZipFileExtensions]::ExtractToFile($entries[0], $cryptoJar, $true)
} finally {
    $archive.Dispose()
}

$email = (Read-Host 'Administrator email').Trim().ToLowerInvariant()
if ($email.Length -gt 254 -or $email -notmatch '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$') {
    throw 'Enter a valid email address.'
}
$first = Read-Host 'Temporary password (at least 12 characters)' -AsSecureString
$second = Read-Host 'Confirm temporary password' -AsSecureString
$firstPointer = [IntPtr]::Zero
$secondPointer = [IntPtr]::Zero
$previousEncoding = $OutputEncoding
try {
    $firstPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($first)
    $secondPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($second)
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($firstPointer)
    $confirmation = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secondPointer)
    if (-not [string]::Equals($password, $confirmation, [StringComparison]::Ordinal)) {
        throw 'Passwords do not match.'
    }
    $bytes = [Text.Encoding]::UTF8.GetBytes($password)
    if ($password.Length -lt 12 -or $bytes.Length -gt 72) {
        throw 'Use at least 12 characters and at most 72 UTF-8 bytes.'
    }
    $OutputEncoding = [Text.UTF8Encoding]::new($false)
    $hash = [Convert]::ToBase64String($bytes) | & java -cp $cryptoJar (Join-Path $PSScriptRoot 'BootstrapPasswordHash.java')
    if ($LASTEXITCODE -ne 0 -or $hash -notmatch '^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$') {
        throw 'BCrypt hashing failed.'
    }
    [Array]::Clear($bytes, 0, $bytes.Length)
    $script = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'bootstrap-local-admin.sh')).Replace("`r`n", "`n")
    # Both values are strictly validated before being placed in shell assignments.
    $payload = "email='$email'`npassword_hash='$hash'`n" + $script + "`n# end"
    Push-Location $root
    try {
        $payload | docker compose exec -T oracle-db bash -s
        if ($LASTEXITCODE -ne 0) { throw 'Administrator bootstrap failed.' }
    } finally {
        Pop-Location
    }
} finally {
    $OutputEncoding = $previousEncoding
    if ($firstPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($firstPointer) }
    if ($secondPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secondPointer) }
    if ($null -ne $bytes) { [Array]::Clear($bytes, 0, $bytes.Length) }
    $password = $confirmation = $hash = $payload = $null
    $first.Dispose()
    $second.Dispose()
}
