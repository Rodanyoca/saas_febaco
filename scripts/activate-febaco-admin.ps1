$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$state = Get-Content -LiteralPath '.auth-backups/latest-reset.json' -Raw | ConvertFrom-Json
if ($state.email -ne 'tyty@febaco.cd' -or $state.status -ne 'BLOQUE') { throw 'Etat de creation inattendu.' }
Write-Host 'Creation du premier administrateur FEBACO : TSHIBANGU TYTY - tyty@febaco.cd'
Write-Host 'Choisissez un mot de passe temporaire personnel de 12 a 128 caracteres.'
Write-Host 'La saisie est masquee. Ce mot de passe sera a remplacer a la premiere connexion.'
$password = Read-Host 'Mot de passe temporaire' -AsSecureString
$confirmation = Read-Host 'Confirmez le mot de passe temporaire' -AsSecureString
$passwordPointer = [IntPtr]::Zero
$confirmationPointer = [IntPtr]::Zero
try {
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
    $confirmationPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($confirmation)
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    $plainConfirmation = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($confirmationPointer)
    if (-not [String]::Equals($plainPassword, $plainConfirmation, [StringComparison]::Ordinal)) { throw 'Les deux saisies sont differentes. Relancez le script.' }
    if ($plainPassword.Length -lt 12 -or $plainPassword.Length -gt 128) { throw 'Utilisez de 12 a 128 caracteres. Relancez le script.' }
    $backupPath = '.auth-backups/avant-activation-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff') + '.enc'
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = (Get-Command node).Source
    $startInfo.WorkingDirectory = (Get-Location).Path
    $startInfo.UseShellExecute = $false
    $startInfo.RedirectStandardInput = $true
    $startInfo.Arguments = '"node_modules/tsx/dist/cli.mjs" "scripts/migrate-auth.ts" reset --id ' + $state.id + ' --enable --password-stdin --backup ' + $backupPath + ' --confirm REINITIALISER-FEBACO'
    $process = [System.Diagnostics.Process]::Start($startInfo)
    $passwordBytes = [System.Text.Encoding]::UTF8.GetBytes($plainPassword)
    try {
        $process.StandardInput.BaseStream.Write($passwordBytes, 0, $passwordBytes.Length)
        $process.StandardInput.BaseStream.Flush()
    } finally {
        [Array]::Clear($passwordBytes, 0, $passwordBytes.Length)
    }
    $process.StandardInput.Close()
    $plainPassword = $null
    $plainConfirmation = $null
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) { throw 'Activation non confirmee : aucun acces ne doit etre suppose actif.' }
} finally {
    if ($passwordPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer) }
    if ($confirmationPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($confirmationPointer) }
    $plainPassword = $null
    $plainConfirmation = $null
    $password.Dispose()
    $confirmation.Dispose()
}
Write-Host 'Compte active. Ouvrez http://localhost:3000/login et connectez-vous avec votre mot de passe temporaire.'
