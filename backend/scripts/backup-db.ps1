<#
.SYNOPSIS
    Creates and validates a public-schema PostgreSQL logical backup (.dump) of
    the Smart Budget Tracker Supabase database using interactive credentials.

.DESCRIPTION
    - Scope: public schema only (--schema=public). Does not dump Supabase internal
      schemas (auth, storage, realtime, etc.).
    - Auto-detects only the Supabase project reference from backend/.env
      (SUPABASE_URL) when present; reads no secret keys.
    - Prompts interactively for the PostgreSQL password using Read-Host -AsSecureString.
    - Passes PGPASSWORD solely via child ProcessStartInfo.EnvironmentVariables
      (never via CLI arguments, logs, .env files, command history, or Git).
      LIMITATION: In .NET/PowerShell, passing PGPASSWORD requires a managed
      System.String in memory; managed strings are immutable in the CLR heap and
      cannot be deterministically zeroed before garbage collection/relocation.
    - Supports only explicit Direct or Session Pooler connections on port 5432
      (rejects invalid choices and Transaction Pooler port 6543).
    - Writes atomically to a temporary file outside the repository and promotes
      only after pg_dump exits 0 and produces a non-empty file.
    - Validates SHA-256 checksum and pg_restore --list TOC structure. Preserves
      and quarantines any archive that fails post-creation validation.
#>

[CmdletBinding()]
param(
    [string]$ConnectionMode = '',
    [string]$ProjectRef = '',
    [string]$PoolerHost = '',
    [int]$Port = 5432,
    [string]$Database = 'postgres',
    [string]$BackupDir = 'D:\smart-budget-tracker-backups'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$PgDumpExe    = 'C:\Program Files\PostgreSQL\17\bin\pg_dump.exe'
$PgRestoreExe = 'C:\Program Files\PostgreSQL\17\bin\pg_restore.exe'

function Test-SafeIdentifier {
    param(
        [string]$Value,
        [string]$Label
    )
    if ([string]::IsNullOrWhiteSpace($Value)) {
        throw "$Label cannot be empty."
    }
    if ($Value -match '[\s"''`$;|&<>]') {
        throw "$Label contains unsupported characters."
    }
}

function Test-ValidHostname {
    param(
        [string]$Value,
        [string]$Label
    )
    Test-SafeIdentifier -Value $Value -Label $Label
    $fqdnPattern = '^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$'
    if ($Value -notmatch $fqdnPattern) {
        throw "$Label ('$Value') is not a valid fully qualified domain name."
    }
}

function Test-PoolerHostname {
    param(
        [string]$Value,
        [string]$Label = 'PoolerHost'
    )
    Test-ValidHostname -Value $Value -Label $Label
    if ($Value -notmatch '\.pooler\.supabase\.com$') {
        throw "Invalid $Label '$Value'. Expected a Supabase Session Pooler hostname ending in '.pooler.supabase.com'."
    }
}

function Read-InteractiveLine {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Prompt
    )
    if ([Console]::IsInputRedirected) {
        Write-Host "$Prompt`: " -NoNewline
        $line = [Console]::In.ReadLine()
        if ($null -eq $line) {
            return $null
        }
        return $line.Trim()
    }

    $raw = Read-Host -Prompt $Prompt
    if ($null -eq $raw) {
        return $null
    }
    return $raw.Trim()
}

function Resolve-ConnectionMode {
    param(
        [string]$RequestedMode = '',
        [string]$ProjectRefForDisplay = '',
        [scriptblock]$InputReader = $null,
        [int]$MaxAttempts = 5
    )
    $reader = if ($null -ne $InputReader) { $InputReader } else { { param($p) Read-InteractiveLine -Prompt $p } }

    if (-not [string]::IsNullOrWhiteSpace($RequestedMode)) {
        switch ($RequestedMode.Trim().ToLowerInvariant()) {
            '1'              { return 'Direct' }
            'direct'         { return 'Direct' }
            '2'              { return 'Pooler' }
            'pooler'         { return 'Pooler' }
            'session pooler' { return 'Pooler' }
            'session-pooler' { return 'Pooler' }
            'session'        { return 'Pooler' }
            default          { throw "Invalid -ConnectionMode '$RequestedMode'. Allowed values: Direct, Pooler." }
        }
    }

    Write-Host ''
    Write-Host 'Select PostgreSQL connection mode (no default; explicit choice required):'
    Write-Host "  [1] Direct connection  (db.$ProjectRefForDisplay.supabase.co`:5432)"
    Write-Host '  [2] Session Pooler     (aws-0-<region>.pooler.supabase.com:5432)'

    for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
        $rawChoice = & $reader 'Enter 1 (Direct) or 2 (Session Pooler)'
        if ($null -eq $rawChoice) {
            throw 'Interactive input cancelled or reached EOF while selecting connection mode.'
        }

        switch ($rawChoice.Trim().ToLowerInvariant()) {
            '1'              { return 'Direct' }
            'direct'         { return 'Direct' }
            '2'              { return 'Pooler' }
            'pooler'         { return 'Pooler' }
            'session pooler' { return 'Pooler' }
            'session-pooler' { return 'Pooler' }
            'session'        { return 'Pooler' }
            default {
                Write-Host "Invalid selection '$rawChoice'. Enter 1 (Direct) or 2 (Session Pooler)." -ForegroundColor Yellow
            }
        }
    }

    throw "Exceeded maximum attempts ($MaxAttempts) for connection mode selection."
}

function Resolve-PoolerHostname {
    param(
        [string]$RequestedHost = '',
        [scriptblock]$InputReader = $null,
        [int]$MaxAttempts = 5
    )
    $reader = if ($null -ne $InputReader) { $InputReader } else { { param($p) Read-InteractiveLine -Prompt $p } }

    if (-not [string]::IsNullOrWhiteSpace($RequestedHost)) {
        $normalized = $RequestedHost.Trim().ToLowerInvariant()
        Test-PoolerHostname -Value $normalized -Label 'PoolerHost'
        return $normalized
    }

    for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
        $rawHost = & $reader 'Enter Supabase Session Pooler hostname (e.g. aws-0-ap-south-1.pooler.supabase.com)'
        if ($null -eq $rawHost) {
            throw 'Interactive input cancelled or reached EOF while reading Session Pooler hostname.'
        }

        $candidate = $rawHost.Trim().ToLowerInvariant()
        if ([string]::IsNullOrWhiteSpace($candidate)) {
            Write-Host 'Session Pooler hostname cannot be empty. Example: aws-0-ap-south-1.pooler.supabase.com' -ForegroundColor Yellow
            continue
        }

        try {
            Test-PoolerHostname -Value $candidate -Label 'PoolerHost'
            return $candidate
        }
        catch {
            Write-Host "Invalid Session Pooler hostname: $($_.Exception.Message) Enter only the hostname (no scheme or ':5432')." -ForegroundColor Yellow
        }
    }

    throw "Exceeded maximum attempts ($MaxAttempts) for Session Pooler hostname input."
}

function Read-HiddenPostgresPassword {
    param(
        [scriptblock]$SecureInputReader = $null,
        [int]$MaxAttempts = 3
    )
    if ($null -eq $SecureInputReader -and [Console]::IsInputRedirected) {
        throw 'Interactive masked password prompt requires a PowerShell console terminal (redirected stdin is not supported for -AsSecureString).'
    }

    for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
        $secPwd = if ($null -ne $SecureInputReader) {
            & $SecureInputReader 'Enter Supabase PostgreSQL password (hidden)'
        } else {
            Read-Host -Prompt 'Enter Supabase PostgreSQL password (hidden)' -AsSecureString
        }

        if ($null -eq $secPwd) {
            throw 'Password input cancelled or reached EOF.'
        }
        if ($secPwd.Length -eq 0) {
            $secPwd.Dispose()
            Write-Host 'PostgreSQL password cannot be empty.' -ForegroundColor Yellow
            continue
        }
        return $secPwd
    }

    throw 'PostgreSQL password cannot be empty.'
}

function Assert-BackupDirOutsideRepo {
    param(
        [string]$TargetDir,
        [string]$RepositoryRoot
    )
    if ([string]::IsNullOrWhiteSpace($TargetDir)) {
        throw 'BackupDir cannot be empty.'
    }

    $sep = [System.IO.Path]::DirectorySeparatorChar
    $altSep = [System.IO.Path]::AltDirectorySeparatorChar

    $fullTarget = [System.IO.Path]::GetFullPath($TargetDir).TrimEnd($sep, $altSep)
    $fullRepo   = [System.IO.Path]::GetFullPath($RepositoryRoot).TrimEnd($sep, $altSep)

    if ($fullTarget -match '^[A-Za-z]:$') { $fullTarget += $sep }
    if ($fullRepo   -match '^[A-Za-z]:$') { $fullRepo   += $sep }

    $repoPrefix = if ($fullRepo.EndsWith($sep)) { $fullRepo } else { "$fullRepo$sep" }

    $isSameDir = [string]::Equals($fullTarget, $fullRepo, [System.StringComparison]::OrdinalIgnoreCase)
    $isSubDir  = $fullTarget.StartsWith($repoPrefix, [System.StringComparison]::OrdinalIgnoreCase)

    if ($isSameDir -or $isSubDir) {
        throw "BackupDir ('$TargetDir') must be outside the Git repository ('$RepositoryRoot')."
    }
}

function Move-ToQuarantine {
    param(
        [string]$ArchivePath,
        [string]$ChecksumPath,
        [string]$QuarantineDir,
        [string]$BaseName
    )
    if (-not (Test-Path -LiteralPath $QuarantineDir)) {
        New-Item -ItemType Directory -Path $QuarantineDir -Force | Out-Null
    }

    $quarantinedArchive = Join-Path $QuarantineDir ($BaseName -replace '\.dump$', '.FAILED_VALIDATION.dump')
    if (Test-Path -LiteralPath $quarantinedArchive) {
        $suffix = Get-Date -Format 'yyyyMMdd_HHmmss_fff'
        $quarantinedArchive = Join-Path $QuarantineDir ($BaseName -replace '\.dump$', ".FAILED_VALIDATION_$suffix.dump")
    }

    Move-Item -LiteralPath $ArchivePath -Destination $quarantinedArchive -ErrorAction Stop

    if (-not [string]::IsNullOrWhiteSpace($ChecksumPath) -and (Test-Path -LiteralPath $ChecksumPath)) {
        $quarantinedSum = "$quarantinedArchive.sha256"
        if (-not (Test-Path -LiteralPath $quarantinedSum)) {
            Move-Item -LiteralPath $ChecksumPath -Destination $quarantinedSum -ErrorAction SilentlyContinue
        }
    }

    return $quarantinedArchive
}

Write-Host ''
Write-Host '=== Smart Budget Tracker - Stage 1 PostgreSQL Backup (public schema) ===' -ForegroundColor Cyan

# 1. Verify PostgreSQL 17 binaries
if (-not (Test-Path -LiteralPath $PgDumpExe)) {
    throw "PostgreSQL 17 pg_dump.exe not found at: $PgDumpExe"
}
if (-not (Test-Path -LiteralPath $PgRestoreExe)) {
    throw "PostgreSQL 17 pg_restore.exe not found at: $PgRestoreExe"
}

# 2. Enforce backup storage outside the Git repository
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Assert-BackupDirOutsideRepo -TargetDir $BackupDir -RepositoryRoot $RepoRoot

# 3. Auto-detect Supabase project reference from backend/.env SUPABASE_URL (no secrets read)
$EnvFilePath = Join-Path $RepoRoot 'backend\.env'
if ([string]::IsNullOrWhiteSpace($ProjectRef) -and (Test-Path -LiteralPath $EnvFilePath)) {
    $envLines = Get-Content -LiteralPath $EnvFilePath -ErrorAction SilentlyContinue
    foreach ($line in $envLines) {
        if ($line -match '^\s*SUPABASE_URL\s*=\s*https?://([a-z0-9-]+)\.supabase\.co') {
            $ProjectRef = $Matches[1]
            break
        }
    }
}

if ([string]::IsNullOrWhiteSpace($ProjectRef)) {
    $rawRef = Read-InteractiveLine -Prompt 'Enter Supabase project reference (e.g. jiuhbwnesdwpessimcxh)'
    if ($null -eq $rawRef) {
        throw 'Interactive input cancelled or reached EOF while reading ProjectRef.'
    }
    $ProjectRef = $rawRef
}
Test-SafeIdentifier -Value $ProjectRef -Label 'ProjectRef'
if ($ProjectRef -notmatch '^[a-z0-9-]{8,64}$') {
    throw "ProjectRef ('$ProjectRef') has an unexpected format."
}

# 4. Strict connection-mode selection (interactive retry; explicit choice required)
$ConnectionMode = Resolve-ConnectionMode -RequestedMode $ConnectionMode -ProjectRefForDisplay $ProjectRef

# 5. Strict port and hostname validation
if ($Port -lt 1 -or $Port -gt 65535) {
    throw "Invalid port '$Port'. Must be between 1 and 65535."
}
if ($Port -eq 6543) {
    throw 'Port 6543 (Transaction Pooler) is incompatible with pg_dump and is rejected. Use Session Pooler or Direct on port 5432.'
}
if ($Port -ne 5432) {
    throw "Unsupported port '$Port'. Supabase Direct and Session Pooler connections for pg_dump require port 5432."
}

if ($ConnectionMode -eq 'Direct') {
    $dbHost = "db.$ProjectRef.supabase.co"
    $dbUser = 'postgres'
} else {
    $dbHost = Resolve-PoolerHostname -RequestedHost $PoolerHost
    $dbUser = "postgres.$ProjectRef"
}

Test-ValidHostname  -Value $dbHost   -Label 'Database host'
Test-SafeIdentifier -Value $dbUser   -Label 'Database user'
Test-SafeIdentifier -Value $Database -Label 'Database name'

# 6. Prepare timestamped paths (strict no-overwrite guarantee)
$Timestamp     = Get-Date -Format 'yyyyMMdd_HHmmss'
$BaseName      = "smart_budget_tracker_public_$Timestamp.dump"
$FinalFile     = Join-Path $BackupDir $BaseName
$TempFile      = Join-Path $BackupDir "$BaseName.tmp"
$ChecksumFile  = Join-Path $BackupDir "$BaseName.sha256"
$QuarantineDir = Join-Path $BackupDir 'quarantine'

if ((Test-Path -LiteralPath $FinalFile) -or (Test-Path -LiteralPath $TempFile) -or (Test-Path -LiteralPath $ChecksumFile)) {
    throw "Target backup or temp file already exists in '$BackupDir'. Refusing to overwrite."
}

Write-Host ''
Write-Host 'Backup Scope    : public schema only (--schema=public)'
Write-Host "Connection Mode : $ConnectionMode"
Write-Host "Target Host     : $dbHost`:$Port"
Write-Host "Database / User : $Database / $dbUser"
Write-Host "Target File     : $FinalFile"
Write-Host ''

# 7. Prompt securely for password (never saved, logged, or passed on CLI args)
$securePassword = Read-HiddenPostgresPassword

# 8. Create external backup directory only when ready to execute pg_dump
if (-not (Test-Path -LiteralPath $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

$bstr = [System.IntPtr]::Zero
$plainPassword = $null
$psi = $null
$process = $null
$stderrText = ''
$dumpExitCode = -1

try {
    # Minimize plaintext lifetime: decode only immediately before Process.Start(),
    # then clear BSTR, ProcessStartInfo, and managed reference right after launch.
    # NOTE: Managed System.String objects are immutable in .NET and cannot be
    # deterministically zeroed in RAM prior to garbage collection.
    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $plainPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $PgDumpExe
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardError = $true
    $psi.RedirectStandardOutput = $false

    $psi.EnvironmentVariables['PGPASSWORD']        = $plainPassword
    $psi.EnvironmentVariables['PGSSLMODE']         = 'require'
    $psi.EnvironmentVariables['PGCONNECT_TIMEOUT'] = '15'

    $pgDumpArgs = @(
        '--format=custom',
        '--compress=6',
        '--schema=public',
        '--no-owner',
        '--no-privileges',
        '-h', $dbHost,
        '-p', "$Port",
        '-U', $dbUser,
        '-d', $Database,
        '-f', "`"$TempFile`""
    )
    $psi.Arguments = ($pgDumpArgs -join ' ')

    Write-Host 'Running pg_dump (Custom Archive -Fc, public schema)...' -ForegroundColor Yellow

    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $psi

    $started = $process.Start()

    # Immediately release references right after child process spawns
    if ($psi.EnvironmentVariables.ContainsKey('PGPASSWORD')) {
        $psi.EnvironmentVariables.Remove('PGPASSWORD')
    }
    $plainPassword = $null
    if ($bstr -ne [System.IntPtr]::Zero) {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
        $bstr = [System.IntPtr]::Zero
    }

    if (-not $started) {
        throw 'Failed to start pg_dump.exe process.'
    }

    $stderrText = $process.StandardError.ReadToEnd()
    $process.WaitForExit()
    $dumpExitCode = $process.ExitCode
}
finally {
    if ($bstr -ne [System.IntPtr]::Zero) {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
        $bstr = [System.IntPtr]::Zero
    }
    if ($null -ne $psi -and $psi.EnvironmentVariables.ContainsKey('PGPASSWORD')) {
        $psi.EnvironmentVariables.Remove('PGPASSWORD')
    }
    $plainPassword = $null
    if ($null -ne $securePassword) {
        $securePassword.Dispose()
    }
    if ($null -ne $process) {
        $process.Dispose()
    }
}

# 9. Verify pg_dump exit code and temp file before promoting archive
if ($dumpExitCode -ne 0) {
    if (Test-Path -LiteralPath $TempFile) {
        Remove-Item -LiteralPath $TempFile -Force -ErrorAction SilentlyContinue
    }
    throw "pg_dump failed with exit code $dumpExitCode.`n$stderrText"
}

if (-not (Test-Path -LiteralPath $TempFile)) {
    throw 'pg_dump exited 0 but did not produce the temporary archive file.'
}

$tempInfo = Get-Item -LiteralPath $TempFile
if ($tempInfo.Length -le 0) {
    Remove-Item -LiteralPath $TempFile -Force -ErrorAction SilentlyContinue
    throw 'pg_dump produced an empty temporary archive (0 bytes). Temporary file removed.'
}

if (Test-Path -LiteralPath $FinalFile) {
    Remove-Item -LiteralPath $TempFile -Force -ErrorAction SilentlyContinue
    throw "Destination file '$FinalFile' already exists. Refusing to overwrite; temporary file cleaned up."
}

Move-Item -LiteralPath $TempFile -Destination $FinalFile -ErrorAction Stop
$finalInfo = Get-Item -LiteralPath $FinalFile

# 10. Post-creation validation (never silently delete the promoted archive on failure;
#     preserve and quarantine it for diagnosis if any validation step fails)
$validationState = [ordered]@{
    ArchiveCreated = "PASSED ($($finalInfo.Length) bytes)"
    ChecksumMatch  = 'NOT RUN'
    PgRestoreList  = 'NOT RUN'
    RequiredTables = 'NOT RUN'
}

$recheckHash     = ''
$tocLines        = @()
$requiredTables  = @('users', 'categories', 'transactions', 'budgets', 'goals', 'blockchain_records')
$tableStatus     = @{}
$missingRequired = @()
$hasAuditTable   = $false
$hasAuditData    = $false
$sequenceCount   = 0
$constraintCount = 0
$indexCount      = 0

try {
    # 10a. Generate and verify SHA-256 checksum (no overwrite)
    if (Test-Path -LiteralPath $ChecksumFile) {
        throw "Checksum file '$ChecksumFile' already exists. Refusing to overwrite."
    }

    $computedHash = (Get-FileHash -LiteralPath $FinalFile -Algorithm SHA256).Hash.ToLowerInvariant()
    $checksumLine = "$computedHash  $BaseName"
    [System.IO.File]::WriteAllText($ChecksumFile, "$checksumLine`r`n", (New-Object System.Text.UTF8Encoding($false)))

    $writtenLine  = ([System.IO.File]::ReadAllText($ChecksumFile)).Trim()
    $recordedHash = ($writtenLine -split '\s+')[0].ToLowerInvariant()
    $recheckHash  = (Get-FileHash -LiteralPath $FinalFile -Algorithm SHA256).Hash.ToLowerInvariant()

    if (($recordedHash -ne $recheckHash) -or ($recheckHash -ne $computedHash)) {
        $validationState.ChecksumMatch = 'FAILED'
        throw 'SHA-256 verification mismatch after writing checksum file.'
    }
    $validationState.ChecksumMatch = "PASSED ($recheckHash)"

    # 10b. Inspect archive via pg_restore.exe --list using ProcessStartInfo (explicit exit code check)
    Write-Host 'Validating archive contents with pg_restore --list...' -ForegroundColor Yellow
    $rPsi = New-Object System.Diagnostics.ProcessStartInfo
    $rPsi.FileName = $PgRestoreExe
    $rPsi.UseShellExecute = $false
    $rPsi.CreateNoWindow = $true
    $rPsi.RedirectStandardOutput = $true
    $rPsi.RedirectStandardError = $true
    $rPsi.Arguments = "--list `"$FinalFile`""

    $rProc = New-Object System.Diagnostics.Process
    $rProc.StartInfo = $rPsi
    try {
        if (-not $rProc.Start()) {
            $validationState.PgRestoreList = 'FAILED'
            throw 'Failed to start pg_restore.exe for archive inspection.'
        }

        $errTask = $rProc.StandardError.ReadToEndAsync()
        $tocRaw  = $rProc.StandardOutput.ReadToEnd()
        $rProc.WaitForExit()
        $restoreListExitCode = $rProc.ExitCode
        $restoreListErr = $errTask.GetAwaiter().GetResult()
    }
    finally {
        $rProc.Dispose()
    }

    if ($restoreListExitCode -ne 0) {
        $validationState.PgRestoreList = "FAILED (exit code $restoreListExitCode)"
        throw "pg_restore --list failed with exit code $restoreListExitCode.`n$restoreListErr"
    }

    $tocLines = $tocRaw -split "`r?`n" | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
    $validationState.PgRestoreList = "PASSED ($($tocLines.Count) archive entries)"

    # 10c. Confirm expected table definitions and table-data entries exist in public schema
    $tocText = $tocLines -join "`n"
    foreach ($tbl in $requiredTables) {
        $hasTable = $tocText -match "(?m)\bTABLE\s+public\s+$tbl\b"
        $hasData  = $tocText -match "(?m)\bTABLE DATA\s+public\s+$tbl\b"
        $tableStatus[$tbl] = ($hasTable -and $hasData)
        if (-not ($hasTable -and $hasData)) {
            $missingRequired += $tbl
        }
    }

    $hasAuditTable   = $tocText -match "(?m)\bTABLE\s+public\s+audit_logs\b"
    $hasAuditData    = $tocText -match "(?m)\bTABLE DATA\s+public\s+audit_logs\b"
    $sequenceCount   = ([regex]::Matches($tocText, '(?m)\bSEQUENCE\s+public\b')).Count
    $constraintCount = ([regex]::Matches($tocText, '(?m)\bCONSTRAINT\s+public\b')).Count
    $indexCount      = ([regex]::Matches($tocText, '(?m)\bINDEX\s+public\b')).Count

    if ($missingRequired.Count -gt 0) {
        $validationState.RequiredTables = "FAILED (missing: $($missingRequired -join ', '))"
        throw "Archive validation failed: missing expected public table definitions or data for: $($missingRequired -join ', ')"
    }
    $validationState.RequiredTables = 'PASSED (6/6 core tables schema + data)'
}
catch {
    $errMsg = $_.Exception.Message
    $quarantinedPath = $FinalFile
    try {
        $quarantinedPath = Move-ToQuarantine -ArchivePath $FinalFile -ChecksumPath $ChecksumFile -QuarantineDir $QuarantineDir -BaseName $BaseName
    } catch {
        Write-Warning "Could not move archive to quarantine directory: $($_.Exception.Message)"
    }

    Write-Host ''
    Write-Host '=== BACKUP VALIDATION FAILED (ARCHIVE QUARANTINED) ===' -ForegroundColor Red
    Write-Host "Status               : FAILED VALIDATION (NOT CERTIFIED FOR RESTORE)" -ForegroundColor Red
    Write-Host "Quarantined Archive  : $quarantinedPath"
    Write-Host "Error                : $errMsg"
    Write-Host 'Validation Checklist :'
    foreach ($kvp in $validationState.GetEnumerator()) {
        Write-Host ("  - {0,-17}: {1}" -f $kvp.Key, $kvp.Value)
    }
    Write-Host ''
    throw
}

Write-Host ''
Write-Host '=== Backup Validation Summary (public schema only) ===' -ForegroundColor Green
Write-Host 'Backup Scope         : public schema only (--schema=public)'
Write-Host "Timestamp            : $Timestamp"
Write-Host "Archive Path         : $FinalFile"
Write-Host ("Archive Size         : {0} bytes ({1:N2} KB)" -f $finalInfo.Length, ($finalInfo.Length / 1KB))
Write-Host "Checksum File        : $ChecksumFile"
Write-Host "SHA-256 Verification : $($validationState.ChecksumMatch)"
Write-Host "pg_restore --list    : $($validationState.PgRestoreList)"
Write-Host "Schema Objects       : $sequenceCount sequences, $indexCount indexes, $constraintCount constraints"
Write-Host ''
Write-Host 'Public Schema Tables Verified (definition + data):'
foreach ($tbl in $requiredTables) {
    $mark = if ($tableStatus[$tbl]) { 'OK' } else { 'MISSING' }
    Write-Host "  - public.$tbl : $mark"
}
if ($hasAuditTable -and $hasAuditData) {
    Write-Host '  - public.audit_logs : OK'
} elseif ($hasAuditTable) {
    Write-Host '  - public.audit_logs : DEFINITION ONLY (no TABLE DATA entry)' -ForegroundColor Yellow
} else {
    Write-Host '  - public.audit_logs : NOT PRESENT in remote public schema (warning only)' -ForegroundColor Yellow
}

Write-Host ''
Write-Host 'LIMITATIONS:' -ForegroundColor Yellow
Write-Host '  1. Scope is public schema only (excludes Supabase internal schemas such as auth/storage).'
Write-Host '  2. pg_restore --list and SHA-256 verify archive readability and integrity only;'
Write-Host '     they do NOT prove a successful database restore. An isolated restore test'
Write-Host '     into a separate temporary database is required to verify full recoverability.'
Write-Host ''
Write-Host 'Stage 1 public-schema backup created and validated.' -ForegroundColor Green
