param(
    [switch]$SkipWebTests
)

$ErrorActionPreference = 'Stop'
$baselineTag = 'source-handoff-v10.73-v5.62-corrected'
$expectedProjectRef = 'crtaidddnnybksaupidx'

$repoRoot = (& git rev-parse --show-toplevel).Trim()
if ($LASTEXITCODE -ne 0 -or -not $repoRoot) {
    throw 'Run this check from inside the City Center Git repository.'
}

$branch = (& git -C $repoRoot branch --show-current).Trim()
if ($branch -ne 'staging') {
    throw "Safety check requires the staging branch. Current branch: $branch"
}

& git -C $repoRoot rev-parse --verify "refs/tags/$baselineTag" *> $null
if ($LASTEXITCODE -ne 0) {
    throw "Required immutable baseline tag is missing: $baselineTag"
}

$liveChanges = @(& git -C $repoRoot diff --name-only $baselineTag -- 'live-baseline-v10.73/')
if ($LASTEXITCODE -ne 0) {
    throw 'Unable to compare the Live reference directory with the baseline tag.'
}
if ($liveChanges.Count -gt 0) {
    throw "Live reference files changed:`n$($liveChanges -join "`n")"
}

$runtimeRoots = @(
    (Join-Path $repoRoot 'staging-v10.73-v5.62\web\editable-source'),
    (Join-Path $repoRoot 'staging-v10.73-v5.62\customer-web'),
    (Join-Path $repoRoot 'staging-v10.73-v5.62\android\source'),
    (Join-Path $repoRoot 'staging-v10.73-v5.62\backend-supabase')
)

$textExtensions = @('.js', '.ts', '.java', '.kt', '.kts', '.html', '.css', '.toml', '.json', '.md', '.txt', '.xml', '.properties', '.sql', '.yml', '.yaml')
$projectRefs = New-Object 'System.Collections.Generic.HashSet[string]'
$secretFindings = New-Object 'System.Collections.Generic.HashSet[string]'
$secretPatterns = @(
    'sb_secret_[A-Za-z0-9_-]{20,}',
    'sbp_[A-Za-z0-9]{20,}',
    'eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}',
    'nfp_[A-Za-z0-9]{20,}',
    'gh[pousr]_[A-Za-z0-9]{20,}',
    'AKIA[0-9A-Z]{16}',
    '-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
    'postgres(?:ql)?://[^:\s/]+:[^@\s]+@'
)

foreach ($runtimeRoot in $runtimeRoots) {
    if (-not (Test-Path -LiteralPath $runtimeRoot -PathType Container)) {
        throw "Missing Staging source directory: $runtimeRoot"
    }

    $files = Get-ChildItem -LiteralPath $runtimeRoot -File -Recurse -Force |
        Where-Object { $textExtensions -contains $_.Extension.ToLowerInvariant() -or $_.Name -in @('.gitignore', '.netlifyignore') }

    foreach ($file in $files) {
        $content = Get-Content -LiteralPath $file.FullName -Raw -ErrorAction SilentlyContinue
        if ($null -eq $content) {
            continue
        }

        foreach ($match in [regex]::Matches($content, 'https://([a-z0-9]{20})\.supabase\.co')) {
            [void]$projectRefs.Add($match.Groups[1].Value)
        }

        foreach ($pattern in $secretPatterns) {
            if ([regex]::IsMatch($content, $pattern)) {
                [void]$secretFindings.Add($file.FullName.Substring($repoRoot.Length).TrimStart('\'))
            }
        }
    }
}

$unexpectedRefs = @($projectRefs | Where-Object { $_ -ne $expectedProjectRef })
if ($unexpectedRefs.Count -gt 0) {
    throw "Unexpected Supabase project reference(s) in Staging source: $($unexpectedRefs -join ', ')"
}
if (-not $projectRefs.Contains($expectedProjectRef)) {
    throw "Expected Staging Supabase project reference was not found: $expectedProjectRef"
}
if ($secretFindings.Count -gt 0) {
    throw "Possible secret material detected in:`n$(@($secretFindings) -join "`n")"
}

$forbiddenNames = @('local.properties', '.env', 'bootstrap-admin.local.sql')
$forbiddenExtensions = @('.jks', '.keystore', '.p12', '.pfx', '.pem', '.key', '.idsig', '.dump', '.backup', '.bak', '.sqlite', '.sqlite3', '.db')
$forbiddenFiles = @(Get-ChildItem -LiteralPath $repoRoot -File -Recurse -Force |
    Where-Object {
        $_.FullName -notmatch '[\\/]\.git[\\/]' -and
        ($forbiddenNames -contains $_.Name -or $forbiddenExtensions -contains $_.Extension.ToLowerInvariant())
    } |
    ForEach-Object { $_.FullName.Substring($repoRoot.Length).TrimStart('\') })

if ($forbiddenFiles.Count -gt 0) {
    throw "Forbidden local credential or data file(s) detected:`n$($forbiddenFiles -join "`n")"
}

if (-not $SkipWebTests) {
    $node = Get-Command node -ErrorAction SilentlyContinue
    if (-not $node) {
        throw 'Node.js is required to run the Staging web verification suite.'
    }

    $webRoot = Join-Path $repoRoot 'staging-v10.73-v5.62\web\editable-source'
    Push-Location $webRoot
    try {
        & $node.Source '.\VERIFY_STAGING_LOCAL.js'
        if ($LASTEXITCODE -ne 0) {
            throw 'Staging web verification failed.'
        }
    }
    finally {
        Pop-Location
    }
}

Write-Output 'PASS: staging branch, Live reference, project identity, secret scan, and local web verification are safe.'
