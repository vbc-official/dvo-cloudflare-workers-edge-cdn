<#
.SYNOPSIS
PowerShell runner for standalone skill repository dvo-cloudflare-workers-edge-cdn.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dvo-cloudflare-workers-edge-cdn'
)

$ErrorActionPreference = 'Stop'
$SkillId = '136'
$SkillSlug = 'dvo-cloudflare-workers-edge-cdn'
$RepoUrl = 'https://github.com/vbc-official/dvo-cloudflare-workers-edge-cdn.git'

$RequiredInputs = @(
    @{ Field = 'Zone & Origin Setup'; Detail = 'Domain name, origin server IP/hostname, and SSL/TLS mode (Full Strict).' },
    @{ Field = 'Caching Matrix'; Detail = 'Static assets, cacheable HTML/API paths, and bypass rules (cookies, /api/auth, /admin).' },
    @{ Field = 'Edge Logic'; Detail = 'Worker responsibilities (headers, redirects, auth check, KV/R2 lookup) and Wrangler config.' },
    @{ Field = 'WAF & Rate Limits'; Detail = 'Protected endpoints (login, checkout, search), geo/ASN rules, and bot challenge thresholds.' }
)
$Checklist = @(
    'Full (Strict) TLS and origin IP protection verified',
    'Cache Rules with query-string normalization and auth bypass',
    'Tested Cloudflare Worker (wrangler.toml + source) deployed to staging/prod',
    'WAF and rate-limiting rules verified with zero false-positive blocks'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Edge Compute, Caching Rules, and WAF with Cloudflare Workers'
            Category = 'Cloud, DevOps & Platform'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
